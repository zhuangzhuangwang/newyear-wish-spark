import { useId } from "react";
import { Button } from "../common/Button";
import { Modal } from "../common/Modal";
import { SocialShareButtons } from "./SocialShareButtons";

export function SharePanel({ url, calendarPublicId, copied, onCopy, onClose }: { url: string; calendarPublicId: string; copied: boolean; onCopy: () => void; onClose: () => void }) {
  const titleId = useId();
  return <Modal title="Invite your friends" labelledBy={titleId} onClose={onClose}>
    <div className="share-panel">
      <p>Every lovely gathering starts with an invitation. Share this link so friends can leave a secret wish.</p>
      <label htmlFor="share-url">Your calendar link</label>
      <div className="share-link-row"><input id="share-url" readOnly value={url} onFocus={event => event.currentTarget.select()} /><Button type="button" onClick={onCopy}>{copied ? "Copied" : "Copy link"}</Button></div>
      <p className="share-panel__privacy"><span aria-hidden="true">✦</span> Wishes stay hidden until their reveal day.</p>
      <SocialShareButtons shareUrl={url} calendarPublicId={calendarPublicId} />
    </div>
  </Modal>;
}
