import React from 'react';
import { Button, Card, Result, Typography } from 'antd';

const { Text } = Typography;

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra lỗi hiển thị không mong muốn.',
    };
  }

  handleClearCacheAndReload = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && (k.startsWith('youth_report') || k.startsWith('church_youth_ministry_report'))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            background: 'var(--app-bg, #f3f5fa)',
          }}
        >
          <Card className="ministry-card" style={{ maxWidth: 520, width: '100%' }}>
            <Result
              status="error"
              title="Ứng dụng gặp sự cố hiển thị"
              subTitle={
                <div>
                  <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
                    Có thể bộ nhớ đệm cũ trên trình duyệt không tương thích với bản cập nhật mới.
                  </Text>
                  <Text code style={{ fontSize: 12 }}>
                    {this.state.errorMessage}
                  </Text>
                </div>
              }
              extra={[
                <Button
                  key="reload"
                  type="primary"
                  onClick={() => window.location.reload()}
                >
                  Tải lại trang
                </Button>,
                <Button
                  key="reset"
                  danger
                  onClick={this.handleClearCacheAndReload}
                >
                  Xóa cache cũ & Tải lại
                </Button>,
              ]}
            />
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
