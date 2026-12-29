import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import type { MemberOverride, RbacUser } from '../types/report';
import { firestoreDb } from './diemDanhFirebase';

export type ReportWorkspaceSubcollection =
  | 'events'
  | 'tasks'
  | 'meetingMinutes'
  | 'ageGroupServants'
  | 'budgets'
  | 'goals'
  | 'manualMembers'
  | 'careRecords';

export const REPORT_WORKSPACE_COLLECTIONS: ReportWorkspaceSubcollection[] = [
  'events',
  'tasks',
  'meetingMinutes',
  'ageGroupServants',
  'budgets',
  'goals',
  'manualMembers',
  'careRecords',
];

function stripUndefined<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value
      .filter((v) => v !== undefined)
      .map((v) => stripUndefined(v)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    });
    return out as T;
  }
  return value;
}

function getWorkspaceCollectionRef(subcol: ReportWorkspaceSubcollection) {
  return collection(firestoreDb, 'youthReport', 'workspace', subcol);
}

function getWorkspaceDocRef(subcol: ReportWorkspaceSubcollection, id: string) {
  return doc(firestoreDb, 'youthReport', 'workspace', subcol, id);
}

export function subscribeReportWorkspaceCollection<T extends { id: string }>(
  subcol: ReportWorkspaceSubcollection,
  onData: (items: T[], isEmpty: boolean) => void,
  onError?: (err: unknown) => void,
): () => void {
  return onSnapshot(
    getWorkspaceCollectionRef(subcol),
    (snap) => {
      const items = snap.docs.map((d) => ({
        ...(d.data() as T),
        id: d.id,
      }));
      onData(items, snap.empty);
    },
    (err) => {
      if (onError) onError(err);
    },
  );
}

export async function syncCollectionDiffToCloud<T extends { id: string }>(
  subcol: ReportWorkspaceSubcollection,
  prevItems: T[],
  nextItems: T[],
): Promise<void> {
  const prevMap = new Map(prevItems.map((item) => [item.id, item]));
  const nextIds = new Set(nextItems.map((item) => item.id));

  const ops: Array<Promise<void>> = [];

  nextItems.forEach((item) => {
    if (!item.id) return;
    const prev = prevMap.get(item.id);
    if (!prev || JSON.stringify(prev) !== JSON.stringify(item)) {
      const clean = stripUndefined(item);
      ops.push(setDoc(getWorkspaceDocRef(subcol, item.id), clean, { merge: true }));
    }
  });

  prevItems.forEach((item) => {
    if (item.id && !nextIds.has(item.id)) {
      ops.push(deleteDoc(getWorkspaceDocRef(subcol, item.id)));
    }
  });

  if (ops.length > 0) {
    await Promise.all(ops);
  }
}

export async function pushCollectionBatchToCloud<T extends { id: string }>(
  subcol: ReportWorkspaceSubcollection,
  items: T[],
): Promise<void> {
  const valid = items.filter((i) => Boolean(i.id));
  if (valid.length === 0) return;

  // Firestore writeBatch supports up to 500 ops per batch
  const CHUNK_SIZE = 400;
  for (let i = 0; i < valid.length; i += CHUNK_SIZE) {
    const chunk = valid.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(firestoreDb);
    chunk.forEach((item) => {
      batch.set(getWorkspaceDocRef(subcol, item.id), stripUndefined(item), {
        merge: true,
      });
    });
    await batch.commit();
  }
}

export function subscribeMemberOverridesFromCloud(
  onData: (overrides: Record<string, MemberOverride>, isEmpty: boolean) => void,
): () => void {
  return onSnapshot(doc(firestoreDb, 'youthReport', 'member_overrides'), (snap) => {
    if (!snap.exists()) {
      onData({}, true);
      return;
    }
    const raw = snap.data() as { overrides?: Record<string, MemberOverride> };
    onData(raw?.overrides && typeof raw.overrides === 'object' ? raw.overrides : {}, false);
  });
}

export async function saveMemberOverridesToCloud(
  overrides: Record<string, MemberOverride>,
): Promise<void> {
  await setDoc(
    doc(firestoreDb, 'youthReport', 'member_overrides'),
    stripUndefined({
      overrides,
      updatedAt: new Date().toISOString(),
    }),
    { merge: true },
  );
}

export function subscribeRbacUsersFromCloud(
  onData: (users: RbacUser[], isEmpty: boolean) => void,
): () => void {
  return onSnapshot(doc(firestoreDb, 'youthReport', 'rbac_users'), (snap) => {
    if (!snap.exists()) {
      onData([], true);
      return;
    }
    const raw = snap.data() as { users?: RbacUser[] };
    onData(Array.isArray(raw?.users) ? raw.users : [], false);
  });
}

export async function saveRbacUsersToCloud(users: RbacUser[]): Promise<void> {
  await setDoc(
    doc(firestoreDb, 'youthReport', 'rbac_users'),
    stripUndefined({
      users,
      updatedAt: new Date().toISOString(),
    }),
    { merge: true },
  );
}
