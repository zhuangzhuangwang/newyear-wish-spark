import { useId, useState, type FormEvent } from "react";
import { Button } from "../common/Button";

const copy = {
  name: "Name (optional)",
  namePlaceholder: "Your name",
  comment: "Comment",
  commentPlaceholder: "Ask a question or share an idea...",
  post: "Post Comment",
};

export function CommentForm({ onSubmit, onCancel, submitLabel = copy.post, compact = false }: {
  onSubmit: (input: { displayName: string; body: string; website: string }) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  compact?: boolean;
}) {
  const characterCountId = useId();
  const [displayName, setDisplayName] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !body.trim() || [...body.trim()].length > 500 || [...displayName.trim()].length > 40) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ displayName, body, website });
      setBody("");
      setDisplayName("");
      setWebsite("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const characterCount = [...body].length;
  const nameLength = [...displayName.trim()].length;
  const overLimit = characterCount > 500 || nameLength > 40;
  return <form className={`community-form${compact ? " community-form--compact" : ""}`} onSubmit={submit}>
    <label className="community-field"><span>{copy.name}</span><input name="displayName" value={displayName} onChange={event => setDisplayName(event.target.value)} maxLength={80} autoComplete="nickname" placeholder={copy.namePlaceholder} aria-invalid={nameLength > 40} /></label>
    {nameLength > 40 && <p className="community-field__error" role="alert">Name must be 40 characters or fewer.</p>}
    <label className="community-field"><span>{copy.comment}</span><textarea name="body" value={body} onChange={event => setBody([...event.target.value].slice(0, 500).join(""))} rows={compact ? 3 : 5} placeholder={copy.commentPlaceholder} required aria-describedby={characterCountId} aria-invalid={overLimit || (!body.trim() && body.length > 0)} /></label>
    <div className="community-form__meta"><span id={characterCountId} aria-live="polite">{characterCount}/500</span>{displayName.trim() && <span>{[...displayName.trim()].length}/40</span>}</div>
    {!body.trim() && body.length > 0 && <p className="community-field__error" role="alert">Please enter a comment instead of whitespace.</p>}
    <input className="community-form__website" name="website" type="text" value={website} onChange={event => setWebsite(event.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" />
    {error && <p className="community-form__error" role="alert">{error || "Something went wrong. Please try again."}</p>}
    <div className="community-form__actions">
      {onCancel && <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>}
      <Button type="submit" disabled={busy || !body.trim() || overLimit} aria-busy={busy}>{busy ? "Posting…" : submitLabel}</Button>
    </div>
  </form>;
}
