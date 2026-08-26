interface PendoMetadata {
  visitor?: { id: string; [key: string]: unknown };
  account?: { id: string; [key: string]: unknown };
}

declare let pendo: {
  initialize(options: PendoMetadata): void;
  identify(options: PendoMetadata): void;
  updateOptions(options: PendoMetadata): void;
  clearSession(): void;
  pageLoad(): void;
  track(eventName: string, properties?: Record<string, unknown>): void;
  trackAgent(eventName: string, properties?: Record<string, unknown>): void;
};
