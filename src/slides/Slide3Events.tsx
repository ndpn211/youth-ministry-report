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
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Compass,
  Edit2,
  MapPin,
  Plus,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { DEPARTMENTS, EVENT_FREQUENCIES, SLIDE_DEFINITIONS } from '../data/mockData';
import type {
  BudgetItem,
  CoordinationTask,
  EventFrequency,
  EventQuarter,
  EventStatus,
  MinistryEvent,
  TaskPriority,
  TaskStatus,
} from '../types/report';
import { SlideHeader } from '../components/SlideHeader';
import { createId, formatVND } from '../utils/format';

const { Text, Paragraph } = Typography;

interface Slide3EventsProps {
  events: MinistryEvent[];
  tasks: CoordinationTask[];
  budgets: BudgetItem[];
  onChangeEvents: (events: MinistryEvent[]) => void;
  onChangeTasks: (tasks: CoordinationTask[]) => void;
  isPresentation?: boolean;
}

type CycleTabKey = 'ALL' | 'QUARTER' | 'MONTH' | 'WEEK';

const QUARTERS: EventQuarter[] = ['Quý I', 'Quý II', 'Quý III', 'Quý IV'];
const TASK_STATUSES: TaskStatus[] = ['Chờ xử lý', 'Đang thực hiện', 'Hoàn thành'];

const EVENT_STATUS_COLOR: Record<EventStatus, string> = {
  'Đã hoàn thành': 'success',
  'Đang chuẩn bị': 'processing',
  'Kế hoạch': 'default',
};

const TASK_STATUS_COLOR: Record<TaskStatus, string> = {
  'Chờ xử lý': 'default',
  'Đang thực hiện': 'processing',
  'Hoàn thành': 'success',
};

const PRIORITY_COLOR: Record<TaskPriority, string> = {
  Cao: 'red',
  'Trung bình': 'orange',
  Thấp: 'blue',
};

const FREQUENCY_COLOR: Record<EventFrequency, string> = {
  Tuần: 'blue',
  Tháng: 'cyan',
  Quý: 'purple',
  'Nửa năm': 'orange',
  '1 năm': 'green',
};

