import React, { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Segmented,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit2,
  Kanban,
  ListChecks,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import { DEPARTMENTS, SLIDE_DEFINITIONS } from '../data/mockData';
import type {
  CoordinationTask,
  MinistryEvent,
  TaskPriority,
  TaskStatus,
} from '../types/report';
import { SlideHeader } from '../components/SlideHeader';
import { createId } from '../utils/format';

const { Text } = Typography;

interface Slide4CoordinationProps {
  tasks: CoordinationTask[];
  events: MinistryEvent[];
  onChange: (tasks: CoordinationTask[]) => void;
  isPresentation?: boolean;
}

const TASK_STATUSES: TaskStatus[] = ['Chờ xử lý', 'Đang thực hiện', 'Hoàn thành'];

const STATUS_META: Record<TaskStatus, { color: string; tagColor: string }> = {
  'Chờ xử lý': { color: '#64748b', tagColor: 'default' },
  'Đang thực hiện': { color: '#2563eb', tagColor: 'processing' },
  'Hoàn thành': { color: '#10b981', tagColor: 'success' },
};

const PRIORITY_COLOR: Record<TaskPriority, string> = {
  Cao: 'red',
  'Trung bình': 'orange',
  Thấp: 'blue',
};

export const Slide4Coordination: React.FC<Slide4CoordinationProps> = ({
  tasks,
  events,
  onChange,
  isPresentation = false,
}) => {
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [eventFilter, setEventFilter] = useState<string>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<CoordinationTask | null>(null);
  const [form] = Form.useForm<Omit<CoordinationTask, 'id'>>();

  const eventTitleMap = useMemo(
    () => new Map(events.map((e) => [e.id, e.title])),
    [events],
  );

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchEvent = eventFilter === 'ALL' || t.eventId === eventFilter;
      const matchDept = deptFilter === 'ALL' || t.department === deptFilter;
      return matchEvent && matchDept;
    });
  }, [tasks, eventFilter, deptFilter]);

  const openAddModal = () => {
    setEditingTask(null);
    form.resetFields();
    form.setFieldsValue({
      eventId: events[0]?.id,
      department: DEPARTMENTS[0],
      status: 'Chờ xử lý',
      priority: 'Trung bình',
      deadline: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEditModal = (task: CoordinationTask) => {
    setEditingTask(task);
    form.setFieldsValue(task);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editingTask) {
      onChange(tasks.map((t) => (t.id === editingTask.id ? { ...editingTask, ...values } : t)));
    } else {
      onChange([{ id: createId('tsk'), ...values }, ...tasks]);
    }
    setModalOpen(false);
  };

  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    onChange(tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
  };

  const handleDelete = (id: string) => {
    onChange(tasks.filter((t) => t.id !== id));
  };

  return (
    <div>
      <SlideHeader
        slide={SLIDE_DEFINITIONS[3]}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            <Segmented
              value={viewMode}
              onChange={(v) => setViewMode(v as 'kanban' | 'list')}
              options={[
                {
                  label: (
                    <Space size={4}>
                      <Kanban size={14} />
                      <span>Kanban</span>
                    </Space>
                  ),
                  value: 'kanban',
                },
                {
                  label: (
                    <Space size={4}>
                      <ListChecks size={14} />
                      <span>Checklist</span>
                    </Space>
                  ),
                  value: 'list',
                },
              ]}
            />
            {!isPresentation && (
              <Button type="primary" icon={<Plus size={16} />} onClick={openAddModal}>
                Thêm đầu việc
              </Button>
            )}
          </Space>
        }
      />

      {/* Filter Bar */}
      <Card className="ministry-card" styles={{ body: { padding: 12 } }} style={{ marginBottom: 16 }}>
        <Row gutter={[12, 10]} align="middle">
          <Col xs={24} md={12}>
            <Select
              style={{ width: '100%' }}
              value={eventFilter}
              onChange={setEventFilter}
              options={[
                { label: 'Tất cả Sự kiện năm', value: 'ALL' },
                ...events.map((e) => ({ label: `${e.quarter}: ${e.title}`, value: e.id })),
              ]}
            />
          </Col>
          <Col xs={24} md={12}>
            <Select
              style={{ width: '100%' }}
              value={deptFilter}
              onChange={setDeptFilter}
              options={[
                { label: 'Tất cả Ban phụ trách', value: 'ALL' },
                ...DEPARTMENTS.map((d) => ({ label: d, value: d })),
              ]}
            />
          </Col>
        </Row>
      </Card>

      {viewMode === 'kanban' ? (
        <Row gutter={[14, 14]}>
          {TASK_STATUSES.map((statusCol) => {
            const colTasks = filteredTasks.filter((t) => t.status === statusCol);
            return (
              <Col xs={24} lg={8} key={statusCol}>
                <Card
                  className="ministry-card"
                  styles={{ body: { padding: 12 } }}
                  title={
                    <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                      <Space size={8}>
                        {statusCol === 'Hoàn thành' ? (
                          <CheckCircle2 size={16} color="#10b981" />
                        ) : statusCol === 'Đang thực hiện' ? (
                          <Clock size={16} color="#2563eb" />
                        ) : (
                          <CalendarClock size={16} color="#64748b" />
                        )}
                        <span style={{ fontWeight: 700 }}>{statusCol}</span>
                      </Space>
                      <Badge count={colTasks.length} color={STATUS_META[statusCol].color} showZero />
                    </Space>
                  }
                >
                  {colTasks.length === 0 ? (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có đầu việc" />
                  ) : (
                    <Space direction="vertical" size={10} style={{ width: '100%' }}>
                      {colTasks.map((task) => (
                        <Card
                          key={task.id}
                          size="small"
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
                              gap: 6,
                            }}
                          >
                            <Tag color="blue" style={{ borderRadius: 6, margin: 0, fontSize: 11 }}>
                              {task.department}
                            </Tag>
                            <Tag
                              color={PRIORITY_COLOR[task.priority]}
                              style={{ borderRadius: 999, margin: 0, fontSize: 11 }}
                            >
                              {task.priority}
                            </Tag>
                          </div>

                          <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 6 }}>
                            {task.title}
                          </div>

                          <Text
                            type="secondary"
                            style={{ fontSize: 11.5, display: 'block', marginBottom: 8 }}
                            ellipsis
                          >
                            Sự kiện: {eventTitleMap.get(task.eventId) || 'Chung'}
                          </Text>

                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 6,
                              paddingTop: 8,
                              borderTop: '1px dashed var(--border-subtle)',
                              fontSize: 12,
                            }}
                          >
                            <Space size={8} wrap>
                              <Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                                <User size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                                {task.assignee}
                              </Text>
                              <Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                                {task.deadline}
                              </Text>
                            </Space>

                            {!isPresentation && (
                              <Space size={2}>
                                <Select
                                  size="small"
                                  value={task.status}
                                  variant="borderless"
                                  onChange={(val) => handleStatusChange(task.id, val)}
                                  options={TASK_STATUSES.map((s) => ({ label: s, value: s }))}
                                  style={{ width: 112, fontSize: 11 }}
                                />
                                <Button
                                  type="text"
                                  size="small"
                                  icon={<Edit2 size={13} />}
                                  onClick={() => openEditModal(task)}
                                />
                                <Popconfirm
                                  title="Xóa đầu việc này?"
                                  okText="Xóa"
                                  cancelText="Hủy"
                                  onConfirm={() => handleDelete(task.id)}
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
                      ))}
                    </Space>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>
      ) : (
        <Card className="ministry-card" styles={{ body: { padding: 0, overflow: 'hidden' } }}>
          <Table
            rowKey="id"
            dataSource={filteredTasks}
            pagination={{ pageSize: isPresentation ? 6 : 8, showSizeChanger: false }}
            columns={[
              {
                title: 'Đầu việc phối hợp',
                dataIndex: 'title',
                render: (title: string, r: CoordinationTask) => (
                  <div>
                    <div style={{ fontWeight: 600 }}>{title}</div>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {eventTitleMap.get(r.eventId) || 'Chung'}
                    </Text>
                  </div>
                ),
              },
              {
                title: 'Ban phụ trách',
                dataIndex: 'department',
                render: (d: string) => <Tag color="blue">{d}</Tag>,
              },
              { title: 'Người thực hiện', dataIndex: 'assignee' },
              { title: 'Hạn chót', dataIndex: 'deadline', width: 110 },
              {
                title: 'Trạng thái',
                dataIndex: 'status',
                width: 145,
                render: (s: TaskStatus, r: CoordinationTask) =>
                  isPresentation ? (
                    <Tag color={STATUS_META[s].tagColor}>{s}</Tag>
                  ) : (
                    <Select
                      size="small"
                      value={s}
                      onChange={(val) => handleStatusChange(r.id, val)}
                      options={TASK_STATUSES.map((st) => ({ label: st, value: st }))}
                      style={{ width: 132 }}
                    />
                  ),
              },
              ...(!isPresentation
                ? [
                    {
                      title: '',
                      width: 80,
                      render: (_: unknown, r: CoordinationTask) => (
                        <Space size={2}>
                          <Button
                            type="text"
                            size="small"
                            icon={<Edit2 size={13} />}
                            onClick={() => openEditModal(r)}
                          />
                          <Popconfirm
                            title="Xóa đầu việc này?"
                            okText="Xóa"
                            cancelText="Hủy"
                            onConfirm={() => handleDelete(r.id)}
                          >
                            <Button
                              type="text"
                              size="small"
                              danger
                              icon={<Trash2 size={13} />}
                            />
                          </Popconfirm>
                        </Space>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </Card>
      )}

      {/* Add / Edit Task Modal */}
      <Modal
        title={editingTask ? 'Cập nhật đầu việc phối hợp' : 'Thêm đầu việc phối hợp mới'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        okText="Lưu đầu việc"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="eventId"
            label="Thuộc sự kiện"
            rules={[{ required: true, message: 'Chọn sự kiện liên kết' }]}
          >
            <Select
              options={events.map((e) => ({
                label: `${e.quarter}: ${e.title}`,
                value: e.id,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="title"
            label="Nội dung đầu việc"
            rules={[{ required: true, message: 'Nhập nội dung công việc' }]}
          >
            <Input placeholder="Ví dụ: Cân chỉnh âm thanh & chuẩn bị micro..." />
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
                rules={[{ required: true, message: 'Nhập tên người phụ trách' }]}
              >
                <Input placeholder="Ví dụ: Đỗ Quốc Bảo" />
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
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
