import { beforeEach, describe, expect, it } from 'vitest';

const mem = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(),
  key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; },
} as Storage;

const { buildBackup, parseBackup, restoreBackup } = await import('../src/lib/backup');
const { listRows } = await import('../src/lib/db');

describe('backup and restore', () => {
  beforeEach(() => mem.clear());

  it('restores every table for another user (cloud account -> this phone)', async () => {
    const cloud = 'cloud-uuid';
    mem.set(`fittrack:${cloud}:profiles`, JSON.stringify([{ id: cloud, user_id: cloud, first_name: 'אליה', calorie_goal: 2210 }]));
    mem.set(`fittrack:${cloud}:workouts`, JSON.stringify([{ id: 'w1', user_id: cloud, date: '2026-11-30', name: 'Push', exercises: [] }, { id: 'w2', user_id: cloud, date: '2026-12-01', name: 'Pull', exercises: [] }]));
    mem.set(`fittrack:${cloud}:body_weights`, JSON.stringify([{ id: 'b1', user_id: cloud, date: '2026-12-01', weight: 84 }]));
    mem.set(`fittrack:${cloud}:meal_plans`, JSON.stringify([{ id: cloud, user_id: cloud, items: [{ slot: 'lunch', meal_id: 'l-tofu-bowl', portion: 1 }] }]));

    const file = parseBackup(JSON.stringify(await buildBackup(cloud)));
    expect(file.tables.workouts).toHaveLength(2);

    const phone = 'local-user';
    const restored = await restoreBackup(phone, file);
    expect(restored).toBe(5);
    const workouts = await listRows<{ id: string; user_id: string }>(phone, 'workouts');
    expect(workouts.map((w) => w.id)).toEqual(['w1', 'w2']);
    expect(workouts.every((w) => w.user_id === phone)).toBe(true);
    const [profile] = await listRows<{ id: string; first_name: string }>(phone, 'profiles');
    expect(profile).toMatchObject({ id: phone, first_name: 'אליה' });
    expect((await listRows(phone, 'meal_plans'))[0]).toMatchObject({ id: phone });
  });

  it('rejects files that are not a FitLogix backup', () => {
    expect(() => parseBackup('{"hello":1}')).toThrow();
    expect(() => parseBackup('not json')).toThrow();
  });
});
