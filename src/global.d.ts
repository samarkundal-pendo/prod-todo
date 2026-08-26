interface PendoOptions {
  visitor?: { id: string; [key: string]: unknown };
  account?: { id: string; [key: string]: unknown };
}

interface PendoSDK {
  initialize(options: PendoOptions): void;
  identify(options: PendoOptions): void;
  updateOptions(options: PendoOptions): void;
  pageLoad(): void;
  track(name: string, properties?: Record<string, unknown>): void;
  trackAgent(name: string, properties?: Record<string, unknown>): void;
  clearSession(): void;
}

declare const pendo: PendoSDK;
