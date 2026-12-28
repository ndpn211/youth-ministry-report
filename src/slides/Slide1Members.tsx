import React, { useMemo, useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Briefcase,
  Calendar,
  Edit2,
  GraduationCap,
  HeartHandshake,
  Home,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  MEMBER_CATEGORIES,
  MEMBER_GROUPS,
  MEMBER_ROLES,
  SLIDE_DEFINITIONS,
} from '../data/mockData';
import type { Member, MemberCategory, MemberStatus } from '../types/report';
import { SlideHeader } from '../components/SlideHeader';
import { createId } from '../utils/format';

const { Text } = Typography;
const { useBreakpoint } = Grid;

interface Slide1MembersProps {
  members: Member[];
  weekLabel?: string;
  lastSyncedAt?: string;
  workspaceLabel?: string;
  onChange: (members: Member[]) => void;
  isPresentation?: boolean;
}

const STATUS_COLOR_MAP: Record<MemberStatus, string> = {
  'Đang sinh hoạt': 'success',
  Mới: 'processing',
  'Tạm vắng': 'warning',
};

const CATEGORY_COLOR_MAP: Record<MemberCategory, string> = {
  'Anh chị em phụng sự': 'purple',
  'Thanh niên': 'blue',
  'Sinh viên': 'cyan',
  'Nhà sinh viên': 'geekblue',
};

const CATEGORY_ICON_MAP: Record<MemberCategory, React.ReactNode> = {
  'Anh chị em phụng sự': <HeartHandshake size={14} />,
  'Thanh niên': <Briefcase size={14} />,
  'Sinh viên': <GraduationCap size={14} />,
  'Nhà sinh viên': <Home size={14} />,
};

