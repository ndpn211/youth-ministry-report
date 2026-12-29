import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import type { ReportData, ReportMetadata } from '../types/report';
import { firestoreDb } from './diemDanhFirebase';

export interface ReportSettingsCloudPayload {
  metadata?: ReportMetadata;
  calendarId?: string;
  careConfig?: ReportData['careConfig'];
  updatedAt?: string;
  updatedBy?: string;
}

const REPORT_SETTINGS_COLLECTION = 'youthReport';
const REPORT_SETTINGS_DOC_ID = 'report_settings';
const CALENDAR_ID_STORAGE_KEY = 'youth_report_google_calendar_id';

function getReportSettingsDocRef() {
  return doc(firestoreDb, REPORT_SETTINGS_COLLECTION, REPORT_SETTINGS_DOC_ID);
}

export function getCachedCalendarId(): string {
  const envId = (import.meta.env.VITE_GOOGLE_CALENDAR_ID as string | undefined)?.trim();
  try {
    const localId = window.localStorage.getItem(CALENDAR_ID_STORAGE_KEY)?.trim();
    return localId || envId || '';
  } catch {
    return envId || '';
  }
}

export function setCachedCalendarId(calendarId: string): void {
  const cleaned = calendarId.trim();
  try {
    if (cleaned) {
      window.localStorage.setItem(CALENDAR_ID_STORAGE_KEY, cleaned);
    } else {
      window.localStorage.removeItem(CALENDAR_ID_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function sanitizePayload(
  raw: Record<string, unknown> | undefined,
): ReportSettingsCloudPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const payload: ReportSettingsCloudPayload = {};
  if (raw.metadata && typeof raw.metadata === 'object') {
    payload.metadata = raw.metadata as ReportMetadata;
  }
  if (typeof raw.calendarId === 'string') {
    payload.calendarId = raw.calendarId;
  }
  if (raw.careConfig && typeof raw.careConfig === 'object') {
    payload.careConfig = raw.careConfig as ReportData['careConfig'];
  }
  if (typeof raw.updatedAt === 'string') {
    payload.updatedAt = raw.updatedAt;
  }
  if (typeof raw.updatedBy === 'string') {
    payload.updatedBy = raw.updatedBy;
  }
  return payload;
}

export async function fetchReportSettingsFromCloud(): Promise<ReportSettingsCloudPayload | null> {
  const snap = await getDoc(getReportSettingsDocRef());
  if (!snap.exists()) return null;
  return sanitizePayload(snap.data() as Record<string, unknown>);
}

export function subscribeReportSettingsFromCloud(
  onData: (payload: ReportSettingsCloudPayload | null) => void,
  onError?: (err: unknown) => void,
): () => void {
  return onSnapshot(
    getReportSettingsDocRef(),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(sanitizePayload(snap.data() as Record<string, unknown>));
    },
    (err) => {
      if (onError) onError(err);
    },
  );
}

export async function saveReportSettingsToCloud(
  partial: Partial<ReportSettingsCloudPayload>,
): Promise<void> {
  const body: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };
  if (partial.metadata !== undefined) body.metadata = partial.metadata;
  if (partial.calendarId !== undefined) body.calendarId = partial.calendarId;
  if (partial.careConfig !== undefined) body.careConfig = partial.careConfig;
  if (partial.updatedBy !== undefined) body.updatedBy = partial.updatedBy;

  await setDoc(getReportSettingsDocRef(), body, { merge: true });
}
