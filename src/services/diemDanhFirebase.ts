import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  getDocs,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import type {
  AttendanceMetric,
  CareStatus,
  Member,
  MemberCategory,
  MemberStatus,
  MinistryEvent,
  QuarterCode,
  StudentCareRecord,
} from '../types/report';

// Firebase config from ndpn211/Diem-danh-test (firebase-applet-config.json)
const DIEM_DANH_FIREBASE_CONFIG = {
  projectId: 'igneous-resolver-f3zd3',
  appId: '1:918949891954:web:4efcc2fd711a0d1917d7eb',
  apiKey: 'AIzaSyCLPvvLFNVhJ4W4Dhz-kO1zT8EZzH2VpI0',
  authDomain: 'igneous-resolver-f3zd3.firebaseapp.com',
  firestoreDatabaseId: 'ai-studio-1cd2fa61-2c1d-4668-9575-44e553d8b13b',
  storageBucket: 'igneous-resolver-f3zd3.firebasestorage.app',
  messagingSenderId: '918949891954',
};

export type DiemDanhWorkspaceId = 'tan-phu' | 'pn-2' | 'pn-3';
export type DiemDanhWorkspaceFilter = 'all' | DiemDanhWorkspaceId;

export const ALL_WORKSPACE_IDS: DiemDanhWorkspaceId[] = ['tan-phu', 'pn-2', 'pn-3'];

export const WORKSPACE_LABELS: Record<DiemDanhWorkspaceId, string> = {
  'tan-phu': 'PN Tân Phú',
  'pn-2': 'PN 2',
  'pn-3': 'PN 3',
};

export const DIEM_DANH_WORKSPACES: Array<{ id: DiemDanhWorkspaceFilter; label: string }> = [
  { id: 'all', label: 'Tất cả 3 Phòng Nhóm' },
  { id: 'tan-phu', label: 'Phòng Nhóm Tân Phú' },
  { id: 'pn-2', label: 'Phòng Nhóm 2' },
  { id: 'pn-3', label: 'Phòng Nhóm 3' },
];

const app =
  getApps().length > 0 ? getApp() : initializeApp(DIEM_DANH_FIREBASE_CONFIG);

export const firebaseAuth = getAuth(app);
export const firestoreDb: Firestore = getFirestore(
  app,
  DIEM_DANH_FIREBASE_CONFIG.firestoreDatabaseId,
);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isEmbeddedInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Zalo|FBAN|FBAV|Instagram|Line\/|MicroMessenger|wv\)/i.test(ua);
}

export async function consumeFirebaseRedirectResult(): Promise<{
  user: User | null;
  error?: unknown;
}> {
  try {
    const res = await getRedirectResult(firebaseAuth);
    return { user: res?.user ?? null };
  } catch (error) {
    return { user: null, error };
  }
}

