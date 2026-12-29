import React, { useEffect } from 'react';
import { Form, Input, Modal } from 'antd';
import type { ReportMetadata } from '../types/report';

interface ReportSettingsModalProps {
  open: boolean;
  metadata: ReportMetadata;
  onSave: (metadata: ReportMetadata) => void;
  onCancel: () => void;
}

export const ReportSettingsModal: React.FC<ReportSettingsModalProps> = ({
  open,
  metadata,
  onSave,
  onCancel,
}) => {
  const [form] = Form.useForm<ReportMetadata>();

  useEffect(() => {
    if (open) {
      form.setFieldsValue(metadata);
    }
  }, [open, metadata, form]);

  const handleOk = async () => {
    const values = await form.validateFields();
    onSave(values);
  };

  return (
    <Modal
      title="Thông tin chung của Báo cáo"
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      okText="Lưu cấu hình"
      cancelText="Hủy"
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={metadata}
        style={{ marginTop: 12 }}
      >
        <Form.Item
          name="reportTitle"
          label="Tiêu đề báo cáo"
          rules={[{ required: true, message: 'Vui lòng nhập tiêu đề báo cáo' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="churchName"
          label="Tên Hội Thánh"
          rules={[{ required: true, message: 'Vui lòng nhập tên Hội Thánh' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="departmentName"
          label="Ban / Ngành"
          rules={[{ required: true }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="fiscalYear"
          label="Năm báo cáo"
          rules={[{ required: true }]}
        >
          <Input />
        </Form.Item>
        <Form.Item name="preparedBy" label="Người / Ban lập báo cáo">
          <Input />
        </Form.Item>
      </Form>
    </Modal>
  );
};
