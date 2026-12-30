import { PlannerData, Transaction, BudgetCategory } from '../types/planner';
import { createEmptyPlannerData } from './defaults';

const STORAGE_KEY = 'ruths_30_for_30_v1';
const DB_NAME = 'ruths_30_for_30_photos';
const DB_STORE = 'vision_photos';

export function loadPlannerData(): PlannerData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyPlannerData();
    const parsed = JSON.parse(raw) as Partial<PlannerData>;
    const empty = createEmptyPlannerData();
    return {
      ...empty,
      ...parsed,
      settings: {
        ...empty.settings,
        ...(parsed.settings || {}),
      },
      sections: Array.isArray(parsed.sections) && parsed.sections.length > 0 ? parsed.sections : empty.sections,
      budgetCategories: Array.isArray(parsed.budgetCategories) ? parsed.budgetCategories : empty.budgetCategories,
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
      journals: Array.isArray(parsed.journals) ? parsed.journals : [],
      items: Array.isArray(parsed.items) ? parsed.items : [],
      wellnessLogs: parsed.wellnessLogs && typeof parsed.wellnessLogs === 'object' ? parsed.wellnessLogs : {},
      countdowns: Array.isArray(parsed.countdowns) ? parsed.countdowns : empty.countdowns,
      visionItems: Array.isArray(parsed.visionItems) ? parsed.visionItems : [],
      gratitudeNotes: Array.isArray(parsed.gratitudeNotes) ? parsed.gratitudeNotes : [],
    };
  } catch {
    return createEmptyPlannerData();
  }
}

export function savePlannerData(data: PlannerData): boolean {
  try {
    const payload = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVisionPhoto(id: string, dataUrl: string): Promise<void> {
  const db = await openPhotoDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put(dataUrl, id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getVisionPhoto(id: string): Promise<string | undefined> {
  try {
    const db = await openPhotoDb();
    return new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get(id);
      req.onsuccess = () => {
        db.close();
        resolve(req.result as string | undefined);
      };
      req.onerror = () => {
        db.close();
        resolve(undefined);
      };
    });
  } catch {
    return undefined;
  }
}

export async function deleteVisionPhoto(id: string): Promise<void> {
  try {
    const db = await openPhotoDb();
    return new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // ignore
  }
}

export async function getAllVisionPhotos(): Promise<Record<string, string>> {
  try {
    const db = await openPhotoDb();
    return new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const store = tx.objectStore(DB_STORE);
      const out: Record<string, string> = {};
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          out[String(cursor.key)] = String(cursor.value);
          cursor.continue();
        } else {
          db.close();
          resolve(out);
        }
      };
      req.onerror = () => {
        db.close();
        resolve({});
      };
    });
  } catch {
    return {};
  }
}

export async function clearAllVisionPhotos(): Promise<void> {
  try {
    const db = await openPhotoDb();
    return new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // ignore
  }
}

export function compressImageFile(file: File, maxDimension = 1200, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not load image'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function exportFullBackupJson(data: PlannerData): Promise<void> {
  const photos = await getAllVisionPhotos();
  const backup = {
    app: 'Ruths30for30',
    exportedAt: new Date().toISOString(),
    data,
    photos,
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `ruths-30-for-30-backup-${dateStamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importFullBackupJson(file: File): Promise<PlannerData> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const data = (parsed.data || parsed) as Partial<PlannerData>;
  if (!data || !Array.isArray(data.sections)) {
    throw new Error('This file does not look like a Ruth’s 30 for 30 backup.');
  }

  if (parsed.photos && typeof parsed.photos === 'object') {
    const entries = Object.entries(parsed.photos as Record<string, string>);
    for (const [id, dataUrl] of entries) {
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        await saveVisionPhoto(id, dataUrl);
      }
    }
  }

  const empty = createEmptyPlannerData();
  return {
    ...empty,
    ...data,
    settings: { ...empty.settings, ...(data.settings || {}) },
    updatedAt: new Date().toISOString(),
  };
}

export function exportTransactionsCsv(
  transactions: Transaction[],
  categories: BudgetCategory[]
): void {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const header = ['Date', 'Type', 'Category', 'Amount (MWK)', 'Note'];
  const rows = transactions
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => [
      t.date,
      t.type,
      catMap.get(t.categoryId) || 'Uncategorized',
      String(t.amount),
      `"${(t.note || '').replace(/"/g, '""')}"`,
    ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ruths-mwk-finances-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
