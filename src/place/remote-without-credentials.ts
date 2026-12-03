const START = /^(?:(?:[a-z0-9][a-z0-9+.-]*)?::)?([a-z][\w+.-]*):\/\//i;
const HTTP = /^https?$/i;
const PASSWORD = /^([^@:]*):.*@/;

export function remoteWithoutCredentials(remote: string): string {
  const match = START.exec(remote);
  if (!match) return remote;
  const [start, scheme] = match;
  const end = authorityEnd(remote, start.length);
  const authority = remote.slice(start.length, end);
  const kept = HTTP.test(scheme) ? authority.slice(authority.lastIndexOf("@") + 1) : authority.replace(PASSWORD, "$1@");
  return start + kept + remote.slice(end);
}

function authorityEnd(remote: string, from: number): number {
  const ends = ["/", "?", "#"].map((mark) => remote.indexOf(mark, from)).filter((index) => index !== -1);
  return Math.min(remote.length, ...ends);
}
