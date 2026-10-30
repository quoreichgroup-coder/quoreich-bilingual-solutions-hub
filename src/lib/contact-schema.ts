import { z } from "zod";

export const inquiryTypes = ["general", "demo", "quote", "partnership"] as const;
export type InquiryType = (typeof inquiryTypes)[number];

export const contactSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  company: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d\s().-]*$/)
    .optional()
    .or(z.literal("")),
  country: z.string().trim().min(2).max(80),
  inquiryType: z.enum(inquiryTypes),
  topic: z.string().trim().max(120).optional().or(z.literal("")),
  message: z.string().trim().min(10).max(2000),
  consent: z.literal(true),
});

export type ContactInput = z.infer<typeof contactSchema>;
