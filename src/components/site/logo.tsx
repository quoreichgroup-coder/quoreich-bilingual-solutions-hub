import { cn } from "@/lib/utils";

interface LogoProps {
  variant?: "color" | "white";
  className?: string;
}

/** Official QUOREICH GROUP logo (supplied asset, proportions preserved). */
export function Logo({ variant = "color", className }: LogoProps) {
  const src = variant === "white" ? "/quoreich-logo-white.png" : "/quoreich-logo.png";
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
