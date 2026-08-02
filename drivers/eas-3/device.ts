import Homey from 'homey';

import { Stage } from '../../eas-broadcast/status.js';
import {
  BurnOffStageListener, DoorOpenListener, RefillHintListener, SettingsListener, TemperatureListener,
} from '../../eas-broadcast/eas-broadcast-receiver.js';
import Eas3Driver from './driver.js';

export default class Eas3Device extends Homey.Device {

  /**
   * onInit is called when the device is initialized.
   */
  async onInit() {
    this.log('Eas3Device has been initialized');

    const { receiver } = this.driver as Eas3Driver;
    if (receiver) {
      this.log('Register listeners...');
      receiver.addTemperatureListener(this.updateTemperature);
      receiver.addRefillHintListener(this.updateRefillHint);
      receiver.addBurnOffStageListener(this.updateBurnOffStage);
      receiver.addDoorOpenListener(this.updateDoorOpen);
      receiver.addSettingsListener(this.updateSettings);

      await this.updateTemperature(this.easId, receiver.getTemperature(this.easId)); // Set initial temperature
      await this.updateRefillHint(this.easId, receiver.getRefillHint(this.easId)); // Set initial refill hint
      await this.updateBurnOffStage(this.easId, receiver.getBurnOffStage(this.easId)); // Set initial burn-off stage
      await this.updateDoorOpen(this.easId, receiver.getDoorOpen(this.easId)); // Set initial door open status

      await this.updateSettings(this.easId, // Set initial settings
        receiver.getVersion(this.easId),
        receiver.getStoveType(this.easId),
        receiver.getIpAddress(this.easId));
    }
  }

  public get easId(): number {
    return parseInt(this.getData().id.substring(4), 10);
  }

  /**
   * onAdded is called when the user adds the device, called just after pairing.
   */
  async onAdded() {
    this.log(`Eas3Device with id ${this.getData().id}, name ${this.getName()} and easId ${this.easId} has been added.`);
  }

  // Call this method whenever you receive a new temperature reading
  private updateTemperature: TemperatureListener = async (easId: number, newTemperature: number) => {
    if (easId === this.easId) {
      try {
        await this.setCapabilityValue('measure_temperature', newTemperature);
        this.log(`Temperature of EAS3 with id ${easId} set to: ${newTemperature}°C`);
      } catch (error) {
        this.error('Failed to set temperature capability', error);
      }
    }
  }

  // Call this method whenever you receive a new refill hint reading
  private updateRefillHint: RefillHintListener = async (easId: number, newRefillHint: boolean) => {
    if (easId === this.easId) {
      try {
        await this.setCapabilityValue('refill_hint', newRefillHint);
        (this.driver as Eas3Driver).triggerRefillHint(this, newRefillHint);
        this.log(`Refill hint of EAS3 with id ${easId} set to: ${newRefillHint ? 'on' : 'off'}`);
      } catch (error) {
        this.error('Failed to set refill hint capability', error);
      }
    }
  }

  // Call this method whenever you receive a new burn-off stage reading
  private updateBurnOffStage: BurnOffStageListener = async (easId: number, newBurnOffStage: Stage) => {
    if (easId === this.easId) {
      try {
        await this.setCapabilityValue('burn_off_stage', newBurnOffStage);
        this.log(`Burn-off stage of EAS3 with id ${easId} set to: ${newBurnOffStage}`);
      } catch (error) {
        this.error('Failed to set burn-off stage capability', error);
      }
    }
  }

  // Call this method whenever you receive a new refill hint reading
  private updateDoorOpen: DoorOpenListener = async (easId: number, newDoorOpen: boolean) => {
    if (easId === this.easId) {
      try {
        await this.setCapabilityValue('door_open', newDoorOpen);
        (this.driver as Eas3Driver).triggerDoorOpen(this, newDoorOpen);
        this.log(`Door open status of EAS3 with id ${easId} set to: ${newDoorOpen ? 'on' : 'off'}`);
      } catch (error) {
        this.error('Failed to set door open capability', error);
      }
    }
  }

  // Call this method whenever you receive a new version reading
  private updateSettings: SettingsListener = async (easId: number, newVersion: string, newStoveType: string, newIpAddress: string) => {
    if (easId === this.easId) {
      try {
        await this.setSettings({ firmwareVersion: newVersion, stoveType: newStoveType, ipAddress: newIpAddress });
        this.log(`Settings of EAS3 with id ${easId} set to: ${newVersion} / ${newStoveType} / ${newIpAddress}`);
      } catch (error) {
        this.error('Failed to set version', error);
      }
    }
  }

  /**
   * onSettings is called when the user updates the device's settings.
   * @param {object} event the onSettings event data
   * @param {object} event.oldSettings The old settings object
   * @param {object} event.newSettings The new settings object
   * @param {string[]} event.changedKeys An array of keys changed since the previous version
   * @returns {Promise<string|void>} return a custom message that will be displayed
   */
  async onSettings(/* { oldSettings, newSettings, changedKeys } */) {
    this.log('Eas3Device settings where changed');
  }

  /**
   * onRenamed is called when the user updates the device's name.
   * This method can be used this to synchronise the name to the device.
   * @param {string} name The new name
   */
  async onRenamed(name: string) {
    this.log(`Eas3Device was renamed to ${name}`);
  }

  /**
   * onDeleted is called when the user deleted the device.
   */
  async onDeleted() {
    this.log('Eas3Device has been deleted');

    const { receiver } = this.driver as Eas3Driver;
    if (receiver) {
      this.log('Remove registered listeners...');
      receiver.removeTemperatureListener(this.updateTemperature);
      receiver.removeRefillHintListener(this.updateRefillHint);
      receiver.removeBurnOffStageListener(this.updateBurnOffStage);
      receiver.removeDoorOpenListener(this.updateDoorOpen);
    }
  }
}
