import Homey from 'homey';
import { Socket, createSocket } from 'dgram';
import { xml2js } from 'xml-js';

import { Stage, Status, defaultStatus, readStatus } from './status.js';
import EAS3Driver from '../drivers/eas-3/driver.js';

export const DEFAULT_PORT = 45454;

export type TemperatureListener = (easId: number, newTemperature: number) => Promise<void>;
export type RefillHintListener = (easId: number, newRefillHint: boolean) => Promise<void>;
export type BurnOffStageListener = (easId: number, newStage: Stage) => Promise<void>;
export type DoorOpenListener = (easId: number, newOpen: boolean) => Promise<void>;

export type SettingsListener = (easId: number, newVersion: string, newStoveType: string, newIpAddress: string) => Promise<void>;

export interface DeviceDescription {
  name: string;
  data: {
    id: string;
  };
}

export class EASBroadcastReceiver {

  private statuses: Status[] = [];

  private server: Socket | null = null;

  private runningSince?: Date;

  private temperatureListeners: TemperatureListener[] = [];
  private refillHintListeners: RefillHintListener[] = [];
  private burnOffStageListeners: BurnOffStageListener[] = [];
  private doorOpenListeners: DoorOpenListener[] = [];
  private settingsListeners: SettingsListener[] = [];

  constructor(
    private driver: Homey.Driver,
  ) {
    driver.log('Constructor called...');
  }

  public startServer() {
    if (this.server) {
      this.driver.log('Should not happen: startServer called while server is already active...');
      return;
    }

    this.driver.log(`Now starting listener at port ${DEFAULT_PORT}...`);
    this.runningSince = new Date();

    this.server = createSocket('udp4');
    this.server.bind(DEFAULT_PORT);

    // When udp server started and listening.
    this.server.on('listening', this.startListening(this.server));

    // When EAS send another broadcast message.
    // server.on('message', this.readMessage);
    this.server.on('message', (msg, remote) => {
      this.readMessage(msg, remote.address);
    });
  }

  public stopServer() {
    if (this.server) {
      this.server.close();
      this.server = null;
      this.driver.log('Close Socket...');
    }
  }

  public async waitForMatureServer(): Promise<void> {
    if (!this.runningSince) {
      this.driver.log('Should not happen: server is not running yet...');
      return;
    }
    const now = new Date();
    const waitUntil = new Date(this.runningSince.getTime() + 7000);
    const waitMs = waitUntil.getTime() - now.getTime();
    if (waitMs <= 0) {
      this.driver.log('Server is already mature...');
      return;
    }
    this.driver.log(`Waiting for ${waitMs}ms until server is mature...`);
    await new Promise((resolve) => this.driver.homey.setTimeout(resolve, waitMs));
  }

  public getDevices(): DeviceDescription[] {
    return this.statuses.map((_, index) => ({
      name: index ? `EAS3 (ID ${index + 1})` : 'EAS3',
      data: { id: `eas-${index}` },
    }));
  }

  public getTemperature(easId: number): number {
    return this.statuses[easId]?.temperature ?? 22.5;
  }

  public getRefillHint(easId: number): boolean {
    return this.statuses[easId]?.refillNow ?? false;
  }

  public getBurnOffStage(easId: number): Stage {
    return this.statuses[easId]?.burnOffStage ?? 'off';
  }

  public getDoorOpen(easId: number): boolean {
    return this.statuses[easId]?.doorOpen ?? false;
  }

  public getVersion(easId: number): string {
    return this.statuses[easId]?.version ?? '<unknown>';
  }

  public getStoveType(easId: number): string {
    return this.statuses[easId]?.stoveType ?? '0';
  }

  public getIpAddress(easId: number): string {
    return this.statuses[easId]?.ipAddress ?? '<unknown>';
  }

  public addTemperatureListener(listener: TemperatureListener) {
    this.temperatureListeners.push(listener);
  }

  public removeTemperatureListener(listener: TemperatureListener) {
    const idx = this.temperatureListeners.findIndex((l) => l === listener);
    if (idx >= 0) {
      this.temperatureListeners.splice(idx, 1);
    }
  }

  public addRefillHintListener(listener: RefillHintListener) {
    this.refillHintListeners.push(listener);
  }

  public removeRefillHintListener(listener: RefillHintListener) {
    const idx = this.refillHintListeners.findIndex((l) => l === listener);
    if (idx >= 0) {
      this.refillHintListeners.splice(idx, 1);
    }
  }

