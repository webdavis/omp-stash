export interface Workplace {
  path(): string;
  sessionId(): string | undefined;
  profile(): string | undefined;
}
