import Homey, { Device, FlowCardTriggerDevice } from 'homey';
import { DeviceDescription, EASBroadcastReceiver } from '../../eas-broadcast/eas-broadcast-receiver.js';

export type DebugMode = 'fake-refill-hint' | 'log-xml';

export default class Eas3Driver extends Homey.Driver {
  private refillHintOnTrigger?: FlowCardTriggerDevice;
  private refillHintOffTrigger?: FlowCardTriggerDevice;
  private doorOpenedTrigger?: FlowCardTriggerDevice;
  private doorClosedTrigger?: FlowCardTriggerDevice;

  public receiver?: EASBroadcastReceiver;

  private discoveredDevices: DeviceDescription[] = [];

  public withDebug: DebugMode[] = [/* 'fake-refill-hint', 'log-xml' */];

  /**
   * onInit is called when the driver is initialized.
   */
  async onInit(): Promise<void> {
    this.refillHintOnTrigger = this.homey.flow.getDeviceTriggerCard('refill_hint_on');
    this.refillHintOffTrigger = this.homey.flow.getDeviceTriggerCard('refill_hint_off');
    this.doorOpenedTrigger = this.homey.flow.getDeviceTriggerCard('door_opened');
    this.doorClosedTrigger = this.homey.flow.getDeviceTriggerCard('door_closed');
    this.log('EAS 3 has been initialized');

    this.receiver = new EASBroadcastReceiver(this);
    this.receiver.startServer();
  }

  async onPairListDevices(): Promise<DeviceDescription[]> {
    try {
      await this.receiver?.waitForMatureServer();
      this.log('Discovery completed. Proceeding to the list page...');
      return this.receiver?.getDevices() ?? [];
    } catch (error) {
      throw new Error('Discovery failed. Please try again.');
    }
  }

  public triggerRefillHint(device: Device, on: boolean): void {
    const trigger = on ? this.refillHintOnTrigger : this.refillHintOffTrigger;
    if (trigger) {
      trigger?.trigger(device, {}, {})
        .catch(this.error);
    }
  }

  public triggerDoorOpen(device: Device, opened: boolean): void {
    const trigger = opened ? this.doorOpenedTrigger : this.doorClosedTrigger;
    if (trigger) {
      trigger?.trigger(device, {}, {})
        .catch(this.error);
    }
  }
}
