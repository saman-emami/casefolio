"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Mark } from "./mark";

type Pose = { x: number; y: number; z: number };

type PaperId = "residence" | "enrollment" | "case";

type Field = {
  label: string;
  value: string;
  /** Shared with the sealed case. Only name and id draw a thread. */
  link?: "name" | "id";
  port?: string;
  mono?: boolean;
};

const POSES: Record<"wide" | "compact", Record<PaperId, Pose>> = {
  wide: {
    residence: { x: -148, y: -124, z: -40 },
    enrollment: { x: 150, y: -96, z: -16 },
    case: { x: 4, y: 124, z: 68 },
  },
  compact: {
    residence: { x: -78, y: -118, z: -20 },
    enrollment: { x: 80, y: -22, z: -6 },
    case: { x: 0, y: 116, z: 32 },
  },
};

/** Where the three sheets sit before they file themselves apart. The case leads. */
const PILE: Record<"wide" | "compact", Record<PaperId, Pose>> = {
  wide: {
    case: { x: 4, y: 18, z: 36 },
    enrollment: { x: 20, y: 6, z: 8 },
    residence: { x: -16, y: 28, z: -10 },
  },
  compact: {
    case: { x: 0, y: 12, z: 24 },
    enrollment: { x: 12, y: 4, z: 4 },
    residence: { x: -10, y: 16, z: -8 },
  },
};

const INTRO: Record<PaperId, { delay: number; duration: number }> = {
  case: { delay: 0, duration: 760 },
  enrollment: { delay: 90, duration: 640 },
  residence: { delay: 160, duration: 580 },
};

const LINKS: { id: string; field: string; from: string; to: string; papers: [PaperId, PaperId] }[] = [
  { id: "name-left", field: "name", from: "residence-name", to: "case-entry", papers: ["residence", "case"] },
  { id: "id-left", field: "id", from: "residence-id", to: "case-entry", papers: ["residence", "case"] },
  { id: "name-right", field: "name", from: "enrollment-name", to: "case-entry", papers: ["enrollment", "case"] },
  { id: "id-right", field: "id", from: "enrollment-id", to: "case-entry", papers: ["enrollment", "case"] },
];

const PAPERS: {
  id: PaperId;
  office: string;
  title: string;
  label: string;
  fields: Field[];
}[] = [
  {
    id: "residence",
    office: "Harbor Municipal Registry",
    title: "Residence",
    label: "Residence certificate from Harbor Municipal Registry. Shares name and national ID with the sealed case.",
    fields: [
      { label: "Name", value: "Leila Karimi", link: "name", port: "residence-name" },
      { label: "National ID", value: "····", link: "id", port: "residence-id", mono: true },
      { label: "Purpose", value: "Enrollment" },
    ],
  },
  {
    id: "enrollment",
    office: "Northbridge University",
    title: "Enrollment guarantee",
    label: "Enrollment guarantee from Northbridge University. Shares name and national ID with the sealed case.",
    fields: [
      { label: "Name", value: "Leila Karimi", link: "name", port: "enrollment-name" },
      { label: "National ID", value: "····", link: "id", port: "enrollment-id", mono: true },
      { label: "Guarantor", value: "Reza Naderi" },
    ],
  },
  {
    id: "case",
    office: "Casefolio",
    title: "Sealed case",
    label: "Sealed case for Leila Karimi. The residence and the enrollment meet here.",
    fields: [
      { label: "Name", value: "Leila Karimi", link: "name", port: "case-name" },
      { label: "National ID", value: "····", link: "id", port: "case-id", mono: true },
      { label: "Seal", value: "CF-····-····", mono: true },
    ],
  },
];

const LIFT_Z = 150;
const PERSPECTIVE = 1200;

function translate(pose: Pose) {
  return `translate3d(${pose.x}px, ${pose.y}px, ${pose.z}px)`;
}

function readPose(el: HTMLElement): Pose {
  const m = new DOMMatrix(getComputedStyle(el).transform);
  return { x: m.m41, y: m.m42, z: m.m43 };
}

function own(el: HTMLElement) {
  for (const animation of el.getAnimations()) {
    animation.commitStyles();
    animation.cancel();
  }
}

function spring(current: number, target: number, velocity: number, dt: number, k: number, c: number) {
  const acc = -k * (current - target) - c * velocity;
  const nextVelocity = velocity + acc * dt;
  return [current + nextVelocity * dt, nextVelocity] as const;
}

