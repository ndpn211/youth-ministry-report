import type { AttendanceMetric, Member, QuarterCode } from '../types/report';

export interface AttendanceSyncResult {
  connected: boolean;
  metrics?: AttendanceMetric[];
  syncedAt?: string;
  errorMessage?: string;
}

const QUARTER_VALUES: QuarterCode[] = ['Q1', 'Q2', 'Q3', 'Q4'];

const KNOWN_KEYS = new Set([
  'id',
  'period',
  'Tháng',
  'Thang',
  'Tuần',
  'Tuan',
  'quarter',
  'Quý',
  'Quy',
  'totalRegistered',
  'Tổng quân số',
  'Tong quan so',
  'avgAttendance',
  'Tham gia trung bình',
  'Tham gia TB',
  'Điểm danh',
  'newStudents',
  'Sinh viên mới',
  'SV mới',
  'Bạn mới',
  'retentionRate',
  'Tỷ lệ duy trì (%)',
  'Tỷ lệ duy trì',
  'Chuyên cần (%)',
  'tuoi',
  'Tuổi',
  'age',
  'namSinh',
  'Năm sinh',
  'birthYear',
]);

export function getMemberAge(member: Pick<Member, 'birthYear'> & { tuoi?: number; age?: number }): number | null {
  const currentYear = new Date().getFullYear();
  if (typeof member.tuoi === 'number' && Number.isFinite(member.tuoi)) return member.tuoi;
  if (typeof member.age === 'number' && Number.isFinite(member.age)) return member.age;
  if (typeof member.birthYear === 'number' && member.birthYear > 1900) {
    return currentYear - member.birthYear;
  }
  return null;
}

export function isYouthUnder35(record: Record<string, unknown>): boolean {
  const currentYear = new Date().getFullYear();
  const rawAge = record['tuoi'] ?? record['Tuổi'] ?? record['age'];
  if (rawAge !== undefined && rawAge !== null && rawAge !== '') {
    const numAge = Number(rawAge);
    if (Number.isFinite(numAge)) return numAge <= 35;
  }
  const rawBirthYear = record['namSinh'] ?? record['Năm sinh'] ?? record['birthYear'];
  if (rawBirthYear !== undefined && rawBirthYear !== null && rawBirthYear !== '') {
    const by = Number(rawBirthYear);
    if (Number.isFinite(by) && by > 1900) {
      return currentYear - by <= 35;
    }
  }
  return true;
}

function normalizeQuarter(raw: unknown, index: number): QuarterCode {
  const s = String(raw || '').trim().toUpperCase();
  if (QUARTER_VALUES.includes(s as QuarterCode)) {
    return s as QuarterCode;
  }
  const qIndex = Math.min(3, Math.floor(index / 3));
  return QUARTER_VALUES[qIndex];
}

function mapRawRowToMetric(row: Record<string, unknown>, index: number): AttendanceMetric {
  const period = String(
    row['period'] ?? row['Tháng'] ?? row['Thang'] ?? row['Tuần'] ?? row['Tuan'] ?? `T${index + 1}`,
  ).trim();

  const quarter = normalizeQuarter(row['quarter'] ?? row['Quý'] ?? row['Quy'], index);

  const totalRegistered = Number(
    row['totalRegistered'] ?? row['Tổng quân số'] ?? row['Tong quan so'] ?? 0,
  );
  const avgAttendance = Number(
    row['avgAttendance'] ?? row['Tham gia trung bình'] ?? row['Tham gia TB'] ?? row['Điểm danh'] ?? 0,
  );
  const newStudents = Number(
    row['newStudents'] ?? row['Sinh viên mới'] ?? row['SV mới'] ?? row['Bạn mới'] ?? 0,
  );
  const rawRetention =
    row['retentionRate'] ?? row['Tỷ lệ duy trì (%)'] ?? row['Tỷ lệ duy trì'] ?? row['Chuyên cần (%)'] ?? 0;
  const retentionRate = Number(String(rawRetention).replace('%', '').trim()) || 0;

  // Automatically capture any additional numeric columns returned by the API
  const extraMetrics: Record<string, number> = {};
  Object.entries(row).forEach(([key, val]) => {
    if (KNOWN_KEYS.has(key)) return;
    if (typeof val === 'number' && Number.isFinite(val)) {
      extraMetrics[key] = val;
    } else if (typeof val === 'string' && val.trim() !== '') {
      const cleaned = Number(val.replace(/[,%]/g, '').trim());
      if (Number.isFinite(cleaned)) {
        extraMetrics[key] = cleaned;
      }
    }
  });

  return {
    id: `api-m-${index + 1}`,
    period,
    quarter,
    totalRegistered: Number.isFinite(totalRegistered) ? totalRegistered : 0,
    avgAttendance: Number.isFinite(avgAttendance) ? avgAttendance : 0,
    newStudents: Number.isFinite(newStudents) ? newStudents : 0,
    retentionRate: Number.isFinite(retentionRate) ? retentionRate : 0,
    extraMetrics: Object.keys(extraMetrics).length > 0 ? extraMetrics : undefined,
  };
}

export function getAttendanceApiUrl(): string {
  return (import.meta.env.VITE_ATTENDANCE_API_URL || '').trim();
}

export async function fetchAttendanceMetrics(): Promise<AttendanceSyncResult> {
  const apiUrl = getAttendanceApiUrl();
  if (!apiUrl) {
    return {
      connected: false,
      errorMessage: 'Chưa kết nối API điểm danh',
    };
  }

  try {
    const res = await fetch(apiUrl, { method: 'GET' });
    if (!res.ok) {
      return {
        connected: false,
        errorMessage: `Lỗi kết nối API (${res.status})`,
      };
    }

    const json = (await res.json()) as
      | { success?: boolean; data?: Record<string, unknown>[] }
      | Record<string, unknown>[];

    const rawRows = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
      ? json.data
      : [];

    // Filter out any records where age > 35 (TNSV <= 35 only)
    const youthRows = rawRows.filter((row) => isYouthUnder35(row));

    if (youthRows.length === 0) {
      return {
        connected: true,
        metrics: [],
        syncedAt: new Date().toLocaleTimeString('vi-VN'),
      };
    }

    const metrics = youthRows.map((row, idx) => mapRawRowToMetric(row, idx));
    return {
      connected: true,
      metrics,
      syncedAt: new Date().toLocaleTimeString('vi-VN'),
    };
  } catch {
    return {
      connected: false,
      errorMessage: 'Chưa kết nối API điểm danh (offline hoặc lỗi mạng)',
    };
  }
}
