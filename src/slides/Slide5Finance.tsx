import React, { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import {
  ArrowDownRight,
  ArrowUpRight,
  Edit2,
  PiggyBank,
  Plus,
  Receipt,
  Trash2,
  Wallet,
} from 'lucide-react';
import { BUDGET_CATEGORIES, SLIDE_DEFINITIONS } from '../data/mockData';
import type { BudgetItem, BudgetStatus, MinistryEvent } from '../types/report';
import { SlideHeader } from '../components/SlideHeader';
import { createId, formatVND } from '../utils/format';

const { Text } = Typography;

interface Slide5FinanceProps {
  budgets: BudgetItem[];
  events: MinistryEvent[];
  onChange: (budgets: BudgetItem[]) => void;
  isPresentation?: boolean;
}

const BUDGET_STATUS_COLOR: Record<BudgetStatus, string> = {
  'Đã quyết toán': 'success',
  'Đang chi': 'processing',
  'Chưa chi': 'default',
};

export const Slide5Finance: React.FC<Slide5FinanceProps> = ({
  budgets,
  events,
  onChange,
  isPresentation = false,
}) => {
  const [eventFilter, setEventFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
  const [form] = Form.useForm<Omit<BudgetItem, 'id'>>();

  const eventMap = useMemo(
    () => new Map(events.map((e) => [e.id, e])),
    [events],
  );

  const filteredBudgets = useMemo(() => {
    if (eventFilter === 'ALL') return budgets;
    return budgets.filter((b) => b.eventId === eventFilter);
  }, [budgets, eventFilter]);

  const totals = useMemo(() => {
    const totalEstimated = filteredBudgets.reduce((s, b) => s + b.estimatedAmount, 0);
    const totalActual = filteredBudgets.reduce((s, b) => s + b.actualAmount, 0);
    const remaining = totalEstimated - totalActual;
    const spentPercent =
      totalEstimated > 0 ? Math.round((totalActual / totalEstimated) * 100) : 0;
    return { totalEstimated, totalActual, remaining, spentPercent };
  }, [filteredBudgets]);

  const openAddModal = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({
      eventId: eventFilter !== 'ALL' ? eventFilter : events[0]?.id,
      category: BUDGET_CATEGORIES[0],
      status: 'Chưa chi',
      estimatedAmount: 1000000,
      actualAmount: 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (item: BudgetItem) => {
    setEditingItem(item);
    form.setFieldsValue(item);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editingItem) {
      onChange(
        budgets.map((b) => (b.id === editingItem.id ? { ...editingItem, ...values } : b)),
      );
    } else {
      onChange([{ id: createId('bdg'), ...values }, ...budgets]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    onChange(budgets.filter((b) => b.id !== id));
  };

  return (
    <div>
      <SlideHeader
        slide={SLIDE_DEFINITIONS[4]}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            <Select
              style={{ minWidth: 230 }}
              value={eventFilter}
              onChange={setEventFilter}
              options={[
                { label: 'Tất cả sự kiện (Tổng năm)', value: 'ALL' },
                ...events.map((e) => ({
                  label: `${e.quarter}: ${e.title}`,
                  value: e.id,
                })),
              ]}
            />
            {!isPresentation && (
              <Button type="primary" icon={<Plus size={16} />} onClick={openAddModal}>
                Thêm khoản chi
              </Button>
            )}
          </Space>
        }
      />

      {/* 3 Auto-Calculated Financial Summary Cards */}
      <Row gutter={[14, 14]} style={{ marginBottom: 18 }}>
        <Col xs={24} md={8}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 18 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 600 }}>
                Tổng dự trù
              </Text>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'rgba(37, 99, 235, 0.12)',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Wallet size={18} />
              </div>
            </div>
            <Statistic
              value={totals.totalEstimated}
              formatter={(val) => formatVND(Number(val))}
              valueStyle={{ fontWeight: 800, fontSize: 24, marginTop: 8, color: '#2563eb' }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Gồm {filteredBudgets.length} khoản mục dự toán
            </Text>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 18 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 600 }}>
                Đã chi thực tế
              </Text>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'rgba(16, 185, 129, 0.12)',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Receipt size={18} />
              </div>
            </div>
            <Statistic
              value={totals.totalActual}
              formatter={(val) => formatVND(Number(val))}
              valueStyle={{ fontWeight: 800, fontSize: 24, marginTop: 8, color: '#10b981' }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Đã giải ngân {totals.spentPercent}% tổng dự trù
            </Text>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 18 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 600 }}>
                Còn lại / Chênh lệch
              </Text>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background:
                    totals.remaining >= 0
                      ? 'rgba(14, 165, 233, 0.12)'
                      : 'rgba(239, 68, 68, 0.12)',
                  color: totals.remaining >= 0 ? '#0ea5e9' : '#ef4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <PiggyBank size={18} />
              </div>
            </div>
            <Statistic
              value={totals.remaining}
              formatter={(val) => formatVND(Number(val))}
              valueStyle={{
                fontWeight: 800,
                fontSize: 24,
                marginTop: 8,
                color: totals.remaining >= 0 ? '#0ea5e9' : '#ef4444',
              }}
            />
            <Tag
              color={totals.remaining >= 0 ? 'cyan' : 'error'}
              style={{ marginTop: 4, borderRadius: 999 }}
            >
              {totals.remaining >= 0 ? (
                <>
                  <ArrowDownRight size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                  Trong hạn mức ngân sách
                </>
              ) : (
                <>
                  <ArrowUpRight size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                  Vượt dự trù ban đầu
                </>
              )}
            </Tag>
          </Card>
        </Col>
      </Row>

      {/* Detailed Table */}
      <Card className="ministry-card" styles={{ body: { padding: 0, overflow: 'hidden' } }}>
        <Table
          rowKey="id"
          dataSource={filteredBudgets}
          scroll={{ x: 760 }}
          pagination={{ pageSize: isPresentation ? 5 : 8, showSizeChanger: false }}
          columns={[
            {
              title: 'Khoản mục & Sự kiện liên kết',
              dataIndex: 'itemName',
              render: (name: string, r: BudgetItem) => {
                const evt = eventMap.get(r.eventId);
                return (
                  <div>
                    <div style={{ fontWeight: 600 }}>{name}</div>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {evt ? `${evt.quarter} • ${evt.title}` : r.eventId}
                    </Text>
                  </div>
                );
              },
            },
            {
              title: 'Hạng mục',
              dataIndex: 'category',
              render: (c: string) => <Tag style={{ borderRadius: 8 }}>{c}</Tag>,
            },
            {
              title: 'Dự trù',
              dataIndex: 'estimatedAmount',
              align: 'right',
              width: 135,
              render: (v: number) => (
                <Text strong style={{ whiteSpace: 'nowrap' }}>
                  {formatVND(v)}
                </Text>
              ),
            },
            {
              title: 'Đã chi thực tế',
              dataIndex: 'actualAmount',
              align: 'right',
              width: 140,
              render: (v: number) => (
                <Text style={{ whiteSpace: 'nowrap' }}>{formatVND(v)}</Text>
              ),
            },
            {
              title: 'Chênh lệch',
              key: 'diff',
              align: 'right',
              width: 140,
              render: (_: unknown, r: BudgetItem) => {
                const diff = r.estimatedAmount - r.actualAmount;
                return (
                  <Text
                    strong
                    style={{
                      color: diff >= 0 ? '#10b981' : '#ef4444',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {diff >= 0 ? `+${formatVND(diff)}` : formatVND(diff)}
                  </Text>
                );
              },
            },
            {
              title: 'Trạng thái',
              dataIndex: 'status',
              render: (s: BudgetStatus) => (
                <Tag color={BUDGET_STATUS_COLOR[s]} style={{ borderRadius: 999 }}>
                  {s}
                </Tag>
              ),
            },
            ...(!isPresentation
              ? [
                  {
                    title: '',
                    width: 80,
                    render: (_: unknown, r: BudgetItem) => (
                      <Space size={2}>
                        <Button
                          type="text"
                          size="small"
                          icon={<Edit2 size={13} />}
                          onClick={() => openEditModal(r)}
                        />
                        <Popconfirm
                          title="Xóa khoản chi này?"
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

      {/* Add / Edit Budget Modal */}
      <Modal
        title={editingItem ? 'Cập nhật khoản kinh phí' : 'Thêm khoản kinh phí mới'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        okText="Lưu khoản chi"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="eventId"
            label="Gắn với sự kiện"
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
            name="itemName"
            label="Tên khoản mục chi phí"
            rules={[{ required: true, message: 'Nhập tên khoản mục' }]}
          >
            <Input placeholder="Ví dụ: Thuê âm thanh, ánh sáng..." />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="category" label="Hạng mục" rules={[{ required: true }]}>
                <Select options={BUDGET_CATEGORIES.map((c) => ({ label: c, value: c }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: 'Chưa chi', value: 'Chưa chi' },
                    { label: 'Đang chi', value: 'Đang chi' },
                    { label: 'Đã quyết toán', value: 'Đã quyết toán' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="estimatedAmount"
                label="Kinh phí dự trù (VND)"
                rules={[{ required: true }]}
              >
                <InputNumber
                  min={0}
                  step={100000}
                  style={{ width: '100%' }}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="actualAmount"
                label="Đã chi thực tế (VND)"
                rules={[{ required: true }]}
              >
                <InputNumber
                  min={0}
                  step={100000}
                  style={{ width: '100%' }}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                />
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
