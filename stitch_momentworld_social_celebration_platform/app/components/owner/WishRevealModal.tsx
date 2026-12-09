import { useCallback, useEffect, useId, useReducer } from "react";
import type { RevealedWish } from "../../types/calendar";
import { revealDurations, revealReducer, type RevealEvent, type RevealPhase } from "../../lib/reveal-state";
import { Button } from "../common/Button";
import { Modal } from "../common/Modal";

type WishRevealModalProps = { doorNumber: number; wish: RevealedWish; onClose: () => void; animation?: "first-reveal" | "read"; phase?: RevealPhase; onPhaseChange?: (event: RevealEvent) => void };

function initialPhase(animation: WishRevealModalProps["animation"]): RevealPhase {
  if (animation !== "first-reveal") return "completed";
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "skipped" : "door-shaking";
}

export function WishRevealModal({ doorNumber, wish, onClose, animation = "read", phase: controlledPhase, onPhaseChange }: WishRevealModalProps) {
  const titleId = useId();
  const [localPhase, dispatch] = useReducer(revealReducer, animation, initialPhase);
  const phase = controlledPhase ?? localPhase;
  const send = useCallback((event: RevealEvent) => {
    if (controlledPhase !== undefined) onPhaseChange?.(event);
    else dispatch(event);
  }, [controlledPhase, dispatch, onPhaseChange, phase]);
  const sticker = ({ star: "✦", heart: "♥", gift: "🎁", snowflake: "❄", sparkle: "✨", bell: "🔔" } as const)[wish.stickerId as "star" | "heart" | "gift" | "snowflake" | "sparkle" | "bell"] ?? "✦";
  const final = phase === "completed" || phase === "skipped";
  const cardVisible = ["card-unfolding", "sender-revealing", "message-revealing", "completed", "skipped"].includes(phase);
  const senderVisible = ["sender-revealing", "message-revealing", "completed", "skipped"].includes(phase);
  const messageVisible = ["message-revealing", "completed", "skipped"].includes(phase);

  useEffect(() => {
    if (animation !== "first-reveal") return;
    const duration = revealDurations[phase];
    if (duration === undefined) return;
    const timer = window.setTimeout(() => send({ type: "advance" }), duration);
    return () => window.clearTimeout(timer);
  }, [animation, phase, send]);

  useEffect(() => {
    if (animation !== "first-reveal") return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) send({ type: "skip" });
    const reduceMotion = (event: MediaQueryListEvent) => { if (event.matches) send({ type: "skip" }); };
    preference.addEventListener("change", reduceMotion);
    return () => preference.removeEventListener("change", reduceMotion);
  }, [animation, send]);

  return <Modal title={`A wish for door ${doorNumber}`} labelledBy={titleId} onClose={onClose}>
    {animation === "first-reveal" && <section className={`magical-reveal magical-reveal--${phase}`} data-testid="magical-reveal" data-reveal-phase={phase} aria-label="Magical wish reveal">
      <div className="magical-reveal__scene" aria-hidden="true">
        <div className="magical-reveal__light" />
        <div className="reveal-door" data-testid="reveal-door">
          <div className="reveal-door__frame"><div className="reveal-door__depth" /><div className="reveal-door__leaf">
            <span className="reveal-door__number">{String(doorNumber).padStart(2, "0")}</span>
            <span className="reveal-door__panel reveal-door__panel--top" /><span className="reveal-door__panel reveal-door__panel--bottom" />
            <span className="reveal-door__knob" />
          </div></div>
          <span className="reveal-door__hinge reveal-door__hinge--top" /><span className="reveal-door__hinge reveal-door__hinge--bottom" />
        </div>
        <div className="reveal-envelope" data-testid="reveal-envelope">
          <span className="reveal-envelope__flap" />
          <svg className="reveal-envelope__seal" viewBox="0 0 48 48" focusable="false"><circle cx="24" cy="24" r="18" /><path className="reveal-envelope__heart" d="M24 32s-9-5.8-9-11.2a5.1 5.1 0 0 1 9-3.3 5.1 5.1 0 0 1 9 3.3C33 26.2 24 32 24 32Z" /><path className="reveal-envelope__crack" d="m24 7-3 9 5 4-5 5 4 5-3 11" /></svg>
        </div>
      </div>
      <p className="magical-reveal__status" role="status" aria-live="polite">{final ? "Your friend’s wish is ready to read." : "A sealed wish is finding its way to you."}</p>
      <div className={`magical-reveal__card-shell${cardVisible ? " is-visible" : ""}`}>
        <article className={`revealed-note magical-reveal__card${cardVisible ? " is-visible" : ""}`} aria-hidden={!messageVisible} aria-live={messageVisible ? "polite" : undefined}>
          <div className="revealed-note__seal" aria-hidden="true">✦</div>
          <p className="revealed-note__sticker" aria-label={`${wish.stickerId} sticker`}><span aria-hidden="true">{sticker}</span></p>
          <p className={`revealed-note__from${senderVisible ? " is-visible" : ""}`}>A little note from <strong>{wish.senderName || "a friend"}</strong></p>
          <blockquote className={messageVisible ? "is-visible" : ""}>{wish.message}</blockquote>
          <p className="revealed-note__date">Opened on {wish.revealDate}</p>
        </article>
      </div>
      <div className="modal-actions magical-reveal__actions">
        {!final && <Button variant="outline" onClick={() => send({ type: "skip" })}>Skip animation</Button>}
        {final && <Button variant="outline" onClick={onClose}>Close</Button>}
      </div>
    </section>}
    {animation === "read" && <>
      <article className="revealed-note">
        <div className="revealed-note__seal" aria-hidden="true">✦</div>
        <p className="revealed-note__sticker" aria-label={`${wish.stickerId} sticker`}><span aria-hidden="true">{sticker}</span></p>
        <p className="revealed-note__from">A little note from <strong>{wish.senderName || "a friend"}</strong></p>
        <blockquote>{wish.message}</blockquote>
        <p className="revealed-note__date">Opened on {wish.revealDate}</p>
      </article>
      <div className="modal-actions"><Button variant="outline" onClick={onClose}>Close</Button></div>
    </>}
  </Modal>;
}

export function RevealConfirmModal({ doorNumber, revealDate, onConfirm, onClose, busy, error }: { doorNumber: number; revealDate: string; onConfirm: () => void; onClose: () => void; busy: boolean; error?: string }) {
  const titleId = useId();
  return <Modal title="Ready to open this door?" labelledBy={titleId} onClose={onClose}>
    <div className="reveal-confirm"><span className="reveal-confirm__door" aria-hidden="true">{String(doorNumber).padStart(2, "0")}</span><p>Door {doorNumber} is ready. Opening it reveals the wish to you as the calendar host.</p><p className="reveal-confirm__date">Reveal date · {revealDate}</p></div>
    {error && <p className="mw-error" role="alert">{error}</p>}
    <div className="modal-actions"><Button variant="quiet" onClick={onClose} disabled={busy}>Keep it closed</Button><Button onClick={onConfirm} disabled={busy}>{busy ? "Opening…" : "Open door"}</Button></div>
  </Modal>;
}