export const Slide1Members: React.FC<Slide1MembersProps> = ({
  members,
  weekLabel,
  lastSyncedAt,
  workspaceLabel,
  onChange,
  isPresentation = false,
}) => {
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [categoryTab, setCategoryTab] = useState<'ALL' | MemberCategory>('ALL');
  const [searchText, setSearchText] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [form] = Form.useForm<Omit<Member, 'id'>>();

  const isServingMember = (m: Member) =>
    m.category === 'Anh chị em phụng sự' || m.role === 'Anh chị em phụng sự';

  const roleOptions = useMemo(() => {
    const existing = members.map((m) => m.role).filter(Boolean);
    return Array.from(new Set([...MEMBER_ROLES, ...existing]));
  }, [members]);

  const categoryCounts = useMemo(() => {
    return {
      ALL: members.length,
      'Anh chị em phụng sự': members.filter(isServingMember).length,
      'Thanh niên': members.filter((m) => m.category === 'Thanh niên').length,
      'Sinh viên': members.filter((m) => m.category === 'Sinh viên').length,
      'Nhà sinh viên': members.filter((m) => m.category === 'Nhà sinh viên').length,
    };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return members.filter((m) => {
      const matchCategory =
        categoryTab === 'ALL'
          ? true
          : categoryTab === 'Anh chị em phụng sự'
          ? isServingMember(m)
          : m.category === categoryTab;
      const matchSearch =
        !q ||
        (m.fullName || '').toLowerCase().includes(q) ||
        (m.phone || '').toLowerCase().includes(q) ||
        (m.schoolOrJob || '').toLowerCase().includes(q);
      const matchGroup = groupFilter === 'ALL' || m.group === groupFilter;
      const matchRole = roleFilter === 'ALL' || m.role === roleFilter;
      const matchStatus = statusFilter === 'ALL' || m.status === statusFilter;
      return matchCategory && matchSearch && matchGroup && matchRole && matchStatus;
    });
  }, [members, categoryTab, searchText, groupFilter, roleFilter, statusFilter]);

  const counts = useMemo(() => {
    const base =
      categoryTab === 'ALL' ? members : members.filter((m) => m.category === categoryTab);
    return {
      total: base.length,
      active: base.filter((m) => m.status === 'Đang sinh hoạt').length,
      newMem: base.filter((m) => m.status === 'Mới').length,
      absent: base.filter((m) => m.status === 'Tạm vắng').length,
    };
  }, [members, categoryTab]);

  const openAddModal = () => {
    setEditingMember(null);
    form.resetFields();
    form.setFieldsValue({
      category: categoryTab === 'ALL' ? 'Anh chị em phụng sự' : categoryTab,
      group: MEMBER_GROUPS[0],
      role: 'Thành viên',
      status: 'Đang sinh hoạt',
      joinDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEditModal = (member: Member) => {
    setEditingMember(member);
    form.setFieldsValue(member);
    setModalOpen(true);
  };

  const isManualMember = (m: Member) => Boolean(m.isManual || m.id.startsWith('mem-'));

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editingMember) {
      if (isManualMember(editingMember)) {
        onChange(
          members.map((m) =>
            m.id === editingMember.id ? { ...editingMember, ...values, isManual: true } : m,
          ),
        );
      } else {
        onChange(
          members.map((m) =>
            m.id === editingMember.id ? { ...editingMember, category: values.category } : m,
          ),
        );
      }
    } else {
      const newMember: Member = {
        id: createId('mem'),
        isManual: true,
        ...values,
        phone: values.phone || '',
        schoolOrJob: values.schoolOrJob || values.category,
      };
      onChange([newMember, ...members]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    const target = members.find((m) => m.id === id);
    if (!target || !isManualMember(target)) return;
    onChange(members.filter((m) => m.id !== id));
  };

  const columns: ColumnsType<Member> = [
    {
      title: 'Họ và Tên',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (name: string, record) => (
        <Space>
          <Avatar
            size={34}
            style={{
              backgroundColor:
                record.status === 'Mới'
                  ? '#2563eb'
                  : record.status === 'Tạm vắng'
                  ? '#f59e0b'
                  : '#10b981',
              fontWeight: 700,
            }}
          >
            {(name || 'T').split(' ').slice(-1)[0]?.[0] || 'T'}
          </Avatar>
          <div>
            <Space size={6} wrap>
              <span style={{ fontWeight: 600 }}>{name}</span>
              <Tag
                color={isManualMember(record) ? 'gold' : 'blue'}
                style={{ borderRadius: 999, fontSize: 10.5, lineHeight: '16px', margin: 0 }}
              >
                {isManualMember(record) ? 'Thủ công' : 'Điểm danh'}
              </Tag>
            </Space>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
              {record.schoolOrJob}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => (
        <Tag
          color={
            role === 'Anh chị em phụng sự'
              ? 'purple'
              : role === 'Trưởng ban' || role === 'Phó ban' || role === 'Tổ trưởng' || role === 'Trưởng nhóm'
              ? 'gold'
              : 'default'
          }
          style={{ borderRadius: 8, fontWeight: role === 'Anh chị em phụng sự' ? 600 : 500 }}
        >
          {role}
        </Tag>
      ),
    },
    {
      title: 'Tổ / Nhóm',
      dataIndex: 'group',
      key: 'group',
      render: (group: string) => <Tag style={{ borderRadius: 8 }}>{group}</Tag>,
    },
    {
      title: 'Phân loại danh sách',
      dataIndex: 'category',
      key: 'category',
      render: (category: MemberCategory) => (
        <Tag
          color={CATEGORY_COLOR_MAP[category]}
          icon={CATEGORY_ICON_MAP[category]}
          style={{
            borderRadius: 999,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          {category}
        </Tag>
      ),
    },
    {
      title: 'Tuổi / NS',
      dataIndex: 'birthYear',
      key: 'birthYear',
      width: 105,
      render: (birthYear?: number) => {
        if (!birthYear) return <Text type="secondary">—</Text>;
        const age = new Date().getFullYear() - birthYear;
        return (
          <Text style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
            {birthYear} ({age}t)
          </Text>
        );
      },
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phone',
      key: 'phone',
      render: (phone: string) => (
        <Space size={4}>
          <Phone size={13} />
          <Text style={{ whiteSpace: 'nowrap' }}>{phone || '—'}</Text>
        </Space>
      ),
    },
    {
      title: 'Điểm danh gần nhất',
      dataIndex: 'lastAttendanceWeek',
      key: 'lastAttendanceWeek',
      width: 150,
      render: (wk: string | undefined, record: Member) =>
        wk ? (
          <Tag color="cyan" style={{ borderRadius: 999, margin: 0, fontSize: 11.5 }}>
            {wk}
          </Tag>
        ) : isManualMember(record) ? (
          <Text type="secondary" style={{ fontSize: 12 }}>—</Text>
        ) : (
          <Text type="secondary" style={{ fontSize: 12 }}>Chưa ghi nhận</Text>
        ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: MemberStatus) => (
        <Tag color={STATUS_COLOR_MAP[status]} style={{ borderRadius: 999, fontWeight: 600 }}>
          {status}
        </Tag>
      ),
    },
    ...(!isPresentation
      ? [
          {
            title: 'Thao tác',
            key: 'actions',
            width: 96,
            render: (_: unknown, record: Member) => (
              <Space size={4}>
                <Button
                  type="text"
                  size="small"
                  icon={<Edit2 size={14} />}
                  onClick={() => openEditModal(record)}
                  aria-label="Chỉnh sửa"
                />
                {isManualMember(record) && (
                  <Popconfirm
                    title="Xóa thành viên thủ công này?"
                    okText="Xóa"
                    cancelText="Hủy"
                    onConfirm={() => handleDelete(record.id)}
                  >
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<Trash2 size={14} />}
                      aria-label="Xóa"
                    />
                  </Popconfirm>
                )}
              </Space>
            ),
          },
        ]
      : []),
  ];

  const tabItems = [
    {
      key: 'ALL',
      label: (
        <Space size={6}>
          <Users size={14} />
          <span>Tất cả</span>
          <Badge count={categoryCounts.ALL} color="#2563eb" showZero />
        </Space>
      ),
    },
    ...MEMBER_CATEGORIES.map((cat) => ({
      key: cat,
      label: (
        <Space size={6}>
          {CATEGORY_ICON_MAP[cat]}
          <span>{cat}</span>
          <Badge
            count={categoryCounts[cat]}
            color={categoryTab === cat ? '#2563eb' : '#64748b'}
            showZero
          />
        </Space>
      ),
    })),
  ];

  return (
    <div>
      <SlideHeader
        slide={SLIDE_DEFINITIONS[0]}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            {weekLabel && (
              <Tag
                icon={<Calendar size={12} style={{ marginRight: 5, verticalAlign: 'middle' }} />}
                color="processing"
                style={{ borderRadius: 999, padding: '4px 12px', fontWeight: 600, margin: 0 }}
              >
                Dữ liệu từ tuần: {weekLabel}
                {workspaceLabel ? ` • ${workspaceLabel}` : ''}
                {lastSyncedAt ? ` (${lastSyncedAt})` : ''}
              </Tag>
            )}
            <Badge
              count={members.length}
              overflowCount={999}
              color="#2563eb"
              style={{ fontWeight: 700 }}
            >
              <Tag
                icon={<Users size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />}
                color="blue"
                style={{
                  borderRadius: 999,
                  padding: '4px 14px',
                  fontWeight: 600,
                  marginRight: 6,
                }}
              >
                Tổng quân số
              </Tag>
            </Badge>
            {!isPresentation && (
              <Button type="primary" icon={<Plus size={16} />} onClick={openAddModal}>
                Thêm thành viên
              </Button>
            )}
          </Space>
        }
      />

      {/* 4 Sub-lists Tabs */}
      <Card
        className="ministry-card"
        styles={{ body: { padding: '6px 14px 14px' } }}
        style={{ marginBottom: 16 }}
      >
        <Tabs
          activeKey={categoryTab}
          onChange={(k) => setCategoryTab(k as 'ALL' | MemberCategory)}
          items={tabItems}
          style={{ marginBottom: 8 }}
        />

        <Row gutter={[10, 10]} align="middle">
          <Col xs={24} md={8}>
            <Input
              allowClear
              prefix={<Search size={15} style={{ opacity: 0.55 }} />}
              placeholder="Tìm tên, SĐT, trường học/nơi làm việc..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </Col>
          <Col xs={12} sm={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={groupFilter}
              onChange={setGroupFilter}
              options={[
                { label: 'Tất cả Tổ/Nhóm', value: 'ALL' },
                ...MEMBER_GROUPS.map((g) => ({ label: g, value: g })),
              ]}
            />
          </Col>
          <Col xs={12} sm={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { label: 'Tất cả Vai trò', value: 'ALL' },
                ...roleOptions.map((r) => ({ label: r, value: r })),
              ]}
            />
          </Col>
          <Col xs={24} sm={8} md={6}>
            <Select
              style={{ width: '100%' }}
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { label: `Tất cả trạng thái (${counts.total})`, value: 'ALL' },
                { label: `Đang sinh hoạt (${counts.active})`, value: 'Đang sinh hoạt' },
                { label: `Mới (${counts.newMem})`, value: 'Mới' },
                { label: `Tạm vắng (${counts.absent})`, value: 'Tạm vắng' },
              ]}
            />
          </Col>
        </Row>
      </Card>

      {/* Responsive List: Table on Desktop, Compact Cards on Mobile */}
      {isMobile ? (
        filteredMembers.length === 0 ? (
          <Card className="ministry-card">
            <Empty description="Không tìm thấy thành viên phù hợp" />
          </Card>
        ) : (
          <Row gutter={[12, 12]}>
            {filteredMembers.map((member) => (
              <Col xs={24} key={member.id}>
                <Card
                  className="ministry-card"
                  styles={{ body: { padding: 14 } }}
                  size="small"
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <Space align="start">
                      <Avatar
                        size={40}
                        style={{
                          backgroundColor:
                            member.status === 'Mới'
                              ? '#2563eb'
                              : member.status === 'Tạm vắng'
                              ? '#f59e0b'
                              : '#10b981',
                          fontWeight: 700,
                        }}
                      >
                        {(member.fullName || 'T').split(' ').slice(-1)[0]?.[0] || 'T'}
                      </Avatar>
                      <div>
                        <Space size={6} wrap>
                          <span style={{ fontWeight: 700, fontSize: 15 }}>{member.fullName}</span>
                          <Tag
                            color={isManualMember(member) ? 'gold' : 'blue'}
                            style={{ borderRadius: 999, fontSize: 10.5, lineHeight: '16px', margin: 0 }}
                          >
                            {isManualMember(member) ? 'Thủ công' : 'Điểm danh'}
                          </Tag>
                        </Space>
                        <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                          {member.schoolOrJob}
                        </Text>
                        <Space size={6} wrap style={{ marginTop: 6 }}>
                          <Tag
                            color={CATEGORY_COLOR_MAP[member.category]}
                            style={{ borderRadius: 6, margin: 0 }}
                          >
                            {member.category}
                          </Tag>
                          <Tag style={{ borderRadius: 6, margin: 0 }}>{member.group}</Tag>
                          <Tag color="default" style={{ borderRadius: 6, margin: 0 }}>
                            {member.role}
                          </Tag>
                        </Space>
                      </div>
                    </Space>
                    <Tag
                      color={STATUS_COLOR_MAP[member.status]}
                      style={{ borderRadius: 999, height: 'fit-content', fontWeight: 600 }}
                    >
                      {member.status}
                    </Tag>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 10,
                      paddingTop: 8,
                      borderTop: '1px solid var(--border-subtle)',
                    }}
                  >
                    <Space size={6}>
                      <Phone size={13} />
                      <Text style={{ fontSize: 13 }}>{member.phone}</Text>
                    </Space>
                    {!isPresentation && (
                      <Space size={4}>
                        <Button
                          size="small"
                          type="text"
                          icon={<Edit2 size={14} />}
                          onClick={() => openEditModal(member)}
                        />
                        {isManualMember(member) && (
                          <Popconfirm
                            title="Xóa thành viên thủ công này?"
                            okText="Xóa"
                            cancelText="Hủy"
                            onConfirm={() => handleDelete(member.id)}
                          >
                            <Button size="small" type="text" danger icon={<Trash2 size={14} />} />
                          </Popconfirm>
                        )}
                      </Space>
                    )}
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        )
      ) : (
        <Card className="ministry-card" styles={{ body: { padding: 0, overflow: 'hidden' } }}>
          <Table
            rowKey="id"
            size="small"
            scroll={{ x: 980 }}
            columns={columns}
            dataSource={filteredMembers}
            pagination={{ pageSize: isPresentation ? 8 : 12, showSizeChanger: false }}
            locale={{ emptyText: 'Không có dữ liệu phù hợp' }}
          />
        </Card>
      )}

      {/* Add / Edit Member Modal */}
      <Modal
        title={
          !editingMember
            ? 'Thêm thành viên mới (Thủ công)'
            : isManualMember(editingMember)
            ? 'Chỉnh sửa thành viên thủ công'
            : 'Phân loại danh sách thành viên'
        }
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        okText="Lưu"
        cancelText="Hủy"
        destroyOnHidden
      >
        {editingMember && !isManualMember(editingMember) && (
          <div
            style={{
              marginTop: 10,
              marginBottom: 16,
              padding: '12px 14px',
              borderRadius: 14,
              background: 'var(--surface-subtle, rgba(148, 163, 184, 0.08))',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Space size={8} style={{ marginBottom: 6 }}>
              <span style={{ fontWeight: 700, fontSize: 15.5 }}>{editingMember.fullName}</span>
              <Tag color="blue" style={{ borderRadius: 999, margin: 0, fontSize: 11 }}>
                Từ App Điểm danh
              </Tag>
            </Space>
            <div>
              <Space wrap size={[12, 4]} style={{ fontSize: 12.5 }}>
                <Text type="secondary">
                  Tổ: <Text strong>{editingMember.group}</Text>
                </Text>
                <Text type="secondary">
                  Vai trò: <Text strong>{editingMember.role}</Text>
                </Text>
                <Text type="secondary">
                  Trạng thái: <Text strong>{editingMember.status}</Text>
                </Text>
                <Text type="secondary">
                  SĐT: <Text strong>{editingMember.phone || 'Chưa có'}</Text>
                </Text>
                {editingMember.birthYear && (
                  <Text type="secondary">
                    Năm sinh: <Text strong>{editingMember.birthYear}</Text>
                  </Text>
                )}
              </Space>
            </div>
            {editingMember.note && (
              <div style={{ marginTop: 6, fontSize: 12 }}>
                <Text type="secondary">Ghi chú (Điểm danh): {editingMember.note}</Text>
              </div>
            )}
          </div>
        )}

        <Form
          form={form}
          layout="vertical"
          style={{ marginTop: editingMember && !isManualMember(editingMember) ? 4 : 12 }}
        >
          <Form.Item
            name="category"
            label="Phân loại danh sách (lưu riêng trên Báo cáo)"
            rules={[{ required: true, message: 'Chọn phân loại danh sách' }]}
          >
            <Select options={MEMBER_CATEGORIES.map((c) => ({ label: c, value: c }))} />
          </Form.Item>

          {(!editingMember || isManualMember(editingMember)) && (
            <>
              <Row gutter={12}>
                <Col span={14}>
                  <Form.Item
                    name="fullName"
                    label="Họ và Tên"
                    rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
                  >
                    <Input placeholder="Ví dụ: Nguyễn Văn An" />
                  </Form.Item>
                </Col>
                <Col span={10}>
                  <Form.Item name="phone" label="Số điện thoại">
                    <Input placeholder="09xx xxx xxx" />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12}>
                <Col span={8}>
                  <Form.Item name="birthYear" label="Năm sinh">
                    <InputNumber
                      min={1950}
                      max={new Date().getFullYear()}
                      placeholder="2004"
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="joinDate" label="Ngày tham gia">
                    <Input type="date" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="schoolOrJob" label="Trường / Nơi ở">
                    <Input placeholder="ĐH / Phòng NSV..." />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12}>
                <Col span={8}>
                  <Form.Item
                    name="role"
                    label="Vai trò"
                    rules={[{ required: true, message: 'Chọn vai trò' }]}
                  >
                    <Select
                      showSearch
                      options={roleOptions.map((r) => ({ label: r, value: r }))}
                    />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item
                    name="group"
                    label="Tổ / Nhóm"
                    rules={[{ required: true, message: 'Chọn tổ / nhóm' }]}
                  >
                    <Select
                      showSearch
                      options={MEMBER_GROUPS.map((g) => ({ label: g, value: g }))}
                    />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item
                    name="status"
                    label="Trạng thái"
                    rules={[{ required: true, message: 'Chọn trạng thái' }]}
                  >
                    <Select
                      options={[
                        { label: 'Đang sinh hoạt', value: 'Đang sinh hoạt' },
                        { label: 'Mới', value: 'Mới' },
                        { label: 'Tạm vắng', value: 'Tạm vắng' },
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="note" label="Ghi chú">
                <Input.TextArea rows={2} placeholder="Thông tin bổ sung (nếu có)" />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>
    </div>
  );
};
