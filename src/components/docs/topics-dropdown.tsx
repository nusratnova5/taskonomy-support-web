"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink } from "@/components/nav-link";

type Point = { clientX: number; clientY: number };

/** Guides in the header: a link to all of them, which shows the topics while the mouse is on it. By touch or keyboard it is only the link: that page lists the same topics. */
export function TopicsDropdown({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const resting = useRef(false);

  /** A short wait, so passing over it does not open it and slipping off the edge does not close it. */
  function set(next: boolean, wait = 0) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), wait);
  }

  /** After a click on Guides, closed until the mouse has been off it: the fade to the next page makes a mouse that never moved leave and come back. */
  function rest(area: HTMLElement, click: Point) {
    set(false);
    const isOver = ({ clientX: x, clientY: y }: Point) => {
      const { left, right, top, bottom } = area.getBoundingClientRect();
      return x >= left && x <= right && y >= top && y <= bottom;
    };
    if (!isOver(click)) return;
    resting.current = true;
    const move = (event: PointerEvent) => {
      if (isOver(event)) return;
      resting.current = false;
      window.removeEventListener("pointermove", move);
    };
    window.addEventListener("pointermove", move);
  }

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <div
      onPointerEnter={(event) => event.pointerType === "mouse" && !resting.current && set(true, 80)}
      onPointerLeave={(event) => event.pointerType === "mouse" && set(false, 150)}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a")) rest(event.currentTarget, event);
      }}
    >
      <NavLink href="/docs">Guides</NavLink>
      {/* The space above the panel is part of it, so the mouse can cross without closing it. */}
      <div
        data-open={open || undefined}
        className="invisible absolute top-full left-0 z-20 pt-2 opacity-0 transition-[opacity,visibility] duration-[120ms] ease-out data-open:visible data-open:opacity-100"
      >
        <div className="w-136 rounded-panel border border-border bg-surface p-2 text-foreground shadow-float">{children}</div>
      </div>
    </div>
  );
}
