type Timer = ReturnType<typeof setInterval>;

export class OmpTimerSpy {
  readonly messages: string[] = [];
  readonly timer = {} as Timer;
  callbacks: (() => void)[] = [];

  context = () => ({
    setInterval: (callback: () => void, milliseconds?: number): Timer => {
      this.messages.push(`setInterval ${milliseconds}`);
      this.callbacks.push(callback);
      return this.timer;
    },
    clearTimer: (timer: Timer): void => {
      this.messages.push(timer === this.timer ? "clearTimer the timer" : "clearTimer another timer");
    },
  });
}
