import { useCallback, useEffect, useId, useReducer } from "react";
import type { RevealedWish } from "../../types/calendar";
import { getCalendarTheme, type CalendarThemeId } from "../../config/calendar-themes";
import { revealDurations, revealReducer, type RevealEvent, type RevealPhase } from "../../lib/reveal-state";
import { Button } from "../common/Button";
import { Modal } from "../common/Modal";
import { WaxSeal } from "../common/WaxSeal";
import { RevealDoor } from "./RevealDoor";

type WishRevealModalProps = { doorNumber: number; wish: RevealedWish; onClose: () => void; animation?: "first-reveal" | "read"; phase?: RevealPhase; onPhaseChange?: (event: RevealEvent) => void; themeId?: CalendarThemeId };

function initialPhase(animation: WishRevealModalProps["animation"]): RevealPhase {
  if (animation !== "first-reveal") return "completed";
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "skipped" : "door-shaking";
}

export function WishRevealModal({ doorNumber, wish, onClose, animation = "read", phase: controlledPhase, onPhaseChange, themeId = "midnight-gold-fireworks" }: WishRevealModalProps) {
  const theme = getCalendarTheme(themeId);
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
  const sparkles = [[12, 22, 0], [25, 66, 180], [38, 13, 320], [63, 72, 90], [78, 19, 430], [89, 53, 250], [8, 74, 520], [71, 43, 150], [49, 82, 370], [92, 31, 40]] as const;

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
      <div className="magical-reveal__scene" aria-hidden="true" data-theme={theme.id}>
        <div className="magical-reveal__light" />
        <div className="magical-reveal__stars">{sparkles.map(([left, top, delay], index) => <span key={index} style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${delay}ms` }}>{index % 3 === 0 ? "✦" : "·"}</span>)}</div>
        <RevealDoor doorNumber={doorNumber} themeId={theme.id} phase={phase} />
        <div className="reveal-envelope" data-testid="reveal-envelope" data-theme={theme.id}>
          <img className="reveal-envelope__asset" src={theme.envelopeImage} alt="" />
          <WaxSeal className="reveal-envelope__seal" mark={wish.stickerId === "heart" ? "♥" : "✦"} />
        </div>
      </div>
      <p className="magical-reveal__status" role="status" aria-live="polite">{final ? "Your friend’s wish is ready to read." : "A sealed wish is finding its way to you."}</p>
      <div className={`magical-reveal__card-shell${cardVisible ? " is-visible" : ""}`}>
        <article className={`revealed-note revealed-note--${theme.id} magical-reveal__card${cardVisible ? " is-visible" : ""}`} data-theme={theme.id} aria-hidden={!messageVisible} aria-live={messageVisible ? "polite" : undefined}>
          {theme.wishCardBack && <img className="revealed-note__art revealed-note__art--back" src={theme.wishCardBack} alt="" aria-hidden="true" />}
          {theme.wishCardFront && <img className="revealed-note__art revealed-note__art--front" src={theme.wishCardFront} alt="" aria-hidden="true" />}
          <WaxSeal className="revealed-note__seal" />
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
      <article className={`revealed-note revealed-note--${theme.id}`} data-theme={theme.id}>
        {theme.wishCardFront && <img className="revealed-note__art revealed-note__art--front" src={theme.wishCardFront} alt="" aria-hidden="true" />}
        <WaxSeal className="revealed-note__seal" />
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
