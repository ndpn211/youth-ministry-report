import React from 'react';
import {
  Alert,
  App as AntdApp,
  Button,
  Col,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { ROLE_META, ROOT_ADMIN_EMAIL } from '../services/rbacStorage';
import type { RbacUser, ReportRole } from '../types/report';

const { Text } = Typography;

interface RbacManagerModalProps {
  open: boolean;
  users: RbacUser[];
  onChangeUsers: (users: RbacUser[]) => void;
  onCancel: () => void;
}

export const RbacManagerModal: React.FC<RbacManagerModalProps> = ({
  open,
  users,
  onChangeUsers,
  onCancel,
}) => {
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<{ email: string; displayName?: string; role: ReportRole }>();

  const handleAddUser = async () => {
    const values = await form.validateFields();
    const normEmail = values.email.trim().toLowerCase();
    if (normEmail === ROOT_ADMIN_EMAIL) {
      message.warning('Email này là Admin gốc mặc định.');
      return;
    }

    const exists = users.some((u) => u.email.trim().toLowerCase() === normEmail);
    const nextUser: RbacUser = {
      email: normEmail,
      displayName: values.displayName?.trim() || normEmail.split('@')[0],
      role: values.role,
      updatedAt: new Date().toISOString(),
    };

    if (exists) {
      onChangeUsers(
        users.map((u) => (u.email.trim().toLowerCase() === normEmail ? nextUser : u)),
      );
      message.success(`Đã cập nhật quyền cho ${normEmail}`);
    } else {
      onChangeUsers([...users, nextUser]);
      message.success(`Đã cấp quyền ${ROLE_META[values.role].label} cho ${normEmail}`);
    }
    form.resetFields();
    form.setFieldsValue({ role: 'editor' });
  };

  const handleChangeRole = (email: string, role: ReportRole) => {
    onChangeUsers(
      users.map((u) =>
        u.email.toLowerCase() === email.toLowerCase()
          ? { ...u, role, updatedAt: new Date().toISOString() }
          : u,
      ),
    );
    message.success(`Đã đổi vai trò của ${email}`);
  };

  const handleRemoveUser = (email: string) => {
    onChangeUsers(users.filter((u) => u.email.toLowerCase() !== email.toLowerCase()));
    message.success(`Đã gỡ quyền của ${email}`);
  };

  return (
    <Modal
      title={
        <Space size={8}>
          <ShieldCheck size={19} color="#2563eb" />
          <span>Quản lý Phân quyền Web App Báo cáo</span>
        </Space>
      }
      open={open}
      onCancel={onCancel}
      footer={null}
      width={780}
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 14, borderRadius: 10 }}
        message={
          <span style={{ fontSize: 12.5 }}>
            Phân quyền này áp dụng độc lập trên <strong>Web App Báo cáo</strong> (không làm thay
            đổi cài đặt hay dữ liệu gốc bên app Điểm danh <code>Diem-danh-test</code>).
          </span>
        }
      />

      <Form
        form={form}
        layout="vertical"
        initialValues={{ role: 'editor' }}
        onFinish={() => void handleAddUser()}
        style={{ marginBottom: 16 }}
      >
        <Row gutter={10} align="bottom">
          <Col xs={24} sm={9}>
            <Form.Item
              name="email"
              label="Email Google"
              rules={[
                { required: true, message: 'Nhập email' },
                { type: 'email', message: 'Email không hợp lệ' },
              ]}
              style={{ marginBottom: 8 }}
            >
              <Input placeholder="vd: phungsutnsv@gmail.com" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}>
            <Form.Item name="displayName" label="Tên hiển thị" style={{ marginBottom: 8 }}>
              <Input placeholder="Anh/Chị..." />
            </Form.Item>
          </Col>
          <Col xs={16} sm={6}>
            <Form.Item name="role" label="Vai trò" rules={[{ required: true }]} style={{ marginBottom: 8 }}>
              <Select
                options={[
                  { label: 'Điều hành (Editor)', value: 'editor' },
                  { label: 'Thủ quỹ (Finance)', value: 'finance' },
                  { label: 'Chỉ xem (Viewer)', value: 'viewer' },
                  { label: 'Admin (Toàn quyền)', value: 'admin' },
                ]}
              />
            </Form.Item>
          </Col>
          <Col xs={8} sm={3}>
            <Form.Item style={{ marginBottom: 8 }}>
              <Button type="primary" htmlType="submit" icon={<Plus size={15} />} block>
                Thêm
              </Button>
            </Form.Item>
          </Col>
        </Row>
      </Form>

      <Table
        rowKey="email"
        size="small"
        pagination={false}
        dataSource={users}
        columns={[
          {
            title: 'Người dùng',
            dataIndex: 'email',
            render: (email: string, r: RbacUser) => (
              <div>
                <div style={{ fontWeight: 600 }}>
                  {r.displayName || email.split('@')[0]}{' '}
                  {email.toLowerCase() === ROOT_ADMIN_EMAIL && (
                    <Tag color="red" style={{ marginLeft: 4 }}>
                      Admin gốc
                    </Tag>
                  )}
                </div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {email}
                </Text>
              </div>
            ),
          },
          {
            title: 'Vai trò',
            dataIndex: 'role',
            width: 210,
            render: (role: ReportRole, r: RbacUser) =>
              r.email.toLowerCase() === ROOT_ADMIN_EMAIL ? (
                <Tag color={ROLE_META[role].color}>{ROLE_META[role].label}</Tag>
              ) : (
                <Select
                  size="small"
                  value={role}
                  style={{ width: '100%' }}
                  onChange={(val) => handleChangeRole(r.email, val)}
                  options={[
                    { label: 'Điều hành (Editor)', value: 'editor' },
                    { label: 'Thủ quỹ (Finance)', value: 'finance' },
                    { label: 'Chỉ xem (Viewer)', value: 'viewer' },
                    { label: 'Admin (Toàn quyền)', value: 'admin' },
                  ]}
                />
              ),
          },
          {
            title: 'Quyền hạn',
            dataIndex: 'role',
            render: (role: ReportRole) => (
              <Text type="secondary" style={{ fontSize: 11.5 }}>
                {ROLE_META[role].description}
              </Text>
            ),
          },
          {
            title: '',
            width: 48,
            render: (_, r: RbacUser) =>
              r.email.toLowerCase() === ROOT_ADMIN_EMAIL ? null : (
                <Popconfirm
                  title={`Gỡ quyền của ${r.email}?`}
                  okText="Gỡ"
                  cancelText="Hủy"
                  onConfirm={() => handleRemoveUser(r.email)}
                >
                  <Button type="text" size="small" danger icon={<Trash2 size={14} />} />
                </Popconfirm>
              ),
          },
        ]}
      />
    </Modal>
  );
};
