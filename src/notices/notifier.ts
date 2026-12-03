export interface Notifier {
  info(text: string): void;
  warning(text: string): void;
}
