import { api } from "./api";
import type { CommunityComment, CommunityCommentPage, CommunityReportReason, CommunityReply } from "../types/community";

export async function getCommunityComments(cursor?: string | null): Promise<CommunityCommentPage> {
  const query = new URLSearchParams({ limit: "10" });
  if (cursor) query.set("cursor", cursor);
  return api<CommunityCommentPage>(`/api/community/comments?${query.toString()}`);
}

export async function postCommunityComment(input: { displayName: string; body: string; parentId?: string | null; website?: string }): Promise<CommunityComment | CommunityReply> {
  const result = await api<{ comment: CommunityComment | CommunityReply }>("/api/community/comments", { method: "POST", body: JSON.stringify(input) });
  return result.comment;
}

export async function reportCommunityComment(id: string, reason: CommunityReportReason): Promise<{ reported: boolean; alreadyReported: boolean }> {
  return api(`/api/community/comments/${encodeURIComponent(id)}/report`, { method: "POST", body: JSON.stringify({ reason }) });
}
