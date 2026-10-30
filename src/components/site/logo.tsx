import logoColor from "@/assets/quoreich-logo-t.png.asset.json";
import logoWhite from "@/assets/quoreich-logo-white.png.asset.json";
import { cn } from "@/lib/utils";

interface LogoProps {
  variant?: "color" | "white";
  className?: string;
}

/** Official QUOREICH GROUP logo (supplied asset, proportions preserved). */
export function Logo({ variant = "color", className }: LogoProps) {
  const src = variant === "white" ? logoWhite.url : logoColor.url;
  return (
    <img
      src={src}
      alt="QUOREICH GROUP — Intelligence Beyond Boundaries"
      width={620}
      height={238}
      className={cn("h-11 w-auto", className)}
    />
  );
}
