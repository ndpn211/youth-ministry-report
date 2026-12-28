import type { AttendanceMetric, QuarterCode } from '../types/report';

export interface AttendanceSyncResult {
  connected: boolean;
  metrics?: AttendanceMetric[];
  syncedAt?: string;
  errorMessage?: string;
}

const QUARTER_VALUES: QuarterCode[] = ['Q1', 'Q2', 'Q3', 'Q4'];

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
    row['period'] ?? row['Tháng'] ?? row['Thang'] ?? `T${index + 1}`,
  ).trim();

  const quarter = normalizeQuarter(row['quarter'] ?? row['Quý'] ?? row['Quy'], index);

  const totalRegistered = Number(
    row['totalRegistered'] ?? row['Tổng quân số'] ?? row['Tong quan so'] ?? 0,
  );
  const avgAttendance = Number(
    row['avgAttendance'] ?? row['Tham gia trung bình'] ?? row['Tham gia TB'] ?? 0,
  );
  const newStudents = Number(
    row['newStudents'] ?? row['Sinh viên mới'] ?? row['SV mới'] ?? 0,
  );
  const rawRetention =
    row['retentionRate'] ?? row['Tỷ lệ duy trì (%)'] ?? row['Tỷ lệ duy trì'] ?? 0;
  const retentionRate = Number(String(rawRetention).replace('%', '').trim()) || 0;

  return {
    id: `api-m-${index + 1}`,
    period,
    quarter,
    totalRegistered: Number.isFinite(totalRegistered) ? totalRegistered : 0,
    avgAttendance: Number.isFinite(avgAttendance) ? avgAttendance : 0,
    newStudents: Number.isFinite(newStudents) ? newStudents : 0,
    retentionRate: Number.isFinite(retentionRate) ? retentionRate : 0,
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

    const rows = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
      ? json.data
      : [];

    if (rows.length === 0) {
      return {
        connected: true,
        metrics: [],
        syncedAt: new Date().toLocaleTimeString('vi-VN'),
      };
    }

    const metrics = rows.map((row, idx) => mapRawRowToMetric(row, idx));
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
