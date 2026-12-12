import { useId, useLayoutEffect, useRef, type PropsWithChildren } from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";

export function Modal({ title, onClose, children, labelledBy }: PropsWithChildren<{ title: string; onClose: () => void; labelledBy?: string }>) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;
  const generatedHeadingId = useId();
  const headingId = labelledBy ?? generatedHeadingId;
  useLayoutEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = dialog.current;
    if (!root) return;
    const dialogRoot = root;

    function getFocusable() {
      return [...dialogRoot.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"],[tabindex]:not([tabindex="-1"])')]
        .filter(element => {
          const style = window.getComputedStyle(element);
          return element.getClientRects().length > 0 && style.display !== "none" && style.visibility !== "hidden" && !element.closest('[aria-hidden="true"],[inert]');
        });
    }

    const focusable = getFocusable();
    const initial = dialogRoot.querySelector<HTMLElement>('[data-autofocus="true"]')
      ?? dialogRoot.querySelector<HTMLElement>('input:not([disabled]):not([type="hidden"]),textarea:not([disabled]),select:not([disabled])')
      ?? focusable.find(element => element.getAttribute("aria-label") !== "Close dialog")
      ?? focusable[0]
      ?? dialogRoot;
    initial.focus();

    const modalLayer = root.closest<HTMLElement>(".mw-modal-scrim") ?? root;
    const parent = modalLayer.parentElement;
    const background = parent ? [...parent.children]
      .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== modalLayer)
      .map(element => ({ element, inert: element.inert, ariaHidden: element.getAttribute("aria-hidden") })) : [];
    for (const item of background) {
      item.element.inert = true;
      item.element.setAttribute("aria-hidden", "true");
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeHandler.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = getFocusable();
      if (!items.length) { event.preventDefault(); dialogRoot.focus(); return; }
      const active = document.activeElement;
      const first = items[0];
      const last = items.at(-1);
      if (!(active instanceof Node) || !dialogRoot.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      } else if (event.shiftKey && (active === dialogRoot || active === first)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (active === dialogRoot || active === last)) {
        event.preventDefault();
        first?.focus();
      }
    }
    function onFocusIn(event: FocusEvent) {
      if (event.target instanceof Node && !dialogRoot.contains(event.target)) dialogRoot.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      for (const item of background) {
        item.element.inert = item.inert;
        if (item.ariaHidden === null) item.element.removeAttribute("aria-hidden");
        else item.element.setAttribute("aria-hidden", item.ariaHidden);
      }
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  const modal = <div className="mw-modal-scrim" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="mw-modal" role="dialog" aria-modal="true" aria-labelledby={headingId} tabIndex={-1} ref={dialog}>
      <header className="mw-modal__header"><div><p className="mw-eyebrow">WISHSPARK</p><h2 id={headingId}>{title}</h2></div><Button variant="quiet" className="mw-icon-button" onClick={onClose} aria-label="Close dialog">×</Button></header>
      {children}
    </div>
  </div>;
  // Portalling keeps fixed dialogs anchored to the viewport even when their
  // trigger is inside a transformed card, carousel, or clipped section.
  return typeof document === "undefined" ? modal : createPortal(modal, document.body);
}
