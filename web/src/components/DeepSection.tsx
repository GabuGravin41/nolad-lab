import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';

export type DeepVariant =
  | 'overview'
  | 'model'
  | 'lagrangian'
  | 'statespace'
  | 'tf'
  | 'history'
  | 'math'
  | 'detail'
  | 'hint'
  | 'solution'
  | 'challenge';

function collapseNearest(e: MouseEvent<HTMLElement>) {
  const details = e.currentTarget.closest('details');
  if (details) details.open = false;
}

function DeepRail() {
  return (
    <button
      type="button"
      className="deep-rail"
      onClick={collapseNearest}
      aria-label="Collapse this section"
      title="Collapse section"
    >
      <span className="deep-rail-bar" aria-hidden="true" />
    </button>
  );
}

function DeepFooter() {
  return (
    <div className="deep-footer">
      <button type="button" className="deep-collapse" onClick={collapseNearest}>
        <span aria-hidden="true">▴</span> Collapse
      </button>
    </div>
  );
}

/**
 * Keeps reading position anchored when collapsing a deep section from its
 * sticky header, left rail, or bottom footer.
 */
export function DeepPlaceKeeper() {
  useEffect(() => {
    function onToggle(ev: Event) {
      const target = ev.target;
      if (!(target instanceof HTMLDetailsElement) || !target.hasAttribute('data-deep') || target.open) {
        return;
      }
      const summary = target.querySelector(':scope > summary');
      if (summary && summary.getBoundingClientRect().top < 0) {
        summary.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
      }
    }
    document.addEventListener('toggle', onToggle, true);
    return () => document.removeEventListener('toggle', onToggle, true);
  }, []);

  return null;
}

/** Global Expand / Collapse control for all progressive-depth layers on the page. */
export function DepthControls() {
  const [expanded, setExpanded] = useState(false);

  const toggleAll = () => {
    const next = !expanded;
    document.querySelectorAll<HTMLDetailsElement>('details[data-deep]').forEach((d) => {
      d.open = next;
    });
    setExpanded(next);
  };

  return (
    <button
      type="button"
      onClick={toggleAll}
      aria-pressed={expanded}
      className="rounded-md border border-[#D8D5CC] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors cursor-pointer"
    >
      {expanded ? 'Collapse all depth layers' : 'Expand all depth layers'}
    </button>
  );
}

interface DeepSectionProps {
  badge: string;
  title: string;
  variant?: DeepVariant;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function DeepSection({
  badge,
  title,
  variant = 'model',
  defaultOpen = false,
  children,
}: DeepSectionProps) {
  return (
    <details className={`deep deep-${variant}`} data-deep open={defaultOpen}>
      <summary>
        <span className="deep-badge">{badge}</span>
        <span className="deep-title">{title}</span>
        <span className="deep-chevron" aria-hidden="true">
          ▸
        </span>
      </summary>
      <DeepRail />
      <div className="deep-body space-y-3.5">
        {children}
        <DeepFooter />
      </div>
    </details>
  );
}
