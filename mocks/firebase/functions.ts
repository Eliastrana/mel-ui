import { callables } from "../data";

export const getFunctions = () => ({});
export const connectFunctionsEmulator = () => {};
export const httpsCallable = (_: unknown, name: string) => async (input?: unknown) => ({ data: callables[name]?.(input) ?? {} });
