import { resolve } from 'node:path';
import { buildApp } from './app.js';
import { readConfig } from './config.js';
import { managedNetwork, NetworkError } from './network-config.js';

process.umask(0o077);
const config = readConfig();
const network = managedNetwork(process.env);
if (network && [config.port, config.publicPort, config.localAar?.port].includes(network.port))
  throw new NetworkError('port');
const app = await buildApp({ ...config, network, staticDirectory: resolve('dist/ui') });
try {
  await app.listen({ host: config.host, port: config.port });
} catch (error) {
  await app.close();
  throw error;
}
console.log(
  `TTX Platform ready on port ${config.port}. ${config.localAar ? 'Local AAR only.' : config.subscriptionEnabled ? 'Subscription configured.' : 'AI disabled.'} Fictional data only.`,
);
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void app.close().then(() => process.exit(0));
  });
}
