import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface FoundationLink {
  label: string;
  to: string;
}

interface ModelEquationsDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  modelUrl: string;
  foundations: FoundationLink[];
  children: ReactNode;
}

/**
 * Compact slide-over workbench drawer displaying live governing equations and a
 * parameter-reactive block diagram directly inside a system's Lab view.
 */
export function ModelEquationsDrawer({
  open,
  onClose,
  title,
  subtitle,
  modelUrl,
  foundations,
  children,
}: ModelEquationsDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1A1A1A]/20"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-l border-[#D8D5CC] bg-[#F8F7F2] shadow-xl"
        role="dialog"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#D8D5CC] bg-[#EFECE4] px-4 py-3">
          <div className="min-w-0">
            <div className="font-code text-[10.5px] font-semibold uppercase tracking-wider text-[#B83A3A]">
              {subtitle}
            </div>
            <h2 className="truncate font-exam text-lg font-semibold text-[#1A1A1A]">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={modelUrl}
              onClick={onClose}
              className="rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A]"
            >
              Full Model →
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded border border-[#D8D5CC] bg-white px-2.5 py-1 text-xs font-semibold text-[#1A1A1A] hover:border-[#1A1A1A]"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto p-3.5 sm:p-4">
          {children}

          <div className="rounded-lg border border-[#D8D5CC] bg-white p-3.5 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6B63]">
              General Theory Foundations Used Here
            </div>
            <div className="flex flex-wrap gap-1.5">
              {foundations.map((f) => (
                <Link
                  key={f.to}
                  to={f.to}
                  onClick={onClose}
                  className="rounded border border-[#D8D5CC] bg-[#F8F7F2] px-2.5 py-1 text-xs font-medium text-[#1A1A1A] hover:border-[#3B6E8C] hover:text-[#3B6E8C]"
                >
                  {f.label} →
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
