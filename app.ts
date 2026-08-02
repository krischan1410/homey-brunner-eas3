// import sourceMapSupport from 'source-map-support';
// sourceMapSupport.install();

import Homey from 'homey';

export default class BrunnerEas3App extends Homey.App {

  /**
   * onInit is called when the Homey app is initialized.
   */
  async onInit(): Promise<void> {
    this.log('BrunnerEas3App has been initialized!');
  }
}
