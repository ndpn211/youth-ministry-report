import React, { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Form,
  InputNumber,
  Modal,
  Row,
  Segmented,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Edit3, TrendingUp, UserCheck, UserPlus, Users } from 'lucide-react';
import { SLIDE_DEFINITIONS } from '../data/mockData';
import type { AttendanceMetric, Member } from '../types/report';
import { SlideHeader } from '../components/SlideHeader';

const { Text } = Typography;

interface Slide2MetricsProps {
  metrics: AttendanceMetric[];
  members: Member[];
  onChange: (metrics: AttendanceMetric[]) => void;
  isPresentation?: boolean;
}

export const Slide2Metrics: React.FC<Slide2MetricsProps> = ({
  metrics,
  members,
  onChange,
  isPresentation = false,
}) => {
  const [viewMode, setViewMode] = useState<'month' | 'quarter'>('month');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<AttendanceMetric | null>(null);
  const [form] = Form.useForm<AttendanceMetric>();

  const kpis = useMemo(() => {
    if (metrics.length === 0) {
      return {
        totalRegistered: members.length,
        avgAttendance: 0,
        retentionRate: 0,
        totalNewStudents: members.filter((m) => m.status === 'Mới').length,
        growthPct: 0,
      };
    }
    const first = metrics[0];
    const latest = metrics[metrics.length - 1];
    const avgAttendance = Math.round(
      metrics.reduce((sum, m) => sum + m.avgAttendance, 0) / metrics.length,
    );
    const avgRetention = Math.round(
      metrics.reduce((sum, m) => sum + m.retentionRate, 0) / metrics.length,
    );
    const totalNewStudents = metrics.reduce((sum, m) => sum + m.newStudents, 0);
    const growthPct =
      first.totalRegistered > 0
        ? Math.round(((latest.totalRegistered - first.totalRegistered) / first.totalRegistered) * 100)
        : 0;

    return {
      totalRegistered: latest.totalRegistered,
      avgAttendance,
      retentionRate: avgRetention,
      totalNewStudents,
      growthPct,
    };
  }, [metrics, members]);

  const chartData = useMemo(() => {
    if (viewMode === 'month') {
      return metrics;
    }
    const quarters: Array<'Q1' | 'Q2' | 'Q3' | 'Q4'> = ['Q1', 'Q2', 'Q3', 'Q4'];
    return quarters.map((q) => {
      const items = metrics.filter((m) => m.quarter === q);
      if (items.length === 0) {
        return {
          period: q,
          totalRegistered: 0,
          avgAttendance: 0,
          newStudents: 0,
          retentionRate: 0,
        };
      }
      return {
        period: q.replace('Q', 'Quý '),
        totalRegistered: items[items.length - 1].totalRegistered,
        avgAttendance: Math.round(
          items.reduce((s, i) => s + i.avgAttendance, 0) / items.length,
        ),
        newStudents: items.reduce((s, i) => s + i.newStudents, 0),
        retentionRate: Math.round(
          items.reduce((s, i) => s + i.retentionRate, 0) / items.length,
        ),
      };
    });
  }, [metrics, viewMode]);

  const handleOpenEdit = (record: AttendanceMetric) => {
    setEditingRow(record);
    form.setFieldsValue(record);
  };

  const handleSaveRow = async () => {
    const values = await form.validateFields();
    if (!editingRow) return;
    onChange(
      metrics.map((m) => (m.id === editingRow.id ? { ...editingRow, ...values } : m)),
    );
    setEditingRow(null);
  };

  return (
    <div>
      <SlideHeader
        slide={SLIDE_DEFINITIONS[1]}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            <Segmented
              value={viewMode}
              onChange={(val) => setViewMode(val as 'month' | 'quarter')}
              options={[
                { label: 'Theo Tháng', value: 'month' },
                { label: 'Theo Quý', value: 'quarter' },
              ]}
            />
            {!isPresentation && (
              <Button icon={<Edit3 size={15} />} onClick={() => setEditModalOpen(true)}>
                Cập nhật số liệu
              </Button>
            )}
          </Space>
        }
      />

      {/* 4 KPI Cards */}
      <Row gutter={[14, 14]} style={{ marginBottom: 18 }}>
        <Col xs={12} lg={6}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 18 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                Tổng quân số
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
                <Users size={18} />
              </div>
            </div>
            <Statistic
              value={kpis.totalRegistered}
              suffix="người"
              valueStyle={{ fontWeight: 800, fontSize: 26, marginTop: 6 }}
            />
            <Tag color="blue" style={{ marginTop: 8, borderRadius: 999 }}>
              <TrendingUp size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              +{kpis.growthPct}% so với đầu năm
            </Tag>
          </Card>
        </Col>

        <Col xs={12} lg={6}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 18 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                Tham gia trung bình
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
                <UserCheck size={18} />
              </div>
            </div>
            <Statistic
              value={kpis.avgAttendance}
              suffix="người/tuần"
              valueStyle={{ fontWeight: 800, fontSize: 26, marginTop: 6 }}
            />
            <Tag color="success" style={{ marginTop: 8, borderRadius: 999 }}>
              Sinh hoạt Chúa Nhật hàng tuần
            </Tag>
          </Card>
        </Col>

        <Col xs={12} lg={6}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 18 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                Tỷ lệ duy trì
              </Text>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'rgba(245, 158, 11, 0.12)',
                  color: '#f59e0b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Activity size={18} />
              </div>
            </div>
            <Statistic
              value={kpis.retentionRate}
              suffix="%"
              valueStyle={{ fontWeight: 800, fontSize: 26, marginTop: 6 }}
            />
            <Tag color="warning" style={{ marginTop: 8, borderRadius: 999 }}>
              Trung bình hiện diện ổn định
            </Tag>
          </Card>
        </Col>

        <Col xs={12} lg={6}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 18 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                Sinh viên mới
              </Text>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'rgba(139, 92, 246, 0.12)',
                  color: '#8b5cf6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <UserPlus size={18} />
              </div>
            </div>
            <Statistic
              value={kpis.totalNewStudents}
              suffix="lượt mới"
              valueStyle={{ fontWeight: 800, fontSize: 26, marginTop: 6 }}
            />
            <Tag color="purple" style={{ marginTop: 8, borderRadius: 999 }}>
              Tiếp nhận mới trong năm
            </Tag>
          </Card>
        </Col>
      </Row>

      {/* Main Chart */}
      <Card
        className="ministry-card"
        title={
          <span style={{ fontWeight: 700 }}>
            Biểu đồ Biến động Quân số & Tham gia ({viewMode === 'month' ? 'T1 – T12' : 'Quý I – Quý IV'})
          </span>
        }
        styles={{ body: { padding: '16px 16px 8px 8px' } }}
      >
        <div style={{ width: '100%', height: isPresentation ? 310 : 340 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
              <XAxis dataKey="period" tick={{ fontSize: 12 }} />
              <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} unit="%" />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface-bg)',
                  color: 'var(--text-primary)',
                }}
              />
              <Legend />
              <Bar
                yAxisId="left"
                dataKey="totalRegistered"
                name="Tổng quân số"
                fill="#3b82f6"
                radius={[6, 6, 0, 0]}
                barSize={viewMode === 'month' ? 18 : 36}
              />
              <Bar
                yAxisId="left"
                dataKey="avgAttendance"
                name="Tham gia trung bình"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
                barSize={viewMode === 'month' ? 18 : 36}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="retentionRate"
                name="Tỷ lệ duy trì (%)"
                stroke="#f59e0b"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Edit Monthly Metrics Modal */}
      <Modal
        title="Quản lý số liệu theo tháng"
        open={editModalOpen}
        onCancel={() => {
          setEditModalOpen(false);
          setEditingRow(null);
        }}
        footer={null}
        width={760}
      >
        {editingRow ? (
          <Form form={form} layout="vertical">
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="period" label="Tháng">
                  <Select disabled options={[{ label: editingRow.period, value: editingRow.period }]} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="totalRegistered"
                  label="Tổng quân số"
                  rules={[{ required: true }]}
                >
                  <InputNumber min={0} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  name="avgAttendance"
                  label="Tham gia trung bình"
                  rules={[{ required: true }]}
                >
                  <InputNumber min={0} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  name="newStudents"
                  label="Sinh viên mới"
                  rules={[{ required: true }]}
                >
                  <InputNumber min={0} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  name="retentionRate"
                  label="Tỷ lệ duy trì (%)"
                  rules={[{ required: true }]}
                >
                  <InputNumber min={0} max={100} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
            <Space>
              <Button type="primary" onClick={handleSaveRow}>
                Lưu thay đổi
              </Button>
              <Button onClick={() => setEditingRow(null)}>Quay lại danh sách</Button>
            </Space>
          </Form>
        ) : (
          <Table
            rowKey="id"
            size="small"
            pagination={{ pageSize: 6 }}
            dataSource={metrics}
            columns={[
              { title: 'Tháng', dataIndex: 'period', width: 80 },
              { title: 'Quý', dataIndex: 'quarter', width: 80 },
              { title: 'Tổng quân số', dataIndex: 'totalRegistered' },
              { title: 'Tham gia TB', dataIndex: 'avgAttendance' },
              { title: 'SV mới', dataIndex: 'newStudents' },
              {
                title: 'Duy trì',
                dataIndex: 'retentionRate',
                render: (v: number) => `${v}%`,
              },
              {
                title: '',
                width: 80,
                render: (_, r) => (
                  <Button size="small" type="link" onClick={() => handleOpenEdit(r)}>
                    Sửa
                  </Button>
                ),
              },
            ]}
          />
        )}
      </Modal>
    </div>
  );
};
