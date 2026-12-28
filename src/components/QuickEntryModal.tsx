import React, { useEffect, useRef, useState } from 'react';
import {
  App as AntdApp,
  Button,
  Checkbox,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  ClipboardPaste,
  FileSpreadsheet,
  Plus,
  Save,
  TableProperties,
  Trash2,
  Upload,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  BUDGET_CATEGORIES,
  DEPARTMENTS,
  EVENT_FREQUENCIES,
  GOAL_CATEGORIES,
  MEMBER_CATEGORIES,
  MEMBER_GROUPS,
  MEMBER_ROLES,
  WEEKLY_PRACTICE_ITEMS,
} from '../data/mockData';
import type {
  AttendanceMetric,
  BudgetItem,
  BudgetStatus,
  CareStatus,
  CoordinationTask,
  EventFrequency,
  EventQuarter,
  EventStatus,
  Member,
  MemberCategory,
  MemberStatus,
  MinistryEvent,
  MinistryGoal,
  ReportData,
  StudentCareRecord,
  TaskPriority,
  TaskStatus,
} from '../types/report';
import type { RolePermissions } from '../services/rbacStorage';
import { createId } from '../utils/format';

const { Text } = Typography;

interface QuickEntryModalProps {
  open: boolean;
  data: ReportData;
  permissions?: RolePermissions;
  onApply: (nextData: ReportData) => void;
  onCancel: () => void;
}

