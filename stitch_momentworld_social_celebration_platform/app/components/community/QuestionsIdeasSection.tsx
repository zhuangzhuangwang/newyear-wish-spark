import { useCallback, useEffect, useRef, useState } from "react";
import { getCommunityComments, postCommunityComment, reportCommunityComment } from "../../lib/community";
import type { CommunityComment, CommunityReportReason, CommunityReply } from "../../types/community";
import { Toast } from "../common/Toast";
import { CommentForm } from "./CommentForm";
import { CommentList } from "./CommentList";

type CommentInput = { displayName: string; body: string; website: string };
type CommunityToast = { id: number; message: string; tone: "success" | "error" };

export function QuestionsIdeasSection() {
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [toast, setToast] = useState<CommunityToast | null>(null);
  const toastId = useRef(0);
  const showToast = (message: string, tone: CommunityToast["tone"]) => setToast({ id: ++toastId.current, message, tone });

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const page = await getCommunityComments();
      setComments(page.comments);
      setCursor(page.nextCursor);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const section = document.getElementById("questions-ideas");
    if (!section) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        void loadInitial();
      }
    }, { rootMargin: "500px 0px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, [loadInitial]);

  async function postRootComment(input: CommentInput) {
    const added = await postCommunityComment(input);
    if ("parentId" in added && added.parentId !== null) throw new Error("The comment could not be confirmed. Please try again.");
    const rootComment: CommunityComment = { ...added, replyCount: 0, replies: [] };
    setComments(current => [rootComment, ...current].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)));
    showToast("Your comment has been posted!", "success");
  }

  async function postReply(parentId: string, input: CommentInput) {
    const added = await postCommunityComment({ ...input, parentId });
    if (!("parentId" in added)) throw new Error("The reply could not be confirmed. Please try again.");
    setComments(current => current.map(comment => comment.id !== parentId ? comment : {
      ...comment,
      replyCount: comment.replyCount + 1,
      replies: [...comment.replies, added as CommunityReply].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)),
    }));
    showToast("Your comment has been posted!", "success");
  }

  async function loadMore() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const page = await getCommunityComments(cursor);
      setComments(current => {
        const existing = new Set(current.map(comment => comment.id));
        return [...current, ...page.comments.filter(comment => !existing.has(comment.id))];
      });
      setCursor(page.nextCursor);
    } catch {
      setMoreError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  async function reportComment(id: string, reason: CommunityReportReason) {
    const result = await reportCommunityComment(id, reason);
    showToast(result.alreadyReported ? "You have already reported this comment." : "Thanks for helping keep WishSpark welcoming.", "success");
    return result;
  }

  return <section className="homepage-section community-section" id="questions-ideas" aria-labelledby="questions-ideas-title">
    <div className="homepage-section__heading community-section__heading"><p className="mw-eyebrow">A WELCOMING PLACE TO ASK</p><h2 id="questions-ideas-title">Questions &amp; Ideas</h2><p>Have a question or an idea to make WishSpark even more magical? We'd love to hear it.</p></div>
    <div className="community-layout">
      <section className="community-compose" aria-labelledby="community-compose-title"><p className="mw-eyebrow">SHARE A THOUGHT</p><h3 id="community-compose-title">Join the Conversation</h3><CommentForm onSubmit={postRootComment} /></section>
      <section className="community-discussion" aria-labelledby="community-discussion-title"><div className="community-discussion__heading"><div><p className="mw-eyebrow">OPEN TO EVERYONE</p><h3 id="community-discussion-title">Community Discussion</h3></div><span className="community-discussion__ornament" aria-hidden="true">✦</span></div>
        <CommentList comments={comments} loading={loading} loadError={loadError} onRetry={() => void loadInitial()} hasMore={Boolean(cursor)} loadingMore={loadingMore} moreError={moreError} onLoadMore={() => void loadMore()} onReply={postReply} onReport={reportComment} />
      </section>
    </div>
    {toast && <Toast key={toast.id} tone={toast.tone}>{toast.message}</Toast>}
  </section>;
}
