import React, { useEffect, useState } from 'react';
import { App as AntdApp, Button, Card, Input, Modal, Space, Typography } from 'antd';
import { CalendarPlus, ExternalLink, Settings2 } from 'lucide-react';
import {
  getCachedCalendarId,
  saveReportSettingsToCloud,
  setCachedCalendarId,
  subscribeReportSettingsFromCloud,
} from '../services/reportSettingsCloud';

const { Text } = Typography;

interface SubscribeCalendarButtonProps {
  isPresentation?: boolean;
}

export const SubscribeCalendarButton: React.FC<SubscribeCalendarButtonProps> = ({
  isPresentation = false,
}) => {
  const { message } = AntdApp.useApp();
  const [calendarId, setCalendarId] = useState<string>(() => getCachedCalendarId());
  const [configOpen, setConfigOpen] = useState(false);
  const [draftId, setDraftId] = useState(calendarId);

  useEffect(() => {
    const unsubscribe = subscribeReportSettingsFromCloud((remote) => {
      if (remote && typeof remote.calendarId === 'string') {
        const cleaned = remote.calendarId.trim();
        setCachedCalendarId(cleaned);
        setCalendarId(cleaned);
        setDraftId(cleaned);
      }
    });
    return () => unsubscribe();
  }, []);

  const trimmedId = calendarId.trim();
  const subscribeUrl = trimmedId
    ? `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(trimmedId)}`
    : '';

  const handleSaveCalendarId = async () => {
    const cleaned = draftId.trim();
    setCachedCalendarId(cleaned);
    setCalendarId(cleaned);
    setConfigOpen(false);
    try {
      await saveReportSettingsToCloud({ calendarId: cleaned });
      message.success(
        cleaned
          ? 'Đã lưu & đồng bộ Calendar ID dùng chung lên cloud!'
          : 'Đã xóa Calendar ID dùng chung trên cloud.',
      );
    } catch {
      message.warning(
        cleaned
          ? 'Đã lưu tạm Calendar ID trên thiết bị (cần quyền Admin để đồng bộ lên cloud).'
          : 'Đã xóa Calendar ID cục bộ.',
      );
    }
  };

  if (isPresentation && !trimmedId) {
    return null;
  }

  return (
    <>
      <Card
        className="ministry-card"
        style={{
          marginBottom: 14,
          background: 'var(--accent-soft, rgba(37, 99, 235, 0.08))',
        }}
        styles={{ body: { padding: '14px 18px' } }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>
              Đồng bộ lịch sinh hoạt & phụng sự
            </div>
            <Text type="secondary" style={{ fontSize: 12.5 }}>
              Đăng ký 1 lần để tự động cập nhật khi có lịch mới hoặc thay đổi giờ.
            </Text>
          </div>

          <Space wrap size={8}>
            {!isPresentation && (
              <Button
                size="small"
                icon={<Settings2 size={14} />}
                onClick={() => {
                  setDraftId(calendarId);
                  setConfigOpen(true);
                }}
              >
                {trimmedId ? 'Đổi Calendar ID' : 'Cài đặt Calendar ID'}
              </Button>
            )}
            {trimmedId ? (
              <Button
                type="primary"
                icon={<CalendarPlus size={15} />}
                href={subscribeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Đăng ký nhận lịch
                <ExternalLink size={13} style={{ marginLeft: 4 }} />
              </Button>
            ) : (
              <Button
                type="primary"
                icon={<CalendarPlus size={15} />}
                onClick={() => {
                  setDraftId('');
                  setConfigOpen(true);
                }}
              >
                Đăng ký nhận lịch
              </Button>
            )}
          </Space>
        </div>

        <div
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTop: '1px solid var(--border-subtle)',
            fontSize: 12,
          }}
        >
          <Text type="secondary">
            <strong>Mẹo nhận thông báo:</strong> Sau khi bấm Thêm vào Google Calendar, hãy mở mục{' '}
            <em>Cài đặt lịch → Thông báo sự kiện</em> để bật chuông nhắc trước 1 giờ hoặc 1 ngày nhé!
          </Text>
        </div>
      </Card>

      <Modal
        title="Cấu hình Google Calendar dùng chung"
        open={configOpen}
        onOk={handleSaveCalendarId}
        onCancel={() => setConfigOpen(false)}
        okText="Lưu Calendar ID"
        cancelText="Hủy"
      >
        <Space direction="vertical" size={10} style={{ width: '100%', marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12.5 }}>
            Vào <strong>Google Calendar → Cài đặt lịch dùng chung</strong>, bật chế độ công khai
            rồi dán <strong>Mã lịch (Calendar ID)</strong> có đuôi{' '}
            <code>@group.calendar.google.com</code> vào ô bên dưới (hoặc cấu hình biến môi trường{' '}
            <code>VITE_GOOGLE_CALENDAR_ID</code> trên Vercel).
          </Text>
          <Input
            value={draftId}
            onChange={(e) => setDraftId(e.target.value)}
            placeholder="vd: abc123...@group.calendar.google.com"
          />
        </Space>
      </Modal>
    </>
  );
};
