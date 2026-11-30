export type TrainingLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type TrainingFormat = "IN_PERSON" | "ONLINE" | "HYBRID";

export type Training = {
  id: number;
  slug: string;
  titleFr: string;
  titleEn: string;
  summaryFr: string;
  summaryEn: string;
  audienceFr: string;
  audienceEn: string;
  objectivesFr: string[];
  objectivesEn: string[];
  syllabusFr: string[];
  syllabusEn: string[];
  durationFr: string;
  durationEn: string;
  category: string;
  level: TrainingLevel;
  format: TrainingFormat;
  priceLabel: string | null;
  nextSession: string | null;
  imageUrl: string | null;
  featured: boolean;
  published: boolean;
  updatedAt: string;
};

const apiBase = (
  (import.meta.env["VITE_API_URL"] as string | undefined) || "http://localhost:3000/api/v1"
).replace(/\/+$/, "");

const TRAININGS_FETCH_TIMEOUT_MS = 5_000;

export async function fetchPublishedTrainings(): Promise<Training[]> {
  const response = await fetch(`${apiBase}/trainings`, {
    signal: AbortSignal.timeout(TRAININGS_FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Impossible de charger les formations (HTTP ${response.status}).`);
  }
  return response.json() as Promise<Training[]>;
}

export async function fetchPublishedTraining(slug: string): Promise<Training> {
  const response = await fetch(`${apiBase}/trainings/${encodeURIComponent(slug)}`, {
    signal: AbortSignal.timeout(TRAININGS_FETCH_TIMEOUT_MS),
  });
  if (response.status === 404) {
    const error = new Error("Training not found");
    error.name = "NotFoundError";
    throw error;
  }
  if (!response.ok) {
    throw new Error(`Impossible de charger cette formation (HTTP ${response.status}).`);
  }
  return response.json() as Promise<Training>;
}

export function trainingLevelLabel(level: TrainingLevel, lang: "fr" | "en"): string {
  const labels: Record<TrainingLevel, { fr: string; en: string }> = {
    BEGINNER: { fr: "Débutant", en: "Beginner" },
    INTERMEDIATE: { fr: "Intermédiaire", en: "Intermediate" },
    ADVANCED: { fr: "Avancé", en: "Advanced" },
  };
  return labels[level][lang];
}

export function trainingFormatLabel(format: TrainingFormat, lang: "fr" | "en"): string {
  const labels: Record<TrainingFormat, { fr: string; en: string }> = {
    IN_PERSON: { fr: "Présentiel", en: "In-person" },
    ONLINE: { fr: "En ligne", en: "Online" },
    HYBRID: { fr: "Hybride", en: "Hybrid" },
  };
  return labels[format][lang];
}
