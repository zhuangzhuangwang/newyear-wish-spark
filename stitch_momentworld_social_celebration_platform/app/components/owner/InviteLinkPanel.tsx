import { useRef, useState } from "react";
import { Button } from "../common/Button";
import { copyText } from "../../lib/api";
import { attributedShareUrl } from "../../lib/share";
import { recordClientGrowthEvent } from "../../lib/growth";

export function InviteLinkPanel({ shareUrl, calendarPublicId }: { shareUrl: string; calendarPublicId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  async function copyInvite() {
    try {
      await copyText(attributedShareUrl(shareUrl, "copy"));
      void recordClientGrowthEvent(calendarPublicId, "share_clicked", "copy");
      setCopied(true);
      setMessage("Link copied! Your friends are one step away.");
    } catch {
      setCopied(false);
      setMessage("Copy wasn’t available. Select the invitation link below and copy it.");
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }

  return <section className="invite-link-panel" aria-labelledby="invite-link-title">
    <p className="mw-eyebrow">THE FRIEND INVITATION</p>
    <h2 id="invite-link-title">Invite Your Friends</h2>
    <p>Share this link with your friends. They can open your calendar and leave a secret wish behind a door.</p>
    <label htmlFor="invite-link">Friend access link</label>
    <div className="invite-link-panel__row"><input id="invite-link" ref={inputRef} readOnly value={shareUrl} onFocus={event => event.currentTarget.select()} aria-label="Friend invitation link" /><Button type="button" onClick={() => { void copyInvite(); }}>{copied ? "Copied" : "Copy Invite Link"}</Button></div>
    <p className="invite-link-panel__note">This link is for friends. Your owner calendar stays private to this browser.</p>
    {message && <p className={`invite-link-panel__feedback${copied ? " is-success" : ""}`} role="status">{message}</p>}
  </section>;
}
