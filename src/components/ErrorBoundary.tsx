import React from 'react';
import { RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Đã xảy ra sự cố khi tải dữ liệu. Bạn vui lòng thử tải lại trang.';
    if (error.message.includes('Quota exceeded')) {
      message = 'Đã đạt giới hạn truy cập miễn phí hôm nay. Dữ liệu sẽ mở lại vào ngày mai.';
    } else if (error.message.includes('Missing or insufficient permissions')) {
      message = 'Bạn chưa có quyền thực hiện thao tác này. Vui lòng đăng nhập lại.';
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FDF8FA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#EED8E2] rounded-3xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#2D1B22] mb-2">
              Hồng Nhịp tạm gián đoạn
            </h1>
            <p className="text-sm text-[#6F545F] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C95B7F] hover:bg-[#B2486B] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Tải lại ứng dụng</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
