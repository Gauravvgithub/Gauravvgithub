"use client";
import React, { useEffect, useRef, useState } from "react";

/**
 * Cursor-tracking face for your portfolio (GitHub READMEs can't run JS).
 * Drop into any React / Next.js app:  <EyeTracker />
 * - eyes follow the mouse / touch
 * - random blinking, wanders when idle
 * - click the face to surprise it
 */

const C = {
  head: "#1f2335",
  headEdge: "#7dcfff",
  sclera: "#e6edf3",
  irisA: "#7dcfff",
  irisB: "#bb9af7",
  irisC: "#3b2f6b",
  pupil: "#0d1117",
  shine: "#ffffff",
  brow: "#c0caf5",
  mouth: "#f7768e",
  cheek: "#f7768e",
  glow: "#7dcfff",
} as const;

type Mood = "idle" | "curious" | "surprised";

const EYES = [
  { cx: 146, cy: 128 },
  { cx: 254, cy: 128 },
] as const;
const MAX_X = 17;
const MAX_Y = 15;

export default function EyeTracker({ size = 360 }: { size?: number }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const irisRefs = useRef<(SVGGElement | null)[]>([]);
  const target = useRef({ x: 200, y: 150 });
  const current = useRef([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]);
  const lastMove = useRef(Date.now());
  const [blink, setBlink] = useState(false);
  const [mood, setMood] = useState<Mood>("idle");
  const moodRef = useRef<Mood>("idle");

  const changeMood = (m: Mood) => {
    if (moodRef.current !== m) {
      moodRef.current = m;
      setMood(m);
    }
  };

  // pointer -> svg coordinates
  useEffect(() => {
    const onMove = (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const r = svg.getBoundingClientRect();
      target.current = {
        x: ((clientX - r.left) / r.width) * 400,
        y: ((clientY - r.top) / r.height) * 300,
      };
      lastMove.current = Date.now();
    };
    const mm = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const tm = (e: TouchEvent) => onMove(e.touches[0].clientX, e.touches[0].clientY);
    window.addEventListener("mousemove", mm);
    window.addEventListener("touchmove", tm, { passive: true });
    return () => {
      window.removeEventListener("mousemove", mm);
      window.removeEventListener("touchmove", tm);
    };
  }, []);

  // animation loop: ease the irises toward the target
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const idle = Date.now() - lastMove.current > 4000;
      const t = Date.now() / 1000;
      const tx = idle ? 200 + Math.sin(t * 0.8) * 160 : target.current.x;
      const ty = idle ? 150 + Math.cos(t * 0.6) * 90 : target.current.y;

      EYES.forEach((eye, i) => {
        const dx = tx - eye.cx;
        const dy = ty - eye.cy;
        const k = Math.min(1, Math.hypot(dx, dy) / 90);
        const angle = Math.atan2(dy, dx);
        const goalX = Math.cos(angle) * MAX_X * k;
        const goalY = Math.sin(angle) * MAX_Y * k;
        const cur = current.current[i];
        cur.x += (goalX - cur.x) * 0.15;
        cur.y += (goalY - cur.y) * 0.15;
        irisRefs.current[i]?.setAttribute("transform", `translate(${cur.x.toFixed(2)} ${cur.y.toFixed(2)})`);
      });

      if (moodRef.current !== "surprised") {
        const near = Math.hypot(tx - 200, ty - 150) < 110 && !idle;
        changeMood(near ? "curious" : "idle");
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // random blinking (sometimes a double blink)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const doBlink = (again: boolean) => {
      setBlink(true);
      setTimeout(() => {
        setBlink(false);
        if (again) setTimeout(() => doBlink(false), 140);
      }, 120);
    };
    const schedule = () => {
      timer = setTimeout(() => {
        doBlink(Math.random() < 0.25);
        schedule();
      }, 1800 + Math.random() * 3200);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);

  const surprise = () => {
    changeMood("surprised");
    moodRef.current = "surprised";
    setTimeout(() => {
      moodRef.current = "idle";
      changeMood("idle");
    }, 900);
  };

  const browLift = mood === "surprised" ? -12 : mood === "curious" ? -6 : 0;
  const eyeScale = mood === "surprised" ? 1.12 : 1;
  const mouthPath =
    mood === "surprised"
      ? "M184 222 Q200 250 216 222 Q200 212 184 222 Z"
      : mood === "curious"
        ? "M156 222 Q200 240 244 216"
        : "M150 218 Q200 246 250 218";

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 400 300"
      width={size}
      height={(size * 3) / 4}
      onClick={surprise}
      role="img"
      aria-label="A friendly face whose eyes follow your cursor"
      style={{ cursor: "pointer", userSelect: "none", filter: `drop-shadow(0 0 24px ${C.glow}44)` }}
    >
      <defs>
        <radialGradient id="et-iris" cx="38%" cy="38%" r="75%">
          <stop offset="0" stopColor={C.irisA} />
          <stop offset=".55" stopColor={C.irisB} />
          <stop offset="1" stopColor={C.irisC} />
        </radialGradient>
      </defs>

      <circle cx="200" cy="150" r="122" fill={C.head} stroke={C.headEdge} strokeOpacity=".4" strokeWidth="2" />
      <circle cx="112" cy="182" r="14" fill={C.cheek} opacity=".18" />
      <circle cx="288" cy="182" r="14" fill={C.cheek} opacity=".18" />

      <g
        fill="none"
        stroke={C.brow}
        strokeWidth="5"
        strokeLinecap="round"
        style={{ transform: `translateY(${browLift}px)`, transition: "transform .25s ease" }}
      >
        <path d="M108 86 Q146 70 184 84" />
        <path d="M216 84 Q254 70 292 86" />
      </g>

      {EYES.map((eye, i) => (
        <g
          key={i}
          style={{
            transformBox: "fill-box",
            transformOrigin: "center",
            transform: `scale(${eyeScale}, ${blink ? 0.08 : eyeScale})`,
            transition: "transform .1s ease",
          }}
        >
          <ellipse cx={eye.cx} cy={eye.cy} rx="38" ry="36" fill={C.sclera} stroke={C.headEdge} strokeWidth="2.5" />
          <g ref={(el) => { irisRefs.current[i] = el; }}>
            <circle cx={eye.cx} cy={eye.cy} r="17" fill="url(#et-iris)" />
            <circle cx={eye.cx} cy={eye.cy} r={mood === "surprised" ? 5 : 8} fill={C.pupil} />
            <circle cx={eye.cx - 5} cy={eye.cy - 6} r="3.5" fill={C.shine} opacity=".95" />
          </g>
        </g>
      ))}

      <path
        d={mouthPath}
        fill={mood === "surprised" ? C.mouth : "none"}
        stroke={C.mouth}
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
