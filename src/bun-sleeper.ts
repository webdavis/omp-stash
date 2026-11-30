export class BunSleeper {
  constructor(private readonly sleepSync: (milliseconds: number) => void) {}
}
