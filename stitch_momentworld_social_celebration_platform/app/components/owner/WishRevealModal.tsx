import { useId } from "react";
import type { RevealedWish } from "../../types/calendar";
import { Button } from "../common/Button";
import { Modal } from "../common/Modal";

export function WishRevealModal({ doorNumber, wish, onClose }: { doorNumber: number; wish: RevealedWish; onClose: () => void }) {
  const titleId = useId();
  const sticker = ({ star: "✦", heart: "♥", gift: "🎁", snowflake: "❄", sparkle: "✨", bell: "🔔" } as const)[wish.stickerId as "star" | "heart" | "gift" | "snowflake" | "sparkle" | "bell"] ?? "✦";
  return <Modal title={`A wish for door ${doorNumber}`} labelledBy={titleId} onClose={onClose}>
    <article className="revealed-note">
      <div className="revealed-note__seal" aria-hidden="true">✦</div>
      <p className="revealed-note__sticker" aria-label={`${wish.stickerId} sticker`}><span aria-hidden="true">{sticker}</span></p>
      <p className="revealed-note__from">A little note from <strong>{wish.senderName || "a friend"}</strong></p>
      <blockquote>{wish.message}</blockquote>
      <p className="revealed-note__date">Opened on {wish.revealDate}</p>
    </article>
    <div className="modal-actions"><Button variant="outline" onClick={onClose}>Close</Button></div>
  </Modal>;
}

export function RevealConfirmModal({ doorNumber, revealDate, onConfirm, onClose, busy }: { doorNumber: number; revealDate: string; onConfirm: () => void; onClose: () => void; busy: boolean }) {
  const titleId = useId();
  return <Modal title="Ready to open this door?" labelledBy={titleId} onClose={onClose}>
    <div className="reveal-confirm"><span className="reveal-confirm__door" aria-hidden="true">{String(doorNumber).padStart(2, "0")}</span><p>Door {doorNumber} is ready. Opening it reveals the wish to you as the calendar host.</p><p className="reveal-confirm__date">Reveal date · {revealDate}</p></div>
    <div className="modal-actions"><Button variant="quiet" onClick={onClose} disabled={busy}>Keep it closed</Button><Button onClick={onConfirm} disabled={busy}>{busy ? "Opening…" : "Open door"}</Button></div>
  </Modal>;
}
