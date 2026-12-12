import { describe, expect, it } from "vitest";
import { COMMUNITY_COMMENT_MAX_LENGTH, COMMUNITY_NAME_MAX_LENGTH, COMMUNITY_PAGE_SIZE, COMMUNITY_REPORT_REASONS, characterCount, decodeCommunityCursor, encodeCommunityCursor, isCommunityReportReason, normalizeCommunityCommentInput } from "../workers/community";

describe("public community rules", () => {
  it("trims text, supports anonymous names, and counts Unicode characters", () => {
    expect(normalizeCommunityCommentInput({ body: "  A question for the team  ", displayName: "  Ava  " })).toEqual({ displayName: "Ava", body: "A question for the team", parentId: null, website: "" });
    expect(normalizeCommunityCommentInput({ body: "A short thought" })?.displayName).toBeNull();
    expect(characterCount("🎉Wish" )).toBe(5);
  });

  it("enforces the 500 character body, 40 character name, and non-empty trimmed body limits", () => {
    expect(characterCount("x".repeat(COMMUNITY_COMMENT_MAX_LENGTH))).toBe(500);
    expect(normalizeCommunityCommentInput({ body: "x".repeat(500) })).not.toBeNull();
    expect(normalizeCommunityCommentInput({ body: "x".repeat(501) })).toBeNull();
    expect(normalizeCommunityCommentInput({ body: "idea", displayName: "n".repeat(COMMUNITY_NAME_MAX_LENGTH + 1) })).toBeNull();
    expect(normalizeCommunityCommentInput({ body: "   " })).toBeNull();
    expect(normalizeCommunityCommentInput(null)).toBeNull();
  });

  it("keeps the honeypot separate and validates reply identifiers", () => {
    expect(normalizeCommunityCommentInput({ body: "idea", website: "spam" })?.website).toBe("spam");
    expect(normalizeCommunityCommentInput({ body: "idea", parentId: "not-a-uuid" })).toBeNull();
    expect(normalizeCommunityCommentInput({ body: "idea", parentId: "550e8400-e29b-41d4-a716-446655440000" })?.parentId).toBe("550e8400-e29b-41d4-a716-446655440000");
  });

  it("uses a stable, validated cursor and a ten-item maximum page size", () => {
    const value = { createdAt: "2026-12-12 10:00:00", id: "550e8400-e29b-41d4-a716-446655440000" };
    expect(decodeCommunityCursor(encodeCommunityCursor(value))).toEqual(value);
    expect(decodeCommunityCursor("!!!")).toBeNull();
    expect(COMMUNITY_PAGE_SIZE).toBe(10);
    expect(COMMUNITY_COMMENT_MAX_LENGTH).toBe(500);
    expect(COMMUNITY_NAME_MAX_LENGTH).toBe(40);
  });

  it("accepts only the report reasons provided to the user", () => {
    expect(COMMUNITY_REPORT_REASONS).toEqual(["spam", "inappropriate", "harassment", "other"]);
    expect(COMMUNITY_REPORT_REASONS.every(isCommunityReportReason)).toBe(true);
    expect(isCommunityReportReason("advertising")).toBe(false);
  });
});
