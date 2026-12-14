import { photo } from "../art";

export const getStorage = () => ({});
export const ref = (_: unknown, path = "") => ({ path, fullPath: path });
export const uploadBytes = async (r: unknown) => ({ ref: r });
export const getDownloadURL = async () => photo(2);
export const deleteObject = async () => {};
