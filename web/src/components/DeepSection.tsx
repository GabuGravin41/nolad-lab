import type { ReactNode } from 'react';

export type DeepVariant = 'model' | 'lagrangian' | 'statespace' | 'tf';

interface DeepSectionProps {
  badge: string;
  title: string;
  variant?: DeepVariant;
  open?: boolean;
  onToggle?: (isOpen: boolean) => void;
  children: ReactNode;
}

export function DeepSection({
  badge,
  title,
  variant = 'model',
  open,
  onToggle,
  children,
}: DeepSectionProps) {
  return (
    <details
      className={`deep deep-${variant}`}
      open={open}
      onToggle={(e) => onToggle?.((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary>
        <span className="deep-badge">{badge}</span>
        <span className="deep-title">{title}</span>
        <span className="deep-chevron" aria-hidden="true">
          ▸
        </span>
      </summary>
      <div className="deep-body space-y-4">{children}</div>
    </details>
  );
}
