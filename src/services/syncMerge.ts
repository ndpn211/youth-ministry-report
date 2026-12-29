import type {
  AttendanceMetric,
  AttendanceSessionRecord,
  Member,
  MemberOverride,
  ReportData,
  StudentCareRecord,
} from '../types/report';

export interface AttendanceSourceMember {
  id: string;
  fullName: string;
  age?: number;
  birthYear?: number;
  contact: string;
  group: string; // Phòng/Nhóm sinh hoạt (NOT Tổ/cellGroup)
  defaultCategory: Member['category'];
  defaultStatus: Member['status'];
}

export interface AttendanceSourcePayload {
  members: AttendanceSourceMember[];
  attendanceRecords: AttendanceSessionRecord[];
  metrics: AttendanceMetric[];
  careRecords: StudentCareRecord[];
  weekLabel: string;
}

export function normalizeCompositeKey(fullName: string, contact: string): string {
  const cleanName = (fullName || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const cleanContact = (contact || '').trim().replace(/\s+/g, '').toLowerCase();
  return `${cleanName}__${cleanContact}`;
}

/**
 * Non-Destructive Merge Sync:
 * 1. Never blindly overwrites report state (= sourceData).
 * 2. Adds new members with only the 4 allowed source fields (fullName, age/birthYear, contact, group).
 * 3. Updates existing members only for valid non-empty source fields, preserving all report-side fields.
 * 4. Never auto-deletes existing report members absent from the new sync batch.
 * 5. Upserts attendanceRecords by (memberId + sessionId) and metrics by period id.
 * 6. Keeps ageGroupServants, events, tasks, budgets, goals, and meetingMinutes 100% independent.
 */
export function syncFromAttendanceApp(
  sourceData: AttendanceSourcePayload,
  currentReportState: ReportData,
  memberOverrides: Record<string, MemberOverride> = {},
): ReportData {
  // 1. Non-destructive merge for Members
  const existingMembers = currentReportState.members || [];
  const mergedMembers: Member[] = existingMembers.map((m) => ({ ...m }));

  const idToIndex = new Map<string, number>();
  const compositeToIndex = new Map<string, number>();

  mergedMembers.forEach((m, idx) => {
    idToIndex.set(m.id, idx);
    const comp = normalizeCompositeKey(m.fullName, m.phone);
    if (comp !== '__') {
      compositeToIndex.set(comp, idx);
    }
  });

  sourceData.members.forEach((src) => {
    const compKey = normalizeCompositeKey(src.fullName, src.contact);
    let existingIdx = idToIndex.get(src.id);
    if (existingIdx === undefined && compKey !== '__') {
      existingIdx = compositeToIndex.get(compKey);
    }

    const overrideCat = memberOverrides[src.id]?.category;

    if (existingIdx === undefined) {
      // New member: insert with ONLY the 4 allowed source fields + safe report defaults
      const newMember: Member = {
        id: src.id,
        fullName: src.fullName.trim() || '(Chưa rõ tên)',
        phone: src.contact.trim(),
        age: src.age,
        birthYear: src.birthYear,
        group: src.group.trim(),
        category: overrideCat || src.defaultCategory,
        role: 'Thành viên',
        status: src.defaultStatus,
        schoolOrJob: '',
        joinDate: '',
        note: '',
      };
      const newIdx = mergedMembers.length;
      mergedMembers.push(newMember);
      idToIndex.set(newMember.id, newIdx);
      if (compKey !== '__') compositeToIndex.set(compKey, newIdx);
    } else {
      // Existing member: selectively update ONLY valid non-empty source fields;
      // preserve all report-side fields (category, role, note, isManual, schoolOrJob, etc.)
      const existing = mergedMembers[existingIdx];
      mergedMembers[existingIdx] = {
        ...existing,
        fullName: src.fullName.trim() ? src.fullName.trim() : existing.fullName,
        phone: src.contact.trim() ? src.contact.trim() : existing.phone,
        age: typeof src.age === 'number' && src.age > 0 ? src.age : existing.age,
        birthYear:
          typeof src.birthYear === 'number' && src.birthYear > 1900
            ? src.birthYear
            : existing.birthYear,
        group: src.group.trim() ? src.group.trim() : existing.group,
        category: overrideCat || existing.category,
      };
    }
  });

  // 2. Upsert attendanceRecords by (memberId + sessionId)
  const attendanceMap = new Map<string, AttendanceSessionRecord>();
  (currentReportState.attendanceRecords || []).forEach((rec) => {
    attendanceMap.set(rec.key, rec);
  });
  sourceData.attendanceRecords.forEach((rec) => {
    attendanceMap.set(rec.key, rec);
  });
  const mergedAttendanceRecords = Array.from(attendanceMap.values());

  // 3. Upsert metrics by id (preserving historical periods)
  const metricsMap = new Map<string, AttendanceMetric>();
  (currentReportState.metrics || []).forEach((m) => {
    metricsMap.set(m.id, m);
  });
  sourceData.metrics.forEach((m) => {
    metricsMap.set(m.id, m);
  });
  const mergedMetrics = Array.from(metricsMap.values()).sort((a, b) => {
    const ya = a.year ?? 0;
    const yb = b.year ?? 0;
    if (ya !== yb) return ya - yb;
    return (a.month ?? 0) - (b.month ?? 0);
  });

  // 4. Upsert careRecords by studentId, preserving report-side careStatus/caretakerId/rewardClaimed/note
  const careMap = new Map<string, StudentCareRecord>();
  (currentReportState.careRecords || []).forEach((c) => {
    careMap.set(c.studentId, c);
  });
  sourceData.careRecords.forEach((srcCare) => {
    const prevCare = careMap.get(srcCare.studentId);
    if (!prevCare) {
      careMap.set(srcCare.studentId, srcCare);
    } else {
      careMap.set(srcCare.studentId, {
        ...prevCare,
        practices: srcCare.practices,
      });
    }
  });

  return {
    ...currentReportState,
    members: mergedMembers,
    // Keep ageGroupServants 100% independent and untouched on sync
    ageGroupServants: currentReportState.ageGroupServants || [],
    attendanceRecords: mergedAttendanceRecords,
    metrics: mergedMetrics,
    careRecords: Array.from(careMap.values()),
    careConfig: {
      ...currentReportState.careConfig,
      weekLabel: sourceData.weekLabel || currentReportState.careConfig.weekLabel,
    },
    // Strictly preserve events, tasks, budgets, goals, and meetingMinutes
  };
}
