const PASSWORD = /\/\/([^/@:]*):[^/@]*@/;

export function remoteWithoutCredentials(remote: string): string {
  return remote.replace(PASSWORD, "//$1@");
}
