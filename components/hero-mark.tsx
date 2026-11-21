"use client";

import { useEffect, useRef } from "react";
import { Mark } from "./mark";

export function HeroMark() {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = glow.current;
    const stage = node?.parentElement;
    if (!node || !stage) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduce || !fine) return;

    const move = (event: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width - 0.5) * 36;
      const y = ((event.clientY - box.top) / box.height - 0.5) * 24;
      node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const leave = () => {
      node.style.transform = "translate3d(0, 0, 0)";
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    return () => {
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div className="relative grid h-52 w-full place-items-center sm:h-64">
      <div ref={glow} className="hero-glow" />
      <Mark className="relative size-24 text-foreground sm:size-28" />
    </div>
  );
}
