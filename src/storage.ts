import type { Design } from "./model";
let connection: Promise<IDBDatabase> | undefined;
function database() {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("canvaslab", 1);
      req.onupgradeneeded = () => {
        for (const name of ["works", "assets"])
          req.result.createObjectStore(name, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        connection = undefined;
        reject(req.error);
      };
    });
  return connection;
}
async function access<T>(
  store: string,
  mode: IDBTransactionMode,
  operation: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = operation(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = tx.onerror = () =>
      reject(tx.error ?? new Error("浏览器存储不可用"));
  });
}
export type Work = { id: string; doc: Design; thumb: Blob };
export async function saveWork(doc: Design, thumb: Blob) {
  await access("works", "readwrite", (s) => s.put({ id: doc.id, doc, thumb }));
}
export const listWorks = () =>
  access<Work[]>("works", "readonly", (s) => s.getAll());
export const removeWork = (id: string) =>
  access("works", "readwrite", (s) => s.delete(id));
export async function saveAsset(blob: Blob) {
  const id = crypto.randomUUID();
  await access("assets", "readwrite", (s) => s.put({ id, blob }));
  return id;
}
const urls = new Map<string, string>();
export async function assetUrl(id: string) {
  const known = urls.get(id);
  if (known) return known;
  const record = await access<{ blob: Blob } | undefined>(
    "assets",
    "readonly",
    (s) => s.get(id),
  );
  if (!record) throw Error("找不到作品引用的图片");
  const url = URL.createObjectURL(record.blob);
  urls.set(id, url);
  return url;
}
export async function normalizeImage(file: Blob) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error("请使用 12 MB 以内的 PNG、JPEG 或 WebP 图片");
  const img = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * ratio));
    c.height = Math.max(1, Math.round(img.height * ratio));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await asBlob(c);
  } finally {
    img.close();
  }
}
export function asBlob(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(Error("图片编码失败"))),
      "image/png",
    ),
  );
}
