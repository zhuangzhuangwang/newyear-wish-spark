import { CommentForm } from "./CommentForm";

export function ReplyForm({ onSubmit, onCancel }: { onSubmit: (input: { displayName: string; body: string; website: string }) => Promise<void>; onCancel: () => void }) {
  return <div className="community-reply-form"><CommentForm compact submitLabel="Post Reply" onSubmit={onSubmit} onCancel={onCancel} /></div>;
}
