export {};

declare global {
  interface Window {
    pendo?: {
      track: (
        name: string,
        properties?: Record<string, string | number | boolean>,
      ) => void;
    };
  }
}
