// Minimal IndexedDB wrapper. Reports and registry live ONLY on this device. The PII token vault is never stored here.
const DB = "siaga", VER = 1;
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => { r.result.createObjectStore("reports", { keyPath: "id" }); r.result.createObjectStore("registry", { keyPath: "id" }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => { const r = fn(db.transaction(store, mode).objectStore(store)); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
export const put = <T extends { id: string }>(store: "reports" | "registry", v: T) => tx(store, "readwrite", (s) => s.put(v));
export const all = <T>(store: "reports" | "registry") => tx<T[]>(store, "readonly", (s) => s.getAll());
export const clear = (store: "reports" | "registry") => tx(store, "readwrite", (s) => s.clear());
export const uid = () => crypto.randomUUID();
