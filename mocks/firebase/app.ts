export const initializeApp = () => ({ name: "demo" });
export const getApp = initializeApp;
export const getApps = () => [] as unknown[];
export class FirebaseError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}
