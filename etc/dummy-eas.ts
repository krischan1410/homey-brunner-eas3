/* eslint-disable no-console */
import { createSocket } from 'dgram';

const DEFAULT_PORT = 45454;

const server = createSocket('udp4');
console.log('Dummy EAS is running...');

let temp = 28;

server.bind(() => {
  server.setBroadcast(true);
  console.log('Starting loop... Press Ctrl+C to stop.');

  // eslint-disable-next-line homey-app/global-timers
  const timer = setInterval(() => {
    // Constructing a plain string payload
    const payloadString = `<bdle eas="1" pin="20" cmd="410" stat="1">0;1;1;80;2;4;0;344;6;0;0;0;${temp++};31;</bdle>`;
    const message = Buffer.from(payloadString);

    server.send(message, 0, message.length, DEFAULT_PORT, '255.255.255.255', (err) => {
      if (err) {
        console.error('Error sending broadcast:', err);
      } else {
        console.log(`Sent: "${payloadString}"`);
      }
    });
  }, 3000);

  const shutdown = () => {
    console.log('\nStopping broadcast loop...');
    clearInterval(timer);
    server.close(() => {
      console.log('Socket closed successfully. Exiting.');
      throw new Error('Exiting...');
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
});

server.on('error', (err) => {
  console.error(`Socket error: ${err.stack}`);
  server.close();
});
