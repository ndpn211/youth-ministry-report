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
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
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

  const categoryChartData = useMemo(() => {
    const map = new Map<string, { category: string; estimated: number; actual: number }>();
    filteredBudgets.forEach((b) => {
      const curr = map.get(b.category) || {
        category: b.category.length > 18 ? `${b.category.slice(0, 16)}…` : b.category,
        estimated: 0,
        actual: 0,
      };
      curr.estimated += b.estimatedAmount;
      curr.actual += b.actualAmount;
      map.set(b.category, curr);
    });
    return Array.from(map.values());
  }, [filteredBudgets]);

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
        slide={SLIDE_DEFINITIONS[3]}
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

      {/* 2-Column M3 Expressive Layout: Left Table, Right KPIs + Allocation Chart */}
      <Row gutter={[16, 16]} align="top">
        <Col xs={24} xl={15}>
          <Card className="ministry-card" styles={{ body: { padding: 0, overflow: 'hidden' } }}>
            <Table
              rowKey="id"
              size="small"
              dataSource={filteredBudgets}
              scroll={{ x: 720 }}
              pagination={{ pageSize: isPresentation ? 6 : 10, showSizeChanger: false }}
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
                  render: (c: string) => <Tag style={{ borderRadius: 999 }}>{c}</Tag>,
                },
                {
                  title: 'Dự trù',
                  dataIndex: 'estimatedAmount',
                  align: 'right',
                  width: 125,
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
                  width: 130,
                  render: (v: number) => (
                    <Text style={{ whiteSpace: 'nowrap' }}>{formatVND(v)}</Text>
                  ),
                },
                {
                  title: 'Chênh lệch',
                  key: 'diff',
                  align: 'right',
                  width: 125,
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
                        width: 72,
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
        </Col>

        <Col xs={24} xl={9}>
          <Space direction="vertical" size={14} style={{ width: '100%' }}>
            <Row gutter={[12, 12]}>
              <Col xs={24} sm={8} xl={24}>
                <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 16 } }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text type="secondary" style={{ fontSize: 13, fontWeight: 600 }}>
                      Tổng dự trù
                    </Text>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: 'rgba(37, 99, 235, 0.12)',
                        color: '#2563eb',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Wallet size={17} />
                    </div>
                  </div>
                  <Statistic
                    value={totals.totalEstimated}
                    formatter={(val) => formatVND(Number(val))}
                    valueStyle={{ fontWeight: 800, fontSize: 22, marginTop: 6, color: '#2563eb' }}
                  />
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Gồm {filteredBudgets.length} khoản mục dự toán
                  </Text>
                </Card>
              </Col>

              <Col xs={24} sm={8} xl={12}>
                <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 16 } }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text type="secondary" style={{ fontSize: 12.5, fontWeight: 600 }}>
                      Đã chi thực tế
                    </Text>
                    <Receipt size={16} color="#10b981" />
                  </div>
                  <Statistic
                    value={totals.totalActual}
                    formatter={(val) => formatVND(Number(val))}
                    valueStyle={{ fontWeight: 800, fontSize: 19, marginTop: 6, color: '#10b981' }}
                  />
                  <Text type="secondary" style={{ fontSize: 11.5 }}>
                    Giải ngân {totals.spentPercent}%
                  </Text>
                </Card>
              </Col>

              <Col xs={24} sm={8} xl={12}>
                <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 16 } }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text type="secondary" style={{ fontSize: 12.5, fontWeight: 600 }}>
                      Còn lại
                    </Text>
                    <PiggyBank size={16} color={totals.remaining >= 0 ? '#0ea5e9' : '#ef4444'} />
                  </div>
                  <Statistic
                    value={totals.remaining}
                    formatter={(val) => formatVND(Number(val))}
                    valueStyle={{
                      fontWeight: 800,
                      fontSize: 19,
                      marginTop: 6,
                      color: totals.remaining >= 0 ? '#0ea5e9' : '#ef4444',
                    }}
                  />
                  <Tag
                    color={totals.remaining >= 0 ? 'cyan' : 'error'}
                    style={{ marginTop: 4, borderRadius: 999, fontSize: 11 }}
                  >
                    {totals.remaining >= 0 ? (
                      <>
                        <ArrowDownRight size={11} style={{ verticalAlign: 'middle', marginRight: 2 }} />
                        Trong hạn mức
                      </>
                    ) : (
                      <>
                        <ArrowUpRight size={11} style={{ verticalAlign: 'middle', marginRight: 2 }} />
                        Vượt dự trù
                      </>
                    )}
                  </Tag>
                </Card>
              </Col>
            </Row>

            <Card
              className="ministry-card"
              title={<span style={{ fontWeight: 700, fontSize: 13.5 }}>Phân bổ ngân sách theo hạng mục</span>}
              styles={{ body: { padding: '10px 12px 4px 0' } }}
            >
              {categoryChartData.length === 0 ? (
                <div style={{ padding: '24px 12px', textAlign: 'center' }}>
                  <Text type="secondary" style={{ fontSize: 12.5 }}>
                    Chưa có dữ liệu ngân sách để vẽ biểu đồ.
                  </Text>
                </div>
              ) : (
                <div style={{ width: '100%', height: 210 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                      <XAxis dataKey="category" tick={{ fontSize: 10.5 }} />
                      <YAxis tick={{ fontSize: 10.5 }} />
                      <RechartsTooltip formatter={(v) => formatVND(Number(v))} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="estimated" name="Dự trù" fill="#2563eb" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="actual" name="Đã chi" fill="#10b981" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </Space>
        </Col>
      </Row>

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