  public addBurnOffStageListener(listener: BurnOffStageListener) {
    this.burnOffStageListeners.push(listener);
  }

  public removeBurnOffStageListener(listener: BurnOffStageListener) {
    const idx = this.burnOffStageListeners.findIndex((l) => l === listener);
    if (idx >= 0) {
      this.burnOffStageListeners.splice(idx, 1);
    }
  }

  public addDoorOpenListener(listener: DoorOpenListener) {
    this.doorOpenListeners.push(listener);
  }

  public removeDoorOpenListener(listener: DoorOpenListener) {
    const idx = this.doorOpenListeners.findIndex((l) => l === listener);
    if (idx >= 0) {
      this.doorOpenListeners.splice(idx, 1);
    }
  }

  public addSettingsListener(listener: SettingsListener) {
    this.settingsListeners.push(listener);
  }

  public removeSettingsListener(listener: SettingsListener) {
    const idx = this.settingsListeners.findIndex((l) => l === listener);
    if (idx >= 0) {
      this.settingsListeners.splice(idx, 1);
    }
  }

  private startListening(server: Socket): () => void {
    return () => {
      const address = server.address();
      this.driver.log(`UDP Server started and listening on ${address.address}:${address.port}`);
    };
  }

  private readMessage(message: Buffer, remoteAddress: string) {
    const { withDebug } = this.driver as EAS3Driver;

    // EAS sends a null-terminated string buffer, so better remove everything after (including) the \0 char.
    const xml = message.toString().replace(/\0.*$/, '').trim();

    // Log the received XML to standard output if requested.
    if (withDebug.includes('log-xml')) {
      this.driver.log(xml);
    }

    // Convert the sent XML to JSON and filter for "bdle" objects (thus ignoring "d" objects).
    const root = xml2js(xml).elements[0];
    if (!root || root.name !== 'bdle') {
      return;
    }

    // Extract the attributes "eas" and "stat" from root element and split the semicolon separated value of "text" subelement.
    // const eas = root.attributes.eas;
    const { eas, stat } = root.attributes;
    const easId = parseInt(eas, 10);
    const values = (root.elements[0]?.text?.split(';') ?? []) as string[];
    if (easId < 0 || easId >= 5 || !stat || values.length < 14) {
      return;
    }

    // Read and compare the new values with current status.
    const newStatus = readStatus(stat, values, remoteAddress);
    const oldStatus = this.statuses[easId] ?? defaultStatus;

    // Test the refill hint based on the door-open status.
    if (withDebug.includes('fake-refill-hint')) {
      newStatus.refillNow = newStatus.doorOpen;
    }

    if (oldStatus.temperature !== newStatus.temperature) {
      this.driver.log(`Geänderte Temperatur ${newStatus.temperature} in EAS3 mit id ${easId}`);
      this.temperatureListeners.forEach((setTemperature) => setTemperature(easId, newStatus.temperature));
    }
    if (oldStatus.burnOffStage !== newStatus.burnOffStage) {
      this.driver.log(`Geänderte Abbrandstufe ${newStatus.burnOffStage} in EAS3 mit id ${easId}`);
      this.burnOffStageListeners.forEach((setBurnOffStage) => setBurnOffStage(easId, newStatus.burnOffStage));
    }
    if (oldStatus.refillNow !== newStatus.refillNow) {
      this.driver.log(`Geänderter Nachfüllhinweis ${newStatus.refillNow} in EAS3 mit id ${easId}`);
      this.refillHintListeners.forEach((setRefillHint) => setRefillHint(easId, newStatus.refillNow));
    }
    if ((oldStatus.doorOpen) !== (newStatus.doorOpen)) {
      this.driver.log(`Geänderter Türstatus ${newStatus.doorOpen} in EAS3 mit id ${easId}`);
      this.doorOpenListeners.forEach((setDoorOpen) => setDoorOpen(easId, newStatus.doorOpen));
    }
    if (oldStatus.version !== newStatus.version || oldStatus.stoveType !== newStatus.stoveType || oldStatus.ipAddress !== newStatus.ipAddress) {
      this.driver.log(`Geänderte Firmware-Version ${newStatus.version} oder Ofenart ${newStatus.stoveType} in EAS3 mit id ${easId}`);
      this.settingsListeners.forEach((setSettings) => setSettings(easId, newStatus.version, newStatus.stoveType, newStatus.ipAddress));
    }

    // Finally overwrite the status with new values.
    this.statuses[easId] = newStatus;
  }
}
