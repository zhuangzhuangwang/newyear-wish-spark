export const COMMUNITY_COMMENT_MAX_LENGTH = 500;
export const COMMUNITY_NAME_MAX_LENGTH = 40;
export const COMMUNITY_PAGE_SIZE = 10;
export const COMMUNITY_REPORT_REASONS = ["spam", "inappropriate", "harassment", "other"] as const;
export type CommunityReportReason = typeof COMMUNITY_REPORT_REASONS[number];

export interface CommunityCommentInput {
  displayName: string | null;
  body: string;
  parentId: string | null;
  website: string;
}

export function characterCount(value: string): number {
  return [...value].length;
}

export function normalizeCommunityCommentInput(value: unknown): CommunityCommentInput | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (typeof input.body !== "string") return null;
  if (input.displayName !== undefined && input.displayName !== null && typeof input.displayName !== "string") return null;
  if (input.parentId !== undefined && input.parentId !== null && typeof input.parentId !== "string") return null;
  if (input.website !== undefined && typeof input.website !== "string") return null;

  const body = input.body.trim();
  const rawName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const parentId = typeof input.parentId === "string" ? input.parentId.trim() : "";
  const website = typeof input.website === "string" ? input.website.trim() : "";
  if (!body || characterCount(body) > COMMUNITY_COMMENT_MAX_LENGTH) return null;
  if (characterCount(rawName) > COMMUNITY_NAME_MAX_LENGTH) return null;
  if (parentId && !isCommunityCommentId(parentId)) return null;
  if (characterCount(website) > 200) return null;
  return { displayName: rawName || null, body, parentId: parentId || null, website };
}

export function isCommunityCommentId(value: string): boolean {
  return /^[a-f\d-]{36}$/i.test(value);
}

export function isCommunityReportReason(value: unknown): value is CommunityReportReason {
  return typeof value === "string" && COMMUNITY_REPORT_REASONS.includes(value as CommunityReportReason);
}

export interface CommunityCursor {
  createdAt: string;
  id: string;
}

export function encodeCommunityCursor(cursor: CommunityCursor): string {
  return btoa(`${cursor.createdAt}\n${cursor.id}`).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeCommunityCursor(value: string): CommunityCursor | null {
  if (!/^[A-Za-z\d_-]{1,256}$/.test(value)) return null;
  try {
    const decoded = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    const [createdAt, id, extra] = decoded.split("\n");
    if (extra !== undefined || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(createdAt ?? "") || !id || !isCommunityCommentId(id)) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
}
