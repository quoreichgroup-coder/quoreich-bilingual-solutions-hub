export type SolutionStatus = "IDEA" | "IN_DEVELOPMENT" | "PILOT" | "AVAILABLE";
export type SolutionCta = "DEMO" | "CONTACT";

export type Solution = {
  id: number;
  slug: string;
  nameFr: string;
  nameEn: string;
  summaryFr: string;
  summaryEn: string;
  audienceFr: string;
  audienceEn: string;
  problemFr: string;
  problemEn: string;
  valuePropFr: string;
  valuePropEn: string;
  featuresFr: string[];
  featuresEn: string[];
  benefitsFr: string[];
  benefitsEn: string[];
  status: SolutionStatus;
  ctaType: SolutionCta;
  imageUrl: string | null;
  seoTitleFr: string | null;
  seoTitleEn: string | null;
  seoDescriptionFr: string | null;
  seoDescriptionEn: string | null;
  featured: boolean;
  published: boolean;
  updatedAt: string;
};

const apiBase = (
  (import.meta.env["VITE_API_URL"] as string | undefined) || "http://localhost:3000/api/v1"
).replace(/\/+$/, "");

const SOLUTIONS_FETCH_TIMEOUT_MS = 5_000;

export async function fetchPublishedSolutions(): Promise<Solution[]> {
  const response = await fetch(`${apiBase}/solutions`, {
    signal: AbortSignal.timeout(SOLUTIONS_FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Impossible de charger les solutions (HTTP ${response.status}).`);
  }
  return response.json() as Promise<Solution[]>;
}

export async function fetchPublishedSolution(slug: string): Promise<Solution> {
  const response = await fetch(`${apiBase}/solutions/${encodeURIComponent(slug)}`, {
    signal: AbortSignal.timeout(SOLUTIONS_FETCH_TIMEOUT_MS),
  });
  if (response.status === 404) {
    const error = new Error("Solution not found");
    error.name = "NotFoundError";
    throw error;
  }
  if (!response.ok) {
    throw new Error(`Impossible de charger cette solution (HTTP ${response.status}).`);
  }
  return response.json() as Promise<Solution>;
}

export function solutionStatusLabel(status: SolutionStatus, lang: "fr" | "en"): string {
  const labels: Record<SolutionStatus, { fr: string; en: string }> = {
    IDEA: { fr: "Idée", en: "Idea" },
    IN_DEVELOPMENT: { fr: "En développement", en: "In development" },
    PILOT: { fr: "Pilote", en: "Pilot" },
    AVAILABLE: { fr: "Disponible", en: "Available" },
  };
  return labels[status][lang];
}
