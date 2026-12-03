const START = /^(?:(?:[a-z0-9][a-z0-9+.-]*)?::)?([a-z0-9][\w+.-]*):\/\//i;
const HTTP = /^https?$/i;

export function remoteWithoutCredentials(remote: string): string {
  const match = START.exec(remote);
  if (!match) return remote;
  const [start, scheme] = match;
  const end = authorityEnd(remote, start.length);
  const authority = remote.slice(start.length, end);
  const at = authority.lastIndexOf("@");
  const host = authority.slice(at + 1);
  const colon = authority.slice(0, Math.max(at, 0)).indexOf(":");
  const kept = HTTP.test(scheme) ? host : colon === -1 ? authority : `${authority.slice(0, colon)}@${host}`;
  return start + kept + remote.slice(end);
}

function authorityEnd(remote: string, from: number): number {
  const ends = ["/", "?", "#"].map((mark) => remote.indexOf(mark, from)).filter((index) => index !== -1);
  return Math.min(remote.length, ...ends);
}
