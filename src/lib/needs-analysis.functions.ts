import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const needsInputSchema = z.object({
  description: z.string().trim().min(20).max(4000),
  lang: z.enum(["fr", "en"]),
});

export const analyzeMaintenanceNeeds = createServerFn({ method: "POST" })
  .inputValidator((input: z.infer<typeof needsInputSchema>) => needsInputSchema.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { ok: false as const, error: "config" as const };
    const { runNeedsAnalysis } = await import("@/lib/ai/needs-analysis.server");
    return runNeedsAnalysis(apiKey, data);
  });
