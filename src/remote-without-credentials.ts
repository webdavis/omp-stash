const PASSWORD = /\/\/([^/@:]*):[^/@]*@/;
const HTTP_USER = /^(https?:\/\/)[^/@:]*@/;

export function remoteWithoutCredentials(remote: string): string {
  return remote.replace(HTTP_USER, "$1").replace(PASSWORD, "//$1@");
}
