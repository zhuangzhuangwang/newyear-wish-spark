export interface CommunityReply {
  id: string;
  parentId: string;
  displayName: string;
  body: string;
  createdAt: string;
}

export interface CommunityComment extends Omit<CommunityReply, "parentId"> {
  replyCount: number;
  replies: CommunityReply[];
}

export interface CommunityCommentPage {
  comments: CommunityComment[];
  nextCursor: string | null;
}

export type CommunityReportReason = "spam" | "inappropriate" | "harassment" | "other";
