import { describe, expect, it } from "vitest";
import { attributedShareUrl, createEmailUrl, createWhatsAppUrl, INVITE_TEXT, INVITE_TITLE, isShareCancellation } from "../app/lib/share";

describe("calendar invitation sharing", () => {
  const shareUrl = "https://newyear.wishspark.party/party/abc123?source=friend invite";
  const whatsappUrl = attributedShareUrl(shareUrl, "whatsapp");
  const emailUrl = attributedShareUrl(shareUrl, "email");

  it("encodes the actual invitation URL for WhatsApp", () => {
    const url = new URL(createWhatsAppUrl(shareUrl));
    expect(url.origin).toBe("https://wa.me");
    expect(url.searchParams.get("text")).toBe(`${INVITE_TEXT} ${whatsappUrl}`);
  });

  it("places the invitation URL and copy in an email draft", () => {
    const url = new URL(createEmailUrl(shareUrl));
    expect(url.protocol).toBe("mailto:");
    expect(url.searchParams.get("subject")).toBe(INVITE_TITLE);
    expect(url.searchParams.get("body")).toBe(`${INVITE_TEXT}\n\n${emailUrl}`);
  });

  it("retains the public calendar path and whitelists channels before generating URLs", () => {
    const parsed = new URL(attributedShareUrl(shareUrl, "copy"));
    expect(parsed.pathname).toBe("/party/abc123");
    expect(parsed.searchParams.get("source")).toBe("friend invite");
    expect(parsed.searchParams.get("via")).toBe("copy");
  });

  it("recognizes user-cancelled native sharing", () => {
    expect(isShareCancellation(new DOMException("Dismissed", "AbortError"))).toBe(true);
    expect(isShareCancellation(new Error("network error"))).toBe(false);
  });
});
