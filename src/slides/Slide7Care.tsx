import React, { useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Col,
  Empty,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Segmented,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Gift,
  HeartHandshake,
  Plus,
  Search,
  Settings,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { SLIDE_DEFINITIONS, WEEKLY_PRACTICE_ITEMS } from '../data/mockData';
import type {
  CareRewardConfig,
  CareStatus,
  Member,
  StudentCareRecord,
  WeeklyPracticeKey,
} from '../types/report';
import { SlideHeader } from '../components/SlideHeader';
import { createId } from '../utils/format';

const { Text } = Typography;
const { useBreakpoint } = Grid;

interface Slide7CareProps {
  careRecords: StudentCareRecord[];
  careConfig: CareRewardConfig;
  members: Member[];
  onChangeRecords: (records: StudentCareRecord[]) => void;
  onChangeConfig: (config: CareRewardConfig) => void;
  isPresentation?: boolean;
}

function countCompletedPractices(practices: Record<WeeklyPracticeKey, boolean>): number {
  return WEEKLY_PRACTICE_ITEMS.reduce((sum, item) => sum + (practices[item.key] ? 1 : 0), 0);
}

const CARE_STATUS_COLOR: Record<CareStatus, string> = {
  'Đã chăm sóc': 'success',
  'Đang theo dõi': 'processing',
  'Chưa được chăm sóc': 'error',
};

export const Slide7Care: React.FC<Slide7CareProps> = ({
  careRecords,
  careConfig,
  members,
  onChangeRecords,
  onChangeConfig,
  isPresentation = false,
}) => {
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [filterMode, setFilterMode] = useState<'ALL' | 'UNCARED' | 'REWARDED'>('ALL');
  const [searchText, setSearchText] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);

  const [addForm] = Form.useForm<{
    studentId: string;
    caretakerId?: string;
    careStatus: CareStatus;
    note?: string;
  }>();
  const [configForm] = Form.useForm<CareRewardConfig>();

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const caretakers = useMemo(
    () =>
      members.filter(
        (m) =>
          m.category === 'Anh chị em phụng sự' ||
          m.role === 'Trưởng ban' ||
          m.role === 'Phó ban' ||
          m.role === 'Tổ trưởng',
      ),
    [members],
  );

  const studentCandidates = useMemo(() => {
    const existingIds = new Set(careRecords.map((r) => r.studentId));
    return members.filter((m) => !existingIds.has(m.id));
  }, [members, careRecords]);

  const stats = useMemo(() => {
    const total = careRecords.length;
    const uncared = careRecords.filter(
      (r) => !r.caretakerId || r.careStatus === 'Chưa được chăm sóc',
    ).length;
    const cared = total - uncared;
    const rewarded = careRecords.filter(
      (r) => countCompletedPractices(r.practices) >= careConfig.minPracticesForReward,
    ).length;
    const avgScore =
      total > 0
        ? (
            careRecords.reduce((s, r) => s + countCompletedPractices(r.practices), 0) / total
          ).toFixed(1)
        : '0';

    return { total, uncared, cared, rewarded, avgScore };
  }, [careRecords, careConfig.minPracticesForReward]);

  const filteredRecords = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return careRecords.filter((rec) => {
      const student = memberMap.get(rec.studentId);
      const caretaker = rec.caretakerId ? memberMap.get(rec.caretakerId) : undefined;
      const isUncared = !rec.caretakerId || rec.careStatus === 'Chưa được chăm sóc';
      const score = countCompletedPractices(rec.practices);
      const isRewardEligible = score >= careConfig.minPracticesForReward;

      if (filterMode === 'UNCARED' && !isUncared) return false;
      if (filterMode === 'REWARDED' && !isRewardEligible) return false;

      if (!q) return true;
      return (
        (student?.fullName.toLowerCase().includes(q) ?? false) ||
        (student?.schoolOrJob.toLowerCase().includes(q) ?? false) ||
        (caretaker?.fullName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [careRecords, filterMode, searchText, memberMap, careConfig.minPracticesForReward]);

  const handleTogglePractice = (recordId: string, key: WeeklyPracticeKey) => {
    onChangeRecords(
      careRecords.map((r) =>
        r.id === recordId
          ? {
              ...r,
              practices: { ...r.practices, [key]: !r.practices[key] },
            }
          : r,
      ),
    );
  };

  const handleAssignCaretaker = (recordId: string, caretakerId?: string) => {
    onChangeRecords(
      careRecords.map((r) => {
        if (r.id !== recordId) return r;
        const nextStatus: CareStatus = caretakerId
          ? r.careStatus === 'Chưa được chăm sóc'
            ? 'Đã chăm sóc'
            : r.careStatus
          : 'Chưa được chăm sóc';
        return {
          ...r,
          caretakerId: caretakerId || undefined,
          careStatus: nextStatus,
          lastCareDate: caretakerId ? new Date().toISOString().slice(0, 10) : r.lastCareDate,
        };
      }),
    );
  };

  const handleChangeCareStatus = (recordId: string, careStatus: CareStatus) => {
    onChangeRecords(
      careRecords.map((r) => (r.id === recordId ? { ...r, careStatus } : r)),
    );
  };

  const handleToggleRewardClaimed = (recordId: string) => {
    onChangeRecords(
      careRecords.map((r) =>
        r.id === recordId ? { ...r, rewardClaimed: !r.rewardClaimed } : r,
      ),
    );
  };

  const handleDeleteRecord = (recordId: string) => {
    onChangeRecords(careRecords.filter((r) => r.id !== recordId));
  };

  const handleAddRecord = async () => {
    const values = await addForm.validateFields();
    const newRec: StudentCareRecord = {
      id: createId('care'),
      studentId: values.studentId,
      caretakerId: values.caretakerId || undefined,
      careStatus: values.caretakerId ? values.careStatus : 'Chưa được chăm sóc',
      lastCareDate: values.caretakerId ? new Date().toISOString().slice(0, 10) : undefined,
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
      note: values.note,
    };
    onChangeRecords([newRec, ...careRecords]);
    setAddModalOpen(false);
  };

  const handleSaveConfig = async () => {
    const values = await configForm.validateFields();
    onChangeConfig(values);
    setConfigModalOpen(false);
  };

  const columns: ColumnsType<StudentCareRecord> = [
    {
      title: 'Sinh viên cần chăm sóc',
      key: 'student',
      fixed: 'left',
      width: 210,
      render: (_: unknown, rec) => {
        const student = memberMap.get(rec.studentId);
        return (
          <div>
            <div style={{ fontWeight: 700 }}>{student?.fullName || rec.studentId}</div>
            <Text type="secondary" style={{ fontSize: 11.5 }}>
              {student?.category} • {student?.schoolOrJob}
            </Text>
          </div>
        );
      },
    },
    {
      title: 'Người chăm sóc',
      key: 'caretaker',
      width: 195,
      render: (_: unknown, rec) => {
        const caretaker = rec.caretakerId ? memberMap.get(rec.caretakerId) : undefined;
        if (isPresentation) {
          return caretaker ? (
            <Space direction="vertical" size={2}>
              <Text strong style={{ fontSize: 13 }}>
                {caretaker.fullName}
              </Text>
              <Tag color={CARE_STATUS_COLOR[rec.careStatus]} style={{ margin: 0, fontSize: 11 }}>
                {rec.careStatus}
              </Tag>
            </Space>
          ) : (
            <Tag color="error" icon={<AlertTriangle size={12} />} style={{ fontWeight: 600 }}>
              Chưa được chăm sóc
            </Tag>
          );
        }

        return (
          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Select
              size="small"
              allowClear
              placeholder="Chưa phân công"
              value={rec.caretakerId}
              onChange={(val) => handleAssignCaretaker(rec.id, val)}
              options={caretakers.map((c) => ({ label: c.fullName, value: c.id }))}
              style={{ width: '100%' }}
            />
            <Select
              size="small"
              value={rec.careStatus}
              onChange={(val) => handleChangeCareStatus(rec.id, val)}
              options={[
                { label: 'Đã chăm sóc', value: 'Đã chăm sóc' },
                { label: 'Đang theo dõi', value: 'Đang theo dõi' },
                { label: 'Chưa được chăm sóc', value: 'Chưa được chăm sóc' },
              ]}
              style={{ width: '100%' }}
            />
          </Space>
        );
      },
    },
    ...WEEKLY_PRACTICE_ITEMS.map((item) => ({
      title: (
        <Tooltip title={item.label}>
          <span style={{ fontSize: 11.5 }}>{item.shortLabel}</span>
        </Tooltip>
      ),
      key: item.key,
      align: 'center' as const,
      width: 82,
      render: (_: unknown, rec: StudentCareRecord) => {
        const checked = rec.practices[item.key];
        return isPresentation ? (
          checked ? (
            <CheckCircle2 size={16} color="#10b981" />
          ) : (
            <span style={{ color: 'var(--text-secondary)', opacity: 0.35 }}>—</span>
          )
        ) : (
          <Checkbox
            checked={checked}
            onChange={() => handleTogglePractice(rec.id, item.key)}
          />
        );
      },
    })),
    {
      title: 'Đạt & Thưởng',
      key: 'reward',
      width: 165,
      render: (_: unknown, rec) => {
        const score = countCompletedPractices(rec.practices);
        const eligible = score >= careConfig.minPracticesForReward;
        return (
          <Space direction="vertical" size={4}>
            <Space size={6}>
              <Tag
                color={eligible ? 'success' : score >= 3 ? 'warning' : 'default'}
                style={{ borderRadius: 999, fontWeight: 700, margin: 0 }}
              >
                {score} / 7
              </Tag>
              {eligible && (
                <Tag
                  color="gold"
                  icon={<Award size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />}
                  style={{ borderRadius: 999, fontWeight: 600, margin: 0 }}
                >
                  Đạt thưởng
                </Tag>
              )}
            </Space>
            {eligible && !isPresentation && (
              <Button
                size="small"
                type={rec.rewardClaimed ? 'default' : 'link'}
                icon={<Gift size={12} />}
                onClick={() => handleToggleRewardClaimed(rec.id)}
                style={{ paddingInline: 4, height: 22, fontSize: 11 }}
              >
                {rec.rewardClaimed ? 'Đã trao thưởng' : 'Đánh dấu đã trao'}
              </Button>
            )}
            {eligible && isPresentation && (
              <Text type="secondary" style={{ fontSize: 11 }}>
                {rec.rewardClaimed ? '✓ Đã trao thưởng' : 'Chờ trao thưởng'}
              </Text>
            )}
          </Space>
        );
      },
    },
    ...(!isPresentation
      ? [
          {
            title: '',
            key: 'actions',
            width: 48,
            render: (_: unknown, rec: StudentCareRecord) => (
              <Popconfirm
                title="Xóa khỏi danh sách theo dõi tuần?"
                okText="Xóa"
                cancelText="Hủy"
                onConfirm={() => handleDeleteRecord(rec.id)}
              >
                <Button type="text" size="small" danger icon={<Trash2 size={14} />} />
              </Popconfirm>
            ),
          },
        ]
      : []),
  ];

  return (
    <div>
      <SlideHeader
        slide={SLIDE_DEFINITIONS[6]}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            <Tag color="geekblue" style={{ borderRadius: 999, padding: '3px 12px', margin: 0 }}>
              {careConfig.weekLabel}
            </Tag>
            {!isPresentation && (
              <>
                <Button
                  icon={<Settings size={15} />}
                  onClick={() => {
                    configForm.setFieldsValue(careConfig);
                    setConfigModalOpen(true);
                  }}
                >
                  Tiêu chí thưởng
                </Button>
                <Button
                  type="primary"
                  icon={<Plus size={16} />}
                  onClick={() => {
                    addForm.resetFields();
                    addForm.setFieldsValue({
                      studentId: studentCandidates[0]?.id,
                      careStatus: 'Đã chăm sóc',
                    });
                    setAddModalOpen(true);
                  }}
                  disabled={studentCandidates.length === 0}
                >
                  Thêm SV theo dõi
                </Button>
              </>
            )}
          </Space>
        }
      />

      {/* 4 Summary Cards */}
      <Row gutter={[12, 12]} style={{ marginBottom: 14 }}>
        <Col xs={12} lg={6}>
          <Card className="ministry-card" styles={{ body: { padding: 14 } }}>
            <Space style={{ justifyContent: 'space-between', width: '100%' }}>
              <Text type="secondary" style={{ fontSize: 12.5 }}>
                SV cần chăm sóc
              </Text>
              <Users size={16} color="#2563eb" />
            </Space>
            <Statistic
              value={stats.total}
              suffix="bạn"
              valueStyle={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}
            />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card
            className="ministry-card"
            styles={{ body: { padding: 14 } }}
            style={{
              borderColor: stats.uncared > 0 ? 'rgba(239, 68, 68, 0.45)' : undefined,
            }}
          >
            <Space style={{ justifyContent: 'space-between', width: '100%' }}>
              <Text type="secondary" style={{ fontSize: 12.5 }}>
                Chưa được chăm sóc
              </Text>
              <AlertTriangle size={16} color={stats.uncared > 0 ? '#ef4444' : '#10b981'} />
            </Space>
            <Statistic
              value={stats.uncared}
              suffix="bạn"
              valueStyle={{
                fontSize: 22,
                fontWeight: 800,
                marginTop: 4,
                color: stats.uncared > 0 ? '#ef4444' : '#10b981',
              }}
            />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card className="ministry-card" styles={{ body: { padding: 14 } }}>
            <Space style={{ justifyContent: 'space-between', width: '100%' }}>
              <Text type="secondary" style={{ fontSize: 12.5 }}>
                Trung bình 7 nội dung
              </Text>
              <UserCheck size={16} color="#10b981" />
            </Space>
            <Statistic
              value={stats.avgScore}
              suffix="/ 7"
              valueStyle={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: '#10b981' }}
            />
          </Card>
        </Col>
        <Col xs={12} lg={6}>
          <Card className="ministry-card" styles={{ body: { padding: 14 } }}>
            <Space style={{ justifyContent: 'space-between', width: '100%' }}>
              <Text type="secondary" style={{ fontSize: 12.5 }}>
                Đạt tiêu chí thưởng
              </Text>
              <Gift size={16} color="#f59e0b" />
            </Space>
            <Statistic
              value={stats.rewarded}
              suffix={`bạn (≥${careConfig.minPracticesForReward}/7)`}
              valueStyle={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: '#d97706' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Reward Banner */}
      <Alert
        type="info"
        showIcon
        icon={<Award size={18} />}
        style={{ marginBottom: 14, borderRadius: 12 }}
        message={
          <span>
            <strong>Tiêu chí khen thưởng tuần:</strong> Đạt từ{' '}
            <strong>{careConfig.minPracticesForReward}/7</strong> nội dung trở lên •{' '}
            <strong>Phần thưởng:</strong> {careConfig.rewardTitle}
          </span>
        }
      />

      {/* Filter Bar */}
      <Card className="ministry-card" styles={{ body: { padding: 12 } }} style={{ marginBottom: 14 }}>
        <Row gutter={[10, 10]} align="middle" justify="space-between">
          <Col xs={24} md={10}>
            <Input
              allowClear
              prefix={<Search size={15} style={{ opacity: 0.55 }} />}
              placeholder="Tìm tên sinh viên hoặc người chăm sóc..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </Col>
          <Col xs={24} md={14} style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Segmented
              value={filterMode}
              onChange={(v) => setFilterMode(v as 'ALL' | 'UNCARED' | 'REWARDED')}
              options={[
                { label: `Tất cả (${stats.total})`, value: 'ALL' },
                {
                  label: (
                    <Space size={4}>
                      <span>Chưa chăm sóc</span>
                      <Badge count={stats.uncared} color="#ef4444" showZero />
                    </Space>
                  ),
                  value: 'UNCARED',
                },
                {
                  label: (
                    <Space size={4}>
                      <span>Đạt thưởng</span>
                      <Badge count={stats.rewarded} color="#f59e0b" showZero />
                    </Space>
                  ),
                  value: 'REWARDED',
                },
              ]}
            />
          </Col>
        </Row>
      </Card>

      {/* Mobile Cards vs Desktop Table */}
      {isMobile ? (
        filteredRecords.length === 0 ? (
          <Card className="ministry-card">
            <Empty description="Không có dữ liệu chăm sóc phù hợp" />
          </Card>
        ) : (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            {filteredRecords.map((rec) => {
              const student = memberMap.get(rec.studentId);
              const caretaker = rec.caretakerId ? memberMap.get(rec.caretakerId) : undefined;
              const score = countCompletedPractices(rec.practices);
              const eligible = score >= careConfig.minPracticesForReward;

              return (
                <Card key={rec.id} className="ministry-card" styles={{ body: { padding: 14 } }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>
                        {student?.fullName || rec.studentId}
                      </div>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {student?.category} • {student?.schoolOrJob}
                      </Text>
                    </div>
                    <Space size={4}>
                      <Tag color={eligible ? 'success' : 'default'} style={{ margin: 0 }}>
                        {score}/7
                      </Tag>
                      {eligible && (
                        <Tag color="gold" style={{ margin: 0 }}>
                          Đạt thưởng
                        </Tag>
                      )}
                    </Space>
                  </div>

                  <div style={{ marginBottom: 10 }}>
                    <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                      <HeartHandshake size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      Người chăm sóc:{' '}
                      {caretaker ? (
                        <Text strong>{caretaker.fullName}</Text>
                      ) : (
                        <Tag color="error" style={{ margin: 0 }}>
                          Chưa được chăm sóc
                        </Tag>
                      )}
                    </Text>
                    {!isPresentation && (
                      <Select
                        size="small"
                        allowClear
                        placeholder="Chọn người chăm sóc"
                        value={rec.caretakerId}
                        onChange={(val) => handleAssignCaretaker(rec.id, val)}
                        options={caretakers.map((c) => ({ label: c.fullName, value: c.id }))}
                        style={{ width: '100%', marginTop: 4 }}
                      />
                    )}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {WEEKLY_PRACTICE_ITEMS.map((item) => {
                      const active = rec.practices[item.key];
                      return (
                        <Tag
                          key={item.key}
                          color={active ? 'blue' : 'default'}
                          onClick={
                            isPresentation ? undefined : () => handleTogglePractice(rec.id, item.key)
                          }
                          style={{
                            cursor: isPresentation ? 'default' : 'pointer',
                            borderRadius: 999,
                            margin: 0,
                          }}
                        >
                          {active ? '✓ ' : ''}
                          {item.shortLabel}
                        </Tag>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </Space>
        )
      ) : (
        <Card className="ministry-card" styles={{ body: { padding: 0, overflow: 'hidden' } }}>
          <Table
            rowKey="id"
            columns={columns}
            dataSource={filteredRecords}
            scroll={{ x: 1080 }}
            pagination={{ pageSize: isPresentation ? 5 : 8, showSizeChanger: false }}
            locale={{ emptyText: 'Không có dữ liệu chăm sóc tuần' }}
          />
        </Card>
      )}

      {/* Add Student to Care Tracking Modal */}
      <Modal
        title="Thêm sinh viên vào danh sách chăm sóc tuần"
        open={addModalOpen}
        onOk={handleAddRecord}
        onCancel={() => setAddModalOpen(false)}
        okText="Thêm vào theo dõi"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form form={addForm} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="studentId"
            label="Chọn sinh viên / thành viên"
            rules={[{ required: true, message: 'Vui lòng chọn sinh viên' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              options={studentCandidates.map((m) => ({
                label: `${m.fullName} (${m.category})`,
                value: m.id,
              }))}
            />
          </Form.Item>
          <Form.Item name="caretakerId" label="Phân công người chăm sóc (để trống nếu chưa có)">
            <Select
              allowClear
              placeholder="Chọn anh chị em phụng sự"
              options={caretakers.map((c) => ({ label: c.fullName, value: c.id }))}
            />
          </Form.Item>
          <Form.Item name="careStatus" label="Trạng thái chăm sóc">
            <Select
              options={[
                { label: 'Đã chăm sóc', value: 'Đã chăm sóc' },
                { label: 'Đang theo dõi', value: 'Đang theo dõi' },
                { label: 'Chưa được chăm sóc', value: 'Chưa được chăm sóc' },
              ]}
            />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú tình hình">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Reward Criteria Config Modal */}
      <Modal
        title="Cấu hình tiêu chí & phần thưởng tuần"
        open={configModalOpen}
        onOk={handleSaveConfig}
        onCancel={() => setConfigModalOpen(false)}
        okText="Lưu cấu hình"
        cancelText="Hủy"
        destroyOnHidden
      >
        <Form form={configForm} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="weekLabel"
            label="Nhãn tuần báo cáo"
            rules={[{ required: true }]}
          >
            <Input placeholder="Ví dụ: Tuần 4 – Tháng 12/2026" />
          </Form.Item>
          <Form.Item
            name="minPracticesForReward"
            label="Số nội dung tối thiểu để đạt thưởng (trên 7 nội dung)"
            rules={[{ required: true }]}
          >
            <InputNumber min={1} max={7} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="rewardTitle"
            label="Phần thưởng khích lệ"
            rules={[{ required: true }]}
          >
            <Input placeholder="Ví dụ: Sách Nghiên Cứu Sự Sống + Phiếu thông công..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
