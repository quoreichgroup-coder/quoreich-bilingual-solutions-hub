import { BarChart3, Boxes, Code2, Compass, Cog, Workflow } from "lucide-react";
import type { ExpertiseKey } from "@/content/site";

const icons = {
  software: Code2,
  eam: Cog,
  erp: Boxes,
  data: BarChart3,
  ai: Workflow,
  consulting: Compass,
} as const;

export function ExpertiseIcon({ name }: { name: ExpertiseKey }) {
  const Icon = icons[name];
  return (
    <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-secondary text-primary">
      <Icon className="h-5 w-5" aria-hidden />
    </span>
  );
}
