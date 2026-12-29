import { afterEach, describe, expect, it, vi } from "vitest";
import { fallbackContent, fetchSiteContent, phoneHref, whatsappHref } from "./site-content";

afterEach(() => vi.unstubAllGlobals());

describe("site content", () => {
  it("builds phone and WhatsApp links", () => {
    expect(phoneHref("+226 78 70 43 13")).toBe("tel:+22678704313");
    expect(whatsappHref("+226 78 70 43 13")).toBe("https://wa.me/22678704313");
  });

  it("falls back to the known contact details when the API is down", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    await expect(fetchSiteContent()).resolves.toBe(fallbackContent);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    await expect(fetchSiteContent()).resolves.toBe(fallbackContent);
  });
});
