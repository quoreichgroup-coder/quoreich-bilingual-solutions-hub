import { submitContactInquiry } from "./contact-api";
import type { ContactInput } from "./contact-schema";

const inquiry: ContactInput = {
  fullName: "Awa Ouédraogo",
  company: "Société Minière du Sahel",
  email: "awa@example.bf",
  phone: "",
  country: "Burkina Faso",
  inquiryType: "demo",
  topic: "QUOREICH EAM",
  message: "Nous souhaitons une démonstration de la solution.",
  consent: true,
};

describe("submitContactInquiry", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts validated contact data without sending browser cookies", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 12, notificationStatus: "SENT" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(submitContactInquiry(inquiry)).resolves.toEqual({
      id: 12,
      notificationStatus: "SENT",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/contact$/),
      expect.objectContaining({
        method: "POST",
        credentials: "omit",
        headers: expect.objectContaining({
          "X-Requested-With": "XMLHttpRequest",
        }),
        body: JSON.stringify(inquiry),
      }),
    );
  });

  it("surfaces API errors instead of showing a successful submission", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Too many requests", { status: 429 })),
    );

    await expect(submitContactInquiry(inquiry)).rejects.toThrow("Contact request failed.");
  });
});
