import { DEFAULT_REPORT_DATA } from '../data/mockData';
import type { ReportData } from '../types/report';

const STORAGE_KEY = 'church_youth_ministry_report_v1';

/**
 * Clean storage abstraction layer.
 * Default implementation uses browser localStorage for instant offline-first usage.
 * Can be swapped with a Firebase Firestore adapter implementing the same interface.
 */
export interface ReportStorageAdapter {
  load(): Promise<ReportData>;
  save(data: ReportData): Promise<void>;
  reset(): Promise<ReportData>;
}

class LocalStorageReportAdapter implements ReportStorageAdapter {
  async load(): Promise<ReportData> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        await this.save(DEFAULT_REPORT_DATA);
        return DEFAULT_REPORT_DATA;
      }
      const parsed = JSON.parse(raw) as Partial<ReportData>;
      const rawMembers = Array.isArray(parsed.members) ? parsed.members : DEFAULT_REPORT_DATA.members;
      const members = rawMembers.map((m) => ({
        ...m,
        category: m.category || 'Thanh niên',
      }));
      const rawEvents = Array.isArray(parsed.events) ? parsed.events : DEFAULT_REPORT_DATA.events;
      const events = rawEvents.map((e) => ({
        ...e,
        frequency: e.frequency || 'Quý',
      }));
      return {
        metadata: { ...DEFAULT_REPORT_DATA.metadata, ...parsed.metadata },
        members,
        metrics: Array.isArray(parsed.metrics) ? parsed.metrics : DEFAULT_REPORT_DATA.metrics,
        events,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : DEFAULT_REPORT_DATA.tasks,
        budgets: Array.isArray(parsed.budgets) ? parsed.budgets : DEFAULT_REPORT_DATA.budgets,
        goals: Array.isArray(parsed.goals) ? parsed.goals : DEFAULT_REPORT_DATA.goals,
        careConfig: { ...DEFAULT_REPORT_DATA.careConfig, ...parsed.careConfig },
        careRecords: Array.isArray(parsed.careRecords)
          ? parsed.careRecords
          : DEFAULT_REPORT_DATA.careRecords,
      };
    } catch {
      return DEFAULT_REPORT_DATA;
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
    await this.save(DEFAULT_REPORT_DATA);
    return DEFAULT_REPORT_DATA;
  }
}

export const reportStorage: ReportStorageAdapter = new LocalStorageReportAdapter();

export function loadReportDataSync(): ReportData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_REPORT_DATA;
    const parsed = JSON.parse(raw) as Partial<ReportData>;
    const rawMembers = Array.isArray(parsed.members) ? parsed.members : DEFAULT_REPORT_DATA.members;
    const members = rawMembers.map((m) => ({
      ...m,
      category: m.category || 'Thanh niên',
    }));
    const rawEvents = Array.isArray(parsed.events) ? parsed.events : DEFAULT_REPORT_DATA.events;
    const events = rawEvents.map((e) => ({
      ...e,
      frequency: e.frequency || 'Quý',
    }));
    return {
      metadata: { ...DEFAULT_REPORT_DATA.metadata, ...parsed.metadata },
      members,
      metrics: Array.isArray(parsed.metrics) ? parsed.metrics : DEFAULT_REPORT_DATA.metrics,
      events,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : DEFAULT_REPORT_DATA.tasks,
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : DEFAULT_REPORT_DATA.budgets,
      goals: Array.isArray(parsed.goals) ? parsed.goals : DEFAULT_REPORT_DATA.goals,
      careConfig: { ...DEFAULT_REPORT_DATA.careConfig, ...parsed.careConfig },
      careRecords: Array.isArray(parsed.careRecords)
        ? parsed.careRecords
        : DEFAULT_REPORT_DATA.careRecords,
    };
  } catch {
    return DEFAULT_REPORT_DATA;
  }
}