export const QuickEntryModal: React.FC<QuickEntryModalProps> = ({
  open,
  data,
  permissions,
  onApply,
  onCancel,
}) => {
  const { message } = AntdApp.useApp();
  const [draft, setDraft] = useState<ReportData>(data);
  const [activeSheet, setActiveSheet] = useState<string>('members');
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteCategory, setPasteCategory] = useState<MemberCategory>('Sinh viên');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isTabAllowed = (key: string) => {
    if (!permissions) return true;
    switch (key) {
      case 'members':
      case 'care':
        return permissions.canEditSlide1;
      case 'events':
      case 'tasks':
        return permissions.canEditSlide3;
      case 'budgets':
        return permissions.canEditSlide4;
      case 'goals':
        return permissions.canEditSlide5;
      case 'metrics':
        return permissions.canManageRbac;
      default:
        return false;
    }
  };

  useEffect(() => {
    if (open) {
      setDraft(JSON.parse(JSON.stringify(data)) as ReportData);
      const tabOrder = ['members', 'events', 'tasks', 'budgets', 'goals', 'care', 'metrics'];
      if (!isTabAllowed(activeSheet)) {
        const firstAllowed = tabOrder.find((k) => isTabAllowed(k));
        if (firstAllowed) setActiveSheet(firstAllowed);
      }
    }
  }, [open, data]);

  // Helpers to update a single item in a sheet
  const updateMember = (id: string, patch: Partial<Member>) => {
    setDraft((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const updateEvent = (id: string, patch: Partial<MinistryEvent>) => {
    setDraft((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const updateTask = (id: string, patch: Partial<CoordinationTask>) => {
    setDraft((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const updateBudget = (id: string, patch: Partial<BudgetItem>) => {
    setDraft((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const updateGoal = (id: string, patch: Partial<MinistryGoal>) => {
    setDraft((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  };

  const updateCare = (id: string, patch: Partial<StudentCareRecord>) => {
    setDraft((prev) => ({
      ...prev,
      careRecords: prev.careRecords.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const isManualMember = (m: Member) => Boolean(m.isManual || m.id.startsWith('mem-'));

  // Add new blank row for the active sheet
  const handleAddRow = () => {
    if (activeSheet === 'members') {
      const row: Member = {
        id: createId('mem'),
        isManual: true,
        fullName: '',
        phone: '',
        category: 'Sinh viên',
        group: MEMBER_GROUPS[0],
        role: 'Thành viên',
        status: 'Đang sinh hoạt',
        schoolOrJob: '',
        joinDate: new Date().toISOString().slice(0, 10),
      };
      setDraft((p) => ({ ...p, members: [row, ...p.members] }));
    } else if (activeSheet === 'events') {
      const row: MinistryEvent = {
        id: createId('evt'),
        title: '',
        frequency: 'Tuần',
        quarter: 'Quý I',
        month: 1,
        dateRange: '',
        location: '',
        leadPerson: '',
        expectedParticipants: 50,
        status: 'Kế hoạch',
        description: '',
        objectives: [],
      };
      setDraft((p) => ({ ...p, events: [...p.events, row] }));
    } else if (activeSheet === 'tasks') {
      const row: CoordinationTask = {
        id: createId('tsk'),
        eventId: draft.events[0]?.id || '',
        title: '',
        department: DEPARTMENTS[0],
        assignee: '',
        status: 'Chờ xử lý',
        deadline: new Date().toISOString().slice(0, 10),
        priority: 'Trung bình',
      };
      setDraft((p) => ({ ...p, tasks: [row, ...p.tasks] }));
    } else if (activeSheet === 'budgets') {
      const row: BudgetItem = {
        id: createId('bdg'),
        eventId: draft.events[0]?.id || '',
        itemName: '',
        category: BUDGET_CATEGORIES[0],
        estimatedAmount: 0,
        actualAmount: 0,
        status: 'Chưa chi',
      };
      setDraft((p) => ({ ...p, budgets: [row, ...p.budgets] }));
    } else if (activeSheet === 'goals') {
      const row: MinistryGoal = {
        id: createId('goal'),
        title: '',
        category: GOAL_CATEGORIES[0],
        unit: 'Người',
        targetValue: 50,
        actualValue: 0,
      };
      setDraft((p) => ({ ...p, goals: [...p.goals, row] }));
    } else if (activeSheet === 'care') {
      const existingIds = new Set(draft.careRecords.map((r) => r.studentId));
      const nextMember = draft.members.find((m) => !existingIds.has(m.id)) || draft.members[0];
      if (!nextMember) return;
      const row: StudentCareRecord = {
        id: createId('care'),
        studentId: nextMember.id,
        caretakerId: undefined,
        careStatus: 'Chưa được chăm sóc',
        practices: {
          cauNguyen: false,
          phucAm: false,
          tuGia: false,
          toNho: false,
          banChua: false,
          noiTienTri: false,
          nghienCuuSuSong: false,
        },
        rewardClaimed: false,
      };
      setDraft((p) => ({ ...p, careRecords: [row, ...p.careRecords] }));
    }
  };

  // Bulk paste from Excel / Word for members
  const handleBulkPasteMembers = () => {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      message.warning('Vui lòng dán ít nhất 1 dòng dữ liệu');
      return;
    }

    const newMembers: Member[] = lines.map((line) => {
      // Split by tab (Excel/Word table) or comma/semicolon
      const cols = line.includes('\t')
        ? line.split('\t').map((c) => c.trim())
        : line.split(/[;|,]/).map((c) => c.trim());

      return {
        id: createId('mem'),
        fullName: cols[0] || 'Chưa rõ tên',
        phone: cols[1] || '',
        schoolOrJob: cols[2] || '',
        category: pasteCategory,
        group: MEMBER_GROUPS[0],
        role: cols[3] || 'Thành viên',
        status: 'Đang sinh hoạt',
        joinDate: new Date().toISOString().slice(0, 10),
        isManual: true,
      };
    });

    setDraft((prev) => ({
      ...prev,
      members: [...newMembers, ...prev.members],
    }));
    setPasteText('');
    setPasteModalOpen(false);
    setActiveSheet('members');
    message.success(`Đã thêm nhanh ${newMembers.length} thành viên vào bảng!`);
  };

  // Import from Excel (.xlsx) matching the 7-sheet export format
  const handleImportExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });

      const nextDraft: ReportData = { ...draft };

      if (wb.Sheets['Danh_Sach']) {
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets['Danh_Sach']);
        if (rows.length > 0) {
          nextDraft.members = rows.map((r) => ({
            id: createId('mem'),
            fullName: String(r['Họ và Tên'] || r['Ho va Ten'] || ''),
            category: (MEMBER_CATEGORIES.includes(r['Phân loại danh sách'] as MemberCategory)
              ? r['Phân loại danh sách']
              : 'Sinh viên') as MemberCategory,
            phone: String(r['Số điện thoại'] || ''),
            group: String(r['Tổ / Nhóm'] || MEMBER_GROUPS[0]),
            role: String(r['Vai trò'] || 'Thành viên'),
            status: (['Đang sinh hoạt', 'Mới', 'Tạm vắng'].includes(String(r['Trạng thái']))
              ? r['Trạng thái']
              : 'Đang sinh hoạt') as MemberStatus,
            schoolOrJob: String(r['Trường / Nơi làm việc'] || ''),
            joinDate: String(r['Ngày tham gia'] || new Date().toISOString().slice(0, 10)),
            note: String(r['Ghi chú'] || ''),
          }));
        }
      }

      if (wb.Sheets['So_Lieu']) {
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets['So_Lieu']);
        if (rows.length > 0) {
          nextDraft.metrics = rows.map((r, i) => ({
            id: `m-${i + 1}`,
            period: String(r['Tháng'] || `T${i + 1}`),
            quarter: (['Q1', 'Q2', 'Q3', 'Q4'].includes(String(r['Quý']))
              ? r['Quý']
              : 'Q1') as AttendanceMetric['quarter'],
            totalRegistered: Number(r['Tổng quân số'] || 0),
            avgAttendance: Number(r['Tham gia trung bình'] || 0),
            newStudents: Number(r['Sinh viên mới'] || 0),
            retentionRate: Number(r['Tỷ lệ duy trì (%)'] || 0),
          }));
        }
      }

      if (wb.Sheets['Ket_Qua']) {
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets['Ket_Qua']);
        if (rows.length > 0) {
          nextDraft.goals = rows.map((r) => ({
            id: createId('goal'),
            category: String(r['Hạng mục'] || GOAL_CATEGORIES[0]),
            title: String(r['Mục tiêu / Chỉ tiêu'] || ''),
            unit: String(r['Đơn vị'] || 'Người'),
            targetValue: Number(r['Chỉ tiêu đề ra'] || 0),
            actualValue: Number(r['Thực tế đạt được'] || 0),
            note: String(r['Ghi chú'] || ''),
          }));
        }
      }

      setDraft(nextDraft);
      message.success('Đã nạp dữ liệu từ file Excel vào bảng tính! Bấm "Áp dụng & Tổng hợp" để lưu.');
    } catch {
      message.error('Không thể đọc file Excel. Vui lòng kiểm tra định dạng .xlsx');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const eventOptions = draft.events.map((e) => ({
    label: `${e.frequency}: ${e.title || '(Chưa đặt tên)'}`,
    value: e.id,
  }));

  const memberOptions = draft.members.map((m) => ({
    label: m.fullName || m.id,
    value: m.id,
  }));

  const caretakerOptions = draft.members
    .filter(
      (m) =>
        m.category === 'Anh chị em phụng sự' ||
        m.role === 'Trưởng ban' ||
        m.role === 'Phó ban' ||
        m.role === 'Tổ trưởng',
    )
    .map((m) => ({ label: m.fullName || m.id, value: m.id }));

  return (
    <>
      <Modal
        open={open}
        onCancel={onCancel}
        width="96vw"
        style={{ top: 18 }}
        title={
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              paddingRight: 28,
            }}
          >
            <Space size={8}>
              <TableProperties size={20} color="#2563eb" />
              <span style={{ fontWeight: 800 }}>
                Bảng Nhập Liệu Nhanh (Giống Excel – Tự động tổng hợp toàn báo cáo)
              </span>
            </Space>
            <Space wrap>
              {(!permissions || permissions.canManageRbac) && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    style={{ display: 'none' }}
                    onChange={handleImportExcelFile}
                  />
                  <Button
                    size="small"
                    icon={<Upload size={14} />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Nạp từ file Excel (.xlsx)
                  </Button>
                </>
              )}
              {(!permissions || permissions.canEditSlide1) && (
                <Button
                  size="small"
                  icon={<ClipboardPaste size={14} />}
                  onClick={() => setPasteModalOpen(true)}
                >
                  Dán nhanh từ Word / Excel
                </Button>
              )}
              {activeSheet !== 'metrics' && isTabAllowed(activeSheet) && (
                <Button
                  size="small"
                  type="dashed"
                  icon={<Plus size={14} />}
                  onClick={handleAddRow}
                >
                  Thêm dòng
                </Button>
              )}
            </Space>
          </div>
        }
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Mẹo: Gõ trực tiếp vào từng ô như Excel. Khi bấm "Áp dụng & Tổng hợp", mọi biểu đồ,
              tài chính và tiến độ sẽ tự tính lại.
            </Text>
            <Space>
              <Button onClick={onCancel}>Đóng</Button>
              <Button
                type="primary"
                icon={<Save size={15} />}
                onClick={() => {
                  onApply(draft);
                  message.success('Đã lưu và tổng hợp toàn bộ dữ liệu vào báo cáo!');
                }}
              >
                Áp dụng & Tổng hợp báo cáo
              </Button>
            </Space>
          </div>
        }
      >
        <Tabs
          activeKey={activeSheet}
          onChange={setActiveSheet}
          type="card"
          items={[
            {
              key: 'members',
              label: `1. Danh sách (${draft.members.length})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  scroll={{ x: 1050, y: '56vh' }}
                  dataSource={draft.members}
                  columns={[
                    {
                      title: 'Họ và Tên',
                      width: 210,
                      render: (_, r) =>
                        isManualMember(r) ? (
                          <Input
                            size="small"
                            value={r.fullName}
                            placeholder="Họ và tên..."
                            onChange={(e) => updateMember(r.id, { fullName: e.target.value })}
                          />
                        ) : (
                          <Space size={6}>
                            <Text strong style={{ fontSize: 12.5 }}>{r.fullName}</Text>
                            <Tag color="blue" style={{ borderRadius: 999, fontSize: 10, margin: 0 }}>
                              Điểm danh
                            </Tag>
                          </Space>
                        ),
                    },
                    {
                      title: 'Phân loại danh sách',
                      width: 175,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.category}
                          onChange={(v) => updateMember(r.id, { category: v })}
                          options={MEMBER_CATEGORIES.map((c) => ({ label: c, value: c }))}
                        />
                      ),
                    },
                    {
                      title: 'Số điện thoại',
                      width: 130,
                      render: (_, r) =>
                        isManualMember(r) ? (
                          <Input
                            size="small"
                            value={r.phone}
                            placeholder="09xx..."
                            onChange={(e) => updateMember(r.id, { phone: e.target.value })}
                          />
                        ) : (
                          <Text type="secondary" style={{ fontSize: 12.5 }}>{r.phone || '—'}</Text>
                        ),
                    },
                    {
                      title: 'Tổ / Nhóm',
                      width: 160,
                      render: (_, r) =>
                        isManualMember(r) ? (
                          <Select
                            size="small"
                            style={{ width: '100%' }}
                            value={r.group}
                            onChange={(v) => updateMember(r.id, { group: v })}
                            options={MEMBER_GROUPS.map((g) => ({ label: g, value: g }))}
                          />
                        ) : (
                          <Tag style={{ borderRadius: 999, margin: 0 }}>{r.group}</Tag>
                        ),
                    },
                    {
                      title: 'Vai trò',
                      width: 145,
                      render: (_, r) =>
                        isManualMember(r) ? (
                          <Select
                            size="small"
                            style={{ width: '100%' }}
                            value={r.role}
                            onChange={(v) => updateMember(r.id, { role: v })}
                            options={MEMBER_ROLES.map((role) => ({ label: role, value: role }))}
                          />
                        ) : (
                          <Text style={{ fontSize: 12.5 }}>{r.role}</Text>
                        ),
                    },
                    {
                      title: 'Trường / Nơi làm việc / Phòng NSV',
                      width: 210,
                      render: (_, r) =>
                        isManualMember(r) ? (
                          <Input
                            size="small"
                            value={r.schoolOrJob}
                            onChange={(e) => updateMember(r.id, { schoolOrJob: e.target.value })}
                          />
                        ) : (
                          <Text type="secondary" style={{ fontSize: 12 }}>{r.schoolOrJob || '—'}</Text>
                        ),
                    },
                    {
                      title: 'Trạng thái',
                      width: 135,
                      render: (_, r) =>
                        isManualMember(r) ? (
                          <Select
                            size="small"
                            style={{ width: '100%' }}
                            value={r.status}
                            onChange={(v: MemberStatus) => updateMember(r.id, { status: v })}
                            options={[
                              { label: 'Đang sinh hoạt', value: 'Đang sinh hoạt' },
                              { label: 'Mới', value: 'Mới' },
                              { label: 'Tạm vắng', value: 'Tạm vắng' },
                            ]}
                          />
                        ) : (
                          <Tag style={{ borderRadius: 999, margin: 0 }}>{r.status}</Tag>
                        ),
                    },
                    {
                      title: '',
                      width: 44,
                      render: (_, r) =>
                        isManualMember(r) ? (
                          <Popconfirm
                            title="Xóa thành viên thủ công này?"
                            onConfirm={() =>
                              setDraft((p) => ({
                                ...p,
                                members: p.members.filter((m) => m.id !== r.id),
                              }))
                            }
                          >
                            <Button size="small" type="text" danger icon={<Trash2 size={13} />} />
                          </Popconfirm>
                        ) : null,
                    },
                  ]}
                />
              ),
            },
            {
              key: 'metrics',
              label: `2. Số liệu (${draft.metrics.length} tháng • Chỉ đọc)`,
              children: (
                <Space direction="vertical" size={10} style={{ width: '100%' }}>
                  <Text type="secondary" style={{ fontSize: 12.5 }}>
                    Số liệu được đồng bộ tự động 100% từ API của App điểm danh (chế độ chỉ đọc,
                    không nhập tay).
                  </Text>
                  <Table
                    rowKey="id"
                    size="small"
                    pagination={false}
                    scroll={{ y: '50vh' }}
                    dataSource={draft.metrics}
                    columns={[
                      { title: 'Tháng', dataIndex: 'period', width: 90 },
                      { title: 'Quý', dataIndex: 'quarter', width: 80 },
                      { title: 'Tổng quân số', dataIndex: 'totalRegistered' },
                      { title: 'Tham gia trung bình', dataIndex: 'avgAttendance' },
                      { title: 'Sinh viên mới', dataIndex: 'newStudents' },
                      {
                        title: 'Tỷ lệ duy trì (%)',
                        dataIndex: 'retentionRate',
                        render: (v: number) => `${v}%`,
                      },
                    ]}
                  />
                </Space>
              ),
            },
            {
              key: 'events',
              label: `3. Sự kiện (${draft.events.length})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  scroll={{ x: 1050, y: '56vh' }}
                  dataSource={draft.events}
                  columns={[
                    {
                      title: 'Chu kỳ',
                      width: 110,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.frequency}
                          onChange={(v: EventFrequency) => updateEvent(r.id, { frequency: v })}
                          options={EVENT_FREQUENCIES.map((f) => ({ label: f, value: f }))}
                        />
                      ),
                    },
                    {
                      title: 'Tên sự kiện / Buổi nhóm',
                      width: 240,
                      render: (_, r) => (
                        <Input
                          size="small"
                          value={r.title}
                          onChange={(e) => updateEvent(r.id, { title: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Thời gian',
                      width: 165,
                      render: (_, r) => (
                        <Input
                          size="small"
                          value={r.dateRange}
                          onChange={(e) => updateEvent(r.id, { dateRange: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Địa điểm',
                      width: 190,
                      render: (_, r) => (
                        <Input
                          size="small"
                          value={r.location}
                          onChange={(e) => updateEvent(r.id, { location: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Phụ trách',
                      width: 140,
                      render: (_, r) => (
                        <Input
                          size="small"
                          value={r.leadPerson}
                          onChange={(e) => updateEvent(r.id, { leadPerson: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Quý',
                      width: 90,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.quarter}
                          onChange={(v: EventQuarter) => updateEvent(r.id, { quarter: v })}
                          options={(['Quý I', 'Quý II', 'Quý III', 'Quý IV'] as EventQuarter[]).map(
                            (q) => ({ label: q, value: q }),
                          )}
                        />
                      ),
                    },
                    {
                      title: 'Trạng thái',
                      width: 135,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.status}
                          onChange={(v: EventStatus) => updateEvent(r.id, { status: v })}
                          options={[
                            { label: 'Đã hoàn thành', value: 'Đã hoàn thành' },
                            { label: 'Đang chuẩn bị', value: 'Đang chuẩn bị' },
                            { label: 'Kế hoạch', value: 'Kế hoạch' },
                          ]}
                        />
                      ),
                    },
                    {
                      title: '',
                      width: 44,
                      render: (_, r) => (
                        <Button
                          size="small"
                          type="text"
                          danger
                          icon={<Trash2 size={13} />}
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              events: p.events.filter((ev) => ev.id !== r.id),
                            }))
                          }
                        />
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'tasks',
              label: `4. Phối hợp (${draft.tasks.length})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  scroll={{ x: 1020, y: '56vh' }}
                  dataSource={draft.tasks}
                  columns={[
                    {
                      title: 'Sự kiện liên kết',
                      width: 210,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.eventId}
                          onChange={(v) => updateTask(r.id, { eventId: v })}
                          options={eventOptions}
                        />
                      ),
                    },
                    {
                      title: 'Đầu việc phối hợp',
                      width: 250,
                      render: (_, r) => (
                        <Input
                          size="small"
                          value={r.title}
                          onChange={(e) => updateTask(r.id, { title: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Ban phụ trách',
                      width: 165,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.department}
                          onChange={(v) => updateTask(r.id, { department: v })}
                          options={DEPARTMENTS.map((d) => ({ label: d, value: d }))}
                        />
                      ),
                    },
                    {
                      title: 'Người thực hiện',
                      width: 140,
                      render: (_, r) => (
                        <Input
                          size="small"
                          value={r.assignee}
                          onChange={(e) => updateTask(r.id, { assignee: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Hạn chót',
                      width: 125,
                      render: (_, r) => (
                        <Input
                          size="small"
                          type="date"
                          value={r.deadline}
                          onChange={(e) => updateTask(r.id, { deadline: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Trạng thái',
                      width: 135,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.status}
                          onChange={(v: TaskStatus) => updateTask(r.id, { status: v })}
                          options={[
                            { label: 'Chờ xử lý', value: 'Chờ xử lý' },
                            { label: 'Đang thực hiện', value: 'Đang thực hiện' },
                            { label: 'Hoàn thành', value: 'Hoàn thành' },
                          ]}
                        />
                      ),
                    },
                    {
                      title: 'Ưu tiên',
                      width: 105,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.priority}
                          onChange={(v: TaskPriority) => updateTask(r.id, { priority: v })}
                          options={[
                            { label: 'Cao', value: 'Cao' },
                            { label: 'Trung bình', value: 'Trung bình' },
                            { label: 'Thấp', value: 'Thấp' },
                          ]}
                        />
                      ),
                    },
                    {
                      title: '',
                      width: 44,
                      render: (_, r) => (
                        <Button
                          size="small"
                          type="text"
                          danger
                          icon={<Trash2 size={13} />}
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              tasks: p.tasks.filter((t) => t.id !== r.id),
                            }))
                          }
                        />
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'budgets',
              label: `5. Kinh phí (${draft.budgets.length})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  scroll={{ x: 1020, y: '56vh' }}
                  dataSource={draft.budgets}
                  columns={[
                    {
                      title: 'Sự kiện liên kết',
                      width: 210,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.eventId}
                          onChange={(v) => updateBudget(r.id, { eventId: v })}
                          options={eventOptions}
                        />
                      ),
                    },
                    {
                      title: 'Khoản mục chi phí',
                      width: 240,
                      render: (_, r) => (
                        <Input
                          size="small"
                          value={r.itemName}
                          onChange={(e) => updateBudget(r.id, { itemName: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Hạng mục',
                      width: 175,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.category}
                          onChange={(v) => updateBudget(r.id, { category: v })}
                          options={BUDGET_CATEGORIES.map((c) => ({ label: c, value: c }))}
                        />
                      ),
                    },
                    {
                      title: 'Dự trù (VND)',
                      width: 135,
                      render: (_, r) => (
                        <InputNumber
                          size="small"
                          min={0}
                          step={100000}
                          style={{ width: '100%' }}
                          value={r.estimatedAmount}
                          onChange={(v) =>
                            updateBudget(r.id, { estimatedAmount: Number(v || 0) })
                          }
                        />
                      ),
                    },
                    {
                      title: 'Đã chi thực tế (VND)',
                      width: 140,
                      render: (_, r) => (
                        <InputNumber
                          size="small"
                          min={0}
                          step={100000}
                          style={{ width: '100%' }}
                          value={r.actualAmount}
                          onChange={(v) => updateBudget(r.id, { actualAmount: Number(v || 0) })}
                        />
                      ),
                    },
                    {
                      title: 'Trạng thái',
                      width: 130,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.status}
                          onChange={(v: BudgetStatus) => updateBudget(r.id, { status: v })}
                          options={[
                            { label: 'Chưa chi', value: 'Chưa chi' },
                            { label: 'Đang chi', value: 'Đang chi' },
                            { label: 'Đã quyết toán', value: 'Đã quyết toán' },
                          ]}
                        />
                      ),
                    },
                    {
                      title: '',
                      width: 44,
                      render: (_, r) => (
                        <Button
                          size="small"
                          type="text"
                          danger
                          icon={<Trash2 size={13} />}
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              budgets: p.budgets.filter((b) => b.id !== r.id),
                            }))
                          }
                        />
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'goals',
              label: `6. Mục tiêu (${draft.goals.length})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  scroll={{ x: 900, y: '56vh' }}
                  dataSource={draft.goals}
                  columns={[
                    {
                      title: 'Hạng mục',
                      width: 185,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.category}
                          onChange={(v) => updateGoal(r.id, { category: v })}
                          options={GOAL_CATEGORIES.map((c) => ({ label: c, value: c }))}
                        />
                      ),
                    },
                    {
                      title: 'Mục tiêu / Chỉ tiêu',
                      width: 270,
                      render: (_, r) => (
                        <Input
                          size="small"
                          value={r.title}
                          onChange={(e) => updateGoal(r.id, { title: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Đơn vị',
                      width: 100,
                      render: (_, r) => (
                        <Input
                          size="small"
                          value={r.unit}
                          onChange={(e) => updateGoal(r.id, { unit: e.target.value })}
                        />
                      ),
                    },
                    {
                      title: 'Chỉ tiêu',
                      width: 105,
                      render: (_, r) => (
                        <InputNumber
                          size="small"
                          min={1}
                          style={{ width: '100%' }}
                          value={r.targetValue}
                          onChange={(v) => updateGoal(r.id, { targetValue: Number(v || 1) })}
                        />
                      ),
                    },
                    {
                      title: 'Thực tế',
                      width: 105,
                      render: (_, r) => (
                        <InputNumber
                          size="small"
                          min={0}
                          style={{ width: '100%' }}
                          value={r.actualValue}
                          onChange={(v) => updateGoal(r.id, { actualValue: Number(v || 0) })}
                        />
                      ),
                    },
                    {
                      title: '',
                      width: 44,
                      render: (_, r) => (
                        <Button
                          size="small"
                          type="text"
                          danger
                          icon={<Trash2 size={13} />}
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              goals: p.goals.filter((g) => g.id !== r.id),
                            }))
                          }
                        />
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'care',
              label: `7. Chăm sóc tuần (${draft.careRecords.length})`,
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  scroll={{ x: 1080, y: '56vh' }}
                  dataSource={draft.careRecords}
                  columns={[
                    {
                      title: 'Sinh viên',
                      width: 175,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.studentId}
                          onChange={(v) => updateCare(r.id, { studentId: v })}
                          options={memberOptions}
                        />
                      ),
                    },
                    {
                      title: 'Người chăm sóc',
                      width: 175,
                      render: (_, r) => (
                        <Select
                          size="small"
                          allowClear
                          placeholder="Chưa chăm sóc"
                          style={{ width: '100%' }}
                          value={r.caretakerId}
                          onChange={(v) =>
                            updateCare(r.id, {
                              caretakerId: v,
                              careStatus: v ? 'Đã chăm sóc' : 'Chưa được chăm sóc',
                            })
                          }
                          options={caretakerOptions}
                        />
                      ),
                    },
                    {
                      title: 'Trạng thái',
                      width: 145,
                      render: (_, r) => (
                        <Select
                          size="small"
                          style={{ width: '100%' }}
                          value={r.careStatus}
                          onChange={(v: CareStatus) => updateCare(r.id, { careStatus: v })}
                          options={[
                            { label: 'Đã chăm sóc', value: 'Đã chăm sóc' },
                            { label: 'Đang theo dõi', value: 'Đang theo dõi' },
                            { label: 'Chưa được chăm sóc', value: 'Chưa được chăm sóc' },
                          ]}
                        />
                      ),
                    },
                    ...WEEKLY_PRACTICE_ITEMS.map((item) => ({
                      title: item.shortLabel,
                      align: 'center' as const,
                      width: 82,
                      render: (_: unknown, r: StudentCareRecord) => (
                        <Checkbox
                          checked={r.practices[item.key]}
                          onChange={(e) =>
                            updateCare(r.id, {
                              practices: { ...r.practices, [item.key]: e.target.checked },
                            })
                          }
                        />
                      ),
                    })),
                    {
                      title: 'Thưởng',
                      width: 90,
                      align: 'center',
                      render: (_, r) => {
                        const score = Object.values(r.practices).filter(Boolean).length;
                        const ok = score >= draft.careConfig.minPracticesForReward;
                        return ok ? <Tag color="gold">Đạt ({score}/7)</Tag> : `${score}/7`;
                      },
                    },
                  ]}
                />
              ),
            },
          ].filter((tab) => isTabAllowed(tab.key))}
        />
      </Modal>

      {/* Paste from Word / Excel Modal */}
      <Modal
        title={
          <Space>
            <FileSpreadsheet size={18} color="#10b981" />
            <span>Dán nhanh danh sách từ Word hoặc Excel</span>
          </Space>
        }
        open={pasteModalOpen}
        onOk={handleBulkPasteMembers}
        onCancel={() => setPasteModalOpen(false)}
        okText="Nhập vào danh sách"
        cancelText="Hủy"
      >
        <Space direction="vertical" size={10} style={{ width: '100%', marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12.5 }}>
            Copy các dòng từ Excel hoặc Word và dán vào ô dưới đây (mỗi người 1 dòng, các cột
            cách nhau bằng phím Tab hoặc dấu phẩy: <code>Họ tên, SĐT, Trường/Phòng NSV, Vai trò</code>).
          </Text>
          <div>
            <Text strong style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
              Phân loại cho nhóm vừa dán:
            </Text>
            <Select
              style={{ width: '100%' }}
              value={pasteCategory}
              onChange={setPasteCategory}
              options={MEMBER_CATEGORIES.map((c) => ({ label: c, value: c }))}
            />
          </div>
          <Input.TextArea
            rows={7}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={`Ví dụ:\nNguyễn Văn A\t0901234567\tĐH Bách Khoa\tSinh viên năm nhất\nTrần Thị B\t0912345678\tPhòng NSV 105\tThành viên`}
          />
        </Space>
      </Modal>
    </>
  );
};
