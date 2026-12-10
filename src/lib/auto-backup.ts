import { buildBackupPayload, type FinanceData } from "./finance";
import { downloadFile } from "./sounds";

interface DirectoryPickerHandle {
  name: string;
  queryPermission?: (desc: { mode?: "read" | "readwrite" }) => Promise<PermissionState>;
  requestPermission?: (desc: { mode?: "read" | "readwrite" }) => Promise<PermissionState>;
  getFileHandle: (
    name: string,
    options?: { create?: boolean },
  ) => Promise<{
    createWritable: () => Promise<{
      write: (data: string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

const DB_NAME = "ledgerly:auto-backup";
const STORE_NAME = "handles";
const HANDLE_KEY = "backup-folder";

export function supportsFolderPicker(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof (window as unknown as Record<string, unknown>)["showDirectoryPicker"] === "function"
  );
}

function openHandleDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveBackupFolderHandle(handle: DirectoryPickerHandle): Promise<void> {
  const db = await openHandleDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(handle, HANDLE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadBackupFolderHandle(): Promise<DirectoryPickerHandle | null> {
  const db = await openHandleDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(HANDLE_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as DirectoryPickerHandle | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function clearBackupFolderHandle(): Promise<void> {
  const db = await openHandleDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(HANDLE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function pickBackupFolder(): Promise<{ name: string } | null> {
  if (!supportsFolderPicker()) return null;
  const picker = (
    window as unknown as {
      showDirectoryPicker: (opts?: {
        mode?: "read" | "readwrite";
      }) => Promise<DirectoryPickerHandle>;
    }
  ).showDirectoryPicker;
  const handle = await picker({ mode: "readwrite" });
  await saveBackupFolderHandle(handle);
  return { name: handle.name };
}

export async function runAutoBackup(
  data: FinanceData,
  now = new Date(),
): Promise<{ method: "folder"; folderName: string } | { method: "download" }> {
  const stamp = now.toISOString().slice(0, 10);
  const filename = `ledgerly-backup-${stamp}.json`;
  const payload = buildBackupPayload(data, now);

  if (data.settings.autoBackup?.folderName) {
    const handle = await loadBackupFolderHandle();
    if (handle) {
      try {
        const perm = handle.queryPermission
          ? await handle.queryPermission({ mode: "readwrite" })
          : "granted";
        if (perm === "granted") {
          const fileHandle = await handle.getFileHandle(filename, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(payload);
          await writable.close();
          return { method: "folder", folderName: handle.name };
        }
      } catch {
        // Fall back to browser download if folder write fails or permission expired.
      }
    }
  }

  downloadFile(filename, payload, "application/json");
  return { method: "download" };
}
