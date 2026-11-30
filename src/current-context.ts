export class CurrentContext<Context> {
  private context: Context | undefined;

  get = (): Context => this.context!;

  remember = (context: Context): void => {
    this.context = context;
  };
}
