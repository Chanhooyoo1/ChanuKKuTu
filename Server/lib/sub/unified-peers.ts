import Ticket = require('./unified-ticket');

export function peer(config: any, issuer: any): any {
  if (typeof issuer !== 'string' || !/^[a-z0-9_-]{1,40}$/.test(issuer)) throw Error('Invalid issuer');
  let entry: any;
  if (config.peers && Object.prototype.hasOwnProperty.call(config.peers, issuer)) {
    entry = config.peers[issuer];
    if (!entry || entry.enabled === false) throw Error('Peer disabled');
  } else if (issuer === config.issuer) {
    entry = {peerOrigin: config.peerOrigin};
  } else throw Error('Unknown peer');
  var url = new URL(entry.peerOrigin);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw Error('Invalid peer origin');
  return Object.assign({}, config, entry, {issuer: issuer, peerOrigin: url.origin});
}

export function secret(config: any, env?: NodeJS.ProcessEnv): string | undefined {
  env = env || process.env;
  return env[config.secretEnv] || config.sharedKey;
}

export function verify(token: any, config: any, env?: NodeJS.ProcessEnv): { config: any; claim: any } {
  if (typeof token !== 'string' || token.length > 4096) throw Error('Invalid ticket');
  var encoded = token.split('.')[0];
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) throw Error('Invalid ticket');
  var raw = JSON.parse(Buffer.from(encoded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  // Unverified issuer only selects a configured peer. Never use a ticket URL.
  var selected = peer(config, raw.iss);
  return {config: selected, claim: Ticket.verify(token, selected, secret(selected, env))};
}