export async function signInFirebaseGoogle(): Promise<User | null> {
  try {
    const cred = await signInWithPopup(firebaseAuth, googleProvider);
    return cred.user;
  } catch (err) {
    const code = (err as { code?: string } | null)?.code ?? '';
    const isMobileUa =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      (isMobileUa && (code === 'auth/internal-error' || code === 'auth/cancelled-popup-request'))
    ) {
      await signInWithRedirect(firebaseAuth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signInFirebaseAnonymous(): Promise<User> {
  const cred = await signInAnonymously(firebaseAuth);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(firebaseAuth);
}

export function subscribeFirebaseAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(firebaseAuth, cb);
}

interface RawDiemDanhMember {
  id: string;
  fullName?: string;
  group?: string;
  category?: string;
  baptismDate?: string;
  phone?: string;
  note?: string;
  membershipStatus?: 'active' | 'new_transfer' | 'left';
  isActive?: boolean;
  inStudentDorm?: boolean;
  isStarUnlisted?: boolean;
  memberKind?: 'official' | 'secondary';
  excludeFromChurchReport?: boolean;
  birthYear?: number;
  tuoi?: number;
  createdAt?: unknown;
}

interface RawAttendanceWeekDoc {
  id: string;
  weekKey?: string;
  year?: number;
  month?: number;
  records?: Record<string, number>;
}

interface RawFollowUpDoc {
  id: string;
  memberId?: string;
  memberName?: string;
  assignee?: string;
  method?: string;
  note?: string;
  status?: 'pending' | 'done';
  updatedAt?: unknown;
}

interface RawActivityDoc {
  id: string;
  title?: string;
  date?: unknown;
  location?: string;
  description?: string;
}

function toIsoDateString(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') {
    return val.trim().slice(0, 10);
  }
  if (typeof val === 'object') {
    const obj = val as { toDate?: () => Date; seconds?: number };
    if (typeof obj.toDate === 'function') {
      try {
        const d = obj.toDate();
        if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
      } catch {
        return '';
      }
    }
    if (typeof obj.seconds === 'number' && Number.isFinite(obj.seconds)) {
      const d = new Date(obj.seconds * 1000);
      if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    }
  }
  if (val instanceof Date) {
    return !Number.isNaN(val.getTime()) ? val.toISOString().slice(0, 10) : '';
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    const d = new Date(val);
    return !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : '';
  }
  return '';
}

function isAuxiliaryMember(m: RawDiemDanhMember): boolean {
  if (m.memberKind === 'secondary' || m.excludeFromChurchReport === true) return true;
  if (m.isStarUnlisted === true) return true;
  if (m.category === 'Thành viên phụ') return true;
  return false;
}

function extractBirthYear(m: RawDiemDanhMember): number | undefined {
  if (typeof m.birthYear === 'number' && m.birthYear > 1900) return m.birthYear;
  const note = m.note || '';
  const match = note.match(/(?:NS|năm sinh)\s*[:：]?\s*(\d{4})/i);
  if (match) {
    const yr = Number(match[1]);
    if (yr > 1900 && yr <= new Date().getFullYear()) return yr;
  }
  return undefined;
}

function isYouthTNSVUnder35(m: RawDiemDanhMember): boolean {
  if (isAuxiliaryMember(m)) return false;
  const cat = (m.category || '').trim();
  if (cat === 'Gia đình trẻ' || cat === 'Trung lão') return false;

  const currentYear = new Date().getFullYear();
  if (typeof m.tuoi === 'number' && Number.isFinite(m.tuoi)) {
    return m.tuoi <= 35;
  }
  const by = extractBirthYear(m);
  if (by) {
    return currentYear - by <= 35;
  }
  return true;
}

function mapMemberCategory(m: RawDiemDanhMember): MemberCategory {
  if (m.inStudentDorm === true) return 'Nhà sinh viên';
  const cat = (m.category || '').trim();
  const noteLower = (m.note || '').toLowerCase();
  if (
    noteLower.includes('phụng sự') ||
    noteLower.includes('tổ trưởng') ||
    noteLower.includes('trưởng ban')
  ) {
    return 'Anh chị em phụng sự';
  }
  if (/^SV[1-6]$/i.test(cat)) return 'Sinh viên';
  if (cat === 'TN đi làm' || cat === 'Gia đình trẻ' || cat === 'Trung lão') {
    return 'Thanh niên';
  }
  return 'Sinh viên';
}

function mapMemberStatus(m: RawDiemDanhMember): MemberStatus {
  if (m.isActive === false || m.membershipStatus === 'left') return 'Tạm vắng';
  if (m.membershipStatus === 'new_transfer' || m.category === 'Mới') return 'Mới';
  return 'Đang sinh hoạt';
}

const QUARTER_BY_MONTH: QuarterCode[] = [
  'Q1', 'Q1', 'Q1',
  'Q2', 'Q2', 'Q2',
  'Q3', 'Q3', 'Q3',
  'Q4', 'Q4', 'Q4',
];

export interface DiemDanhSyncPayload {
  members: Member[];
  metrics: AttendanceMetric[];
  careRecords: StudentCareRecord[];
  weekLabel: string;
  activities: MinistryEvent[];
  syncedWorkspaces: DiemDanhWorkspaceId[];
  syncedAt: string;
}

async function fetchSingleWorkspaceData(wsId: DiemDanhWorkspaceId) {
  const [membersSnap, attendanceSnap, followUpsSnap, activitiesSnap] = await Promise.all([
    getDocs(collection(firestoreDb, 'workspaces', wsId, 'members')),
    getDocs(collection(firestoreDb, 'workspaces', wsId, 'attendance')),
    getDocs(collection(firestoreDb, 'workspaces', wsId, 'followUps')).catch(() => null),
    getDocs(collection(firestoreDb, 'workspaces', wsId, 'activities')).catch(() => null),
  ]);

  return {
    wsId,
    rawMembers: membersSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<RawDiemDanhMember, 'id'>) }))
      .filter((m) => !isAuxiliaryMember(m)),
    rawWeeks: attendanceSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<RawAttendanceWeekDoc, 'id'>) }))
      .sort((a, b) => (a.weekKey || a.id).localeCompare(b.weekKey || b.id)),
    rawFollowUps: followUpsSnap
      ? followUpsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RawFollowUpDoc, 'id'>),
        }))
      : [],
    rawActivities: activitiesSnap
      ? activitiesSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RawActivityDoc, 'id'>),
        }))
      : [],
  };
}

