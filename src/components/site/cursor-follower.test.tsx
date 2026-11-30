import { fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { CursorFollower } from "./cursor-follower";

describe("CursorFollower", () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it("follows a mouse pointer only while it is over its hero container", () => {
    window.matchMedia = vi.fn((query: string) => ({
      matches: query.includes("pointer: fine"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    let updatePosition: FrameRequestCallback | undefined;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      updatePosition = callback;
      return 1;
    });

    const containerRef = createRef<HTMLElement>();
    render(
      <section ref={containerRef}>
        <button type="button">Action</button>
        <CursorFollower containerRef={containerRef} />
      </section>,
    );
    const container = containerRef.current!;
    const button = container.querySelector("button")!;
    const follower = container.querySelector("[data-cursor-follower]")!;
    const pointerMove = new Event("pointermove", { bubbles: true });
    Object.defineProperties(pointerMove, {
      pointerType: { value: "mouse" },
      clientX: { value: 120 },
      clientY: { value: 80 },
    });

    fireEvent(button, pointerMove);
    expect(updatePosition).toBeDefined();
    updatePosition?.(0);

    expect(follower).toHaveAttribute("data-active", "true");
    expect(follower).toHaveStyle({
      "--cursor-x": "120px",
      "--cursor-y": "80px",
    });
    expect(follower).toHaveAttribute("data-interactive", "true");

    fireEvent.pointerLeave(container);
    expect(follower).toHaveAttribute("data-active", "false");
  });

  it.each([
    ["coarse pointer", "(hover: hover) and (pointer: fine)", false],
    ["reduced motion", "(prefers-reduced-motion: reduce)", true],
  ])("stays disabled for %s", (_preference, preference, matches) => {
    window.matchMedia = vi.fn((query: string) => ({
      matches: query === preference ? matches : query.includes("pointer: fine"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const containerRef = createRef<HTMLElement>();
    render(
      <section ref={containerRef}>
        <CursorFollower containerRef={containerRef} />
      </section>,
    );
    const container = containerRef.current!;
    const follower = container.querySelector("[data-cursor-follower]")!;
    const pointerMove = new Event("pointermove");
    Object.defineProperties(pointerMove, {
      pointerType: { value: "mouse" },
      clientX: { value: 120 },
      clientY: { value: 80 },
    });

    fireEvent(container, pointerMove);
    expect(follower).not.toHaveAttribute("data-active", "true");
  });
});
