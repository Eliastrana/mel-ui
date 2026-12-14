export default {
  getItem: async (k: string) => localStorage.getItem(k),
  setItem: async (k: string, v: string) => localStorage.setItem(k, v),
  removeItem: async (k: string) => localStorage.removeItem(k),
  multiGet: async (keys: string[]) => keys.map((k) => [k, localStorage.getItem(k)]),
  multiSet: async (pairs: [string, string][]) => pairs.forEach(([k, v]) => localStorage.setItem(k, v)),
  multiRemove: async (keys: string[]) => keys.forEach((k) => localStorage.removeItem(k)),
  getAllKeys: async () => Object.keys(localStorage),
};
