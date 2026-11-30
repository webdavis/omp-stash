export class SystemClock {
  constructor(private readonly time: () => Date) {}
}
