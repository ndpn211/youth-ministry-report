import React, { useMemo, useState } from 'react';
import {
  Alert,
  App as AntdApp,
  Badge,
  Button,
  Card,
  Checkbox,
  Col,
  Drawer,
  Empty,
  Grid,
  Input,
  Popconfirm,
  Row,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Edit2,
  FileText,
  History,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { getMemberAge } from '../services/attendanceApi';
import type {
  AttendanceMetric,
  MeetingActionItem,
  MeetingMinute,
  MeetingMinuteStatus,
  MeetingSnapshot,
  Member,
  ReportMetadata,
} from '../types/report';
import { createId } from '../utils/format';

const { Text, Paragraph } = Typography;
const { useBreakpoint } = Grid;

interface MeetingMinutesViewProps {
  minutes: MeetingMinute[];
  members: Member[];
  metrics: AttendanceMetric[];
  weekLabel?: string;
  metadata: ReportMetadata;
  onChange: (nextMinutes: MeetingMinute[]) => void;
  isPresentation?: boolean;
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getQuarterFromDate(dateStr: string): string {
  const m = Number(dateStr.slice(5, 7));
  if (m >= 1 && m <= 3) return 'Quý I';
  if (m >= 4 && m <= 6) return 'Quý II';
  if (m >= 7 && m <= 9) return 'Quý III';
  if (m >= 10 && m <= 12) return 'Quý IV';
  return '';
}

function formatDateVN(dateStr: string): string {
  if (!dateStr) return '—';
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return dateStr;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export const MeetingMinutesView: React.FC<MeetingMinutesViewProps> = ({
  minutes,
  members,
  metrics,
  weekLabel,
  metadata,
  onChange,
  isPresentation = false,
}) => {
  const { message } = AntdApp.useApp();
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [searchText, setSearchText] = useState('');
  const [quarterFilter, setQuarterFilter] = useState<string>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState<MeetingMinute | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [carriedCount, setCarriedCount] = useState(0);
  const [carriedFromDate, setCarriedFromDate] = useState<string | undefined>(undefined);

  // Serving members list from Slide 1 ("Anh chị em phụng sự")
  const servingMembers = useMemo(() => {
    const serving = members.filter(
      (m) => m.category === 'Anh chị em phụng sự' || m.role === 'Anh chị em phụng sự',
    );
    return serving.length > 0 ? serving : members;
  }, [members]);

  const attendeeOptions = useMemo(() => {
    return Array.from(new Set(servingMembers.map((m) => m.fullName).filter(Boolean))).map(
      (name) => ({ label: name, value: name }),
    );
  }, [servingMembers]);

  // Compute live snapshot from current attendance & member data
  const buildCurrentSnapshot = (): MeetingSnapshot => {
    const youthMembers = members.filter((m) => {
      const age = getMemberAge(m);
      return age === null || age <= 35;
    });
    const latestMetric = metrics[metrics.length - 1];
    const totalYouth = latestMetric?.totalRegistered || youthMembers.length;
    const presentCount = latestMetric?.avgAttendance ?? 0;
    const absentCount = Math.max(0, totalYouth - presentCount);
    return {
      totalYouth,
      presentCount,
      absentCount,
      weekLabel,
    };
  };

  // Sort newest to oldest
  const sortedMinutes = useMemo(() => {
    return [...minutes].sort((a, b) =>
      (b.meetingDate || '').localeCompare(a.meetingDate || ''),
    );
  }, [minutes]);

  const filteredMinutes = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return sortedMinutes.filter((m) => {
      const matchSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.chairperson.toLowerCase().includes(q) ||
        m.discussion.toLowerCase().includes(q) ||
        m.decisions.toLowerCase().includes(q);
      const matchQuarter =
        quarterFilter === 'ALL' || getQuarterFromDate(m.meetingDate) === quarterFilter;
      const monthNum = String(Number(m.meetingDate.slice(5, 7)));
      const matchMonth = monthFilter === 'ALL' || monthNum === monthFilter;
      const matchStatus = statusFilter === 'ALL' || m.status === statusFilter;
      return matchSearch && matchQuarter && matchMonth && matchStatus;
    });
  }, [sortedMinutes, searchText, quarterFilter, monthFilter, statusFilter]);

  const handleCreateNew = () => {
    const today = new Date().toISOString().slice(0, 10);
    const latestMeeting = sortedMinutes[0];
    const unfinishedItems: MeetingActionItem[] = latestMeeting
      ? latestMeeting.actionItems
          .filter((item) => !item.completed && item.title.trim())
          .map((item) => ({
            ...item,
            id: createId('act'),
            completed: false,
            carriedFromDate: item.carriedFromDate || latestMeeting.meetingDate,
          }))
      : [];

    const nowIso = new Date().toISOString();
    const newMinute: MeetingMinute = {
      id: createId('mtg'),
      title: `Họp Ban Điều Hành & Phụng Sự (${formatDateVN(today)})`,
      meetingDate: today,
      chairperson: servingMembers[0]?.fullName || '',
      attendees: servingMembers.slice(0, 6).map((m) => m.fullName),
      status: 'Nháp',
      discussion: '',
      decisions: '',
      actionItems: unfinishedItems,
      snapshot: buildCurrentSnapshot(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setIsCreatingNew(true);
    setCarriedCount(unfinishedItems.length);
    setCarriedFromDate(latestMeeting?.meetingDate);
    setEditingDraft(newMinute);
    setDrawerOpen(true);
  };

  const handleOpenMinute = (minute: MeetingMinute) => {
    setIsCreatingNew(false);
    setCarriedCount(0);
    setCarriedFromDate(undefined);
    setEditingDraft(JSON.parse(JSON.stringify(minute)) as MeetingMinute);
    setDrawerOpen(true);
  };

  const handleSaveMinute = (targetStatus?: MeetingMinuteStatus) => {
    if (!editingDraft) return;
    if (!editingDraft.title.trim()) {
      message.warning('Vui lòng nhập tiêu đề buổi họp');
      return;
    }
    const nextMinute: MeetingMinute = {
      ...editingDraft,
      status: targetStatus ?? editingDraft.status,
      updatedAt: new Date().toISOString(),
    };

    const exists = minutes.some((m) => m.id === nextMinute.id);
    const nextList = exists
      ? minutes.map((m) => (m.id === nextMinute.id ? nextMinute : m))
      : [nextMinute, ...minutes];

    onChange(nextList);
    setDrawerOpen(false);
    message.success(
      nextMinute.status === 'Đã chốt'
        ? 'Đã chốt và lưu biên bản họp!'
        : 'Đã lưu bản nháp biên bản họp!',
    );
  };

  const handleDeleteMinute = (id: string) => {
    onChange(minutes.filter((m) => m.id !== id));
    message.success('Đã xóa biên bản họp');
  };

  const handleQuickToggleAction = (minuteId: string, actionId: string) => {
    if (isPresentation) return;
    onChange(
      minutes.map((m) =>
        m.id !== minuteId
          ? m
          : {
              ...m,
              actionItems: m.actionItems.map((a) =>
                a.id === actionId ? { ...a, completed: !a.completed } : a,
              ),
              updatedAt: new Date().toISOString(),
            },
      ),
    );
  };

  const handleAddActionItem = () => {
    if (!editingDraft) return;
    const newItem: MeetingActionItem = {
      id: createId('act'),
      title: '',
      assignee: editingDraft.attendees[0] || '',
      deadline: editingDraft.meetingDate,
      completed: false,
    };
    setEditingDraft({
      ...editingDraft,
      actionItems: [...editingDraft.actionItems, newItem],
    });
  };

  const handleUpdateActionItem = (
    actionId: string,
    patch: Partial<MeetingActionItem>,
  ) => {
    if (!editingDraft) return;
    setEditingDraft({
      ...editingDraft,
      actionItems: editingDraft.actionItems.map((a) =>
        a.id === actionId ? { ...a, ...patch } : a,
      ),
    });
  };

  const handleRemoveActionItem = (actionId: string) => {
    if (!editingDraft) return;
    setEditingDraft({
      ...editingDraft,
      actionItems: editingDraft.actionItems.filter((a) => a.id !== actionId),
    });
  };

  const handleExportPdf = (minute: MeetingMinute) => {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      message.warning('Trình duyệt đã chặn cửa sổ in. Vui lòng cho phép popup để xuất PDF.');
      return;
    }

    const actionRows =
      minute.actionItems.length === 0
        ? '<tr><td colspan="4" style="text-align:center;color:#64748b;">Không có đầu việc phân công</td></tr>'
        : minute.actionItems
            .map(
              (a, i) => `
          <tr>
            <td style="text-align:center;">${i + 1}</td>
            <td>${escapeHtml(a.title)} ${a.carriedFromDate ? `<span style="color:#b45309;font-size:11px;">(Kế thừa từ ${formatDateVN(a.carriedFromDate)})</span>` : ''}</td>
            <td>${escapeHtml(a.assignee || '—')}</td>
            <td>${formatDateVN(a.deadline)}</td>
            <td style="text-align:center;">${a.completed ? '✓ Xong' : '○ Chưa xong'}</td>
          </tr>`,
            )
            .join('');

    const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(minute.title)}</title>
  <style>
    body { font-family: 'Be Vietnam Pro', Arial, sans-serif; color: #0f172a; padding: 28px 36px; line-height: 1.5; }
    .header { border-bottom: 2px solid #2563eb; padding-bottom: 10px; margin-bottom: 18px; display: flex; justify-content: space-between; }
    h1 { font-size: 20px; margin: 0 0 6px; color: #1e3a8a; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; background: #f8fafc; padding: 12px 16px; border-radius: 10px; font-size: 13px; margin-bottom: 16px; }
    .section { margin-bottom: 16px; }
    .section-title { font-weight: 700; font-size: 14px; color: #1d4ed8; margin-bottom: 6px; text-transform: uppercase; }
    .box { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; white-space: pre-wrap; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 10px; text-align: left; }
    th { background: #eff6ff; font-weight: 700; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div style="font-size:12px;font-weight:700;color:#475569;">${escapeHtml(metadata.churchName)} • ${escapeHtml(metadata.departmentName)}</div>
      <h1>BIÊN BẢN CUỘC HỌP: ${escapeHtml(minute.title)}</h1>
    </div>
    <div style="text-align:right;font-size:12px;color:#475569;">
      <div>Ngày họp: <strong>${formatDateVN(minute.meetingDate)}</strong></div>
      <div>Trạng thái: <strong>${escapeHtml(minute.status)}</strong></div>
    </div>
  </div>
  <div class="meta">
    <div><strong>Người chủ trì:</strong> ${escapeHtml(minute.chairperson || '—')}</div>
    <div><strong>Số liệu thời điểm họp:</strong> ${
      minute.snapshot
        ? `Tổng TNSV: ${minute.snapshot.totalYouth} • Có mặt: ${minute.snapshot.presentCount} • Vắng: ${minute.snapshot.absentCount}`
        : 'Chưa ghi nhận'
    }</div>
    <div style="grid-column: 1 / -1;"><strong>Thành viên tham dự (${minute.attendees.length}):</strong> ${escapeHtml(minute.attendees.join(', ') || '—')}</div>
  </div>
  <div class="section">
    <div class="section-title">1. Nội dung thảo luận</div>
    <div class="box">${escapeHtml(minute.discussion || '(Chưa ghi nội dung)')}</div>
  </div>
  <div class="section">
    <div class="section-title">2. Quyết định đã chốt</div>
    <div class="box">${escapeHtml(minute.decisions || '(Chưa có quyết định)')}</div>
  </div>
  <div class="section">
    <div class="section-title">3. Phân công việc cần làm (Action Items)</div>
    <table>
      <thead>
        <tr>
          <th style="width:40px;text-align:center;">STT</th>
          <th>Đầu việc</th>
          <th style="width:150px;">Người phụ trách</th>
          <th style="width:100px;">Hạn chót</th>
          <th style="width:95px;text-align:center;">Trạng thái</th>
        </tr>
      </thead>
      <tbody>${actionRows}</tbody>
    </table>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;
    win.document.write(html);
    win.document.close();
  };

  return (
    <div>
      {/* Header & Filter Bar */}
      <Card
        className="ministry-card"
        styles={{ body: { padding: '14px 18px' } }}
        style={{ marginBottom: 16 }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div>
            <Space size={8} align="center">
              <FileText size={20} color="#2563eb" />
              <span style={{ fontSize: 18, fontWeight: 800 }}>
                Biên bản cuộc họp (Meeting Minutes)
              </span>
              <Badge count={minutes.length} showZero color="#2563eb" />
            </Space>
            <Text type="secondary" style={{ display: 'block', fontSize: 12.5, marginTop: 2 }}>
              Lưu trữ nội dung thảo luận, quyết định chốt & tự động kế thừa việc chưa xong sang kỳ họp mới
            </Text>
          </div>

          {!isPresentation && (
            <Button
              type="primary"
              icon={<Plus size={16} />}
              onClick={handleCreateNew}
            >
              Tạo biên bản họp mới
            </Button>
          )}
        </div>

        <Row gutter={[10, 10]} align="middle">
          <Col xs={24} md={9}>
            <Input
              allowClear
              prefix={<Search size={15} style={{ opacity: 0.55 }} />}
              placeholder="Tìm tiêu đề, người chủ trì, nội dung thảo luận..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </Col>
          <Col xs={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={quarterFilter}
              onChange={setQuarterFilter}
              options={[
                { label: 'Tất cả Quý', value: 'ALL' },
                { label: 'Quý I', value: 'Quý I' },
                { label: 'Quý II', value: 'Quý II' },
                { label: 'Quý III', value: 'Quý III' },
                { label: 'Quý IV', value: 'Quý IV' },
              ]}
            />
          </Col>
          <Col xs={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={monthFilter}
              onChange={setMonthFilter}
              options={[
                { label: 'Tất cả Tháng', value: 'ALL' },
                ...Array.from({ length: 12 }, (_, i) => ({
                  label: `Tháng ${i + 1}`,
                  value: String(i + 1),
                })),
              ]}
            />
          </Col>
          <Col xs={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { label: 'Tất cả trạng thái', value: 'ALL' },
                { label: 'Nháp', value: 'Nháp' },
                { label: 'Đã chốt', value: 'Đã chốt' },
              ]}
            />
          </Col>
        </Row>
      </Card>

      {/* Cards Grid (newest to oldest) */}
      {filteredMinutes.length === 0 ? (
        <Card className="ministry-card" styles={{ body: { padding: 48 } }}>
          <Empty
            description={
              minutes.length === 0
                ? 'Chưa có biên bản cuộc họp nào.'
                : 'Không tìm thấy biên bản phù hợp với bộ lọc.'
            }
          >
            {!isPresentation && minutes.length === 0 && (
              <Button type="primary" icon={<Plus size={15} />} onClick={handleCreateNew}>
                Tạo biên bản họp đầu tiên
              </Button>
            )}
          </Empty>
        </Card>
      ) : (
        <Row gutter={[14, 14]}>
          {filteredMinutes.map((minute) => {
            const doneCount = minute.actionItems.filter((a) => a.completed).length;
            const totalActions = minute.actionItems.length;
            return (
              <Col xs={24} xl={12} xxl={8} key={minute.id}>
                <Card
                  className="ministry-card ministry-card-hover"
                  style={{ height: '100%' }}
                  styles={{
                    body: {
                      padding: 18,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                    },
                  }}
                >
                  <div>
                    {/* Top Tags */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 8,
                      }}
                    >
                      <Space size={6}>
                        <Tag
                          color="blue"
                          icon={<Calendar size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />}
                          style={{ borderRadius: 999, margin: 0, fontWeight: 600 }}
                        >
                          {formatDateVN(minute.meetingDate)}
                        </Tag>
                        <Tag
                          color={minute.status === 'Đã chốt' ? 'success' : 'warning'}
                          style={{ borderRadius: 999, margin: 0, fontWeight: 600 }}
                        >
                          {minute.status}
                        </Tag>
                      </Space>

                      <Space size={2}>
                        <Button
                          size="small"
                          type="text"
                          icon={<Printer size={14} />}
                          onClick={() => handleExportPdf(minute)}
                          title="Xuất PDF biên bản"
                        />
                        <Button
                          size="small"
                          type="text"
                          icon={<Edit2 size={14} />}
                          onClick={() => handleOpenMinute(minute)}
                          title={isPresentation ? 'Xem chi tiết' : 'Chỉnh sửa'}
                        />
                        {!isPresentation && (
                          <Popconfirm
                            title="Xóa biên bản họp này?"
                            okText="Xóa"
                            cancelText="Hủy"
                            onConfirm={() => handleDeleteMinute(minute.id)}
                          >
                            <Button size="small" type="text" danger icon={<Trash2 size={14} />} />
                          </Popconfirm>
                        )}
                      </Space>
                    </div>

                    {/* Title */}
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: 15.5,
                        marginBottom: 6,
                        cursor: 'pointer',
                      }}
                      onClick={() => handleOpenMinute(minute)}
                    >
                      {minute.title}
                    </div>

                    {/* Meta: Chairperson & Attendees */}
                    <Space wrap size={12} style={{ fontSize: 12.5, marginBottom: 10 }}>
                      <Text type="secondary">
                        <UserCheck size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                        Chủ trì: <Text strong>{minute.chairperson || '—'}</Text>
                      </Text>
                      <Text type="secondary">
                        <Users size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                        Tham dự: <Text strong>{minute.attendees.length} người</Text>
                      </Text>
                    </Space>

                    {/* Snapshot pill */}
                    {minute.snapshot && (
                      <div
                        style={{
                          padding: '6px 12px',
                          borderRadius: 12,
                          background: 'var(--surface-subtle)',
                          fontSize: 12,
                          marginBottom: 10,
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 10,
                        }}
                      >
                        <span>
                          Tổng TNSV: <strong>{minute.snapshot.totalYouth}</strong>
                        </span>
                        <span style={{ color: '#10b981' }}>
                          Có mặt: <strong>{minute.snapshot.presentCount}</strong>
                        </span>
                        <span style={{ color: '#f59e0b' }}>
                          Vắng: <strong>{minute.snapshot.absentCount}</strong>
                        </span>
                      </div>
                    )}

                    {/* Decisions / Discussion Preview */}
                    {(minute.decisions || minute.discussion) && (
                      <Paragraph
                        ellipsis={{ rows: 2 }}
                        type="secondary"
                        style={{ fontSize: 12.5, marginBottom: 10 }}
                      >
                        {minute.decisions || minute.discussion}
                      </Paragraph>
                    )}

                    {/* Action Items Checklist Preview */}
                    {totalActions > 0 && (
                      <div
                        style={{
                          borderTop: '1px solid var(--border-subtle)',
                          paddingTop: 10,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 6,
                          }}
                        >
                          <Text strong style={{ fontSize: 12.5 }}>
                            <ClipboardList
                              size={13}
                              style={{ marginRight: 5, verticalAlign: 'middle' }}
                            />
                            Việc cần làm ({doneCount}/{totalActions})
                          </Text>
                        </div>
                        <Space direction="vertical" size={4} style={{ width: '100%' }}>
                          {minute.actionItems.slice(0, 4).map((act) => (
                            <div
                              key={act.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 8,
                                fontSize: 12.5,
                              }}
                            >
                              <Checkbox
                                checked={act.completed}
                                disabled={isPresentation}
                                onChange={() => handleQuickToggleAction(minute.id, act.id)}
                                style={{
                                  textDecoration: act.completed ? 'line-through' : 'none',
                                  opacity: act.completed ? 0.65 : 1,
                                }}
                              >
                                <span>{act.title || '(Chưa đặt tên việc)'}</span>
                              </Checkbox>
                              <Text type="secondary" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                                {act.assignee}
                              </Text>
                            </div>
                          ))}
                          {totalActions > 4 && (
                            <Text type="secondary" style={{ fontSize: 11.5 }}>
                              +{totalActions - 4} đầu việc khác...
                            </Text>
                          )}
                        </Space>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <Button size="small" onClick={() => handleOpenMinute(minute)}>
                      {isPresentation ? 'Xem biên bản' : 'Mở & Chỉnh sửa'}
                    </Button>
                  </div>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      {/* Detail / Edit Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width="100%"
        styles={{
          body: {
            padding: isMobile ? '16px' : '20px 32px',
          },
        }}
        title={
          <Space>
            <FileText size={18} color="#2563eb" />
            <span>
              {isPresentation
                ? editingDraft?.title || 'Chi tiết biên bản họp'
                : isCreatingNew
                ? 'Tạo biên bản họp mới'
                : 'Chỉnh sửa biên bản họp'}
            </span>
          </Space>
        }
        extra={
          editingDraft && (
            <Space>
              <Button
                icon={<Printer size={15} />}
                onClick={() => handleExportPdf(editingDraft)}
              >
                Xuất PDF
              </Button>
              {!isPresentation && (
                <>
                  <Button
                    icon={<Save size={15} />}
                    onClick={() => handleSaveMinute('Nháp')}
                  >
                    Lưu nháp
                  </Button>
                  <Button
                    type="primary"
                    icon={<CheckCircle2 size={15} />}
                    onClick={() => handleSaveMinute('Đã chốt')}
                  >
                    Chốt biên bản
                  </Button>
                </>
              )}
            </Space>
          )
        }
      >
        {editingDraft && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {/* Carry-over Banner */}
            {isCreatingNew && carriedCount > 0 && (
              <Alert
                type="info"
                showIcon
                icon={<History size={16} />}
                style={{ borderRadius: 16 }}
                message={`Đã tự động kế thừa ${carriedCount} việc chưa hoàn thành từ buổi họp ngày ${formatDateVN(
                  carriedFromDate || '',
                )}`}
                description="Cả nhóm có thể rà soát và đánh dấu hoàn thành ngay bên dưới."
              />
            )}

            {/* Snapshot Card */}
            <Card
              size="small"
              className="ministry-card"
              style={{ background: 'var(--surface-subtle)' }}
              styles={{ body: { padding: '12px 16px' } }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <Text strong style={{ fontSize: 13, display: 'block' }}>
                    Snapshot số liệu điểm danh tại thời điểm họp
                    {editingDraft.snapshot?.weekLabel
                      ? ` (${editingDraft.snapshot.weekLabel})`
                      : ''}
                  </Text>
                  <Space size={16} style={{ marginTop: 4 }}>
                    <span>
                      Tổng TNSV: <strong>{editingDraft.snapshot?.totalYouth ?? 0}</strong>
                    </span>
                    <span style={{ color: '#10b981' }}>
                      Có mặt: <strong>{editingDraft.snapshot?.presentCount ?? 0}</strong>
                    </span>
                    <span style={{ color: '#f59e0b' }}>
                      Vắng mặt: <strong>{editingDraft.snapshot?.absentCount ?? 0}</strong>
                    </span>
                  </Space>
                </div>
                {!isPresentation && (
                  <Button
                    size="small"
                    onClick={() =>
                      setEditingDraft({
                        ...editingDraft,
                        snapshot: buildCurrentSnapshot(),
                      })
                    }
                  >
                    Cập nhật snapshot hiện tại
                  </Button>
                )}
              </div>
            </Card>

            {/* General Info */}
            <Row gutter={[12, 12]}>
              <Col xs={24} md={14}>
                <Text strong style={{ fontSize: 12.5, display: 'block', marginBottom: 4 }}>
                  Tiêu đề buổi họp
                </Text>
                <Input
                  disabled={isPresentation}
                  value={editingDraft.title}
                  onChange={(e) =>
                    setEditingDraft({ ...editingDraft, title: e.target.value })
                  }
                  placeholder="Ví dụ: Họp Ban Điều Hành Tháng 12..."
                />
              </Col>
              <Col xs={12} md={5}>
                <Text strong style={{ fontSize: 12.5, display: 'block', marginBottom: 4 }}>
                  Ngày họp
                </Text>
                <Input
                  type="date"
                  disabled={isPresentation}
                  value={editingDraft.meetingDate}
                  onChange={(e) =>
                    setEditingDraft({ ...editingDraft, meetingDate: e.target.value })
                  }
                />
              </Col>
              <Col xs={12} md={5}>
                <Text strong style={{ fontSize: 12.5, display: 'block', marginBottom: 4 }}>
                  Trạng thái
                </Text>
                <Select
                  style={{ width: '100%' }}
                  disabled={isPresentation}
                  value={editingDraft.status}
                  onChange={(val: MeetingMinuteStatus) =>
                    setEditingDraft({ ...editingDraft, status: val })
                  }
                  options={[
                    { label: 'Nháp', value: 'Nháp' },
                    { label: 'Đã chốt', value: 'Đã chốt' },
                  ]}
                />
              </Col>

              <Col xs={24} md={10}>
                <Text strong style={{ fontSize: 12.5, display: 'block', marginBottom: 4 }}>
                  Người chủ trì
                </Text>
                <Select
                  showSearch
                  style={{ width: '100%' }}
                  disabled={isPresentation}
                  value={editingDraft.chairperson || undefined}
                  onChange={(val) =>
                    setEditingDraft({ ...editingDraft, chairperson: val })
                  }
                  options={attendeeOptions}
                  placeholder="Chọn người chủ trì..."
                />
              </Col>
              <Col xs={24} md={14}>
                <Text strong style={{ fontSize: 12.5, display: 'block', marginBottom: 4 }}>
                  Thành viên tham dự (từ danh sách Anh chị em phụng sự)
                </Text>
                <Select
                  mode="tags"
                  style={{ width: '100%' }}
                  disabled={isPresentation}
                  value={editingDraft.attendees}
                  onChange={(vals) =>
                    setEditingDraft({ ...editingDraft, attendees: vals })
                  }
                  options={attendeeOptions}
                  placeholder="Chọn anh chị em phụng sự tham dự..."
                />
              </Col>
            </Row>

            {/* Discussion & Decisions */}
            <Row gutter={[20, 20]}>
              <Col xs={24}>
                <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 6 }}>
                  Nội dung thảo luận
                </Text>
                <Input.TextArea
                  autoSize={{ minRows: 8, maxRows: 24 }}
                  style={{ fontSize: 15, lineHeight: 1.6 }}
                  disabled={isPresentation}
                  value={editingDraft.discussion}
                  onChange={(e) =>
                    setEditingDraft({ ...editingDraft, discussion: e.target.value })
                  }
                  placeholder="Tóm tắt các ý kiến, tình hình chăm sóc, góp ý..."
                />
              </Col>
              <Col xs={24}>
                <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 6 }}>
                  Quyết định đã chốt
                </Text>
                <Input.TextArea
                  autoSize={{ minRows: 8, maxRows: 24 }}
                  style={{ fontSize: 15, lineHeight: 1.6 }}
                  disabled={isPresentation}
                  value={editingDraft.decisions}
                  onChange={(e) =>
                    setEditingDraft({ ...editingDraft, decisions: e.target.value })
                  }
                  placeholder="Các phương án, lịch trình, ngân sách đã thống nhất..."
                />
              </Col>
            </Row>

            {/* Action Items */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <Text strong style={{ fontSize: 14 }}>
                  Phân công việc cần làm (Action Items)
                </Text>
                {!isPresentation && (
                  <Button
                    size="small"
                    type="dashed"
                    icon={<Plus size={14} />}
                    onClick={handleAddActionItem}
                  >
                    Thêm đầu việc
                  </Button>
                )}
              </div>

              {editingDraft.actionItems.length === 0 ? (
                <Card size="small" style={{ borderRadius: 16, textAlign: 'center' }}>
                  <Text type="secondary" style={{ fontSize: 12.5 }}>
                    Chưa có đầu việc cần làm nào trong biên bản này.
                  </Text>
                </Card>
              ) : (
                <Space direction="vertical" size={8} style={{ width: '100%' }}>
                  {editingDraft.actionItems.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 14,
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <Checkbox
                        checked={item.completed}
                        disabled={isPresentation}
                        onChange={(e) =>
                          handleUpdateActionItem(item.id, { completed: e.target.checked })
                        }
                      />
                      <div style={{ flex: '2 1 220px' }}>
                        <Input
                          size="small"
                          disabled={isPresentation}
                          value={item.title}
                          placeholder="Nội dung đầu việc..."
                          onChange={(e) =>
                            handleUpdateActionItem(item.id, { title: e.target.value })
                          }
                        />
                        {item.carriedFromDate && (
                          <Tag
                            color="orange"
                            style={{ borderRadius: 999, fontSize: 10.5, marginTop: 4 }}
                          >
                            Kế thừa từ {formatDateVN(item.carriedFromDate)}
                          </Tag>
                        )}
                      </div>
                      <Select
                        size="small"
                        showSearch
                        disabled={isPresentation}
                        value={item.assignee || undefined}
                        onChange={(val) =>
                          handleUpdateActionItem(item.id, { assignee: val })
                        }
                        options={attendeeOptions}
                        placeholder="Người phụ trách"
                        style={{ flex: '1 1 140px' }}
                      />
                      <Input
                        size="small"
                        type="date"
                        disabled={isPresentation}
                        value={item.deadline}
                        onChange={(e) =>
                          handleUpdateActionItem(item.id, { deadline: e.target.value })
                        }
                        style={{ width: 135 }}
                      />
                      {!isPresentation && (
                        <Button
                          size="small"
                          type="text"
                          danger
                          icon={<Trash2 size={14} />}
                          onClick={() => handleRemoveActionItem(item.id)}
                        />
                      )}
                    </div>
                  ))}
                </Space>
              )}
            </div>
          </Space>
        )}
      </Drawer>
    </div>
  );
};
