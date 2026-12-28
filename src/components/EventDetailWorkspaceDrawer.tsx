import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  App as AntdApp,
  Button,
  Card,
  Col,
  Drawer,
  Grid,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  Calendar,
  ClipboardPaste,
  FileSpreadsheet,
  FileText,
  MapPin,
  Plus,
  Save,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { DEPARTMENTS } from '../data/mockData';
import type {
  CoordinationTask,
  MinistryEvent,
  TaskPriority,
  TaskStatus,
} from '../types/report';
import { createId, formatVND } from '../utils/format';
import { RichWordEditor, stripHtmlToText } from './RichWordEditor';

const { Text } = Typography;
const { useBreakpoint } = Grid;

interface EventDetailWorkspaceDrawerProps {
  event: MinistryEvent | null;
  tasks: CoordinationTask[];
  isPresentation?: boolean;
  onClose: () => void;
  onSaveAndAggregate: (
    updatedEvent: MinistryEvent,
    updatedEventTasks: CoordinationTask[],
  ) => void;
}

const TASK_STATUSES: TaskStatus[] = ['Chờ xử lý', 'Đang thực hiện', 'Hoàn thành'];

export const EventDetailWorkspaceDrawer: React.FC<EventDetailWorkspaceDrawerProps> = ({
  event,
  tasks,
  isPresentation = false,
  onClose,
  onSaveAndAggregate,
}) => {
  const { message } = AntdApp.useApp();
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [richHtml, setRichHtml] = useState<string>('');
  const [draftTasks, setDraftTasks] = useState<CoordinationTask[]>([]);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (event) {
      setRichHtml(
        event.richContentHtml ||
          (event.description ? `<p>${event.description}</p>` : ''),
      );
      setDraftTasks(
        tasks
          .filter((t) => t.eventId === event.id)
          .map((t) => ({
            ...t,
            quantity: t.quantity ?? 1,
            unitPrice: t.unitPrice ?? 0,
            actualAmount: t.actualAmount ?? 0,
          })),
      );
    }
  }, [event, tasks]);

  const summary = useMemo(() => {
    const done = draftTasks.filter((t) => t.status === 'Hoàn thành').length;
    const inProgress = draftTasks.filter((t) => t.status === 'Đang thực hiện').length;
    const pending = draftTasks.filter((t) => t.status === 'Chờ xử lý').length;
    const totalEstimated = draftTasks.reduce(
      (s, t) => s + (t.quantity ?? 1) * (t.unitPrice ?? 0),
      0,
    );
    const totalActual = draftTasks.reduce((s, t) => s + (t.actualAmount ?? 0), 0);
    return { done, inProgress, pending, totalEstimated, totalActual };
  }, [draftTasks]);

  if (!event) return null;

  const updateRow = (id: string, patch: Partial<CoordinationTask>) => {
    setDraftTasks((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  };

  const handleAddRow = () => {
    const newRow: CoordinationTask = {
      id: createId('tsk'),
      eventId: event.id,
      title: '',
      department: DEPARTMENTS[0],
      assignee: '',
      status: 'Chờ xử lý',
      deadline: new Date().toISOString().slice(0, 10),
      priority: 'Trung bình',
      quantity: 1,
      unitPrice: 0,
      actualAmount: 0,
      note: '',
    };
    setDraftTasks((prev) => [...prev, newRow]);
  };

  const handlePasteExcelRows = () => {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      message.warning('Vui lòng dán ít nhất 1 dòng dữ liệu');
      return;
    }
    const newRows: CoordinationTask[] = lines.map((line) => {
      const cols = line.includes('\t')
        ? line.split('\t').map((c) => c.trim())
        : line.split(/[;|,]/).map((c) => c.trim());
      const qty = Number(cols[4]) || 1;
      const price = Number(String(cols[5] || '0').replace(/[^\d.-]/g, '')) || 0;
      const actual = Number(String(cols[6] || '0').replace(/[^\d.-]/g, '')) || 0;
      return {
        id: createId('tsk'),
        eventId: event.id,
        title: cols[0] || 'Hạng mục mới',
        department: DEPARTMENTS.includes(cols[1]) ? cols[1] : DEPARTMENTS[0],
        assignee: cols[2] || '',
        deadline: cols[3] || new Date().toISOString().slice(0, 10),
        quantity: qty,
        unitPrice: price,
        actualAmount: actual,
        status: 'Chờ xử lý',
        priority: 'Trung bình',
        note: cols[7] || '',
      };
    });
    setDraftTasks((prev) => [...prev, ...newRows]);
    setPasteText('');
    setPasteModalOpen(false);
    message.success(`Đã dán thêm ${newRows.length} dòng vào bảng chi tiết!`);
  };

  const handleExportEventExcel = () => {
    const rows = draftTasks.map((t, idx) => ({
      STT: idx + 1,
      'Hạng mục / Đầu việc': t.title,
      'Ban phụ trách': t.department,
      'Người làm': t.assignee,
      'Hạn chót': t.deadline,
      'Số lượng': t.quantity ?? 1,
      'Đơn giá (VND)': t.unitPrice ?? 0,
      'Thành tiền (VND)': (t.quantity ?? 1) * (t.unitPrice ?? 0),
      'Thực chi (VND)': t.actualAmount ?? 0,
      'Trạng thái': t.status,
      'Ghi chú': t.note || '',
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Chi_Tiet_Hoat_Dong');
    XLSX.writeFile(wb, `${event.id}_chi_tiet.xlsx`);
    message.success('Đã xuất file Excel cho hoạt động này');
  };

  const handleImportEventExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet);
      if (rows.length > 0) {
        const imported: CoordinationTask[] = rows.map((r) => ({
          id: createId('tsk'),
          eventId: event.id,
          title: String(r['Hạng mục / Đầu việc'] || r['Hạng mục'] || r['Đầu việc'] || ''),
          department: String(r['Ban phụ trách'] || DEPARTMENTS[0]),
          assignee: String(r['Người làm'] || r['Người thực hiện'] || ''),
          deadline: String(r['Hạn chót'] || new Date().toISOString().slice(0, 10)),
          quantity: Number(r['Số lượng'] ?? 1),
          unitPrice: Number(r['Đơn giá (VND)'] ?? r['Đơn giá'] ?? 0),
          actualAmount: Number(r['Thực chi (VND)'] ?? r['Thực chi'] ?? 0),
          status: (TASK_STATUSES.includes(String(r['Trạng thái']) as TaskStatus)
            ? r['Trạng thái']
            : 'Chờ xử lý') as TaskStatus,
          priority: 'Trung bình' as TaskPriority,
          note: String(r['Ghi chú'] || ''),
        }));
        setDraftTasks(imported);
        message.success(`Đã nhập ${imported.length} dòng từ file Excel!`);
      }
    } catch {
      message.error('Không thể đọc file Excel');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExportWordDoc = () => {
    const htmlDoc = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${event.title}</title></head>
      <body style="font-family: Arial, sans-serif;">
        <h1>${event.title}</h1>
        <p><strong>Chu kỳ:</strong> ${event.frequency} | <strong>Thời gian:</strong> ${event.dateRange} | <strong>Địa điểm:</strong> ${event.location} | <strong>Phụ trách:</strong> ${event.leadPerson}</p>
        <hr />
        ${richHtml || `<p>${event.description || ''}</p>`}
        <h2>Bảng chi tiết & Phối hợp</h2>
        <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;">
          <tr><th>STT</th><th>Hạng mục</th><th>Ban</th><th>Người làm</th><th>Hạn chót</th><th>Thành tiền</th><th>Trạng thái</th></tr>
          ${draftTasks
            .map(
              (t, i) =>
                `<tr><td>${i + 1}</td><td>${t.title}</td><td>${t.department}</td><td>${t.assignee}</td><td>${t.deadline}</td><td>${formatVND((t.quantity ?? 1) * (t.unitPrice ?? 0))}</td><td>${t.status}</td></tr>`,
            )
            .join('')}
        </table>
      </body></html>
    `;
    const blob = new Blob(['\ufeff', htmlDoc], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event.id}_noi_dung.doc`;
    a.click();
    URL.revokeObjectURL(url);
    message.success('Đã xuất file Word (.doc) cho hoạt động này');
  };

  const handleCommitSave = () => {
    const plainDesc = stripHtmlToText(richHtml);
    const updatedEvent: MinistryEvent = {
      ...event,
      richContentHtml: richHtml,
      description: plainDesc ? plainDesc.slice(0, 260) : event.description,
    };
    onSaveAndAggregate(updatedEvent, draftTasks);
    message.success('Đã lưu & tự động tổng hợp dữ liệu sang Phối hợp, Tài chính và Mục tiêu!');
    onClose();
  };

  return (
    <>
      <Drawer
        open={Boolean(event)}
        onClose={onClose}
        width={isMobile ? '100vw' : '86vw'}
        zIndex={1200}
        title={
          <div>
            <Space size={6} wrap style={{ marginBottom: 4 }}>
              <Tag color="blue" style={{ margin: 0 }}>
                {event.frequency}
              </Tag>
              <Tag style={{ margin: 0 }}>
                {event.quarter} • T{event.month}
              </Tag>
              <Tag color="geekblue" style={{ margin: 0 }}>
                {event.status}
              </Tag>
            </Space>
            <div style={{ fontSize: 17, fontWeight: 800 }}>{event.title}</div>
            <Space size={14} wrap style={{ fontSize: 12, fontWeight: 400, marginTop: 4 }}>
              <Text type="secondary">
                <Calendar size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                {event.dateRange}
              </Text>
              <Text type="secondary">
                <MapPin size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                {event.location}
              </Text>
              <Text type="secondary">
                <User size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                {event.leadPerson}
              </Text>
            </Space>
          </div>
        }
        footer={
          !isPresentation ? (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Text type="secondary" style={{ fontSize: 12 }}>
                Tổng hợp tự động: {summary.done}/{draftTasks.length} đầu việc xong • Dự trù{' '}
                <strong>{formatVND(summary.totalEstimated)}</strong> • Thực chi{' '}
                <strong>{formatVND(summary.totalActual)}</strong>
              </Text>
              <Space>
                <Button onClick={onClose}>Đóng</Button>
                <Button type="primary" icon={<Save size={15} />} onClick={handleCommitSave}>
                  Lưu & Tổng hợp
                </Button>
              </Space>
            </div>
          ) : null
        }
      >
        <Tabs
          defaultActiveKey="word"
          items={[
            {
              key: 'word',
              label: (
                <Space size={6}>
                  <FileText size={15} />
                  <span>Soạn thảo nội dung (Kiểu Word)</span>
                </Space>
              ),
              children: (
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <Text type="secondary" style={{ fontSize: 12.5 }}>
                      Soạn kịch bản chương trình, nội dung chia sẻ, biên bản họp hoặc lưu ý
                      phối hợp.
                    </Text>
                    <Button size="small" icon={<FileText size={14} />} onClick={handleExportWordDoc}>
                      Xuất file Word (.doc)
                    </Button>
                  </div>
                  <RichWordEditor
                    value={richHtml}
                    onChange={setRichHtml}
                    readOnly={isPresentation}
                  />
                </Space>
              ),
            },
            {
              key: 'excel',
              label: (
                <Space size={6}>
                  <FileSpreadsheet size={15} />
                  <span>Bảng chi tiết & Kinh phí (Kiểu Excel • {draftTasks.length})</span>
                </Space>
              ),
              children: (
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  {/* Live Auto-Aggregation Summary Bar */}
                  <Row gutter={[10, 10]}>
                    <Col xs={12} sm={6}>
                      <Card size="small">
                        <Statistic
                          title="Đầu việc"
                          value={`${summary.done}/${draftTasks.length}`}
                          suffix="xong"
                          valueStyle={{ fontSize: 16, fontWeight: 700, color: '#10b981' }}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Card size="small">
                        <Statistic
                          title="Đang làm / Chờ"
                          value={`${summary.inProgress} / ${summary.pending}`}
                          valueStyle={{ fontSize: 16, fontWeight: 700, color: '#2563eb' }}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Card size="small">
                        <Statistic
                          title="Tổng Thành tiền (Dự trù)"
                          value={summary.totalEstimated}
                          formatter={(v) => formatVND(Number(v))}
                          valueStyle={{ fontSize: 15, fontWeight: 700, color: '#2563eb' }}
                        />
                      </Card>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Card size="small">
                        <Statistic
                          title="Tổng Thực chi"
                          value={summary.totalActual}
                          formatter={(v) => formatVND(Number(v))}
                          valueStyle={{ fontSize: 15, fontWeight: 700, color: '#0ea5e9' }}
                        />
                      </Card>
                    </Col>
                  </Row>

                  {/* Spreadsheet Toolbar */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <Space wrap>
                      {!isPresentation && (
                        <>
                          <Button
                            type="primary"
                            size="small"
                            icon={<Plus size={14} />}
                            onClick={handleAddRow}
                          >
                            Thêm dòng
                          </Button>
                          <Button
                            size="small"
                            icon={<ClipboardPaste size={14} />}
                            onClick={() => setPasteModalOpen(true)}
                          >
                            Dán nhanh từ Excel
                          </Button>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            style={{ display: 'none' }}
                            onChange={handleImportEventExcel}
                          />
                          <Button
                            size="small"
                            icon={<Upload size={14} />}
                            onClick={() => fileInputRef.current?.click()}
                          >
                            Nhập .xlsx
                          </Button>
                        </>
                      )}
                    </Space>
                    <Button
                      size="small"
                      icon={<FileSpreadsheet size={14} />}
                      onClick={handleExportEventExcel}
                    >
                      Xuất .xlsx riêng
                    </Button>
                  </div>

                  {/* Editable Spreadsheet Table */}
                  <Table
                    rowKey="id"
                    size="small"
                    pagination={false}
                    scroll={{ x: 1180, y: '44vh' }}
                    dataSource={draftTasks}
                    locale={{ emptyText: 'Chưa có dòng dữ liệu nào. Bấm "Thêm dòng" để nhập.' }}
                    columns={[
                      {
                        title: 'Hạng mục / Đầu việc',
                        width: 210,
                        render: (_, r) =>
                          isPresentation ? (
                            <Text strong>{r.title}</Text>
                          ) : (
                            <Input
                              size="small"
                              value={r.title}
                              placeholder="Nhập hạng mục..."
                              onChange={(e) => updateRow(r.id, { title: e.target.value })}
                            />
                          ),
                      },
                      {
                        title: 'Ban phụ trách',
                        width: 155,
                        render: (_, r) =>
                          isPresentation ? (
                            <Tag color="blue">{r.department}</Tag>
                          ) : (
                            <Select
                              size="small"
                              style={{ width: '100%' }}
                              value={r.department}
                              onChange={(v) => updateRow(r.id, { department: v })}
                              options={DEPARTMENTS.map((d) => ({ label: d, value: d }))}
                            />
                          ),
                      },
                      {
                        title: 'Người làm',
                        width: 130,
                        render: (_, r) =>
                          isPresentation ? (
                            r.assignee
                          ) : (
                            <Input
                              size="small"
                              value={r.assignee}
                              onChange={(e) => updateRow(r.id, { assignee: e.target.value })}
                            />
                          ),
                      },
                      {
                        title: 'Hạn chót',
                        width: 120,
                        render: (_, r) =>
                          isPresentation ? (
                            r.deadline
                          ) : (
                            <Input
                              size="small"
                              type="date"
                              value={r.deadline}
                              onChange={(e) => updateRow(r.id, { deadline: e.target.value })}
                            />
                          ),
                      },
                      {
                        title: 'SL',
                        width: 70,
                        align: 'right',
                        render: (_, r) =>
                          isPresentation ? (
                            r.quantity ?? 1
                          ) : (
                            <InputNumber
                              size="small"
                              min={1}
                              style={{ width: '100%' }}
                              value={r.quantity ?? 1}
                              onChange={(v) => updateRow(r.id, { quantity: Number(v || 1) })}
                            />
                          ),
                      },
                      {
                        title: 'Đơn giá',
                        width: 115,
                        align: 'right',
                        render: (_, r) =>
                          isPresentation ? (
                            formatVND(r.unitPrice ?? 0)
                          ) : (
                            <InputNumber
                              size="small"
                              min={0}
                              step={50000}
                              style={{ width: '100%' }}
                              value={r.unitPrice ?? 0}
                              onChange={(v) => updateRow(r.id, { unitPrice: Number(v || 0) })}
                            />
                          ),
                      },
                      {
                        title: 'Thành tiền',
                        width: 120,
                        align: 'right',
                        render: (_, r) => (
                          <Text strong style={{ whiteSpace: 'nowrap', color: '#2563eb' }}>
                            {formatVND((r.quantity ?? 1) * (r.unitPrice ?? 0))}
                          </Text>
                        ),
                      },
                      {
                        title: 'Thực chi',
                        width: 115,
                        align: 'right',
                        render: (_, r) =>
                          isPresentation ? (
                            formatVND(r.actualAmount ?? 0)
                          ) : (
                            <InputNumber
                              size="small"
                              min={0}
                              step={50000}
                              style={{ width: '100%' }}
                              value={r.actualAmount ?? 0}
                              onChange={(v) => updateRow(r.id, { actualAmount: Number(v || 0) })}
                            />
                          ),
                      },
                      {
                        title: 'Trạng thái',
                        width: 130,
                        render: (_, r) =>
                          isPresentation ? (
                            <Tag>{r.status}</Tag>
                          ) : (
                            <Select
                              size="small"
                              style={{ width: '100%' }}
                              value={r.status}
                              onChange={(v: TaskStatus) => updateRow(r.id, { status: v })}
                              options={TASK_STATUSES.map((s) => ({ label: s, value: s }))}
                            />
                          ),
                      },
                      {
                        title: 'Ghi chú',
                        width: 140,
                        render: (_, r) =>
                          isPresentation ? (
                            r.note || ''
                          ) : (
                            <Input
                              size="small"
                              value={r.note}
                              onChange={(e) => updateRow(r.id, { note: e.target.value })}
                            />
                          ),
                      },
                      ...(!isPresentation
                        ? [
                            {
                              title: '',
                              width: 42,
                              render: (_: unknown, r: CoordinationTask) => (
                                <Popconfirm
                                  title="Xóa dòng này?"
                                  onConfirm={() =>
                                    setDraftTasks((p) => p.filter((x) => x.id !== r.id))
                                  }
                                >
                                  <Button
                                    size="small"
                                    type="text"
                                    danger
                                    icon={<Trash2 size={13} />}
                                  />
                                </Popconfirm>
                              ),
                            },
                          ]
                        : []),
                    ]}
                  />
                </Space>
              ),
            },
          ]}
        />
      </Drawer>

      {/* Paste from Excel Modal */}
      <Modal
        title="Dán nhanh từ Excel vào bảng chi tiết"
        open={pasteModalOpen}
        onOk={handlePasteExcelRows}
        onCancel={() => setPasteModalOpen(false)}
        okText="Dán vào bảng"
        cancelText="Hủy"
      >
        <Text type="secondary" style={{ fontSize: 12.5, display: 'block', marginBottom: 8 }}>
          Copy các dòng từ Excel theo thứ tự cột (cách nhau bằng Tab):{' '}
          <code>Hạng mục | Ban phụ trách | Người làm | Hạn chót | Số lượng | Đơn giá | Thực chi | Ghi chú</code>
        </Text>
        <Input.TextArea
          rows={6}
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder="Thuê âm thanh\tÂm thanh & Ánh sáng\tBảo\t2026-12-20\t1\t2000000\t1500000\tĐã cọc"
        />
      </Modal>
    </>
  );
};
