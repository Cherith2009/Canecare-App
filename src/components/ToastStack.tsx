import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastItem } from '../types/canecare';

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const iconColor =
          toast.severity === 'critical'
            ? 'text-[#BE3426]'
            : toast.severity === 'warning'
              ? 'text-[#B86E0A]'
              : 'text-[#1A6B3C]';
        const Icon =
          toast.severity === 'critical' || toast.severity === 'warning'
            ? AlertTriangle
            : toast.severity === 'info'
              ? Info
              : CheckCircle2;

        return (
          <div
            key={toast.id}
            role="status"
            className="animate-toast pointer-events-auto flex items-start gap-3 rounded-xl border border-[#DDE2DA] bg-white p-4 shadow-md"
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} strokeWidth={1.9} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#142018]">{toast.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#4E5F54]">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-[#6A7B70] transition-colors hover:bg-[#EFF2EC] hover:text-[#142018]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
