import { useState, type FormEvent } from "react";
import { Button } from "../common/Button";
import { Modal } from "../common/Modal";
import type { CommunityReportReason } from "../../types/community";

export function ReportCommentDialog({ onClose, onSubmit }: { onClose: () => void; onSubmit: (reason: CommunityReportReason) => Promise<unknown> }) {
  const [reason, setReason] = useState<CommunityReportReason>("spam");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(reason);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return <Modal title="Report comment" onClose={onClose}>
    <form className="community-report-form" onSubmit={submit}>
      <label className="community-field"><span>Reason</span><select value={reason} onChange={event => setReason(event.target.value as CommunityReportReason)}>
        <option value="spam">Spam</option><option value="inappropriate">Inappropriate content</option><option value="harassment">Harassment</option><option value="other">Other</option>
      </select></label>
      <p className="community-report-form__privacy">Reports are private. The comment is not hidden automatically.</p>
      {error && <p className="community-form__error" role="alert">{error}</p>}
      <div className="community-form__actions"><Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send Report"}</Button></div>
    </form>
  </Modal>;
}
