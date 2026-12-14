import AsyncStorage from "@react-native-async-storage/async-storage";
import { randomUUID } from "expo-crypto";
import * as SecureStore from "expo-secure-store";

type Manifest = { generation: string; count: number };
const options = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
const storageKey = (key: string) => `firebase.${[...key].map((part) => part.codePointAt(0)!.toString(16)).join(".")}`;
const chunkKey = (key: string, generation: string, index: number) => `${key}.${generation}.${index}`;
const transactions = new Map<string, Promise<unknown>>();

function serialized<T>(key: string, operation: () => Promise<T>) {
    const current = (transactions.get(key) ?? Promise.resolve()).catch(() => undefined).then(operation);
    transactions.set(key, current);
    void current.finally(() => { if (transactions.get(key) === current) transactions.delete(key); }).catch(() => undefined);
    return current;
}

async function manifest(key: string): Promise<Manifest | null> {
    const value = await SecureStore.getItemAsync(key, options);
    if (!value) return null;
    const parsed = JSON.parse(value) as Manifest;
    if (!/^[a-f0-9-]{36}$/.test(parsed.generation) || !Number.isInteger(parsed.count) || parsed.count < 1 || parsed.count > 128) {
        throw new Error("Invalid Firebase session storage");
    }
    return parsed;
}

async function removeChunks(key: string, previous: Manifest | null) {
    if (!previous) return;
    await Promise.all(Array.from({ length: previous.count }, (_, index) =>
        SecureStore.deleteItemAsync(chunkKey(key, previous.generation, index), options)));
}

async function save(key: string, value: string) {
    const previous = await manifest(key);
    const generation = randomUUID();
    // Keep each value under Keychain's practical size limit, including UTF-8 expansion.
    const chars = [...value];
    const chunks = Array.from({ length: Math.max(1, Math.ceil(chars.length / 400)) }, (_, index) =>
        chars.slice(index * 400, (index + 1) * 400).join(""));
    if (chunks.length > 128) throw new Error("Firebase session exceeds secure storage limit");
    const next = { generation, count: chunks.length };
    try {
        await Promise.all(chunks.map((chunk, index) => SecureStore.setItemAsync(chunkKey(key, generation, index), chunk, options)));
        await SecureStore.setItemAsync(key, JSON.stringify(next), options);
    } catch (error) {
        await removeChunks(key, next).catch(() => undefined);
        throw error;
    }
    await removeChunks(key, previous).catch(() => undefined);
}

export const authStorage = {
    getItem(original: string) {
        const key = storageKey(original);
        return serialized(key, async () => {
            const record = await manifest(key);
            if (record) {
                const values = await Promise.all(Array.from({ length: record.count }, (_, index) =>
                    SecureStore.getItemAsync(chunkKey(key, record.generation, index), options)));
                if (values.some((value) => value === null)) return null;
                await AsyncStorage.removeItem(original);
                return values.join("");
            }
            const legacy = await AsyncStorage.getItem(original);
            if (legacy !== null) {
                await save(key, legacy);
                await AsyncStorage.removeItem(original);
            }
            return legacy;
        });
    },
    setItem(original: string, value: string) {
        const key = storageKey(original);
        return serialized(key, async () => {
            await save(key, value);
            await AsyncStorage.removeItem(original);
        });
    },
    removeItem(original: string) {
        const key = storageKey(original);
        return serialized(key, async () => {
            const previous = await manifest(key);
            await AsyncStorage.removeItem(original);
            await SecureStore.deleteItemAsync(key, options);
            await removeChunks(key, previous);
        });
    },
};
