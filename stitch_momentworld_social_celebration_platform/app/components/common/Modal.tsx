import { useLayoutEffect, useRef, type PropsWithChildren } from "react";
import { Button } from "./Button";

export function Modal({ title, onClose, children, labelledBy }: PropsWithChildren<{ title: string; onClose: () => void; labelledBy?: string }>) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;
  const headingId = labelledBy ?? "mw-modal-title";
  useLayoutEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = dialog.current;
    root?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") { event.preventDefault(); closeHandler.current(); }
      if (event.key !== "Tab" || !root) return;
      const focusable = [...root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]')];
      if (!focusable.length) { event.preventDefault(); root.focus(); return; }
      if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0]?.focus(); }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("keydown", onKeyDown); previous?.focus(); };
  }, []);
  return <div className="mw-modal-scrim" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="mw-modal" role="dialog" aria-modal="true" aria-labelledby={headingId} tabIndex={-1} ref={dialog}>
      <header className="mw-modal__header"><div><p className="mw-eyebrow">MOMENTWORLD</p><h2 id={headingId}>{title}</h2></div><Button variant="quiet" className="mw-icon-button" onClick={onClose} aria-label="Close dialog">×</Button></header>
      {children}
    </div>
  </div>;
}
