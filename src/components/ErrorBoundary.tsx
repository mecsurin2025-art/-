import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิดในระบบ',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught UI Error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string; operationType?: string };
        if (parsed?.error) {
          friendlyMessage = `ไม่สามารถดำเนินการ (${parsed.operationType ?? 'read/write'}) กับฐานข้อมูลได้: ${parsed.error}`;
        }
      } catch {
        // Keep raw message when not JSON
      }

      return (
        <div className="min-h-screen bg-[#F5F7F8] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6 text-[#B91C1C]" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-semibold text-[#0F2942] mb-2">
              ระบบพบข้อผิดพลาดชั่วคราว
            </h1>
            <p className="text-sm text-slate-600 mb-6 break-words leading-relaxed">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B6E6E] text-white text-sm font-medium rounded-lg hover:bg-[#085555] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              โหลดหน้าจอใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
