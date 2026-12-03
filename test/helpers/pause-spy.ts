export class PauseSpy {
  readonly messages: string[] = [];

  sleepSync = (milliseconds: number): void => {
    this.messages.push(`sleep ${milliseconds}`);
  };
}