function formatWeekDisplay(weekKey?: string): string {
  if (!weekKey) return '';
  const trimmed = weekKey.trim();
  const isoDateMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDateMatch) {
    const [, y, m, d] = isoDateMatch;
    return `${d}/${m}/${y}`;
  }
  const isoWeekMatch = trimmed.match(/^(\d{4})-W(\d{1,2})$/i);
  if (isoWeekMatch) {
    const year = Number(isoWeekMatch[1]);
    const week = Number(isoWeekMatch[2]);
    const jan4 = new Date(Date.UTC(year, 0, 4));
    const dayOfWeek = jan4.getUTCDay() || 7;
    const monday = new Date(jan4);
    monday.setUTCDate(jan4.getUTCDate() - dayOfWeek + 1 + (week - 1) * 7);
    const sunday = new Date(monday);
    sunday.setUTCDate(monday.getUTCDate() + 6);
    const fmt = (dt: Date) =>
      `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
    return `${fmt(monday)}–${fmt(sunday)}/${sunday.getUTCFullYear()}`;
  }
  return trimmed;
}

export async function syncFromDiemDanhFirestore(
  workspaceFilter: DiemDanhWorkspaceFilter = 'all',
): Promise<DiemDanhSyncPayload> {
  const targetWorkspaces: DiemDanhWorkspaceId[] =
    workspaceFilter === 'all' ? ALL_WORKSPACE_IDS : [workspaceFilter];

  const settled = await Promise.allSettled(
    targetWorkspaces.map((wsId) => fetchSingleWorkspaceData(wsId)),
  );

  const loadedWorkspaces = settled
    .filter(
      (r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof fetchSingleWorkspaceData>>> =>
        r.status === 'fulfilled',
    )
    .map((r) => r.value);

  if (loadedWorkspaces.length === 0) {
    const firstRejected = settled.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;
    throw firstRejected?.reason || new Error('PERMISSION_DENIED');
  }

  const isMulti = targetWorkspaces.length > 1;
  const allMembers: Member[] = [];
  const allCareRecords: StudentCareRecord[] = [];
  const allActivities: MinistryEvent[] = [];

  // Monthly accumulators summed across all loaded workspaces (TNSV <= 35 only), keyed by YYYY-MM
  const monthStats = new Map<
    string,
    {
      year: number;
      month: number;
      weekCount: number;
      totalRegistered: number;
      avgAttendance: number;
      newStudents: number;
      banChua: number;
      cauNguyen: number;
      tuGia: number;
      toNho: number;
      tienTri: number;
      phucAm: number;
      ncss: number;
    }
  >();

  let latestWeekLabel = '';

  loadedWorkspaces.forEach(({ wsId, rawMembers, rawWeeks, rawFollowUps, rawActivities }) => {
    const wsLabel = WORKSPACE_LABELS[wsId];

    // Precompute each member's latest attended week
    const memberLastWeekMap = new Map<string, string>();
    rawWeeks.forEach((wk) => {
      const wkLabel = formatWeekDisplay(wk.weekKey || wk.id);
      if (!wkLabel || !wk.records) return;
      Object.entries(wk.records).forEach(([memberId, mask]) => {
        if (mask && mask > 0) {
          memberLastWeekMap.set(memberId, wkLabel);
        }
      });
    });

    // 1. Map Members
    rawMembers.forEach((m) => {
      const uniqueId = `${wsId}_${m.id}`;
      const baseGroup = m.group || 'Chưa phân tổ';
      allMembers.push({
        id: uniqueId,
        fullName: m.fullName || '(Chưa rõ tên)',
        phone: m.phone || '',
        category: mapMemberCategory(m),
        group: isMulti ? `${wsLabel} • ${baseGroup}` : baseGroup,
        role: m.category || 'Thành viên',
        status: mapMemberStatus(m),
        schoolOrJob: m.inStudentDorm
          ? `${m.category || 'Sinh viên'} • Nhà Sinh Viên`
          : `${m.category || ''}${isMulti ? ` (${wsLabel})` : ''}`,
        joinDate: toIsoDateString(m.createdAt),
        birthYear: extractBirthYear(m),
        note: m.note || '',
        lastAttendanceWeek: memberLastWeekMap.get(m.id),
      });
    });

    // 2. Filter strictly TNSV <= 35 for Slide 2 analytics
    const youthMembers = rawMembers.filter(isYouthTNSVUnder35);
    const youthIdSet = new Set(youthMembers.map((m) => m.id));
    const activeYouthCount = youthMembers.filter(
      (m) => m.isActive !== false && m.membershipStatus !== 'left',
    ).length;
    const newYouthCount = youthMembers.filter(
      (m) => m.category === 'Mới' || m.membershipStatus === 'new_transfer',
    ).length;

    const byYearMonth = new Map<string, { year: number; month: number; weeks: RawAttendanceWeekDoc[] }>();
    rawWeeks.forEach((w) => {
      const m = w.month && w.month >= 1 && w.month <= 12 ? w.month : 1;
      let y = typeof w.year === 'number' && w.year >= 2000 ? w.year : 0;
      if (!y && w.weekKey) {
        const ym = w.weekKey.match(/^(\d{4})/);
        if (ym) y = Number(ym[1]);
      }
      if (!y) y = new Date().getFullYear();
      const ymKey = `${y}-${String(m).padStart(2, '0')}`;
      const existing = byYearMonth.get(ymKey) || { year: y, month: m, weeks: [] };
      existing.weeks.push(w);
      byYearMonth.set(ymKey, existing);
    });

    byYearMonth.forEach(({ year, month: monthNum, weeks }, ymKey) => {
      let sumAny = 0;
      let sumPrayer = 0;
      let sumGospel = 0;
      let sumHome = 0;
      let sumSmall = 0;
      let sumLords = 0;
      let sumProphesy = 0;
      let sumLifeStudy = 0;

      weeks.forEach((wk) => {
        const recs = wk.records || {};
        Object.entries(recs).forEach(([memberId, mask]) => {
          if (!youthIdSet.has(memberId) || !mask || mask <= 0) return;
          sumAny += 1;
          if (mask & 1) sumPrayer += 1;
          if (mask & 2) sumGospel += 1;
          if (mask & 4) sumHome += 1;
          if (mask & 8) sumSmall += 1;
          if (mask & 16) sumLords += 1;
          if (mask & 32) sumProphesy += 1;
          if (mask & 64) sumLifeStudy += 1;
        });
      });

      const wkCount = Math.max(1, weeks.length);
      const curr = monthStats.get(ymKey) || {
        year,
        month: monthNum,
        weekCount: 0,
        totalRegistered: 0,
        avgAttendance: 0,
        newStudents: 0,
        banChua: 0,
        cauNguyen: 0,
        tuGia: 0,
        toNho: 0,
        tienTri: 0,
        phucAm: 0,
        ncss: 0,
      };

      curr.weekCount = Math.max(curr.weekCount, weeks.length);
      curr.totalRegistered += activeYouthCount;
      curr.avgAttendance += Math.round(sumAny / wkCount);
      curr.newStudents += newYouthCount;
      curr.banChua += Math.round(sumLords / wkCount);
      curr.cauNguyen += Math.round(sumPrayer / wkCount);
      curr.tuGia += Math.round(sumHome / wkCount);
      curr.toNho += Math.round(sumSmall / wkCount);
      curr.tienTri += Math.round(sumProphesy / wkCount);
      curr.phucAm += Math.round(sumGospel / wkCount);
      curr.ncss += Math.round(sumLifeStudy / wkCount);
      monthStats.set(ymKey, curr);
    });

    // 3. Map Care Records from latest week
    const latestWeek = rawWeeks[rawWeeks.length - 1];
    if (latestWeek?.weekKey && (!latestWeekLabel || latestWeek.weekKey.localeCompare(latestWeekLabel) > 0)) {
      latestWeekLabel = latestWeek.weekKey;
    }
    const latestMaskMap = latestWeek?.records || {};
    const followUpByMember = new Map<string, RawFollowUpDoc>();
    rawFollowUps.forEach((f) => {
      if (f.memberId) followUpByMember.set(f.memberId, f);
    });

    const memberNameToId = new Map(
      rawMembers.map((m) => [(m.fullName || '').trim().toLowerCase(), `${wsId}_${m.id}`]),
    );

    youthMembers.forEach((m) => {
      const mask = latestMaskMap[m.id] || 0;
      const fu = followUpByMember.get(m.id);
      const assigneeId = fu?.assignee
        ? memberNameToId.get(fu.assignee.trim().toLowerCase())
        : undefined;
      const careStatus: CareStatus =
        fu?.status === 'done'
          ? 'Đã chăm sóc'
          : fu?.assignee
          ? 'Đang theo dõi'
          : 'Chưa được chăm sóc';

      allCareRecords.push({
        id: `care-${wsId}-${m.id}`,
        studentId: `${wsId}_${m.id}`,
        caretakerId: assigneeId,
        careStatus,
        lastCareDate: toIsoDateString(fu?.updatedAt) || undefined,
        practices: {
          cauNguyen: Boolean(mask & 1),
          phucAm: Boolean(mask & 2),
          tuGia: Boolean(mask & 4),
          toNho: Boolean(mask & 8),
          banChua: Boolean(mask & 16),
          noiTienTri: Boolean(mask & 32),
          nghienCuuSuSong: Boolean(mask & 64),
        },
        rewardClaimed: false,
        note: fu?.note || m.note || '',
      });
    });

    // 4. Map Activities
    rawActivities.forEach((a) => {
      allActivities.push({
        id: `${wsId}_${a.id}`,
        title: isMulti ? `[${wsLabel}] ${a.title || 'Hoạt động'}` : a.title || 'Hoạt động',
        frequency: 'Tháng',
        quarter: 'Quý IV',
        month: 12,
        dateRange: toIsoDateString(a.date),
        location: a.location || '',
        leadPerson: '',
        expectedParticipants: 0,
        status: 'Kế hoạch',
        description: a.description || '',
        objectives: [],
      });
    });
  });

  const sortedKeys = Array.from(monthStats.keys()).sort((a, b) => a.localeCompare(b));
  const metrics: AttendanceMetric[] = sortedKeys.map((ymKey) => {
    const s = monthStats.get(ymKey)!;
    const retentionRate =
      s.totalRegistered > 0
        ? Math.min(100, Math.round((s.avgAttendance / s.totalRegistered) * 100))
        : 0;
    return {
      id: `fs-${s.year}-m-${s.month}`,
      period: `T${s.month}`,
      year: s.year,
      month: s.month,
      weekCount: s.weekCount,
      quarter: QUARTER_BY_MONTH[s.month - 1] || 'Q1',
      totalRegistered: s.totalRegistered,
      avgAttendance: s.avgAttendance,
      newStudents: s.newStudents,
      retentionRate,
      extraMetrics: {
        'Bàn-Chúa': s.banChua,
        'Cầu nguyện': s.cauNguyen,
        'Tư gia': s.tuGia,
        'Tổ nhỏ': s.toNho,
        'Tiên tri': s.tienTri,
        'Phúc âm': s.phucAm,
        'Đọc NCSS': s.ncss,
      },
    };
  });

  return {
    members: allMembers,
    metrics,
    careRecords: allCareRecords,
    weekLabel: formatWeekDisplay(latestWeekLabel) || 'Tuần hiện tại',
    activities: allActivities,
    syncedWorkspaces: loadedWorkspaces.map((w) => w.wsId),
    syncedAt: new Date().toLocaleTimeString('vi-VN'),
  };
}
