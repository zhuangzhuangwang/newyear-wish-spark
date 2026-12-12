import { Button } from "../common/Button";
import type { CommunityComment, CommunityReportReason } from "../../types/community";
import { CommentCard } from "./CommentCard";

export function CommentList({ comments, loading, loadError, onRetry, hasMore, loadingMore, moreError, onLoadMore, onReply, onReport }: {
  comments: CommunityComment[];
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
  hasMore: boolean;
  loadingMore: boolean;
  moreError: boolean;
  onLoadMore: () => void;
  onReply: (commentId: string, input: { displayName: string; body: string; website: string }) => Promise<void>;
  onReport: (id: string, reason: CommunityReportReason) => Promise<{ reported: boolean; alreadyReported: boolean }>;
}) {
  if (loading) return <p className="community-status" role="status">Loading comments...</p>;
  if (loadError) return <div className="community-status community-status--error" role="alert"><p>Something went wrong. Please try again.</p><Button type="button" variant="outline" onClick={onRetry}>Retry</Button></div>;
  return <div className="community-list">
    {comments.length === 0 ? <p className="community-status community-status--empty">No conversations yet. Be the first to share a question or idea!</p> : comments.map(comment => <CommentCard key={comment.id} comment={comment} onReply={input => onReply(comment.id, input)} onReport={onReport} />)}
    {moreError && <p className="community-list__error" role="alert">Something went wrong. Please try again.</p>}
    {(hasMore || moreError) && <Button className="community-list__load-more" type="button" variant="outline" onClick={onLoadMore} disabled={loadingMore} aria-busy={loadingMore}>{loadingMore ? "Loading comments..." : moreError ? "Retry" : "Load More"}</Button>}
  </div>;
}
