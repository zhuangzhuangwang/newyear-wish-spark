import { useState } from "react";
import { Button } from "../common/Button";
import { attributedShareUrl, createEmailUrl, createWhatsAppUrl, INVITE_TEXT, INVITE_TITLE, isShareCancellation } from "../../lib/share";
import { recordClientGrowthEvent } from "../../lib/growth";

export function SocialShareButtons({ shareUrl, calendarPublicId }: { shareUrl: string; calendarPublicId: string }) {
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const [feedback, setFeedback] = useState("");
  async function shareNative() {
    if (!navigator.share) return;
    try {
      await navigator.share({ title: INVITE_TITLE, text: INVITE_TEXT, url: attributedShareUrl(shareUrl, "native") });
      void recordClientGrowthEvent(calendarPublicId, "share_clicked", "native");
      setFeedback("Your invitation is ready to travel.");
    } catch (error) {
      if (!isShareCancellation(error)) setFeedback("Sharing could not be opened. You can copy the friend link or choose another option.");
    }
  }

  return <div className="social-share-wrap"><div className="social-share" aria-label="More ways to invite friends">
    {canShare && <Button type="button" variant="outline" onClick={() => { void shareNative(); }}>↗ Share</Button>}
    <a className="mw-button mw-button--outline social-share__link" href={createWhatsAppUrl(shareUrl)} target="_blank" rel="noopener noreferrer" onClick={() => { void recordClientGrowthEvent(calendarPublicId, "share_clicked", "whatsapp"); }}>WhatsApp</a>
    <a className="mw-button mw-button--outline social-share__link" href={createEmailUrl(shareUrl)} onClick={() => { void recordClientGrowthEvent(calendarPublicId, "share_clicked", "email"); }}>Email</a>
  </div>{feedback && <p className="social-share__feedback" role="status">{feedback}</p>}</div>;
}
