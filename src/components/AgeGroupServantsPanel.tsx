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
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Edit2, HeartHandshake, Phone, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import { MEMBER_ROLES, SLIDE_DEFINITIONS } from '../data/mockData';
import type { AgeGroupServant, Member } from '../types/report';
import { SlideHeader } from './SlideHeader';
import { createId } from '../utils/format';

const { Text } = Typography;
const { useBreakpoint } = Grid;

interface AgeGroupServantsPanelProps {
  servants: AgeGroupServant[];
  members: Member[];
  onChange: (nextServants: AgeGroupServant[]) => void;
  isPresentation?: boolean;
}

const AGE_GROUP_SCOPES = ['Thanh niên', 'Sinh viên', 'Gia đình trẻ', 'Tất cả 3 nhóm'];
const ROOM_GROUPS = ['PN Tân Phú', 'PN Phú Thạnh', 'PN Tân Vĩnh Lộc', 'Chung'];

export const AgeGroupServantsPanel: React.FC<AgeGroupServantsPanelProps> = ({
  servants,
  members,
  onChange,
  isPresentation = false,
}) => {
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [searchText, setSearchText] = useState('');
  const [scopeFilter, setScopeFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingServant, setEditingServant] = useState<AgeGroupServant | null>(null);
  const [form] = Form.useForm<Omit<AgeGroupServant, 'id' | 'createdAt'>>();

  const filteredServants = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return servants.filter((s) => {
      const matchSearch =
        !q ||
        (s.fullName || '').toLowerCase().includes(q) ||
        (s.contact || '').toLowerCase().includes(q) ||
        (s.servantRole || '').toLowerCase().includes(q) ||
        (s.group || '').toLowerCase().includes(q);
      const matchScope = scopeFilter === 'ALL' || s.ageGroupScope === scopeFilter;
      return matchSearch && matchScope;
    });
  }, [servants, searchText, scopeFilter]);

  const openAddModal = () => {
    setEditingServant(null);
    form.resetFields();
    form.setFieldsValue({
      group: ROOM_GROUPS[0],
      servantRole: 'Anh chị em phụng sự',
      ageGroupScope: 'Tất cả 3 nhóm',
    });
    setModalOpen(true);
  };

  const openEditModal = (servant: AgeGroupServant) => {
    setEditingServant(servant);
    form.setFieldsValue(servant);
    setModalOpen(true);
  };

  const handlePickFromMembers = (memberId: string) => {
    const found = members.find((m) => m.id === memberId);
    if (!found) return;
    form.setFieldsValue({
      memberId: found.id,
      fullName: found.fullName,
      contact: found.phone,
      age: found.age,
      birthYear: found.birthYear,
      group: found.group || ROOM_GROUPS[0],
    });
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editingServant) {
      onChange(
        servants.map((s) => (s.id === editingServant.id ? { ...editingServant, ...values } : s)),
      );
    } else {
      const next: AgeGroupServant = {
        id: createId('srv'),
        createdAt: new Date().toISOString(),
        ...values,
        contact: values.contact || '',
      };
      onChange([next, ...servants]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    onChange(servants.filter((s) => s.id !== id));
  };

  const columns: ColumnsType<AgeGroupServant> = [
    {
      title: 'Họ và Tên',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (name: string, r) => (
        <Space>
          <Avatar size={32} style={{ backgroundColor: '#7c3aed', fontWeight: 700 }}>
            {(name || 'P').split(' ').slice(-1)[0]?.[0] || 'P'}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600 }}>{name}</div>
            {r.note && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {r.note}
              </Text>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: 'Vai trò phụng sự',
      dataIndex: 'servantRole',
      key: 'servantRole',
      render: (role: string) => (
        <Tag color="purple" style={{ borderRadius: 999, fontWeight: 600 }}>
          {role}
        </Tag>
      ),
    },
    {
      title: 'Lứa tuổi phụ trách',
      dataIndex: 'ageGroupScope',
      key: 'ageGroupScope',
      render: (scope: string) => (
        <Tag color="blue" style={{ borderRadius: 999 }}>
          {scope}
        </Tag>
      ),
    },
    {
      title: 'Phòng / Nhóm',
      dataIndex: 'group',
      key: 'group',
      render: (g: string) => <Tag style={{ borderRadius: 999 }}>{g}</Tag>,
    },
    {
      title: 'Tuổi / NS',
      key: 'age',
      width: 105,
      render: (_, r) => {
        const displayAge =
          r.age ?? (r.birthYear ? new Date().getFullYear() - r.birthYear : undefined);
        if (!displayAge && !r.birthYear) return <Text type="secondary">—</Text>;
        return (
          <Text style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
            {r.birthYear ? `${r.birthYear} (${displayAge}t)` : `${displayAge} tuổi`}
          </Text>
        );
      },
    },
    {
      title: 'Liên hệ',
      dataIndex: 'contact',
      key: 'contact',
      render: (contact: string) => (
        <Space size={4}>
          <Phone size={13} />
          <Text style={{ whiteSpace: 'nowrap' }}>{contact || '—'}</Text>
        </Space>
      ),
    },
    ...(!isPresentation
      ? [
          {
            title: 'Thao tác',
            key: 'actions',
            width: 90,
            render: (_: unknown, record: AgeGroupServant) => (
              <Space size={4}>
                <Button
                  type="text"
                  size="small"
                  icon={<Edit2 size={14} />}
                  onClick={() => openEditModal(record)}
                />
                <Popconfirm
                  title="Xóa người phụng sự này?"
                  okText="Xóa"
                  cancelText="Hủy"
                  onConfirm={() => handleDelete(record.id)}
                >
                  <Button type="text" size="small" danger icon={<Trash2 size={14} />} />
                </Popconfirm>
              </Space>
            ),
          },
        ]
      : []),
  ];

  return (
    <div>
      <SlideHeader
        slide={{
          ...SLIDE_DEFINITIONS[0],
          title: 'Người phụng sự Lứa tuổi (Bảng độc lập)',
          subtitle:
            'Quản lý riêng ban điều hành & anh chị em phụng sự — tách biệt hoàn toàn với dữ liệu điểm danh gốc',
        }}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            <Badge count={servants.length} overflowCount={999} color="#7c3aed">
              <Tag
                icon={<HeartHandshake size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />}
                color="purple"
                style={{ borderRadius: 999, padding: '4px 14px', fontWeight: 600, marginRight: 6 }}
              >
                Tổng phụng sự
              </Tag>
            </Badge>
            {!isPresentation && (
              <Button type="primary" icon={<Plus size={16} />} onClick={openAddModal}>
                Thêm người phụng sự
              </Button>
            )}
          </Space>
        }
      />

      <Card className="ministry-card" styles={{ body: { padding: '12px 16px' } }} style={{ marginBottom: 14 }}>
        <Row gutter={[10, 10]} align="middle">
          <Col xs={24} md={14}>
            <Input
              allowClear
              prefix={<Search size={15} style={{ opacity: 0.55 }} />}
              placeholder="Tìm họ tên, SĐT, vai trò phụng sự, phòng nhóm..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </Col>
          <Col xs={24} md={10}>
            <Select
              style={{ width: '100%' }}
              value={scopeFilter}
              onChange={setScopeFilter}
              options={[
                { label: 'Tất cả lứa tuổi phụ trách', value: 'ALL' },
                ...AGE_GROUP_SCOPES.map((s) => ({ label: s, value: s })),
              ]}
            />
          </Col>
        </Row>
      </Card>

      {isMobile ? (
        filteredServants.length === 0 ? (
          <Card className="ministry-card">
            <Empty description="Chưa có người phụng sự lứa tuổi nào." />
          </Card>
        ) : (
          <Row gutter={[12, 12]}>
            {filteredServants.map((s) => (
              <Col xs={24} key={s.id}>
                <Card className="ministry-card" size="small" styles={{ body: { padding: 14 } }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <Space align="start">
                      <Avatar size={38} style={{ backgroundColor: '#7c3aed', fontWeight: 700 }}>
                        {(s.fullName || 'P').split(' ').slice(-1)[0]?.[0] || 'P'}
                      </Avatar>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>{s.fullName}</div>
                        <Space size={6} wrap style={{ marginTop: 4 }}>
                          <Tag color="purple" style={{ borderRadius: 999, margin: 0 }}>
                            {s.servantRole}
                          </Tag>
                          <Tag color="blue" style={{ borderRadius: 999, margin: 0 }}>
                            {s.ageGroupScope}
                          </Tag>
                          <Tag style={{ borderRadius: 999, margin: 0 }}>{s.group}</Tag>
                        </Space>
                      </div>
                    </Space>
                    {!isPresentation && (
                      <Space size={2}>
                        <Button
                          size="small"
                          type="text"
                          icon={<Edit2 size={14} />}
                          onClick={() => openEditModal(s)}
                        />
                        <Popconfirm
                          title="Xóa người phụng sự này?"
                          okText="Xóa"
                          cancelText="Hủy"
                          onConfirm={() => handleDelete(s.id)}
                        >
                          <Button size="small" type="text" danger icon={<Trash2 size={14} />} />
                        </Popconfirm>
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
            scroll={{ x: 860 }}
            columns={columns}
            dataSource={filteredServants}
            pagination={{ pageSize: isPresentation ? 8 : 12, showSizeChanger: false }}
            locale={{ emptyText: 'Chưa có người phụng sự lứa tuổi nào' }}
          />
        </Card>
      )}

      <Modal
        title={editingServant ? 'Cập nhật Người phụng sự lứa tuổi' : 'Thêm Người phụng sự lứa tuổi'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        okText="Lưu"
        cancelText="Hủy"
        destroyOnHidden
      >
        {!editingServant && members.length > 0 && (
          <div style={{ marginTop: 10, marginBottom: 14 }}>
            <Text strong style={{ fontSize: 12.5, display: 'block', marginBottom: 4 }}>
              <UserPlus size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
              Chọn nhanh từ danh sách thành viên (tùy chọn):
            </Text>
            <Select
              showSearch
              allowClear
              placeholder="Tìm tên thành viên để điền nhanh..."
              style={{ width: '100%' }}
              optionFilterProp="label"
              onChange={(val) => val && handlePickFromMembers(val)}
              options={members.map((m) => ({
                label: `${m.fullName}${m.group ? ` (${m.group})` : ''}`,
                value: m.id,
              }))}
            />
          </div>
        )}

        <Form form={form} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item name="memberId" hidden>
            <Input />
          </Form.Item>
          <Row gutter={12}>
            <Col span={14}>
              <Form.Item
                name="fullName"
                label="Họ và Tên"
                rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
              >
                <Input placeholder="Nguyễn Văn A" />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="contact" label="Liên hệ (SĐT)">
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
                  placeholder="2000"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="age" label="Độ tuổi">
                <InputNumber min={15} max={90} placeholder="26" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="group" label="Phòng / Nhóm" rules={[{ required: true }]}>
                <Select
                  showSearch
                  options={ROOM_GROUPS.map((g) => ({ label: g, value: g }))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="servantRole" label="Vai trò phụng sự" rules={[{ required: true }]}>
                <Select
                  showSearch
                  options={MEMBER_ROLES.map((r) => ({ label: r, value: r }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="ageGroupScope"
                label="Lứa tuổi phụ trách"
                rules={[{ required: true }]}
              >
                <Select options={AGE_GROUP_SCOPES.map((s) => ({ label: s, value: s }))} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="note" label="Ghi chú riêng">
            <Input.TextArea rows={2} placeholder="Thông tin phụng sự..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
