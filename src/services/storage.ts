import { EMPTY_REPORT_DATA } from '../data/mockData';
import type { ReportData } from '../types/report';

const LEGACY_STORAGE_KEY = 'church_youth_ministry_report_v1';
const STORAGE_KEY = 'church_youth_ministry_report_v2_live';

export interface ReportStorageAdapter {
  load(): Promise<ReportData>;
  save(data: ReportData): Promise<void>;
  reset(): Promise<ReportData>;
}

function purgeLegacyMockCache(): void {
  try {
    if (window.localStorage.getItem(LEGACY_STORAGE_KEY)) {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function normalizeReportData(parsed: Partial<ReportData>): ReportData {
  const rawMembers = Array.isArray(parsed.members) ? parsed.members : [];
  const members = rawMembers.map((m) => ({
    ...m,
    fullName: m.fullName || '(Chưa rõ tên)',
    phone: m.phone || '',
    schoolOrJob: m.schoolOrJob || '',
    group: m.group || 'Chưa phân tổ',
    role: m.role || 'Thành viên',
    status: m.status || 'Đang sinh hoạt',
    category: m.category || 'Thanh niên',
  }));
  const rawEvents = Array.isArray(parsed.events) ? parsed.events : [];
  const events = rawEvents.map((e) => ({
    ...e,
    frequency: e.frequency || 'Quý',
  }));
  return {
    metadata: { ...EMPTY_REPORT_DATA.metadata, ...parsed.metadata },
    members,
    ageGroupServants: Array.isArray(parsed.ageGroupServants) ? parsed.ageGroupServants : [],
    attendanceRecords: Array.isArray(parsed.attendanceRecords) ? parsed.attendanceRecords : [],
    metrics: Array.isArray(parsed.metrics) ? parsed.metrics : [],
    events,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
    goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    careConfig: { ...EMPTY_REPORT_DATA.careConfig, ...parsed.careConfig },
    careRecords: Array.isArray(parsed.careRecords) ? parsed.careRecords : [],
    meetingMinutes: Array.isArray(parsed.meetingMinutes) ? parsed.meetingMinutes : [],
  };
}

class LocalStorageReportAdapter implements ReportStorageAdapter {
  async load(): Promise<ReportData> {
    purgeLegacyMockCache();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return EMPTY_REPORT_DATA;
      return normalizeReportData(JSON.parse(raw) as Partial<ReportData>);
    } catch {
      return EMPTY_REPORT_DATA;
    }
  }

  async save(data: ReportData): Promise<void> {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors gracefully
    }
  }

  async reset(): Promise<ReportData> {
    purgeLegacyMockCache();
    await this.save(EMPTY_REPORT_DATA);
    return EMPTY_REPORT_DATA;
  }
}

export const reportStorage: ReportStorageAdapter = new LocalStorageReportAdapter();

export function loadReportDataSync(): ReportData {
  purgeLegacyMockCache();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_REPORT_DATA;
    return normalizeReportData(JSON.parse(raw) as Partial<ReportData>);
  } catch {
    return EMPTY_REPORT_DATA;
  }
}
