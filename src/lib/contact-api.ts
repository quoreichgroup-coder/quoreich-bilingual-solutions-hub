import { z } from "zod";
import type { ContactInput } from "@/lib/contact-schema";

const responseSchema = z.object({
  id: z.number().int().positive(),
  notificationStatus: z.enum(["PENDING", "SENT", "FAILED"]),
});

const apiBase = (
  (import.meta.env["VITE_API_URL"] as string | undefined) || "http://localhost:3000/api/v1"
).replace(/\/+$/, "");

const CONTACT_TIMEOUT_MS = 10_000;

export async function submitContactInquiry(input: ContactInput) {
  const response = await fetch(`${apiBase}/contact`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    credentials: "omit",
    signal: AbortSignal.timeout(CONTACT_TIMEOUT_MS),
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error("Contact request failed.");
  }

  const result = responseSchema.safeParse(await response.json());
  if (!result.success) {
    throw new Error("The contact service returned an invalid response.");
  }
  return result.data;
}
