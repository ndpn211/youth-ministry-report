import React, { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  List,
  Modal,
  Popconfirm,
  Row,
  Segmented,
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
  CheckCircle2,
  ClipboardList,
  Compass,
  Edit2,
  MapPin,
  Plus,
  Repeat,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { EVENT_FREQUENCIES, SLIDE_DEFINITIONS } from '../data/mockData';
import type {
  BudgetItem,
  CoordinationTask,
  EventFrequency,
  EventQuarter,
  EventStatus,
  MinistryEvent,
} from '../types/report';
import { SlideHeader } from '../components/SlideHeader';
import { createId, formatVND } from '../utils/format';

const { Text, Paragraph } = Typography;

interface Slide3EventsProps {
  events: MinistryEvent[];
  tasks: CoordinationTask[];
  budgets: BudgetItem[];
  onChange: (events: MinistryEvent[]) => void;
  isPresentation?: boolean;
}

const QUARTERS: EventQuarter[] = ['Quý I', 'Quý II', 'Quý III', 'Quý IV'];

const EVENT_STATUS_COLOR: Record<EventStatus, string> = {
  'Đã hoàn thành': 'success',
  'Đang chuẩn bị': 'processing',
  'Kế hoạch': 'default',
};

const FREQUENCY_META: Record<
  EventFrequency,
  { label: string; badge: string; color: string }
> = {
  Tuần: { label: '1. Sinh hoạt Tuần', badge: 'Tối Thứ 5 & Thứ 7', color: 'blue' },
  Tháng: { label: '2. Sinh hoạt Tháng / 2 Tháng', badge: 'Hòa lẫn & Tiệc Phúc Âm', color: 'cyan' },
  Quý: { label: '3. Sinh hoạt Quý', badge: 'Phòng nhóm xa', color: 'purple' },
  'Nửa năm': { label: '4. Nửa năm (6 tháng)', badge: 'Đi hòa lẫn xa', color: 'orange' },
  '1 năm': { label: '5. Sự kiện 1 năm', badge: 'Tất Niên khu vực', color: 'green' },
};

export const Slide3Events: React.FC<Slide3EventsProps> = ({
  events,
  tasks,
  budgets,
  onChange,
  isPresentation = false,
}) => {
  const [freqFilter, setFreqFilter] = useState<'ALL' | EventFrequency>('ALL');
  const [selectedEvent, setSelectedEvent] = useState<MinistryEvent | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<MinistryEvent | null>(null);
  const [form] = Form.useForm<
    Omit<MinistryEvent, 'id' | 'objectives'> & { objectivesText: string }
  >();

  const displayedFrequencies = useMemo(
    () => (freqFilter === 'ALL' ? EVENT_FREQUENCIES : [freqFilter]),
    [freqFilter],
  );

  const openAddModal = () => {
    setEditingEvent(null);
    form.resetFields();
    form.setFieldsValue({
      frequency: freqFilter === 'ALL' ? 'Tuần' : freqFilter,
      quarter: 'Quý I',
      month: 1,
      status: 'Kế hoạch',
      expectedParticipants: 60,
    });
    setModalOpen(true);
  };

  const openEditModal = (evt: MinistryEvent, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingEvent(evt);
    form.setFieldsValue({
      ...evt,
      objectivesText: evt.objectives.join('\n'),
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    const objectives = (values.objectivesText || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Omit<MinistryEvent, 'id'> = {
      title: values.title,
      frequency: values.frequency,
      quarter: values.quarter,
      month: values.month,
      dateRange: values.dateRange,
      location: values.location,
      leadPerson: values.leadPerson,
      expectedParticipants: values.expectedParticipants,
      status: values.status,
      description: values.description,
      objectives,
    };

    if (editingEvent) {
      const updated = { ...editingEvent, ...payload };
      onChange(events.map((ev) => (ev.id === editingEvent.id ? updated : ev)));
      if (selectedEvent?.id === editingEvent.id) {
        setSelectedEvent(updated);
      }
    } else {
      onChange([...events, { id: createId('evt'), ...payload }]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    onChange(events.filter((ev) => ev.id !== id));
    if (selectedEvent?.id === id) {
      setSelectedEvent(null);
    }
  };

  const selectedEventTasks = useMemo(
    () => (selectedEvent ? tasks.filter((t) => t.eventId === selectedEvent.id) : []),
    [selectedEvent, tasks],
  );

  const selectedEventBudgets = useMemo(
    () => (selectedEvent ? budgets.filter((b) => b.eventId === selectedEvent.id) : []),
    [selectedEvent, budgets],
  );

  const selectedBudgetTotals = useMemo(() => {
    const est = selectedEventBudgets.reduce((s, b) => s + b.estimatedAmount, 0);
    const act = selectedEventBudgets.reduce((s, b) => s + b.actualAmount, 0);
    return { est, act, diff: est - act };
  }, [selectedEventBudgets]);

  return (
    <div>
      <SlideHeader
        slide={SLIDE_DEFINITIONS[2]}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            <Segmented
              value={freqFilter}
              onChange={(v) => setFreqFilter(v as 'ALL' | EventFrequency)}
              options={[
                { label: 'Tất cả', value: 'ALL' },
                ...EVENT_FREQUENCIES.map((f) => ({ label: f, value: f })),
              ]}
            />
            {!isPresentation && (
              <Button type="primary" icon={<Plus size={16} />} onClick={openAddModal}>
                Thêm sự kiện
              </Button>
            )}
          </Space>
        }
      />

      <Row gutter={[14, 14]}>
        {displayedFrequencies.map((freq) => {
          const freqEvents = events.filter((e) => e.frequency === freq);
          const meta = FREQUENCY_META[freq];

          return (
            <Col
              xs={24}
              md={freqFilter === 'ALL' ? 12 : 24}
              xl={freqFilter === 'ALL' ? 8 : 24}
              key={freq}
            >
              <Card
                className="ministry-card"
                title={
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Space size={6}>
                      <Repeat size={15} />
                      <span style={{ fontWeight: 700, fontSize: 14 }}>{meta.label}</span>
                    </Space>
                    <Tag color={meta.color} style={{ borderRadius: 999, margin: 0, fontSize: 11 }}>
                      {meta.badge}
                    </Tag>
                  </div>
                }
                styles={{ body: { padding: 12 } }}
                style={{ height: '100%' }}
              >
                {freqEvents.length === 0 ? (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="Chưa có sự kiện"
                  />
                ) : (
                  <Space direction="vertical" size={10} style={{ width: '100%' }}>
                    {freqEvents.map((evt) => {
                      const taskCount = tasks.filter((t) => t.eventId === evt.id).length;
                      const budgetEst = budgets
                        .filter((b) => b.eventId === evt.id)
                        .reduce((s, b) => s + b.estimatedAmount, 0);

                      return (
                        <Card
                          key={evt.id}
                          hoverable
                          size="small"
                          onClick={() => setSelectedEvent(evt)}
                          style={{
                            borderRadius: 12,
                            border: '1px solid var(--border-subtle)',
                            background: 'var(--surface-subtle)',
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
                            <Tag color={meta.color} style={{ borderRadius: 6, margin: 0 }}>
                              {evt.frequency}
                            </Tag>
                            <Tag
                              color={EVENT_STATUS_COLOR[evt.status]}
                              style={{ borderRadius: 999, margin: 0, fontSize: 11 }}
                            >
                              {evt.status}
                            </Tag>
                          </div>

                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: 14,
                              lineHeight: 1.35,
                              marginBottom: 8,
                            }}
                          >
                            {evt.title}
                          </div>

                          <Space direction="vertical" size={3} style={{ width: '100%', fontSize: 12 }}>
                            <Text type="secondary">
                              <Calendar size={12} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                              {evt.dateRange}
                            </Text>
                            <Text type="secondary" ellipsis>
                              <MapPin size={12} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                              {evt.location}
                            </Text>
                          </Space>

                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginTop: 10,
                              paddingTop: 8,
                              borderTop: '1px dashed var(--border-subtle)',
                              fontSize: 12,
                            }}
                          >
                            <Space size={8}>
                              <Badge count={taskCount} size="small" color="#2563eb">
                                <Tag style={{ margin: 0, fontSize: 11 }}>Đầu việc</Tag>
                              </Badge>
                              {budgetEst > 0 && (
                                <Text type="secondary" style={{ fontSize: 11 }}>
                                  {(budgetEst / 1_000_000).toFixed(1)}tr
                                </Text>
                              )}
                            </Space>

                            {!isPresentation && (
                              <Space size={2} onClick={(e) => e.stopPropagation()}>
                                <Button
                                  type="text"
                                  size="small"
                                  icon={<Edit2 size={13} />}
                                  onClick={(e) => openEditModal(evt, e)}
                                />
                                <Popconfirm
                                  title="Xóa sự kiện này?"
                                  okText="Xóa"
                                  cancelText="Hủy"
                                  onConfirm={() => handleDelete(evt.id)}
                                >
                                  <Button
                                    type="text"
                                    size="small"
                                    danger
                                    icon={<Trash2 size={13} />}
                                  />
                                </Popconfirm>
                              </Space>
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </Space>
                )}
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* Event Detail Drawer with 3 Sub-Tabs */}
      <Drawer
        title={
          selectedEvent ? (
            <div>
              <Space size={6} style={{ marginBottom: 4 }}>
                <Tag color={FREQUENCY_META[selectedEvent.frequency]?.color || 'blue'}>
                  Chu kỳ: {selectedEvent.frequency}
                </Tag>
                <Tag>{selectedEvent.quarter}</Tag>
              </Space>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{selectedEvent.title}</div>
            </div>
          ) : null
        }
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        width={640}
        zIndex={1200}
      >
        {selectedEvent && (
          <Tabs
            defaultActiveKey="content"
            items={[
              {
                key: 'content',
                label: (
                  <Space size={6}>
                    <Compass size={14} />
                    <span>Nội dung</span>
                  </Space>
                ),
                children: (
                  <Space direction="vertical" size={16} style={{ width: '100%' }}>
                    <Descriptions bordered size="small" column={1}>
                      <Descriptions.Item label="Chu kỳ tổ chức">
                        <Tag color={FREQUENCY_META[selectedEvent.frequency]?.color || 'blue'}>
                          {selectedEvent.frequency}
                        </Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="Thời gian">{selectedEvent.dateRange}</Descriptions.Item>
                      <Descriptions.Item label="Địa điểm">{selectedEvent.location}</Descriptions.Item>
                      <Descriptions.Item label="Trưởng phụ trách">
                        <Space size={6}>
                          <User size={14} />
                          {selectedEvent.leadPerson}
                        </Space>
                      </Descriptions.Item>
                      <Descriptions.Item label="Dự kiến tham dự">
                        {selectedEvent.expectedParticipants} người
                      </Descriptions.Item>
                      <Descriptions.Item label="Trạng thái">
                        <Tag color={EVENT_STATUS_COLOR[selectedEvent.status]}>
                          {selectedEvent.status}
                        </Tag>
                      </Descriptions.Item>
                    </Descriptions>

                    <div>
                      <Text strong style={{ display: 'block', marginBottom: 6 }}>
                        Mô tả chương trình
                      </Text>
                      <Paragraph style={{ marginBottom: 0 }}>{selectedEvent.description}</Paragraph>
                    </div>

                    <div>
                      <Text strong style={{ display: 'block', marginBottom: 8 }}>
                        Mục tiêu trọng tâm
                      </Text>
                      <List
                        size="small"
                        dataSource={selectedEvent.objectives}
                        locale={{ emptyText: 'Chưa cập nhật mục tiêu' }}
                        renderItem={(obj) => (
                          <List.Item style={{ paddingInline: 0 }}>
                            <Space align="start">
                              <CheckCircle2
                                size={15}
                                color="#10b981"
                                style={{ marginTop: 3, flexShrink: 0 }}
                              />
                              <span>{obj}</span>
                            </Space>
                          </List.Item>
                        )}
                      />
                    </div>
                  </Space>
                ),
              },
              {
                key: 'tasks',
                label: (
                  <Space size={6}>
                    <ClipboardList size={14} />
                    <span>Phối hợp xử lý ({selectedEventTasks.length})</span>
                  </Space>
                ),
                children: (
                  <Table
                    rowKey="id"
                    size="small"
                    pagination={false}
                    dataSource={selectedEventTasks}
                    locale={{ emptyText: 'Chưa có đầu việc phối hợp nào cho sự kiện này' }}
                    columns={[
                      { title: 'Đầu việc', dataIndex: 'title' },
                      {
                        title: 'Ban phụ trách',
                        dataIndex: 'department',
                        render: (d: string) => <Tag>{d}</Tag>,
                      },
                      { title: 'Hạn chót', dataIndex: 'deadline', width: 105 },
                      {
                        title: 'Trạng thái',
                        dataIndex: 'status',
                        width: 115,
                        render: (s: string) => (
                          <Tag
                            color={
                              s === 'Hoàn thành'
                                ? 'success'
                                : s === 'Đang thực hiện'
                                ? 'processing'
                                : 'default'
                            }
                          >
                            {s}
                          </Tag>
                        ),
                      },
                    ]}
                  />
                ),
              },
              {
                key: 'budgets',
                label: (
                  <Space size={6}>
                    <Wallet size={14} />
                    <span>Kinh phí dự trù ({selectedEventBudgets.length})</span>
                  </Space>
                ),
                children: (
                  <Space direction="vertical" size={14} style={{ width: '100%' }}>
                    <Row gutter={12}>
                      <Col span={8}>
                        <Card size="small">
                          <Statistic
                            title="Tổng dự trù"
                            value={selectedBudgetTotals.est}
                            formatter={(v) => formatVND(Number(v))}
                            valueStyle={{ fontSize: 15, fontWeight: 700, color: '#2563eb' }}
                          />
                        </Card>
                      </Col>
                      <Col span={8}>
                        <Card size="small">
                          <Statistic
                            title="Đã chi thực tế"
                            value={selectedBudgetTotals.act}
                            formatter={(v) => formatVND(Number(v))}
                            valueStyle={{ fontSize: 15, fontWeight: 700, color: '#10b981' }}
                          />
                        </Card>
                      </Col>
                      <Col span={8}>
                        <Card size="small">
                          <Statistic
                            title="Còn lại"
                            value={selectedBudgetTotals.diff}
                            formatter={(v) => formatVND(Number(v))}
                            valueStyle={{
                              fontSize: 15,
                              fontWeight: 700,
                              color: selectedBudgetTotals.diff >= 0 ? '#0f172a' : '#ef4444',
                            }}
                          />
                        </Card>
                      </Col>
                    </Row>

                    <Table
                      rowKey="id"
                      size="small"
                      pagination={false}
                      dataSource={selectedEventBudgets}
                      locale={{ emptyText: 'Chưa có khoản kinh phí nào cho sự kiện này' }}
                      columns={[
                        { title: 'Khoản mục', dataIndex: 'itemName' },
                        {
                          title: 'Dự trù',
                          dataIndex: 'estimatedAmount',
                          render: (v: number) => formatVND(v),
                        },
                        {
                          title: 'Thực chi',
                          dataIndex: 'actualAmount',
                          render: (v: number) => formatVND(v),
                        },
                        { title: 'Trạng thái', dataIndex: 'status', width: 110 },
                      ]}
                    />
                  </Space>
                ),
              },
            ]}
          />
        )}
      </Drawer>

      {/* Add / Edit Event Modal */}
      <Modal
        title={editingEvent ? 'Chỉnh sửa sự kiện' : 'Thêm sự kiện mới'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        okText="Lưu sự kiện"
        cancelText="Hủy"
        width={640}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="title"
            label="Tên sự kiện / Buổi nhóm"
            rules={[{ required: true, message: 'Vui lòng nhập tên sự kiện' }]}
          >
            <Input placeholder="Ví dụ: Buổi nhóm tổ tối Thứ 5, Hòa lẫn khu vực..." />
          </Form.Item>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="frequency" label="Chu kỳ" rules={[{ required: true }]}>
                <Select options={EVENT_FREQUENCIES.map((f) => ({ label: f, value: f }))} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="quarter" label="Quý" rules={[{ required: true }]}>
                <Select options={QUARTERS.map((q) => ({ label: q, value: q }))} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: 'Đã hoàn thành', value: 'Đã hoàn thành' },
                    { label: 'Đang chuẩn bị', value: 'Đang chuẩn bị' },
                    { label: 'Kế hoạch', value: 'Kế hoạch' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="dateRange"
                label="Lịch / Thời gian"
                rules={[{ required: true, message: 'Nhập thời gian tổ chức' }]}
              >
                <Input placeholder="Tối Thứ 5 hàng tuần / 2 tháng 1 lần..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="location"
                label="Địa điểm"
                rules={[{ required: true, message: 'Nhập địa điểm' }]}
              >
                <Input placeholder="Phòng nhóm / Cần Thơ – Đà Lạt..." />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item
                name="leadPerson"
                label="Trưởng phụ trách"
                rules={[{ required: true, message: 'Nhập người phụ trách' }]}
              >
                <Input placeholder="Nguyễn Minh Khôi" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="expectedParticipants"
                label="Dự kiến tham dự"
                rules={[{ required: true }]}
              >
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="month" label="Tháng trọng tâm" rules={[{ required: true }]}>
                <InputNumber min={1} max={12} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="description"
            label="Nội dung chi tiết"
            rules={[{ required: true, message: 'Nhập mô tả chương trình' }]}
          >
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="objectivesText" label="Mục tiêu (mỗi dòng 1 mục tiêu)">
            <Input.TextArea rows={3} placeholder="Mục tiêu 1&#10;Mục tiêu 2" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
