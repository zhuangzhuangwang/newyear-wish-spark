import { useState } from "react";
import { Button } from "../common/Button";
import type { CommunityComment, CommunityReportReason, CommunityReply } from "../../types/community";
import { ReplyForm } from "./ReplyForm";
import { ReportCommentDialog } from "./ReportCommentDialog";

function formatCommentDate(value: string): { iso: string; label: string } {
  const normalized = /(?:Z|[+-]\d\d:?\d\d)$/i.test(value) ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return { iso: "", label: "Recently" };
  return { iso: date.toISOString(), label: new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date) };
}

function initials(name: string): string {
  return name === "Anonymous" ? "A" : [...name.trim()].slice(0, 2).join("").toLocaleUpperCase();
}

function CommentBody({ body }: { body: string }) {
  const topic = /^Question:\s*([\s\S]*?)\nIdea:\s*([\s\S]*)$/i.exec(body.trim());
  if (!topic) return <p className="community-comment__body">{body}</p>;
  return <div className="community-comment__topic">
    <p><span>Question</span>{topic[1]}</p>
    <p><span>Idea</span>{topic[2]}</p>
  </div>;
}

export function CommentCard({ comment, onReply, onReport }: {
  comment: CommunityComment;
  onReply: (input: { displayName: string; body: string; website: string }) => Promise<void>;
  onReport: (id: string, reason: CommunityReportReason) => Promise<{ reported: boolean; alreadyReported: boolean }>;
}) {
  const [replying, setReplying] = useState(false);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const date = formatCommentDate(comment.createdAt);
  return <article className="community-comment" aria-labelledby={`community-comment-${comment.id}`}>
    <div className="community-comment__topline">
      <span className="community-comment__avatar" aria-hidden="true">{initials(comment.displayName)}</span>
      <div className="community-comment__identity"><h4 id={`community-comment-${comment.id}`}>{comment.displayName}</h4><time dateTime={date.iso || undefined}>{date.label}</time></div>
    </div>
    <CommentBody body={comment.body} />
    <div className="community-comment__actions">
      <Button type="button" variant="quiet" onClick={() => setReplying(value => !value)} aria-expanded={replying}>Reply</Button>
      <Button type="button" variant="quiet" onClick={() => setReportingId(comment.id)}>Report</Button>
      {comment.replyCount > 0 && <span className="community-comment__reply-count">{comment.replyCount} {comment.replyCount === 1 ? "reply" : "replies"}</span>}
    </div>
    {replying && <ReplyForm onSubmit={onReply} onCancel={() => setReplying(false)} />}
    {comment.replies.length > 0 && <div className="community-comment__replies" aria-label={`${comment.replyCount} replies`}>
      {comment.replies.map(reply => <ReplyCard key={reply.id} reply={reply} onReport={onReport} />)}
    </div>}
    {reportingId && <ReportCommentDialog onClose={() => setReportingId(null)} onSubmit={reason => onReport(reportingId, reason)} />}
  </article>;
}

function ReplyCard({ reply, onReport }: { reply: CommunityReply; onReport: (id: string, reason: CommunityReportReason) => Promise<{ reported: boolean; alreadyReported: boolean }> }) {
  const [reporting, setReporting] = useState(false);
  const date = formatCommentDate(reply.createdAt);
  return <article className="community-reply" aria-labelledby={`community-reply-${reply.id}`}>
    <div className="community-comment__topline"><span className="community-comment__avatar community-comment__avatar--small" aria-hidden="true">{initials(reply.displayName)}</span><div className="community-comment__identity"><h4 id={`community-reply-${reply.id}`}>{reply.displayName}</h4><time dateTime={date.iso || undefined}>{date.label}</time></div></div>
    <p className="community-comment__body">{reply.body}</p>
    <div className="community-comment__actions"><Button type="button" variant="quiet" onClick={() => setReporting(true)}>Report</Button></div>
    {reporting && <ReportCommentDialog onClose={() => setReporting(false)} onSubmit={reason => onReport(reply.id, reason)} />}
  </article>;
}
