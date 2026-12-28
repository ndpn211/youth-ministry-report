import React, { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Progress,
  Row,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd';
import { Award, Edit2, Plus, Target, Trash2 } from 'lucide-react';
import { GOAL_CATEGORIES, SLIDE_DEFINITIONS } from '../data/mockData';
import type { MinistryGoal } from '../types/report';
import { SlideHeader } from '../components/SlideHeader';
import { calcCompletionPercent, createId, getGoalStatusColor } from '../utils/format';

const { Text } = Typography;

interface Slide6GoalsProps {
  goals: MinistryGoal[];
  onChange: (goals: MinistryGoal[]) => void;
  isPresentation?: boolean;
}

export const Slide6Goals: React.FC<Slide6GoalsProps> = ({
  goals,
  onChange,
  isPresentation = false,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<MinistryGoal | null>(null);
  const [form] = Form.useForm<Omit<MinistryGoal, 'id'>>();

  const summary = useMemo(() => {
    let achieved = 0;
    let near = 0;
    let behind = 0;
    goals.forEach((g) => {
      const pct = calcCompletionPercent(g.actualValue, g.targetValue);
      if (pct >= 100) achieved++;
      else if (pct >= 70) near++;
      else behind++;
    });
    const avgPct =
      goals.length > 0
        ? Math.round(
            goals.reduce(
              (s, g) => s + Math.min(120, calcCompletionPercent(g.actualValue, g.targetValue)),
              0,
            ) / goals.length,
          )
        : 0;
    return { achieved, near, behind, avgPct };
  }, [goals]);

  const openAddModal = () => {
    setEditingGoal(null);
    form.resetFields();
    form.setFieldsValue({
      category: GOAL_CATEGORIES[0],
      unit: 'Người',
      targetValue: 50,
      actualValue: 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (goal: MinistryGoal) => {
    setEditingGoal(goal);
    form.setFieldsValue(goal);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editingGoal) {
      onChange(
        goals.map((g) => (g.id === editingGoal.id ? { ...editingGoal, ...values } : g)),
      );
    } else {
      onChange([...goals, { id: createId('goal'), ...values }]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    onChange(goals.filter((g) => g.id !== id));
  };

  return (
    <div>
      <SlideHeader
        slide={SLIDE_DEFINITIONS[4]}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            <Tag color="success" style={{ borderRadius: 999, padding: '3px 10px', margin: 0 }}>
              Đạt/Vượt (≥100%): {summary.achieved}
            </Tag>
            <Tag color="warning" style={{ borderRadius: 999, padding: '3px 10px', margin: 0 }}>
              Tiệm cận (70–99%): {summary.near}
            </Tag>
            <Tag color="error" style={{ borderRadius: 999, padding: '3px 10px', margin: 0 }}>
              Cần đẩy mạnh (&lt;70%): {summary.behind}
            </Tag>
            {!isPresentation && (
              <Button type="primary" icon={<Plus size={16} />} onClick={openAddModal}>
                Thêm mục tiêu
              </Button>
            )}
          </Space>
        }
      />

      {goals.length === 0 ? (
        <Card className="ministry-card">
          <Empty description="Chưa có mục tiêu nào. Bấm 'Thêm mục tiêu' hoặc 'Nhập liệu nhanh' để bắt đầu." />
        </Card>
      ) : (
        <Row gutter={[14, 14]}>
          {goals.map((goal) => {
          const pct = calcCompletionPercent(goal.actualValue, goal.targetValue);
          const color = getGoalStatusColor(pct);
          const badgeLabel =
            pct >= 100 ? 'Đạt / Vượt chỉ tiêu' : pct >= 70 ? 'Đang tiệm cận' : 'Cần đẩy mạnh';
          const tagColor = pct >= 100 ? 'success' : pct >= 70 ? 'warning' : 'error';

          return (
            <Col xs={24} md={12} xl={8} key={goal.id}>
              <Card
                className="ministry-card ministry-card-hover"
                styles={{ body: { padding: 18 } }}
                style={{ height: '100%' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <Tag color="blue" style={{ borderRadius: 6, margin: 0 }}>
                    {goal.category}
                  </Tag>
                  <Space size={4}>
                    <Tag color={tagColor} style={{ borderRadius: 999, margin: 0, fontWeight: 600 }}>
                      {badgeLabel}
                    </Tag>
                    {!isPresentation && (
                      <>
                        <Button
                          type="text"
                          size="small"
                          icon={<Edit2 size={13} />}
                          onClick={() => openEditModal(goal)}
                        />
                        <Popconfirm
                          title="Xóa mục tiêu này?"
                          okText="Xóa"
                          cancelText="Hủy"
                          onConfirm={() => handleDelete(goal.id)}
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

                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 15,
                    marginBottom: 12,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                  }}
                >
                  {pct >= 100 ? (
                    <Award size={18} color="#10b981" style={{ flexShrink: 0, marginTop: 2 }} />
                  ) : (
                    <Target size={18} color={color} style={{ flexShrink: 0, marginTop: 2 }} />
                  )}
                  <span>{goal.title}</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 6,
                  }}
                >
                  <Space size={14}>
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      Chỉ tiêu:{' '}
                      <Text strong>
                        {goal.targetValue} {goal.unit}
                      </Text>
                    </Text>
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      Thực tế:{' '}
                      <Text strong style={{ color }}>
                        {goal.actualValue} {goal.unit}
                      </Text>
                    </Text>
                  </Space>
                  <Text strong style={{ fontSize: 18, color }}>
                    {pct}%
                  </Text>
                </div>

                <Progress
                  percent={Math.min(100, pct)}
                  strokeColor={color}
                  trailColor="rgba(148, 163, 184, 0.2)"
                  showInfo={false}
                  size={['100%', 10]}
                />

                {goal.note && (
                  <Text
                    type="secondary"
                    style={{ display: 'block', fontSize: 12, marginTop: 10 }}
                  >
                    {goal.note}
                  </Text>
                )}
              </Card>
            </Col>
          );
        })}
        </Row>
      )}

      {/* Add / Edit Goal Modal */}
      <Modal
        title={editingGoal ? 'Cập nhật mục tiêu & kết quả' : 'Thêm mục tiêu năm mới'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        okText="Lưu mục tiêu"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="category"
            label="Hạng mục"
            rules={[{ required: true }]}
          >
            <Select options={GOAL_CATEGORIES.map((c) => ({ label: c, value: c }))} />
          </Form.Item>
          <Form.Item
            name="title"
            label="Tên chỉ tiêu / Mục tiêu"
            rules={[{ required: true, message: 'Vui lòng nhập mục tiêu' }]}
          >
            <Input placeholder="Ví dụ: Tổng quân số sinh hoạt thường xuyên..." />
          </Form.Item>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="unit" label="Đơn vị tính" rules={[{ required: true }]}>
                <Input placeholder="Người / % / Nhóm" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="targetValue" label="Chỉ tiêu đề ra" rules={[{ required: true }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="actualValue" label="Thực tế đạt được" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="note" label="Đánh giá / Ghi chú">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
