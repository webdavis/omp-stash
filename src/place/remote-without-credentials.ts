const SCHEME = /^(?:(?:[a-z0-9][a-z0-9+.-]*)?::)?([a-z0-9][a-z0-9+.-]*)$/i;
const HTTP = /^https?$/i;

export function remoteWithoutCredentials(remote: string): string {
  const separator = remote.indexOf("://");
  const prefix = remote.slice(0, separator);
  if (separator === -1 || /[\s/]/.test(prefix)) return remote;
  const scheme = SCHEME.exec(prefix)?.[1];
  const start = separator + 3;
  const end = authorityEnd(remote, start);
  const authority = remote.slice(start, end);
  const at = authority.lastIndexOf("@");
  const host = authority.slice(at + 1);
  const colon = authority.slice(0, Math.max(at, 0)).indexOf(":");
  const kept = !scheme || HTTP.test(scheme) ? host : colon === -1 ? authority : `${authority.slice(0, colon)}@${host}`;
  return remote.slice(0, start) + kept + remote.slice(end);
}

function authorityEnd(remote: string, from: number): number {
  const ends = ["/", "?", "#"].map((mark) => remote.indexOf(mark, from)).filter((index) => index !== -1);
  return Math.min(remote.length, ...ends);
}