export const Slide3Events: React.FC<Slide3EventsProps> = ({
  events,
  tasks,
  budgets,
  onChangeEvents,
  onChangeTasks,
  isPresentation = false,
}) => {
  const [activeTab, setActiveTab] = useState<CycleTabKey>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [drawerEvent, setDrawerEvent] = useState<MinistryEvent | null>(null);

  // Event Add/Edit Modal
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<MinistryEvent | null>(null);
  const [eventForm] = Form.useForm<
    Omit<MinistryEvent, 'id' | 'objectives'> & { objectivesText: string }
  >();

  // Task Add/Edit Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<CoordinationTask | null>(null);
  const [taskForm] = Form.useForm<Omit<CoordinationTask, 'id'>>();

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      ALL: events.length,
      QUARTER: events.filter((e) => e.frequency === 'Quý' || e.frequency === 'Nửa năm').length,
      MONTH: events.filter((e) => e.frequency === 'Tháng').length,
      WEEK: events.filter((e) => e.frequency === 'Tuần').length,
    };
  }, [events]);

  // Event CRUD
  const openAddEventModal = () => {
    setEditingEvent(null);
    eventForm.resetFields();
    const defaultFreq: EventFrequency =
      activeTab === 'WEEK'
        ? 'Tuần'
        : activeTab === 'MONTH'
        ? 'Tháng'
        : activeTab === 'QUARTER'
        ? 'Quý'
        : '1 năm';
    eventForm.setFieldsValue({
      frequency: defaultFreq,
      quarter: 'Quý I',
      month: 1,
      status: 'Kế hoạch',
      expectedParticipants: 60,
    });
    setEventModalOpen(true);
  };

  const openEditEventModal = (evt: MinistryEvent) => {
    setEditingEvent(evt);
    eventForm.setFieldsValue({
      ...evt,
      objectivesText: evt.objectives.join('\n'),
    });
    setEventModalOpen(true);
  };

  const handleSaveEvent = async () => {
    const values = await eventForm.validateFields();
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
      onChangeEvents(events.map((ev) => (ev.id === editingEvent.id ? updated : ev)));
      if (drawerEvent?.id === editingEvent.id) setDrawerEvent(updated);
    } else {
      onChangeEvents([...events, { id: createId('evt'), ...payload }]);
    }
    setEventModalOpen(false);
  };

  const handleDeleteEvent = (id: string) => {
    onChangeEvents(events.filter((ev) => ev.id !== id));
    if (drawerEvent?.id === id) setDrawerEvent(null);
  };

  // Task CRUD
  const openAddTaskModal = (defaultEventId?: string) => {
    setEditingTask(null);
    taskForm.resetFields();
    taskForm.setFieldsValue({
      eventId: defaultEventId || events[0]?.id || '',
      department: deptFilter !== 'ALL' ? deptFilter : DEPARTMENTS[0],
      status: 'Chờ xử lý',
      priority: 'Trung bình',
      deadline: new Date().toISOString().slice(0, 10),
    });
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task: CoordinationTask) => {
    setEditingTask(task);
    taskForm.setFieldsValue(task);
    setTaskModalOpen(true);
  };

  const handleSaveTask = async () => {
    const values = await taskForm.validateFields();
    if (editingTask) {
      onChangeTasks(
        tasks.map((t) => (t.id === editingTask.id ? { ...editingTask, ...values } : t)),
      );
    } else {
      onChangeTasks([{ id: createId('tsk'), ...values }, ...tasks]);
    }
    setTaskModalOpen(false);
  };

  const handleTaskStatusChange = (taskId: string, newStatus: TaskStatus) => {
    onChangeTasks(tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
  };

  const handleDeleteTask = (id: string) => {
    onChangeTasks(tasks.filter((t) => t.id !== id));
  };

  // Filtered events for current tab
  const filteredEvents = useMemo(() => {
    if (activeTab === 'ALL') return events;
    if (activeTab === 'QUARTER') {
      return events.filter((e) => e.frequency === 'Quý' || e.frequency === 'Nửa năm');
    }
    if (activeTab === 'MONTH') {
      return [...events]
        .filter((e) => e.frequency === 'Tháng')
        .sort((a, b) => a.month - b.month);
    }
    return events.filter((e) => e.frequency === 'Tuần');
  }, [events, activeTab]);

  // Helper to render one Event + its linked Coordination Tasks side-by-side
  const renderEventWithTasks = (evt: MinistryEvent) => {
    const eventTasks = tasks.filter(
      (t) =>
        t.eventId === evt.id && (deptFilter === 'ALL' || t.department === deptFilter),
    );
    const doneCount = eventTasks.filter((t) => t.status === 'Hoàn thành').length;
    const eventBudgetEst = budgets
      .filter((b) => b.eventId === evt.id)
      .reduce((s, b) => s + b.estimatedAmount, 0);

    return (
      <Card
        key={evt.id}
        className="ministry-card"
        styles={{ body: { padding: 16 } }}
        style={{ marginBottom: 14 }}
      >
        <Row gutter={[18, 14]} align="stretch">
          {/* Left: Event Info */}
          <Col xs={24} lg={10}>
            <div
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                paddingRight: 8,
                borderRight: '1px dashed var(--border-subtle)',
              }}
            >
              <div>
                <Space size={6} wrap style={{ marginBottom: 8 }}>
                  <Tag color={FREQUENCY_COLOR[evt.frequency]} style={{ borderRadius: 6, margin: 0 }}>
                    {evt.frequency}
                  </Tag>
                  <Tag style={{ borderRadius: 6, margin: 0 }}>
                    {evt.quarter} • T{evt.month}
                  </Tag>
                  <Tag color={EVENT_STATUS_COLOR[evt.status]} style={{ borderRadius: 999, margin: 0 }}>
                    {evt.status}
                  </Tag>
                </Space>

                <div
                  style={{ fontWeight: 700, fontSize: 15.5, marginBottom: 8, cursor: 'pointer' }}
                  onClick={() => setDrawerEvent(evt)}
                >
                  {evt.title}
                </div>

                <Space direction="vertical" size={4} style={{ width: '100%', fontSize: 12.5 }}>
                  <Text type="secondary">
                    <Calendar size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                    {evt.dateRange}
                  </Text>
                  <Text type="secondary">
                    <MapPin size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                    {evt.location}
                  </Text>
                  <Text type="secondary">
                    <User size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                    Phụ trách: <Text strong>{evt.leadPerson}</Text> • Dự kiến{' '}
                    {evt.expectedParticipants} người
                  </Text>
                </Space>

                {evt.description && (
                  <Paragraph
                    type="secondary"
                    ellipsis={{ rows: 2 }}
                    style={{ fontSize: 12.5, marginTop: 8, marginBottom: 0 }}
                  >
                    {evt.description}
                  </Paragraph>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 12,
                  paddingTop: 8,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <Space size={8}>
                  <Button size="small" type="link" onClick={() => setDrawerEvent(evt)} style={{ padding: 0 }}>
                    Chi tiết & Kinh phí
                    {eventBudgetEst > 0 ? ` (${(eventBudgetEst / 1_000_000).toFixed(1)}tr)` : ''}
                  </Button>
                </Space>
                {!isPresentation && (
                  <Space size={4}>
                    <Button
                      type="text"
                      size="small"
                      icon={<Edit2 size={14} />}
                      onClick={() => openEditEventModal(evt)}
                    />
                    <Popconfirm
                      title="Xóa hoạt động này?"
                      okText="Xóa"
                      cancelText="Hủy"
                      onConfirm={() => handleDeleteEvent(evt.id)}
                    >
                      <Button type="text" size="small" danger icon={<Trash2 size={14} />} />
                    </Popconfirm>
                  </Space>
                )}
              </div>
            </div>
          </Col>

          {/* Right: Linked Coordination Tasks */}
          <Col xs={24} lg={14}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <Space size={8}>
                <ClipboardList size={15} color="#2563eb" />
                <Text strong style={{ fontSize: 13.5 }}>
                  Phối hợp xử lý ({doneCount}/{eventTasks.length} hoàn thành)
                </Text>
              </Space>
              {!isPresentation && (
                <Button
                  size="small"
                  type="dashed"
                  icon={<Plus size={13} />}
                  onClick={() => openAddTaskModal(evt.id)}
                >
                  Thêm đầu việc
                </Button>
              )}
            </div>

            {eventTasks.length === 0 ? (
              <div
                style={{
                  padding: '18px 12px',
                  borderRadius: 12,
                  background: 'var(--surface-subtle)',
                  textAlign: 'center',
                }}
              >
                <Text type="secondary" style={{ fontSize: 12.5 }}>
                  {deptFilter === 'ALL'
                    ? 'Chưa có đầu việc phối hợp nào cho hoạt động này.'
                    : `Không có đầu việc của ban "${deptFilter}".`}
                </Text>
              </div>
            ) : (
              <Space direction="vertical" size={8} style={{ width: '100%' }}>
                {eventTasks.map((task) => (
                  <div
                    key={task.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--surface-subtle)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div style={{ flex: '1 1 240px' }}>
                      <Space size={6} wrap style={{ marginBottom: 4 }}>
                        <Tag color="blue" style={{ borderRadius: 6, margin: 0, fontSize: 11 }}>
                          {task.department}
                        </Tag>
                        <Tag
                          color={PRIORITY_COLOR[task.priority]}
                          style={{ borderRadius: 999, margin: 0, fontSize: 11 }}
                        >
                          {task.priority}
                        </Tag>
                      </Space>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{task.title}</div>
                      <Space size={12} style={{ marginTop: 3, fontSize: 11.5 }}>
                        <Text type="secondary">
                          <User size={11} style={{ marginRight: 3, verticalAlign: 'middle' }} />
                          {task.assignee || 'Chưa phân công'}
                        </Text>
                        <Text type="secondary">
                          <CalendarClock
                            size={11}
                            style={{ marginRight: 3, verticalAlign: 'middle' }}
                          />
                          Hạn: {task.deadline}
                        </Text>
                      </Space>
                    </div>

                    <Space size={4}>
                      {isPresentation ? (
                        <Tag color={TASK_STATUS_COLOR[task.status]} style={{ borderRadius: 999 }}>
                          {task.status}
                        </Tag>
                      ) : (
                        <>
                          <Select
                            size="small"
                            value={task.status}
                            onChange={(val) => handleTaskStatusChange(task.id, val)}
                            options={TASK_STATUSES.map((s) => ({ label: s, value: s }))}
                            style={{ width: 128 }}
                          />
                          <Button
                            type="text"
                            size="small"
                            icon={<Edit2 size={13} />}
                            onClick={() => openEditTaskModal(task)}
                          />
                          <Popconfirm
                            title="Xóa đầu việc này?"
                            okText="Xóa"
                            cancelText="Hủy"
                            onConfirm={() => handleDeleteTask(task.id)}
                          >
                            <Button
                              type="text"
                              size="small"
                              danger
                              icon={<Trash2 size={13} />}
                            />
                          </Popconfirm>
                        </>
                      )}
                    </Space>
                  </div>
                ))}
              </Space>
            )}
          </Col>
        </Row>
      </Card>
    );
  };

  // Drawer linked data
  const drawerTasks = useMemo(
    () => (drawerEvent ? tasks.filter((t) => t.eventId === drawerEvent.id) : []),
    [drawerEvent, tasks],
  );
  const drawerBudgets = useMemo(
    () => (drawerEvent ? budgets.filter((b) => b.eventId === drawerEvent.id) : []),
    [drawerEvent, budgets],
  );
  const drawerBudgetTotals = useMemo(() => {
    const est = drawerBudgets.reduce((s, b) => s + b.estimatedAmount, 0);
    const act = drawerBudgets.reduce((s, b) => s + b.actualAmount, 0);
    return { est, act, diff: est - act };
  }, [drawerBudgets]);

  const tabItems = [
    {
      key: 'ALL',
      label: (
        <Space size={6}>
          <span>Tất cả / Năm</span>
          {tabCounts.ALL > 0 && <Badge count={tabCounts.ALL} color="#2563eb" />}
        </Space>
      ),
    },
    {
      key: 'QUARTER',
      label: (
        <Space size={6}>
          <span>Quý</span>
          {tabCounts.QUARTER > 0 && <Badge count={tabCounts.QUARTER} color="#7c3aed" />}
        </Space>
      ),
    },
    {
      key: 'MONTH',
      label: (
        <Space size={6}>
          <span>Tháng</span>
          {tabCounts.MONTH > 0 && <Badge count={tabCounts.MONTH} color="#0891b2" />}
        </Space>
      ),
    },
    {
      key: 'WEEK',
      label: (
        <Space size={6}>
          <span>Tuần</span>
          {tabCounts.WEEK > 0 && <Badge count={tabCounts.WEEK} color="#10b981" />}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <SlideHeader
        slide={SLIDE_DEFINITIONS[2]}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            <Select
              style={{ minWidth: 190 }}
              value={deptFilter}
              onChange={setDeptFilter}
              options={[
                { label: 'Tất cả Ban phụ trách', value: 'ALL' },
                ...DEPARTMENTS.map((d) => ({ label: d, value: d })),
              ]}
            />
            {!isPresentation && (
              <>
                <Button icon={<Plus size={15} />} onClick={() => openAddTaskModal()}>
                  Thêm đầu việc
                </Button>
                <Button type="primary" icon={<Plus size={16} />} onClick={openAddEventModal}>
                  Thêm hoạt động
                </Button>
              </>
            )}
          </Space>
        }
      />

      <Card className="ministry-card" styles={{ body: { padding: '4px 16px 12px' } }} style={{ marginBottom: 14 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as CycleTabKey)}
          items={tabItems}
          style={{ marginBottom: 0 }}
        />
      </Card>

      {filteredEvents.length === 0 ? (
        <Card className="ministry-card" styles={{ body: { padding: 40 } }}>
          <Empty description="Chưa có hoạt động hoặc đầu việc phối hợp nào trong mục này.">
            {!isPresentation && (
              <Button type="primary" icon={<Plus size={15} />} onClick={openAddEventModal}>
                Thêm hoạt động đầu tiên
              </Button>
            )}
          </Empty>
        </Card>
      ) : activeTab === 'QUARTER' ? (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          {QUARTERS.map((q) => {
            const qEvents = filteredEvents.filter((e) => e.quarter === q);
            if (qEvents.length === 0) return null;
            return (
              <div key={q}>
                <Tag color="purple" style={{ borderRadius: 999, fontWeight: 700, marginBottom: 8 }}>
                  {q} ({qEvents.length} hoạt động)
                </Tag>
                {qEvents.map(renderEventWithTasks)}
              </div>
            );
          })}
        </Space>
      ) : (
        <div>{filteredEvents.map(renderEventWithTasks)}</div>
      )}

      {/* Event Detail Drawer (3 Sub-Tabs) */}
      <Drawer
        title={
          drawerEvent ? (
            <div>
              <Space size={6} style={{ marginBottom: 4 }}>
                <Tag color={FREQUENCY_COLOR[drawerEvent.frequency]}>
                  Chu kỳ: {drawerEvent.frequency}
                </Tag>
                <Tag>{drawerEvent.quarter}</Tag>
              </Space>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{drawerEvent.title}</div>
            </div>
          ) : null
        }
        open={Boolean(drawerEvent)}
        onClose={() => setDrawerEvent(null)}
        width={640}
        zIndex={1200}
      >
        {drawerEvent && (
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
                      <Descriptions.Item label="Chu kỳ">{drawerEvent.frequency}</Descriptions.Item>
                      <Descriptions.Item label="Thời gian">{drawerEvent.dateRange}</Descriptions.Item>
                      <Descriptions.Item label="Địa điểm">{drawerEvent.location}</Descriptions.Item>
                      <Descriptions.Item label="Phụ trách">{drawerEvent.leadPerson}</Descriptions.Item>
                      <Descriptions.Item label="Dự kiến tham dự">
                        {drawerEvent.expectedParticipants} người
                      </Descriptions.Item>
                    </Descriptions>
                    <div>
                      <Text strong style={{ display: 'block', marginBottom: 6 }}>
                        Mô tả chương trình
                      </Text>
                      <Paragraph>{drawerEvent.description}</Paragraph>
                    </div>
                    {drawerEvent.objectives.length > 0 && (
                      <List
                        size="small"
                        header={<Text strong>Mục tiêu trọng tâm</Text>}
                        dataSource={drawerEvent.objectives}
                        renderItem={(obj) => (
                          <List.Item style={{ paddingInline: 0 }}>
                            <Space align="start">
                              <CheckCircle2 size={15} color="#10b981" style={{ marginTop: 3 }} />
                              <span>{obj}</span>
                            </Space>
                          </List.Item>
                        )}
                      />
                    )}
                  </Space>
                ),
              },
              {
                key: 'tasks',
                label: (
                  <Space size={6}>
                    <ClipboardList size={14} />
                    <span>Phối hợp ({drawerTasks.length})</span>
                  </Space>
                ),
                children: (
                  <Table
                    rowKey="id"
                    size="small"
                    pagination={false}
                    dataSource={drawerTasks}
                    locale={{ emptyText: 'Chưa có đầu việc' }}
                    columns={[
                      { title: 'Đầu việc', dataIndex: 'title' },
                      { title: 'Ban', dataIndex: 'department', render: (d: string) => <Tag>{d}</Tag> },
                      { title: 'Hạn', dataIndex: 'deadline', width: 105 },
                      { title: 'Trạng thái', dataIndex: 'status', width: 115 },
                    ]}
                  />
                ),
              },
              {
                key: 'budgets',
                label: (
                  <Space size={6}>
                    <Wallet size={14} />
                    <span>Kinh phí ({drawerBudgets.length})</span>
                  </Space>
                ),
                children: (
                  <Space direction="vertical" size={12} style={{ width: '100%' }}>
                    <Row gutter={12}>
                      <Col span={8}>
                        <Card size="small">
                          <Statistic
                            title="Tổng dự trù"
                            value={drawerBudgetTotals.est}
                            formatter={(v) => formatVND(Number(v))}
                            valueStyle={{ fontSize: 14, fontWeight: 700, color: '#2563eb' }}
                          />
                        </Card>
                      </Col>
                      <Col span={8}>
                        <Card size="small">
                          <Statistic
                            title="Đã chi"
                            value={drawerBudgetTotals.act}
                            formatter={(v) => formatVND(Number(v))}
                            valueStyle={{ fontSize: 14, fontWeight: 700, color: '#10b981' }}
                          />
                        </Card>
                      </Col>
                      <Col span={8}>
                        <Card size="small">
                          <Statistic
                            title="Còn lại"
                            value={drawerBudgetTotals.diff}
                            formatter={(v) => formatVND(Number(v))}
                            valueStyle={{ fontSize: 14, fontWeight: 700 }}
                          />
                        </Card>
                      </Col>
                    </Row>
                    <Table
                      rowKey="id"
                      size="small"
                      pagination={false}
                      dataSource={drawerBudgets}
                      locale={{ emptyText: 'Chưa có khoản kinh phí' }}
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
        title={editingEvent ? 'Chỉnh sửa hoạt động / sự kiện' : 'Thêm hoạt động / sự kiện mới'}
        open={eventModalOpen}
        onOk={handleSaveEvent}
        onCancel={() => setEventModalOpen(false)}
        okText="Lưu hoạt động"
        cancelText="Hủy"
        width={640}
        destroyOnHidden
      >
        <Form form={eventForm} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="title"
            label="Tên hoạt động / sự kiện"
            rules={[{ required: true, message: 'Vui lòng nhập tên hoạt động' }]}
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
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="expectedParticipants" label="Dự kiến tham dự" rules={[{ required: true }]}>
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
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Add / Edit Coordination Task Modal */}
      <Modal
        title={editingTask ? 'Cập nhật đầu việc phối hợp' : 'Thêm đầu việc phối hợp'}
        open={taskModalOpen}
        onOk={handleSaveTask}
        onCancel={() => setTaskModalOpen(false)}
        okText="Lưu đầu việc"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form form={taskForm} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="eventId"
            label="Thuộc hoạt động / sự kiện"
            rules={[{ required: true, message: 'Chọn hoạt động liên kết' }]}
          >
            <Select
              options={events.map((e) => ({
                label: `${e.frequency}: ${e.title}`,
                value: e.id,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="title"
            label="Nội dung đầu việc"
            rules={[{ required: true, message: 'Nhập nội dung đầu việc' }]}
          >
            <Input placeholder="Ví dụ: Cân chỉnh âm thanh, chuẩn bị trà bánh..." />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="department" label="Ban phụ trách" rules={[{ required: true }]}>
                <Select options={DEPARTMENTS.map((d) => ({ label: d, value: d }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="assignee"
                label="Người thực hiện"
                rules={[{ required: true, message: 'Nhập người phụ trách' }]}
              >
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
                <Select options={TASK_STATUSES.map((s) => ({ label: s, value: s }))} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="priority" label="Ưu tiên" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: 'Cao', value: 'Cao' },
                    { label: 'Trung bình', value: 'Trung bình' },
                    { label: 'Thấp', value: 'Thấp' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="deadline" label="Hạn chót" rules={[{ required: true }]}>
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};
