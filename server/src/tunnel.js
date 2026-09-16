const localtunnel = require('localtunnel');

const PORT = 5000;
const SUBDOMAIN = `whatsapp-chat-${Math.floor(1000 + Math.random() * 9000)}`;

async function startTunnel() {
  try {
    const tunnel = await localtunnel({
      port: PORT,
      subdomain: SUBDOMAIN
    });

    console.log(`[Tunnel Live] Public URL: ${tunnel.url}`);

    tunnel.on('close', () => {
      console.log('[Tunnel] Connection closed, reconnecting in 3 seconds...');
      setTimeout(startTunnel, 3000);
    });

    tunnel.on('error', (err) => {
      console.error('[Tunnel Error]', err);
    });
  } catch (err) {
    console.error('[Tunnel Failed to Start]', err);
    setTimeout(startTunnel, 5000);
  }
}

startTunnel();