export function HeroConstellation() {
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const slots = useRef<Partial<Record<PaperId, HTMLDivElement | null>>>({});
  const paths = useRef<Record<string, SVGPathElement | null>>({});
  const poseRef = useRef(POSES.wide);
  const scaleRef = useRef(1);
  const hotRef = useRef<PaperId | null>(null);
  const dragRef = useRef<{
    id: PaperId;
    offsetX: number;
    offsetY: number;
    desiredX: number;
    desiredY: number;
  } | null>(null);
  const settleRef = useRef<(id: PaperId, lift: boolean) => void>(() => {});
  const fineRef = useRef(false);
  const reduceRef = useRef(false);
  const pausedRef = useRef(false);
  const kickRef = useRef<() => void>(() => {});

  const [density, setDensity] = useState<"wide" | "compact">("wide");
  const [scale, setScale] = useState(1);
  const [hot, setHot] = useState<PaperId | null>(null);
  const [field, setField] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [invite, setInvite] = useState(false);
  const [paused, setPaused] = useState(false);
  pausedRef.current = paused;

  hotRef.current = hot;

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const scene = sceneRef.current;
    const rig = rigRef.current;
    if (!stage || !scene || !rig) return;

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fineQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    reduceRef.current = reduceQuery.matches;
    fineRef.current = fineQuery.matches;

    const ease =
      getComputedStyle(document.documentElement).getPropertyValue("--ease-out").trim() ||
      "cubic-bezier(0.23, 1, 0.32, 1)";
    const easeBack =
      getComputedStyle(document.documentElement).getPropertyValue("--ease-out-back").trim() ||
      "cubic-bezier(0.34, 1.56, 0.64, 1)";

    let tx = 0;
    let ty = 0;
    let vtx = 0;
    let vty = 0;
    let targetX = 0;
    let targetY = 0;
    let raf = 0;
    let last = 0;

    const measure = () => {
      const rect = scene.getBoundingClientRect();
      const nextDensity = rect.width < 440 ? "compact" : "wide";
      const designed = nextDensity === "compact" ? { w: 360, h: 460 } : { w: 540, h: 500 };
      const nextScale = Math.min(1, (rect.width - 8) / designed.w, (rect.height - 8) / designed.h);
      poseRef.current = POSES[nextDensity];
      scaleRef.current = Number.isFinite(nextScale) && nextScale > 0 ? nextScale : 1;
      setDensity((current) => (current === nextDensity ? current : nextDensity));
      setScale((current) => (Math.abs(current - scaleRef.current) < 0.01 ? current : scaleRef.current));
      return nextDensity;
    };

    const updateLines = () => {
      const svg = svgRef.current;
      if (!svg) return;
      const bounds = scene.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
      for (const link of LINKS) {
        const path = paths.current[link.id];
        const from = stage.querySelector<HTMLElement>(`[data-port="${link.from}"]`);
        const to = stage.querySelector<HTMLElement>(`[data-port="${link.to}"]`);
        if (!path || !from || !to) continue;
        const a = from.getBoundingClientRect();
        const b = to.getBoundingClientRect();
        const x1 = a.left + a.width / 2 - bounds.left;
        const y1 = a.top + a.height / 2 - bounds.top;
        const x2 = b.left + b.width / 2 - bounds.left;
        const y2 = b.top + b.height / 2 - bounds.top;
        const centerX = bounds.width / 2;
        const cx = 2 * centerX - (x1 + x2) / 2;
        const cy = (y1 + y2) / 2 - bounds.height * 0.06;
        path.setAttribute("d", `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`);
      }
    };

    const papersMoving = () => {
      for (const id of ["residence", "enrollment", "case"] as const) {
        const el = slots.current[id];
        if (!el) continue;
        for (const animation of el.getAnimations()) {
          if (animation.playState === "running") return true;
        }
      }
      return false;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      if (!reduceRef.current) {
        [tx, vtx] = spring(tx, targetX, vtx, dt, 200, 28);
        [ty, vty] = spring(ty, targetY, vty, dt, 200, 28);
        rig.style.transform = `rotateX(${tx}deg) rotateY(${ty}deg)`;
      }
      const drag = dragRef.current;
      if (drag) place(drag.id, drag.desiredX, drag.desiredY, LIFT_Z);
      updateLines();
      const tilting = Math.abs(vtx) > 0.015 || Math.abs(vty) > 0.015 || Math.abs(tx - targetX) > 0.04 || Math.abs(ty - targetY) > 0.04;
      const drifting = !reduceRef.current && !pausedRef.current && !document.hidden;
      if (tilting || papersMoving() || dragRef.current || drifting) raf = requestAnimationFrame(tick);
      else raf = 0;
    };

    const kick = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    kickRef.current = kick;

    const playTo = (id: PaperId, pose: Pose, duration: number, easing: string) => {
      const el = slots.current[id];
      if (!el || reduceRef.current) {
        if (el) el.style.transform = translate(pose);
        return;
      }
      own(el);
      const from = readPose(el);
      if (Math.hypot(from.x - pose.x, from.y - pose.y, from.z - pose.z) < 0.6) {
        el.style.transform = translate(pose);
        return;
      }
      el.animate([{ transform: translate(from) }, { transform: translate(pose) }], {
        duration,
        easing,
        fill: "forwards",
      });
      kick();
    };

    const settle = (id: PaperId, lift: boolean) => {
      const pose = poseRef.current[id];
      const el = slots.current[id];
      if (!el) return;
      const from = readPose(el);
      const target = { x: pose.x, y: pose.y, z: lift ? LIFT_Z : pose.z };
      const distance = Math.hypot(from.x - target.x, from.y - target.y, (from.z - target.z) * 0.6);
      const duration = Math.round(Math.min(560, Math.max(280, distance * 2.2)));
      const easing = distance > 40 ? easeBack : ease;
      playTo(id, target, duration, easing);
    };
    settleRef.current = settle;

    measure();
    const initial = poseRef.current;
    const pile = PILE[poseRef.current === POSES.compact ? "compact" : "wide"];
    for (const id of ["case", "enrollment", "residence"] as const) {
      const el = slots.current[id];
      if (!el) continue;
      const pose = initial[id];
      if (reduceRef.current) {
        el.style.transform = translate(pose);
        continue;
      }
      const from = pile[id];
      el.style.transform = translate(from);
      el.animate([{ transform: translate(from) }, { transform: translate(pose) }], {
        duration: INTRO[id].duration,
        delay: INTRO[id].delay,
        easing: ease,
        fill: "both",
      });
    }
    kick();

    const onResize = () => {
      const previous = poseRef.current;
      measure();
      if (dragRef.current) return;
      for (const id of ["residence", "enrollment", "case"] as const) {
        const el = slots.current[id];
        if (!el) continue;
        const before = previous[id];
        const next = poseRef.current[id];
        if (before.x === next.x && before.y === next.y && before.z === next.z) continue;
        own(el);
        const lifted = hotRef.current === id;
        el.style.transform = translate({ x: next.x, y: next.y, z: lifted ? LIFT_Z : next.z });
      }
      updateLines();
    };

    const point = (event: PointerEvent) => {
      const bounds = scene.getBoundingClientRect();
      return {
        x: event.clientX - bounds.left - bounds.width / 2,
        y: event.clientY - bounds.top - bounds.height / 2,
      };
    };

    const place = (id: PaperId, desiredX: number, desiredY: number, z: number) => {
      const el = slots.current[id];
      const paper = el?.querySelector<HTMLElement>(".hero-paper");
      if (!el || !paper) return;
      const scaleNow = scaleRef.current || 1;
      const factor = PERSPECTIVE / (PERSPECTIVE - z * scaleNow);
      let x = desiredX / scaleNow / factor;
      let y = desiredY / scaleNow / factor;
      for (let i = 0; i < 2; i += 1) {
        el.style.transform = translate({ x, y, z });
        const rect = paper.getBoundingClientRect();
        const bounds = scene.getBoundingClientRect();
        const cx = rect.left + rect.width / 2 - bounds.left - bounds.width / 2;
        const cy = rect.top + rect.height / 2 - bounds.top - bounds.height / 2;
        x += (desiredX - cx) / scaleNow / factor;
        y += (desiredY - cy) / scaleNow / factor;
      }
      el.style.transform = translate({ x, y, z });
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!fineRef.current || reduceRef.current) return;
      const bounds = scene.getBoundingClientRect();
      const px = (event.clientX - bounds.left) / bounds.width - 0.5;
      const py = (event.clientY - bounds.top) / bounds.height - 0.5;
      if (!dragRef.current) {
        targetX = Math.max(-8, Math.min(8, -py * 12));
        targetY = Math.max(-10, Math.min(10, px * 16));
        kick();
      }
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${px * 28}px, ${py * 18}px, 0)`;
      }
      const drag = dragRef.current;
      if (!drag || event.pointerId === undefined) return;
      const cursor = point(event);
      drag.desiredX = cursor.x + drag.offsetX;
      drag.desiredY = cursor.y + drag.offsetY;
      place(drag.id, drag.desiredX, drag.desiredY, LIFT_Z);
      kick();
    };

    const endDrag = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const el = slots.current[drag.id];
      if (el?.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
      el?.querySelector(".hero-paper")?.removeAttribute("data-dragging");
      dragRef.current = null;
      setDragging(false);
      const stillOver = event.type === "pointerup" && hotRef.current === drag.id;
      settle(drag.id, stillOver);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!fineRef.current || reduceRef.current || event.button !== 0) return;
      const paper = (event.target as Element | null)?.closest<HTMLElement>(".hero-paper");
      const id = paper?.dataset.id as PaperId | undefined;
      const el = id ? slots.current[id] : null;
      if (!paper || !id || !el) return;
      own(el);
      const cursor = point(event);
      const bounds = scene.getBoundingClientRect();
      const rect = paper.getBoundingClientRect();
      const cx = rect.left + rect.width / 2 - bounds.left - bounds.width / 2;
      const cy = rect.top + rect.height / 2 - bounds.top - bounds.height / 2;
      dragRef.current = { id, offsetX: cx - cursor.x, offsetY: cy - cursor.y, desiredX: cx, desiredY: cy };
      paper.dataset.dragging = "true";
      hotRef.current = id;
      setDragging(true);
      setHot(id);
      targetX = 0;
      targetY = 0;
      place(id, cx, cy, LIFT_Z);
      el.setPointerCapture(event.pointerId);
      kick();
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      if (glowRef.current) glowRef.current.style.transform = "translate3d(0, 0, 0)";
      kick();
    };

    const onFine = () => {
      fineRef.current = fineQuery.matches;
    };
    const onReduce = () => {
      reduceRef.current = reduceQuery.matches;
      if (!reduceRef.current) return;
      targetX = 0;
      targetY = 0;
      rig.style.transform = "none";
      for (const id of ["residence", "enrollment", "case"] as const) {
        const el = slots.current[id];
        if (!el) continue;
        own(el);
        el.style.transform = translate(poseRef.current[id]);
      }
      updateLines();
    };

    scene.addEventListener("pointermove", onPointerMove);
    scene.addEventListener("pointerdown", onPointerDown);
    scene.addEventListener("pointerup", endDrag);
    scene.addEventListener("pointercancel", endDrag);
    scene.addEventListener("pointerleave", onLeave);
    const onVis = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        return;
      }
      kick();
    };
    document.addEventListener("visibilitychange", onVis);
    fineQuery.addEventListener("change", onFine);
    reduceQuery.addEventListener("change", onReduce);
    const observer = new ResizeObserver(onResize);
    observer.observe(scene);

    let inviteTimer = 0;
    let clearTimer = 0;
    const armInvite = (wait: number) => {
      window.clearTimeout(inviteTimer);
      inviteTimer = window.setTimeout(() => {
        if (reduceRef.current || hotRef.current || dragRef.current) {
          armInvite(2800);
          return;
        }
        setInvite(true);
        clearTimer = window.setTimeout(() => {
          setInvite(false);
          armInvite(8000);
        }, 1500);
      }, wait);
    };
    if (!reduceRef.current) armInvite(2800);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      scene.removeEventListener("pointermove", onPointerMove);
      scene.removeEventListener("pointerdown", onPointerDown);
      scene.removeEventListener("pointerup", endDrag);
      scene.removeEventListener("pointercancel", endDrag);
      scene.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      fineQuery.removeEventListener("change", onFine);
      reduceQuery.removeEventListener("change", onReduce);
      window.clearTimeout(inviteTimer);
      window.clearTimeout(clearTimer);
    };
  }, []);

  const previousHot = useRef<PaperId | null>(null);
  useEffect(() => {
    const previous = previousHot.current;
    previousHot.current = hot;
    if (dragRef.current || reduceRef.current) return;
    if (hot && hot !== previous) settleRef.current(hot, true);
    if (previous && previous !== hot) settleRef.current(previous, false);
  }, [hot]);

  useEffect(() => {
    if (!paused) kickRef.current();
  }, [paused]);

  const hint = dragging
    ? "Release, and it files itself."
    : field === "name"
      ? "The name is shared. The rest of each file stays where it is."
      : field === "id"
        ? "The national ID is the other link between the offices."
        : hot === "case"
          ? "Both records meet in the seal."
          : hot
            ? "Only the fields they agreed to share are linked."
            : "Shared fields stay linked.";

  return (
    <div
      ref={stageRef}
      className="hero-stage relative flex h-[26rem] flex-col sm:h-[30rem] md:h-[32rem]"
      data-density={density}
      data-hot={hot ? "true" : "false"}
      data-field={field ?? "all"}
      data-paused={paused ? "true" : "false"}
    >
      <div ref={sceneRef} className="relative min-h-0 w-full flex-1">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div ref={glowRef} className="hero-glow" />
        </div>
        <svg ref={svgRef} className="hero-links pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {LINKS.map((link) => {
            const onThisPaper = hot ? link.papers.includes(hot) : false;
            const linked = onThisPaper && (field === null || field === link.field);
            const showingInvite = invite && !hot && link.field === "name";
            return (
              <path
                key={link.id}
                ref={(node) => {
                  paths.current[link.id] = node;
                }}
                className="hero-link"
                data-hot={linked ? "true" : "false"}
                data-invite={!linked && showingInvite ? "true" : "false"}
              />
            );
          })}
        </svg>
        <div className="hero-fit absolute inset-0" style={{ transform: `scale(${scale})` }}>
          <div ref={rigRef} className="hero-rig">
            {PAPERS.map((paper) => (
              <div
                key={paper.id}
                className="hero-slot"
                data-id={paper.id}
                ref={(node) => {
                  slots.current[paper.id] = node;
                }}
              >
                <div className="hero-float">
                <button
                  type="button"
                  className="hero-paper rounded-xl border border-border bg-card text-left text-foreground"
                  data-id={paper.id}
                  data-hot={hot === paper.id ? "true" : "false"}
                  aria-label={paper.label}
                  onPointerEnter={() => {
                    if (!fineRef.current) return;
                    hotRef.current = paper.id;
                    setHot(paper.id);
                  }}
                  onPointerMove={(event) => {
                    const row = (event.target as Element).closest<HTMLElement>("[data-field]");
                    const next = row?.dataset.field ?? null;
                    setField((current) => (current === next ? current : next));
                  }}
                  onPointerLeave={() => {
                    setField(null);
                    if (!fineRef.current || dragRef.current) return;
                    setHot((current) => {
                      if (current !== paper.id) return current;
                      hotRef.current = null;
                      return null;
                    });
                  }}
                  onFocus={() => {
                    hotRef.current = paper.id;
                    setHot(paper.id);
                  }}
                  onBlur={() => {
                    setField(null);
                    setHot((current) => {
                      if (current !== paper.id) return current;
                      hotRef.current = null;
                      return null;
                    });
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground">{paper.office}</p>
                      <p className="mt-0.5 text-sm font-medium">{paper.title}</p>
                    </div>
                    {paper.id === "case" ? (
                      <span className="mt-0.5 inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-medium text-success">
                        <span className="status-live size-1.5 rounded-full bg-current" />
                        Sealed
                      </span>
                    ) : (
                      <Mark className="size-4 shrink-0 text-muted-foreground" />
                    )}
                  </div>
                  {paper.id === "case" ? <span className="hero-entry" data-port="case-entry" /> : null}
                  <div className="mt-3">
                    {paper.fields.map((field) => (
                      <div
                        key={field.label}
                        className="relative border-t border-border py-1.5"
                        data-field={field.link ?? field.label.toLowerCase()}
                      >
                        {field.port && paper.id !== "case" ? <span className="hero-port" data-port={field.port} /> : null}
                        <p className="text-xs text-muted-foreground">{field.label}</p>
                        <p className={field.mono ? "font-mono text-xs" : "text-sm"}>{field.value}</p>
                      </div>
                    ))}
                  </div>
                </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="grid h-5 grid-cols-[1fr_auto_1fr] items-center">
        <span />
        <p className="text-center text-xs text-muted-foreground" aria-live="polite">
          {hint}
        </p>
        <button
          type="button"
          className="justify-self-end text-xs text-muted-foreground transition-colors duration-150 ease-out fine-bright"
          aria-pressed={paused}
          onClick={() => setPaused((current) => !current)}
        >
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </div>
  );
}
