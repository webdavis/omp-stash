const AUTHORITY = /^((?:[a-z][\w+.-]*::)?([a-z][\w+.-]*):\/\/)([^/?#]*)/i;
const HTTP = /^https?$/i;
const USER = /^[^@]*@/;
const PASSWORD = /^([^@:]*):[^@]*@/;

export function remoteWithoutCredentials(remote: string): string {
  const match = AUTHORITY.exec(remote);
  if (!match) return remote;
  const [whole, start, scheme, authority] = match;
  const kept = HTTP.test(scheme) ? authority.replace(USER, "") : authority.replace(PASSWORD, "$1@");
  return start + kept + remote.slice(whole.length);
}
