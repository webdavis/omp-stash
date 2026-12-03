export class OmpNotifySpy {
  readonly messages: string[] = [];

  context = () => ({
    ui: {
      notify: (message: string, type?: "info" | "warning" | "error"): void => {
        this.messages.push(`${type} ${message}`);
      },
    },
  });
}
