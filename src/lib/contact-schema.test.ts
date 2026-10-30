import { describe, expect, it } from "vitest";
import { contactSchema } from "./contact-schema";

const valid = {
  fullName: "Awa Ouédraogo",
  company: "Société Minière du Sahel",
  email: "awa@example.bf",
  phone: "",
  country: "Burkina Faso",
  inquiryType: "demo",
  topic: "QUOREICH EAM",
  message: "Nous souhaitons une démonstration de QUOREICH EAM.",
  consent: true,
};

describe("contactSchema", () => {
  it("accepts a complete inquiry with optional phone left empty", () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an inquiry without consent", () => {
    expect(contactSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });

  it("rejects an invalid business email", () => {
    expect(contactSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });
});
