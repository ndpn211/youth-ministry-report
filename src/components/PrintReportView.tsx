import React from 'react';
import { SLIDE_DEFINITIONS } from '../data/mockData';
import type { ReportData } from '../types/report';
import { calcCompletionPercent, formatVND } from '../utils/format';

interface PrintReportViewProps {
  data: ReportData;
}

export const PrintReportView: React.FC<PrintReportViewProps> = ({ data }) => {
  const exportDate = new Date().toLocaleDateString('vi-VN');
  const eventTitleMap = new Map(data.events.map((e) => [e.id, e.title]));

  const latestMetric = data.metrics[data.metrics.length - 1];
  const avgAttendance = data.metrics.length
    ? Math.round(data.metrics.reduce((s, m) => s + m.avgAttendance, 0) / data.metrics.length)
    : 0;
  const avgRetention = data.metrics.length
    ? Math.round(data.metrics.reduce((s, m) => s + m.retentionRate, 0) / data.metrics.length)
    : 0;
  const totalNew = data.metrics.reduce((s, m) => s + m.newStudents, 0);

  const totalEst = data.budgets.reduce((s, b) => s + b.estimatedAmount, 0);
  const totalAct = data.budgets.reduce((s, b) => s + b.actualAmount, 0);
  const totalDiff = totalEst - totalAct;

  const renderPageHeader = (slideIdx: number) => {
    const def = SLIDE_DEFINITIONS[slideIdx];
    return (
      <div className="print-header">
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#475569' }}>
            {data.metadata.churchName.toUpperCase()} • {data.metadata.departmentName.toUpperCase()}
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
            {def.index}. {def.title}
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 11, color: '#475569' }}>
          <div>{data.metadata.reportTitle}</div>
          <div>
            Ngày xuất: {exportDate} • Trang {def.index} / {SLIDE_DEFINITIONS.length}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="print-only-report">
      {/* Slide 1: Danh sách */}
      <div className="print-slide-page">
        {renderPageHeader(0)}
        <div style={{ marginBottom: 8, fontSize: 12, fontWeight: 600 }}>
          Tổng quân số: {data.members.length} thành viên — Anh chị em phụng sự:{' '}
          {data.members.filter((m) => m.category === 'Anh chị em phụng sự').length} | Thanh niên:{' '}
          {data.members.filter((m) => m.category === 'Thanh niên').length} | Sinh viên:{' '}
          {data.members.filter((m) => m.category === 'Sinh viên').length} | Nhà sinh viên:{' '}
          {data.members.filter((m) => m.category === 'Nhà sinh viên').length}
        </div>
        <table className="print-table">
          <thead>
            <tr>
              <th>STT</th>
              <th>Họ và Tên</th>
              <th>Danh sách</th>
              <th>Tổ / Nhóm</th>
              <th>Vai trò</th>
              <th>Trường / Nơi làm việc</th>
              <th>SĐT</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {data.members.map((m, i) => (
              <tr key={m.id}>
                <td>{i + 1}</td>
                <td>{m.fullName}</td>
                <td>{m.category}</td>
                <td>{m.group}</td>
                <td>{m.role}</td>
                <td>{m.schoolOrJob}</td>
                <td>{m.phone}</td>
                <td>{m.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Slide 2: Số liệu */}
      <div className="print-slide-page">
        {renderPageHeader(1)}
        <div style={{ marginBottom: 8, fontSize: 11.5, fontWeight: 600, color: '#2563eb' }}>
          Số liệu lọc riêng lứa tuổi TNSV (≤ 35 tuổi) • Nguồn: Đồng bộ API App điểm danh
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 10,
            marginBottom: 12,
          }}
        >
          {[
            { label: 'Tổng quân số TNSV', val: `${latestMetric?.totalRegistered ?? data.members.length} người` },
            { label: 'Tham gia trung bình', val: `${avgAttendance} người/tuần` },
            { label: 'Tỷ lệ chuyên cần', val: `${avgRetention}%` },
            { label: 'Bạn mới / Tân SV', val: `${totalNew} bạn` },
          ].map((k) => (
            <div
              key={k.label}
              style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: 10 }}
            >
              <div style={{ fontSize: 11, color: '#475569' }}>{k.label}</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#2563eb' }}>{k.val}</div>
            </div>
          ))}
        </div>
        {(() => {
          const extraKeys = Array.from(
            new Set(
              data.metrics.flatMap((m) => (m.extraMetrics ? Object.keys(m.extraMetrics) : [])),
            ),
          );
          return (
            <table className="print-table">
              <thead>
                <tr>
                  <th>Tháng</th>
                  <th>Quý</th>
                  <th>Tổng quân số</th>
                  <th>Tham gia TB</th>
                  <th>Bạn mới</th>
                  <th>Chuyên cần (%)</th>
                  {extraKeys.map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.metrics.map((m) => (
                  <tr key={m.id}>
                    <td>{m.period}</td>
                    <td>{m.quarter}</td>
                    <td>{m.totalRegistered}</td>
                    <td>{m.avgAttendance}</td>
                    <td>{m.newStudents}</td>
                    <td>{m.retentionRate}%</td>
                    {extraKeys.map((k) => (
                      <td key={k}>{m.extraMetrics?.[k] ?? '—'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        })()}
      </div>

      {/* Slide 3: Sự kiện năm */}
      <div className="print-slide-page">
        {renderPageHeader(2)}
        <table className="print-table">
          <thead>
            <tr>
              <th>Chu kỳ</th>
              <th>Tên sự kiện</th>
              <th>Thời gian</th>
              <th>Địa điểm</th>
              <th>Phụ trách</th>
              <th>Dự kiến</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {data.events.map((e) => (
              <tr key={e.id}>
                <td>
                  <strong>{e.frequency}</strong>
                  <div style={{ fontSize: 10, color: '#475569' }}>{e.quarter}</div>
                </td>
                <td>
                  <strong>{e.title}</strong>
                  <div style={{ fontSize: 10, color: '#475569' }}>{e.description}</div>
                </td>
                <td>{e.dateRange}</td>
                <td>{e.location}</td>
                <td>{e.leadPerson}</td>
                <td>{e.expectedParticipants}</td>
                <td>{e.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Slide 4: Phối hợp xử lý */}
      <div className="print-slide-page">
        {renderPageHeader(3)}
        <table className="print-table">
          <thead>
            <tr>
              <th>STT</th>
              <th>Sự kiện liên kết</th>
              <th>Đầu việc phối hợp</th>
              <th>Ban phụ trách</th>
              <th>Người thực hiện</th>
              <th>Hạn chót</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {data.tasks.map((t, idx) => (
              <tr key={t.id}>
                <td>{idx + 1}</td>
                <td>{eventTitleMap.get(t.eventId) || t.eventId}</td>
                <td>{t.title}</td>
                <td>{t.department}</td>
                <td>{t.assignee}</td>
                <td>{t.deadline}</td>
                <td>{t.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Slide 5: Tài chính */}
      <div className="print-slide-page">
        {renderPageHeader(4)}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: 10 }}>
            <div style={{ fontSize: 11, color: '#475569' }}>Tổng dự trù</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#2563eb' }}>
              {formatVND(totalEst)}
            </div>
          </div>
          <div style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: 10 }}>
            <div style={{ fontSize: 11, color: '#475569' }}>Đã chi thực tế</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#10b981' }}>
              {formatVND(totalAct)}
            </div>
          </div>
          <div style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: 10 }}>
            <div style={{ fontSize: 11, color: '#475569' }}>Còn lại / Chênh lệch</div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 800,
                color: totalDiff >= 0 ? '#0ea5e9' : '#ef4444',
              }}
            >
              {formatVND(totalDiff)}
            </div>
          </div>
        </div>
        <table className="print-table">
          <thead>
            <tr>
              <th>STT</th>
              <th>Sự kiện</th>
              <th>Khoản mục</th>
              <th>Hạng mục</th>
              <th>Dự trù</th>
              <th>Thực chi</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {data.budgets.map((b, i) => (
              <tr key={b.id}>
                <td>{i + 1}</td>
                <td>{eventTitleMap.get(b.eventId) || b.eventId}</td>
                <td>{b.itemName}</td>
                <td>{b.category}</td>
                <td>{formatVND(b.estimatedAmount)}</td>
                <td>{formatVND(b.actualAmount)}</td>
                <td>{b.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Slide 6: Mục tiêu & Kết quả */}
      <div className="print-slide-page">
        {renderPageHeader(5)}
        <table className="print-table">
          <thead>
            <tr>
              <th>STT</th>
              <th>Hạng mục</th>
              <th>Mục tiêu / Chỉ tiêu</th>
              <th>Chỉ tiêu</th>
              <th>Thực tế</th>
              <th>Hoàn thành</th>
              <th>Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            {data.goals.map((g, i) => {
              const pct = calcCompletionPercent(g.actualValue, g.targetValue);
              return (
                <tr key={g.id}>
                  <td>{i + 1}</td>
                  <td>{g.category}</td>
                  <td>{g.title}</td>
                  <td>
                    {g.targetValue} {g.unit}
                  </td>
                  <td>
                    {g.actualValue} {g.unit}
                  </td>
                  <td>
                    <strong
                      style={{
                        color: pct >= 100 ? '#10b981' : pct >= 70 ? '#d97706' : '#ef4444',
                      }}
                    >
                      {pct}%
                    </strong>
                  </td>
                  <td>{g.note || ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Slide 7: Chăm sóc & Sinh hoạt Tuần */}
      <div className="print-slide-page">
        {renderPageHeader(6)}
        <div style={{ marginBottom: 8, fontSize: 12, fontWeight: 600 }}>
          {data.careConfig.weekLabel} • Tiêu chí thưởng: Đạt ≥{' '}
          {data.careConfig.minPracticesForReward}/7 nội dung ({data.careConfig.rewardTitle})
        </div>
        <table className="print-table">
          <thead>
            <tr>
              <th>STT</th>
              <th>Sinh viên</th>
              <th>Người chăm sóc</th>
              <th>Cầu nguyện</th>
              <th>Phúc âm</th>
              <th>Tư gia</th>
              <th>Tổ nhỏ</th>
              <th>Bàn Chúa</th>
              <th>Tiên tri</th>
              <th>NC Sự Sống</th>
              <th>Đạt / Thưởng</th>
            </tr>
          </thead>
          <tbody>
            {data.careRecords.map((rec, idx) => {
              const memberMap = new Map(data.members.map((m) => [m.id, m.fullName]));
              const score = Object.values(rec.practices).filter(Boolean).length;
              const eligible = score >= data.careConfig.minPracticesForReward;
              return (
                <tr key={rec.id}>
                  <td>{idx + 1}</td>
                  <td>{memberMap.get(rec.studentId) || rec.studentId}</td>
                  <td>
                    {rec.caretakerId ? (
                      memberMap.get(rec.caretakerId) || rec.caretakerId
                    ) : (
                      <strong style={{ color: '#ef4444' }}>Chưa được chăm sóc</strong>
                    )}
                  </td>
                  <td>{rec.practices.cauNguyen ? '✓' : '—'}</td>
                  <td>{rec.practices.phucAm ? '✓' : '—'}</td>
                  <td>{rec.practices.tuGia ? '✓' : '—'}</td>
                  <td>{rec.practices.toNho ? '✓' : '—'}</td>
                  <td>{rec.practices.banChua ? '✓' : '—'}</td>
                  <td>{rec.practices.noiTienTri ? '✓' : '—'}</td>
                  <td>{rec.practices.nghienCuuSuSong ? '✓' : '—'}</td>
                  <td>
                    <strong>{score}/7</strong>
                    {eligible ? ' • Đạt thưởng' : ''}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
