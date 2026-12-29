import { useLoaderData } from "@tanstack/react-router";
import type { SolutionStatus } from "@/lib/solutions";

export type TeamMember = {
  id: number;
  name: string;
  roleFr: string;
  roleEn: string;
  imageUrl: string | null;
};

export type ClientReference = {
  id: number;
  name: string;
  projectFr: string | null;
  projectEn: string | null;
  imageUrl: string | null;
  websiteUrl: string | null;
};

export type SiteSettings = {
  email: string;
  phones: string[];
  whatsapp: string | null;
  eamStatus: SolutionStatus;
  needsAnalysisEnabled: boolean;
};

export type SiteContent = {
  team: TeamMember[];
  clients: ClientReference[];
  settings: SiteSettings;
};

/** Shown when the API cannot be reached, so visitors can still call. */
export const fallbackContent: SiteContent = {
  team: [],
  clients: [],
  settings: {
    email: "quoreichgroup@gmail.com",
    phones: ["+226 78 70 43 13", "+226 64 97 09 92"],
    whatsapp: null,
    eamStatus: "IN_DEVELOPMENT",
    needsAnalysisEnabled: false,
  },
};

const apiBase = (
  (import.meta.env["VITE_API_URL"] as string | undefined) || "http://localhost:3000/api/v1"
).replace(/\/+$/, "");

// Every page waits for this, so give up early.
const TIMEOUT_MS = 2_500;

export async function fetchSiteContent(): Promise<SiteContent> {
  try {
    const response = await fetch(`${apiBase}/site-content`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return fallbackContent;
    return (await response.json()) as SiteContent;
  } catch {
    return fallbackContent;
  }
}

/** Content edited in the back office, loaded once by the root route. */
export function useSiteContent(): SiteContent {
  return useLoaderData({ from: "__root__" }) ?? fallbackContent;
}

export const phoneHref = (phone: string) => `tel:${phone.replace(/\s/g, "")}`;
export const whatsappHref = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;
