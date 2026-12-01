import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function parseErrorMessage(rawMessage: string): string {
  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: string;
      operationType?: string;
      path?: string;
    };
    if (parsed && parsed.error) {
      if (parsed.error.includes('Missing or insufficient permissions')) {
        return `ไม่มีสิทธิ์เข้าถึงข้อมูลในระบบ (${parsed.operationType || 'read'} · ${parsed.path || '-'}) กรุณาตรวจสอบการเข้าสู่ระบบหรือสิทธิ์หัวหน้างาน`;
      }
      return parsed.error;
    }
  } catch {
    // non-JSON message
  }
  return rawMessage || 'เกิดข้อผิดพลาดในการทำงานของระบบ';
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: parseErrorMessage(error.message),
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-8">
            <div className="flex items-start gap-4">
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  เกิดข้อผิดพลาดในการทำงานของระบบ
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed break-words">
                  {this.state.message}
                </p>
                <div className="mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={this.handleReset}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0B6E4F] hover:bg-[#09593F] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    ลองใหม่อีกครั้ง
                  </button>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-muted)] hover:opacity-85 rounded-lg transition-colors"
                  >
                    รีเฟรชหน้าเว็บ
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
