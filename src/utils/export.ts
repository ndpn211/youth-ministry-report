import * as XLSX from 'xlsx';
import type { ReportData } from '../types/report';
import { calcCompletionPercent } from './format';

/**
 * Exports all 6 report sections into a single .xlsx workbook with 6 separate sheets:
 * Danh_Sach, So_Lieu, Su_Kien, Phoi_Hop, Kinh_Phi, Ket_Qua
 */
export function exportReportToExcel(data: ReportData): void {
  const wb = XLSX.utils.book_new();
  const eventTitleMap = new Map(data.events.map((e) => [e.id, e.title]));

  // 1. Danh_Sach
  const sheet1Rows = data.members.map((m, idx) => ({
    STT: idx + 1,
    'Họ và Tên': m.fullName,
    'Phân loại danh sách': m.category,
    'Số điện thoại': m.phone,
    'Tổ / Nhóm': m.group,
    'Vai trò': m.role,
    'Trạng thái': m.status,
    'Trường / Nơi làm việc': m.schoolOrJob,
    'Ngày tham gia': m.joinDate,
    'Ghi chú': m.note || '',
  }));
  const ws1 = XLSX.utils.json_to_sheet(sheet1Rows);
  ws1['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 22 },
    { wch: 15 },
    { wch: 22 },
    { wch: 18 },
    { wch: 16 },
    { wch: 30 },
    { wch: 14 },
    { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, 'Danh_Sach');

  // 2. So_Lieu
  const sheet2Rows = data.metrics.map((m) => ({
    'Tháng': m.period,
    'Quý': m.quarter,
    'Tổng quân số': m.totalRegistered,
    'Tham gia trung bình': m.avgAttendance,
    'Sinh viên mới': m.newStudents,
    'Tỷ lệ duy trì (%)': m.retentionRate,
    ...(m.extraMetrics || {}),
  }));
  const ws2 = XLSX.utils.json_to_sheet(sheet2Rows);
  ws2['!cols'] = [
    { wch: 10 },
    { wch: 8 },
    { wch: 15 },
    { wch: 22 },
    { wch: 16 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, 'So_Lieu');

  // 3. Su_Kien
  const sheet3Rows = data.events.map((e, idx) => ({
    STT: idx + 1,
    'Mã sự kiện': e.id,
    'Chu kỳ': e.frequency,
    'Quý': e.quarter,
    'Tháng': `T${e.month}`,
    'Tên sự kiện': e.title,
    'Thời gian': e.dateRange,
    'Địa điểm': e.location,
    'Trưởng phụ trách': e.leadPerson,
    'Dự kiến tham dự': e.expectedParticipants,
    'Trạng thái': e.status,
    'Nội dung tóm tắt': e.description,
  }));
  const ws3 = XLSX.utils.json_to_sheet(sheet3Rows);
  ws3['!cols'] = [
    { wch: 5 },
    { wch: 16 },
    { wch: 12 },
    { wch: 10 },
    { wch: 8 },
    { wch: 38 },
    { wch: 24 },
    { wch: 30 },
    { wch: 20 },
    { wch: 16 },
    { wch: 16 },
    { wch: 45 },
  ];
  XLSX.utils.book_append_sheet(wb, ws3, 'Su_Kien');

  // 4. Phoi_Hop
  const eventFreqMap = new Map(data.events.map((e) => [e.id, e.frequency]));
  const sheet4Rows = data.tasks.map((t, idx) => {
    const qty = t.quantity ?? 1;
    const price = t.unitPrice ?? 0;
    return {
      STT: idx + 1,
      'Chu kỳ': eventFreqMap.get(t.eventId) || '',
      'Sự kiện liên kết': eventTitleMap.get(t.eventId) || t.eventId,
      'Đầu việc phối hợp': t.title,
      'Ban phụ trách': t.department,
      'Người thực hiện': t.assignee,
      'Hạn chót': t.deadline,
      'Số lượng': qty,
      'Đơn giá (VND)': price,
      'Thành tiền (VND)': qty * price,
      'Thực chi (VND)': t.actualAmount ?? 0,
      'Trạng thái': t.status,
      'Ghi chú': t.note || '',
    };
  });
  const ws4 = XLSX.utils.json_to_sheet(sheet4Rows);
  ws4['!cols'] = [
    { wch: 5 },
    { wch: 12 },
    { wch: 32 },
    { wch: 34 },
    { wch: 20 },
    { wch: 18 },
    { wch: 13 },
    { wch: 10 },
    { wch: 15 },
    { wch: 16 },
    { wch: 15 },
    { wch: 15 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, ws4, 'Phoi_Hop');

  // 5. Kinh_Phi
  const sheet5Rows = data.budgets.map((b, idx) => ({
    STT: idx + 1,
    'Sự kiện liên kết': eventTitleMap.get(b.eventId) || b.eventId,
    'Khoản mục chi phí': b.itemName,
    'Hạng mục': b.category,
    'Dự trù (VND)': b.estimatedAmount,
    'Đã chi thực tế (VND)': b.actualAmount,
    'Còn lại / Chênh lệch (VND)': b.estimatedAmount - b.actualAmount,
    'Trạng thái': b.status,
    'Ghi chú': b.note || '',
  }));
  const ws5 = XLSX.utils.json_to_sheet(sheet5Rows);
  ws5['!cols'] = [
    { wch: 5 },
    { wch: 34 },
    { wch: 36 },
    { wch: 24 },
    { wch: 18 },
    { wch: 20 },
    { wch: 24 },
    { wch: 16 },
    { wch: 28 },
  ];
  XLSX.utils.book_append_sheet(wb, ws5, 'Kinh_Phi');

  // 6. Ket_Qua
  const sheet6Rows = data.goals.map((g, idx) => {
    const pct = calcCompletionPercent(g.actualValue, g.targetValue);
    return {
      STT: idx + 1,
      'Hạng mục': g.category,
      'Mục tiêu / Chỉ tiêu': g.title,
      'Đơn vị': g.unit,
      'Chỉ tiêu đề ra': g.targetValue,
      'Thực tế đạt được': g.actualValue,
      'Tỷ lệ hoàn thành (%)': `${pct}%`,
      'Đánh giá': pct >= 100 ? 'Đạt / Vượt chỉ tiêu' : pct >= 70 ? 'Đang tiệm cận' : 'Cần đẩy mạnh',
      'Ghi chú': g.note || '',
    };
  });
  const ws6 = XLSX.utils.json_to_sheet(sheet6Rows);
  ws6['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 38 },
    { wch: 14 },
    { wch: 16 },
    { wch: 18 },
    { wch: 20 },
    { wch: 22 },
    { wch: 32 },
  ];
  XLSX.utils.book_append_sheet(wb, ws6, 'Ket_Qua');

  // 7. Cham_Soc_Tuan
  const memberNameMap = new Map(data.members.map((m) => [m.id, m.fullName]));
  const sheet7Rows = data.careRecords.map((rec, idx) => {
    const score = Object.values(rec.practices).filter(Boolean).length;
    const eligible = score >= data.careConfig.minPracticesForReward;
    return {
      STT: idx + 1,
      'Sinh viên': memberNameMap.get(rec.studentId) || rec.studentId,
      'Người chăm sóc': rec.caretakerId
        ? memberNameMap.get(rec.caretakerId) || rec.caretakerId
        : 'Chưa được chăm sóc',
      'Trạng thái chăm sóc': rec.careStatus,
      'Cầu nguyện': rec.practices.cauNguyen ? 'Có' : 'Không',
      'Phúc âm': rec.practices.phucAm ? 'Có' : 'Không',
      'Tư gia': rec.practices.tuGia ? 'Có' : 'Không',
      'Tổ nhỏ': rec.practices.toNho ? 'Có' : 'Không',
      'Bàn Chúa': rec.practices.banChua ? 'Có' : 'Không',
      'Nói tiên tri': rec.practices.noiTienTri ? 'Có' : 'Không',
      'Đọc NC Sự Sống': rec.practices.nghienCuuSuSong ? 'Có' : 'Không',
      'Tổng đạt': `${score}/7`,
      'Đạt tiêu chí thưởng': eligible ? 'Đạt thưởng' : 'Chưa đạt',
      'Đã trao thưởng': rec.rewardClaimed ? 'Đã trao' : 'Chưa trao',
      'Ghi chú': rec.note || '',
    };
  });
  const ws7 = XLSX.utils.json_to_sheet(sheet7Rows);
  ws7['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 24 },
    { wch: 20 },
    { wch: 12 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 12 },
    { wch: 16 },
    { wch: 10 },
    { wch: 18 },
    { wch: 14 },
    { wch: 28 },
  ];
  XLSX.utils.book_append_sheet(wb, ws7, 'Cham_Soc_Tuan');

  const today = new Date().toISOString().slice(0, 10);
  const fileName = `Bao_Cao_Thanh_Nien_Sinh_Vien_${data.metadata.fiscalYear}_${today}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

/**
 * Triggers browser print dialog configured for A4 Landscape PDF export.
 */
export function triggerPrintPDF(): void {
  window.print();
}
