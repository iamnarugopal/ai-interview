"use client";

import { openDB, IDBPDatabase } from "idb";

const DB_NAME = "ai-interview";
const STORE_NAME = "question-audio";

let dbPromise: Promise<IDBPDatabase> | null = null;

const isDev = process.env.NODE_ENV === "development";

async function getDb() {
  if (!isDev) {
    return null;
  }

  if (typeof window === "undefined") {
    return null;
  }

  if (!("indexedDB" in window)) {
    return null;
  }

  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }

  return dbPromise;
}

export async function getCachedAudio(
  questionUniqueId: string,
): Promise<Blob | null> {
  const db = await getDb();

  if (!db) {
    return null;
  }

  return (await db.get(STORE_NAME, questionUniqueId)) ?? null;
}

export async function saveCachedAudio(
  questionUniqueId: string,
  blob: Blob,
) {
  const db = await getDb();

  if (!db) {
    return;
  }

  await db.put(STORE_NAME, blob, questionUniqueId);
}

export async function removeCachedAudio(
  questionUniqueId: string,
) {
  const db = await getDb();

  if (!db) {
    return;
  }

  await db.delete(STORE_NAME, questionUniqueId);
}

export async function clearAudioCache() {
  const db = await getDb();

  if (!db) {
    return;
  }

  await db.clear(STORE_NAME);
}