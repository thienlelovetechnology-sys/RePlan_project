import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

interface HelpTipProps {
  text: string;
  title?: string;
  items?: string[];
  align?: 'left' | 'right' | 'center';
  label?: string;
}

export const HelpTip: React.FC<HelpTipProps> = ({
  text,
  title,
  items,
  align = 'right',
  label = 'Giải thích thêm',
}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const popId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="rp-help-wrap" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="rp-help-btn focus-ring"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        onClick={() => setOpen((v) => !v)}
        title={label}
      >
        <HelpCircle size={15} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={popId}
          role="dialog"
          aria-label={title || label}
          className="rp-popover"
          data-align={align}
        >
          {title && <p className="rp-popover-title">{title}</p>}
          <p className="rp-popover-text">{text}</p>
          {items && items.length > 0 && (
            <ul className="rp-popover-list">
              {items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

interface CollapsibleCardProps {
  title: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  help?: string;
  helpTitle?: string;
  helpItems?: string[];
  headerAction?: React.ReactNode;
  defaultOpen?: boolean;
  storageKey?: string;
  className?: string;
  headingId?: string;
  children: React.ReactNode;
}

export const CollapsibleCard: React.FC<CollapsibleCardProps> = ({
  title,
  icon,
  badge,
  help,
  helpTitle,
  helpItems,
  headerAction,
  defaultOpen = true,
  storageKey,
  className = '',
  headingId,
  children,
}) => {
  const [open, setOpen] = useState<boolean>(() => {
    if (!storageKey) return defaultOpen;
    try {
      const saved = window.localStorage.getItem(`replan.ui.panel.${storageKey}`);
      if (saved === 'open') return true;
      if (saved === 'closed') return false;
    } catch {
      // Fallback to defaultOpen if storage is blocked.
    }
    return defaultOpen;
  });
  const bodyId = useId();

  const toggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (storageKey) {
        try {
          window.localStorage.setItem(
            `replan.ui.panel.${storageKey}`,
            next ? 'open' : 'closed'
          );
        } catch {
          // Ignore storage write failures.
        }
      }
      return next;
    });
  };

  return (
    <section
      className={`replan-panel rp-collapsible ${className}`.trim()}
      aria-labelledby={headingId}
      data-open={open}
    >
      <div className="rp-collapsible-head">
        <div className="rp-collapsible-title">
          {icon && <span className="rp-collapsible-icon" aria-hidden="true">{icon}</span>}
          <h2 id={headingId} className="rp-collapsible-heading">{title}</h2>
          {badge !== undefined && badge !== null && (
            <span className="rp-count-chip">{badge}</span>
          )}
          {help && (
            <HelpTip
              title={helpTitle || title}
              text={help}
              items={helpItems}
              align="left"
              label={`Giải thích về ${title}`}
            />
          )}
        </div>
        <div className="rp-collapsible-actions">
          {headerAction}
          <button
            type="button"
            className="replan-button rp-collapse-toggle focus-ring"
            data-variant="quiet"
            data-size="sm"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={toggle}
            title={open ? 'Thu gọn mục này' : 'Mở rộng mục này'}
          >
            {open ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
            <span>{open ? 'Ẩn' : 'Hiện'}</span>
          </button>
        </div>
      </div>
      {open && (
        <div id={bodyId} className="rp-collapsible-body">
          {children}
        </div>
      )}
    </section>
  );
};
