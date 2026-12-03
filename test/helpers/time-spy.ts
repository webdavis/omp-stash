export class TimeSpy {
  readonly messages: string[] = [];

  constructor(private readonly answer: Date) {}

  now = (): Date => {
    this.messages.push("now");
    return this.answer;
  };
}
