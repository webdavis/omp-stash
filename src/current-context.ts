export class CurrentContext<Context> {
  private context: Context | undefined;

  get = (): Context => this.context!;

  remember = (context: Context): void => {
    this.context = context;
  };

  tracking<Event, Result>(
    handler: (event: Event, context: Context) => Result,
  ): (event: Event, context: Context) => Result {
    return (event, context) => {
      this.remember(context);
      return handler(event, context);
    };
  }
}
