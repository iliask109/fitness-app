import { listRows, saveRow } from './db';
import { clearTables } from './tableStore';
import { supabase } from './supabase';
import type { BaseRow, TableName } from './types';
import { todayISO } from './utils';

/**
 * Backup of all of one user's data to a file, and restore from it. Works with Supabase and on the device
 * (personal local mode), so data can move from the cloud to a phone and back.
 */
const TABLES: TableName[] = ['profiles', 'workouts', 'programs', 'meals', 'body_weights', 'meal_plans'];
/** Tables with one row per user, whose id is the user's id. */
const ONE_PER_USER: TableName[] = ['profiles', 'meal_plans'];
const LAST_KEY = 'fitlogix:last-backup';

export interface BackupFile {
  app: 'fitlogix';
  version: 1;
  exported_at: string;
  tables: Partial<Record<TableName, BaseRow[]>>;
}

export async function buildBackup(uid: string): Promise<BackupFile> {
  const tables: BackupFile['tables'] = {};
  for (const t of TABLES) {
    // A table the database doesn't have (an update not run) is simply left out.
    tables[t] = await listRows<BaseRow>(uid, t).catch(() => []);
  }
  return { app: 'fitlogix', version: 1, exported_at: new Date().toISOString(), tables };
}

/** Saves the backup as a file on the device ("fitlogix-backup-2026-12-02.json"). */
export async function downloadBackup(uid: string) {
  const data = await buildBackup(uid);
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fitlogix-backup-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  try { localStorage.setItem(LAST_KEY, todayISO()); } catch { /* ignore */ }
  const count = Object.values(data.tables).reduce((n, rows) => n + (rows?.length ?? 0), 0);
  return { count, workouts: data.tables.workouts?.length ?? 0 };
}

export const lastBackupDate = () => { try { return localStorage.getItem(LAST_KEY); } catch { return null; } };

export function parseBackup(text: string): BackupFile {
  const data = JSON.parse(text) as BackupFile;
  if (data?.app !== 'fitlogix' || typeof data.tables !== 'object') throw new Error('not a FitLogix backup');
  return data;
}

/**
 * Puts the backup's rows into this user's account. On the device the tables are replaced; in the cloud the
 * rows are added or updated. Rows are moved to the current user (a cloud backup restored on a phone).
 */
export async function restoreBackup(uid: string, data: BackupFile) {
  let count = 0;
  for (const t of TABLES) {
    const rows = (data.tables[t] ?? []).map((r) => ({ ...r, user_id: uid, ...(ONE_PER_USER.includes(t) ? { id: uid } : {}) }));
    const list = ONE_PER_USER.includes(t) ? rows.slice(0, 1) : rows;
    if (!supabase) {
      localStorage.setItem(`fittrack:${uid}:${t}`, JSON.stringify(list));
    } else {
      for (const r of list) await saveRow(uid, t, r);
    }
    count += list.length;
  }
  // Forget the copies in memory and on the device, so every screen reads the restored data.
  clearTables();
  return count;
}
