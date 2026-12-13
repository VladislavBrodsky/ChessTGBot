"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon, type IconName } from "@/icons";
import { DuotoneIcon } from "./DuotoneIcon";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  icon?: IconName;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Native `<dialog>` modal/bottom-sheet primitive with glassmorphic backdrop blur,
 * keyboard/backdrop dismissal, scroll lock, and Dark + Light theme contrast parity.
 */
export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  icon = "info",
  children,
  footer,
}: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;
    if (open && !node.open) {
      node.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && node.open) {
      node.close();
      document.documentElement.style.overflow = "";
    }
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="site-modal"
    >
      <div className="site-modal-panel">
        <div className="site-modal-head">
          <div className="flex items-center gap-3 min-w-0">
            <DuotoneIcon name={icon} tone="accent" size="md" />
            <div className="min-w-0">
              {eyebrow && (
                <span className="block font-mono text-overline font-semibold uppercase text-fg-win">
                  {eyebrow}
                </span>
              )}
              <h2 id={titleId} className="text-title font-semibold text-fg leading-snug">
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid size-11 shrink-0 place-items-center rounded-control border border-line bg-inset text-fg transition-colors hover:bg-surface"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="site-modal-body">{children}</div>
        {footer && <div className="site-modal-foot">{footer}</div>}
      </div>
    </dialog>
  );
}
