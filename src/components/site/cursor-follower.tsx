import { useEffect, type RefObject } from "react";

type CursorFollowerProps = {
  containerRef: RefObject<HTMLElement | null>;
};

export function CursorFollower({ containerRef }: CursorFollowerProps) {
  useEffect(() => {
    const container = containerRef.current;
    const follower = container?.querySelector<HTMLElement>("[data-cursor-follower]");
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!container || !follower || !pointer.matches || reducedMotion.matches) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let hasPosition = false;

    const animate = () => {
      frame = 0;
      x += (targetX - x) * 0.2;
      y += (targetY - y) * 0.2;
      follower.style.setProperty("--cursor-x", `${x}px`);
      follower.style.setProperty("--cursor-y", `${y}px`);

      if (Math.abs(targetX - x) > 0.5 || Math.abs(targetY - y) > 0.5) {
        frame = window.requestAnimationFrame(animate);
      }
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!hasPosition) {
        x = targetX;
        y = targetY;
        hasPosition = true;
      }
      follower.dataset["active"] = "true";
      const target = event.target;
      follower.dataset["interactive"] = String(
        target instanceof Element &&
          Boolean(target.closest("a, button, [role='button'], input, textarea, select")),
      );

      if (!frame) frame = window.requestAnimationFrame(animate);
    };
    const leave = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      follower.dataset["active"] = "false";
      follower.dataset["interactive"] = "false";
      hasPosition = false;
    };

    container.addEventListener("pointermove", move, { passive: true });
    container.addEventListener("pointerleave", leave);
    return () => {
      leave();
      container.removeEventListener("pointermove", move);
      container.removeEventListener("pointerleave", leave);
    };
  }, [containerRef]);

  return (
    <span className="cursor-follower" data-cursor-follower aria-hidden="true">
      <span className="cursor-follower__ring" />
    </span>
  );
}
