"use client";

// Viewing photos are kept on the buyer's own device (IndexedDB), never on a
// server. Photos are only sent out when the buyer asks for an AI review.

import { fitWithin, MAX_EDGE, THUMB_EDGE, type PhotoMeta } from "./viewing";

const DB = "keystone-photos";
const STORE = "photos";

export interface StoredPhoto extends PhotoMeta {
  image: Blob;
  thumb: Blob;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("This browser can't store photos."));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(STORE, { keyPath: "id" });
      store.createIndex("homeId", "homeId");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Couldn't open photo storage."));
  });
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => { db.close(); resolve(req.result); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error ?? new Error("Photo storage failed.")); };
      }),
  );
}

export const listPhotos = (homeId: string) =>
  run<StoredPhoto[]>("readonly", (s) => s.index("homeId").getAll(homeId)).then((p) => p.sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
export const putPhoto = (p: StoredPhoto) => run("readwrite", (s) => s.put(p));
export const deletePhoto = (id: string) => run("readwrite", (s) => s.delete(id));
export async function deleteAlbum(homeId: string) {
  for (const p of await listPhotos(homeId)) await deletePhoto(p.id);
}
export async function countPhotos(homeId: string): Promise<number> {
  return run<number>("readonly", (s) => s.index("homeId").count(homeId)).catch(() => 0);
}

async function draw(source: ImageBitmap, max: number, quality: number): Promise<{ blob: Blob; width: number; height: number }> {
  const { width, height } = fitWithin(source.width, source.height, max);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(source, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
  if (!blob) throw new Error("Couldn't process that photo.");
  return { blob, width, height };
}

/** Shrinks a photo and re-encodes it as JPEG. Re-drawing it drops all metadata,
 * including the GPS location phones add. Also makes a small thumbnail. */
export async function preparePhoto(file: File): Promise<{ image: Blob; thumb: Blob; width: number; height: number }> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} isn't a photo.`);
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const main = await draw(bitmap, MAX_EDGE, 0.82);
    const thumb = await draw(bitmap, THUMB_EDGE, 0.75);
    return { image: main.blob, thumb: thumb.blob, width: main.width, height: main.height };
  } finally {
    bitmap.close();
  }
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
