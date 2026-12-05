"use client";
/* eslint-disable @next/next/no-img-element -- fotos recortadas posicionadas quadro a quadro */

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  COLORS,
  PRICE_CENTS,
  PRODUCTS,
  SIZES,
  formatBRL,
  type ColorId,
  type Product,
  type Size,
} from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import "./runway.css";

/*
 * Arara da primeira tela: as seis camisetas do drop num anel 3D, a da frente nítida e
 * as de trás desfocadas. Avança sozinha a cada 5 s, gira arrastando e abre a peça de
 * perto. Ao lado, as cores da peça da vez, cada uma com tamanho e sacola.
 *
 * As fotos são renders do Blender (tools/blender/render_tees.py), fundo transparente.
 */

type Look = { product: Product; color: ColorId };

const START: { slug: string; color: ColorId }[] = [
  { slug: "estrela-da-manha", color: "preto" },
  { slug: "eis-me-aqui", color: "offwhite" },
  { slug: "nao-temas", color: "verde-musgo" },
  { slug: "sal-da-terra", color: "branco" },
  { slug: "graca-sobre-graca", color: "marrom" },
  { slug: "ide", color: "preto" },
];
const LOOKS: Look[] = START.map((s) => ({ product: PRODUCTS.find((p) => p.slug === s.slug)!, color: s.color }));

const N = LOOKS.length;
const BODIES = N * Math.ceil(8 / N); // 12: o anel precisa de corpos repetidos
const AR = 1025 / 1100; // largura / altura das fotos (renders 1025 x 1100)
const SPEED = 5000;
const K = 95;
const C = 2 * Math.sqrt(K);
const START_OFFSET = 1.15;
const MOBILE_MAX = 749;

export const teeImage = (slug: string, color: ColorId, side: "front" | "back", small = false) =>
  `/tees/${small ? "sm/" : ""}${slug}__${color}__${side}.webp`;

const mod = (a: number, n: number) => ((a % n) + n) % n;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pad = (n: number) => String(n).padStart(2, "0");

type BodyState = { x: number; v: number; g: number; goal: number; trip: boolean; from: number; blur: number };

type Sim = {
  target: number;
  cur: number;
  vel: number;
  mobile: boolean;
  W: number;
  H: number;
  unit: number;
  raf: number;
  last: number;
  bodies: BodyState[];
  settled: boolean;
};

type Pin = { n: number; x: number; y: number; tip: string };

function pinsFor(product: Product, side: "front" | "back"): Pin[] {
  return side === "back"
    ? [
        { n: 1, x: 50, y: 42, tip: `Estampa · ${product.verseRef}` },
        { n: 2, x: 50, y: 7, tip: "Gola em ribana encorpada" },
        { n: 3, x: 16, y: 30, tip: "Ombro caído, manga larga" },
      ]
    : [
        { n: 1, x: 62, y: 26, tip: "Detalhe no peito" },
        { n: 2, x: 50, y: 7, tip: "Gola em ribana encorpada" },
        { n: 3, x: 40, y: 72, tip: "Malha 100% algodão, 220 g/m²" },
      ];
}

export function RunwayHero() {
  const [index, setIndexState] = useState(0);
  const [tgt, setTgt] = useState(0); // posição inteira do anel (para saber qual corpo está na frente)
  const [colors, setColors] = useState<Record<string, ColorId>>(() =>
    Object.fromEntries(LOOKS.map((l) => [l.product.slug, l.color])),
  );
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [zoom, setZoom] = useState<"closed" | "open" | "closing">("closed");
  const [side, setSide] = useState<"back" | "front">("back");
  const [hotPin, setHotPin] = useState<number | null>(null);
  const [picking, setPicking] = useState<ColorId | null>(null);
  const [sizes, setSizes] = useState<Record<string, Size | undefined>>({});
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState("");
  const [toast, setToast] = useState(0);
  const [sweep, setSweep] = useState(0);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const bodyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lbFigRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const reduceRef = useRef(false);
  const flags = useRef({ dragging: false, panelHover: false, visible: true, engaged: false, suppressUntil: 0 });
  const sim = useRef<Sim>({
    target: 0,
    cur: -START_OFFSET,
    vel: 0,
    mobile: false,
    W: 1,
    H: 1,
    unit: 200,
    raf: 0,
    last: 0,
    bodies: Array.from({ length: BODIES }, (_, a) => ({
      x: mod(a, BODIES) + START_OFFSET,
      v: 0,
      g: mod(a, BODIES) + START_OFFSET,
      goal: mod(a, BODIES),
      trip: false,
      from: 0,
      blur: -1,
    })),
    settled: false,
  });
  const kickRef = useRef<() => void>(() => {});

  const look = LOOKS[index];
  const activeColor = colors[look.product.slug];
  const zoomed = zoom !== "closed";

  /* ---------------------------------------------------------------- navegação */

  const setIndex = useCallback((i: number) => {
    if (i === indexRef.current) return;
    indexRef.current = i;
    setIndexState(i);
    setZoom((z) => (z === "open" ? "closing" : z));
    setPicking(null);
    setHotPin(null);
    setMsg("");
    setRun((r) => r + 1);
    if (!reduceRef.current) setSweep((s) => s + 1);
  }, []);

  const moveTo = useCallback(
    (T: number) => {
      sim.current.target = T;
      setTgt(T);
      setIndex(mod(T, N));
      kickRef.current();
    },
    [setIndex],
  );

  const next = useCallback(() => moveTo(Math.round(sim.current.target) + 1), [moveTo]);
  const prev = useCallback(() => moveTo(Math.round(sim.current.target) - 1), [moveTo]);
  const go = useCallback(
    (i: number) => {
      let d = mod(i - indexRef.current, N);
      if (d > N / 2) d -= N;
      moveTo(Math.round(sim.current.target) + d);
    },
    [moveTo],
  );

  const engage = useCallback(() => {
    flags.current.engaged = true;
    setPlaying(false);
  }, []);

  /* ---------------------------------------------------------------- motor do anel */

  useEffect(() => {
    const stage = stageRef.current!;
    const section = sectionRef.current!;
    const s = sim.current;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceRef.current = mq.matches;
    if (mq.matches) {
      s.cur = s.target;
      s.bodies.forEach((b) => {
        b.x = b.g = b.goal;
      });
    }

    const fs = () => (s.mobile ? 1 : 1.08);

    const measure = () => {
      const isMobile = window.innerWidth <= MOBILE_MAX;
      if (isMobile !== s.mobile) {
        s.mobile = isMobile;
        setMobile(isMobile);
      }
      const r = stage.getBoundingClientRect();
      s.W = r.width;
      s.H = r.height;
      // a peça da frente ocupa um terço da largura no anel; no celular, quase dois terços
      const teeH = isMobile
        ? Math.max(140, Math.min(s.H * 0.8, (s.W * 0.64) / AR))
        : Math.max(160, Math.min((s.H - 70) / 1.08, (s.W * 0.29) / AR));
      stage.style.setProperty("--rw-tee-h", `${Math.round(teeH)}px`);
      s.unit = isMobile ? Math.max(90, s.W * 0.32 * 1.6) : Math.max(120, s.W * 0.3);
      bodyRefs.current.forEach((el) => {
        if (el) el.dataset.w = String(el.offsetWidth || teeH * AR);
      });
      render();
    };

    const put = (a: number, x: number, bottom: number, scale: number, opacity: number, blur: number, z: number) => {
      const el = bodyRefs.current[a];
      if (!el) return;
      const w = Number(el.dataset.w || 0);
      if (x + (w * scale) / 2 < -4 || x - (w * scale) / 2 > s.W + 4) opacity = 0;
      el.style.transform = `translate3d(${x.toFixed(2)}px,${(-bottom).toFixed(2)}px,0) translateX(-50%) scale(${scale.toFixed(4)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(z);
      el.style.visibility = opacity < 0.01 ? "hidden" : "visible";
      el.style.pointerEvents = opacity < 0.5 ? "none" : "auto";
      const b = Math.round(blur * 10) / 10;
      const st = s.bodies[a];
      if (b !== st.blur) {
        st.blur = b;
        el.style.filter = b <= 0.05 ? "" : `blur(${b}px)`;
      }
    };

    const renderRing = () => {
      const { W, H } = s;
      const cx = 0.5 * W;
      const R = 0.62 * W;
      const P = 1.65 * W;
      const floor = H - 40;
      const horizon = 0.36 * H;
      const step = (2 * Math.PI) / BODIES;
      for (let a = 0; a < BODIES; a++) {
        let phi = mod((a - s.cur) * step, 2 * Math.PI);
        if (phi > Math.PI) phi -= 2 * Math.PI;
        const z = R * (1 - Math.cos(phi));
        const persp = P / (P + z);
        const sl = Math.abs(phi) / step;
        const scale = persp * (1 + (fs() - 1) * clamp(1 - sl, 0, 1));
        const x = cx + R * Math.sin(phi) * persp;
        const feet = horizon + (floor - horizon) * persp;
        const blur = sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5);
        const opacity = clamp((Math.cos(phi) + 0.55) / 0.3, 0, 1);
        put(a, x, H - feet, scale, opacity, blur, Math.round(scale * 1000));
      }
    };

    const renderLine = () => {
      const { W } = s;
      const ax = 0.36,
        ay = 26,
        sx = 0.3,
        sy = 20,
        sr = 0.76,
        ex = 0.55,
        d = 4;
      for (let a = 0; a < BODIES; a++) {
        const b = s.bodies[a];
        let k = b.x;
        let e = -1;
        if (b.trip) {
          const u = clamp(Math.abs(b.x - b.from) / Math.max(1e-6, Math.abs(b.goal - b.from)), 0, 1);
          if (b.goal > b.from) {
            if (u < 0.5) e = 2 * u * 1.4;
            else k = b.goal + 2 * (1 - u);
          } else {
            if (u < 0.5) k = b.from + 2 * u;
            else e = 2 * (1 - u) * 1.4;
          }
        } else if (k < 0) e = Math.min(-k, 1.4);
        if (e >= 0) {
          put(a, W * (ax - ex * e), ay - 22 * e, 1 + 0.14 * e, Math.max(0, 1 - 1.05 * e), 4 * Math.min(e, 1), 1100);
        } else {
          const op = k <= d - 1 ? 1 - 0.13 * k : Math.max(0, 0.61 * (d - k));
          put(a, W * (ax + sx * k), ay + sy * k, Math.pow(sr, k), op, Math.min(0.9 * k, 3.2), 1000 - Math.round(10 * k));
        }
      }
    };

    const render = () => {
      if (s.mobile) renderLine();
      else renderRing();
    };

    const stepSim = (dt: number) => {
      const h = dt / 3;
      if (!s.mobile) {
        if (reduceRef.current) {
          s.cur = s.target;
          s.vel = 0;
        } else {
          for (let i = 0; i < 3; i++) {
            const acc = -K * (s.cur - s.target) - C * s.vel;
            s.vel += acc * h;
            s.cur += s.vel * h;
          }
        }
        const done = Math.abs(s.cur - s.target) <= 0.0005 && Math.abs(s.vel) <= 0.0005;
        if (done) {
          s.cur = s.target;
          s.vel = 0;
        }
        return done;
      }
      let done = true;
      for (let a = 0; a < BODIES; a++) {
        const b = s.bodies[a];
        const goal = mod(a - s.target, BODIES);
        if (Math.abs(goal - b.goal) > BODIES / 2) {
          b.trip = true;
          b.from = b.x;
        }
        b.goal = goal;
        if (reduceRef.current) {
          b.x = b.g = goal;
          b.v = 0;
          b.trip = false;
          continue;
        }
        const tau = flags.current.dragging ? 0.016 : b.trip ? 0.1 : 0.03 + 0.04 * Math.min(goal, 4);
        b.g += (goal - b.g) * (1 - Math.exp(-dt / tau));
        if (b.trip) b.g = goal;
        for (let i = 0; i < 3; i++) {
          const acc = -K * (b.x - b.g) - C * b.v;
          b.v += acc * h;
          b.x += b.v * h;
        }
        if (b.trip && Math.abs(b.x - goal) < 0.02) b.trip = false;
        const settled = Math.abs(b.x - goal) <= 0.0006 && Math.abs(b.v) <= 0.0006 && Math.abs(b.g - goal) <= 0.0006;
        if (settled) {
          b.x = b.g = goal;
          b.v = 0;
        } else done = false;
      }
      return done;
    };

    const frame = (t: number) => {
      const dt = s.last ? Math.min(0.034, (t - s.last) / 1000) : 1 / 60;
      s.last = t;
      const done = stepSim(dt);
      render();
      if (done && !flags.current.dragging) {
        s.raf = 0;
        s.last = 0;
        section.classList.add("rw--still");
        return;
      }
      section.classList.remove("rw--still");
      s.raf = requestAnimationFrame(frame);
    };

    const kick = () => {
      if (s.raf || !flags.current.visible || document.hidden) return;
      s.last = 0;
      s.raf = requestAnimationFrame(frame);
    };
    kickRef.current = kick;

    const io = new IntersectionObserver(
      ([e]) => {
        flags.current.visible = e.isIntersecting;
        if (e.isIntersecting) kick();
      },
      { threshold: 0 },
    );
    io.observe(section);

    let resizeT = 0;
    const onResize = () => {
      clearTimeout(resizeT);
      resizeT = window.setTimeout(() => {
        measure();
        kick();
      }, 120);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(stage);
    window.addEventListener("resize", onResize);
    const onVis = () => kick();
    document.addEventListener("visibilitychange", onVis);

    measure();

    // entrada: o anel gira 1,15 passo para o lugar quando a seção aparece
    const revealIO = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        revealIO.disconnect();
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            setRevealed(true);
            if (!mq.matches) setPlaying(true);
            kick();
          }),
        );
      },
      { threshold: 0, rootMargin: "0px 0px -22% 0px" },
    );
    revealIO.observe(section);

    /* --- arraste --- */
    let down: { x: number; y: number; t: number; id: number; samples: { x: number; time: number }[] } | null = null;
    let dragging = false;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      down = { x: e.clientX, y: e.clientY, t: s.target, id: e.pointerId, samples: [{ x: e.clientX, time: e.timeStamp }] };
      dragging = false;
    };
    const onMove = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      if (e.pointerType === "mouse" && e.buttons === 0) return onUp(e);
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      if (!dragging) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          down = null;
          return;
        }
        if (Math.abs(dx) > 8 && Math.abs(dx) > 1.2 * Math.abs(dy)) {
          dragging = true;
          flags.current.dragging = true;
          section.classList.add("is-dragging");
          stage.setPointerCapture(e.pointerId);
        } else return;
      }
      down.samples.push({ x: e.clientX, time: e.timeStamp });
      if (down.samples.length > 6) down.samples.shift();
      s.target = down.t - dx / s.unit;
      kick();
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      const d = down;
      down = null;
      if (!dragging) return;
      dragging = false;
      flags.current.dragging = false;
      flags.current.suppressUntil = performance.now() + 60;
      section.classList.remove("is-dragging");
      if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
      const first = d.samples[0];
      const last = d.samples[d.samples.length - 1];
      const vx = (last.x - first.x) / Math.max(1, last.time - first.time);
      const dx = e.clientX - d.x;
      const from = Math.round(d.t);
      if (s.mobile) {
        if (Math.abs(dx) > 30 || Math.abs(vx) > 0.3) moveTo(from - (dx > 0 ? 1 : -1));
        else moveTo(from);
        return;
      }
      let i = Math.round(s.target - (vx * 160) / s.unit);
      if (i === from && Math.abs(vx) > 0.3) i = from - Math.sign(vx);
      moveTo(clamp(i, from - 2, from + 2));
    };
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);

    /* --- trackpad horizontal --- */
    let acc = 0;
    let lockUntil = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (performance.now() < lockUntil) return;
      acc += e.deltaX;
      if (Math.abs(acc) > 45) {
        if (acc > 0) moveTo(Math.round(s.target) + 1);
        else moveTo(Math.round(s.target) - 1);
        acc = 0;
        lockUntil = performance.now() + 520;
      }
    };
    stage.addEventListener("wheel", onWheel, { passive: false });

    /* --- cursor "Arraste / Ver" --- */
    const cursor = cursorRef.current;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let cx = 0,
      cy = 0,
      tx = 0,
      ty = 0,
      craf = 0,
      cOn = false;
    const cLoop = () => {
      const f = mq.matches ? 1 : 0.18;
      cx += (tx - cx) * f;
      cy += (ty - cy) * f;
      cursor!.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      craf = Math.hypot(tx - cx, ty - cy) > 0.2 ? requestAnimationFrame(cLoop) : 0;
    };
    const onCMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !cursor) return;
      const r = stage.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!cOn) {
        cx = tx;
        cy = ty;
        cOn = true;
        cursor.classList.add("is-on");
      }
      const t = e.target as HTMLElement;
      const front = t.closest<HTMLElement>("[data-rw-front='true']");
      const other = t.closest("[data-rw-go]");
      cursor.classList.toggle("is-view", !!front && !flags.current.dragging);
      cursor.classList.toggle("is-link", !!other && !front && !flags.current.dragging);
      if (!craf) craf = requestAnimationFrame(cLoop);
    };
    const onCLeave = () => {
      cOn = false;
      cursor?.classList.remove("is-on", "is-view", "is-link");
    };
    if (fine && cursor) {
      section.classList.add("rw--cursor");
      stage.addEventListener("pointermove", onCMove);
      stage.addEventListener("pointerleave", onCLeave);
    }

    return () => {
      cancelAnimationFrame(s.raf);
      cancelAnimationFrame(craf);
      s.raf = 0;
      io.disconnect();
      revealIO.disconnect();
      ro.disconnect();
      clearTimeout(resizeT);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("pointermove", onCMove);
      stage.removeEventListener("pointerleave", onCLeave);
    };
  }, [moveTo]);

  /* ---------------------------------------------------------------- autoplay */

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => {
      const f = flags.current;
      if (f.visible && !f.dragging && !document.hidden && !f.panelHover && zoom === "closed" && !f.engaged) next();
      else setRun((r) => r + 1);
    }, SPEED);
    return () => clearTimeout(t);
  }, [playing, run, zoom, next]);

  /* ---------------------------------------------------------------- popup "ver peça" */

  const frontBodyImg = () => {
    const a = mod(Math.round(sim.current.cur), BODIES);
    return bodyRefs.current[a]?.querySelector("img") ?? null;
  };

  useLayoutEffect(() => {
    const fig = lbFigRef.current;
    const src = frontBodyImg();
    if (!fig || !src || reduceRef.current) return;
    const a = src.getBoundingClientRect();
    if (zoom === "open") {
      fig.style.transition = "none";
      const b = fig.getBoundingClientRect();
      fig.style.transformOrigin = "0 100%";
      fig.style.transform = `translate3d(${a.left - b.left}px,${a.bottom - b.bottom}px,0) scale(${a.height / b.height})`;
      void fig.offsetWidth;
      fig.style.transition = "";
      fig.style.transform = "";
    } else if (zoom === "closing") {
      fig.style.transform = "";
      const b = fig.getBoundingClientRect();
      fig.style.transformOrigin = "0 100%";
      fig.style.transform = `translate3d(${a.left - b.left}px,${a.bottom - b.bottom}px,0) scale(${a.height / b.height})`;
    }
  }, [zoom]);

  useEffect(() => {
    if (zoom !== "closing") return;
    const t = window.setTimeout(() => setZoom("closed"), reduceRef.current ? 0 : 700);
    return () => clearTimeout(t);
  }, [zoom]);

  const openZoom = () => {
    engage();
    setHotPin(null);
    setSide("back");
    setZoom("open");
  };
  const closeZoom = () => setZoom((z) => (z === "open" ? "closing" : z));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (picking) setPicking(null);
      else closeZoom();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picking]);

  /* ---------------------------------------------------------------- toast */

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(0), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  /* ---------------------------------------------------------------- sacola */

  const lineKey = (c: ColorId) => `${look.product.slug}-${c}`;

  const addToBag = (c: ColorId) => {
    const size = sizes[lineKey(c)];
    if (!size) {
      setMsg("Escolha um tamanho para adicionar.");
      return;
    }
    useCart.getState().add({ slug: look.product.slug, color: c, size });
    useCart.getState().setOpen(false);
    setAdded((a) => ({ ...a, [lineKey(c)]: true }));
    setPicking(null);
    setMsg("");
    setToast(Date.now());
    if (!reduceRef.current) navigator.vibrate?.(12);
  };

  const selectColor = (c: ColorId) => {
    engage();
    setColors((m) => ({ ...m, [look.product.slug]: c }));
  };

  /* ---------------------------------------------------------------- marcação */

  const pins = pinsFor(look.product, side);
  const stageLabel = "Drop 01: use as setas ou arraste para trocar de peça";

  return (
    <section
      ref={sectionRef}
      aria-label="Drop 01: Estrela da Manhã"
      className={`rw rw--still ${revealed ? "is-revealed" : ""} ${zoomed ? "rw--zoom" : ""} ${playing ? "is-playing" : ""} ${picking && mobile ? "rw--picking" : ""}`}
      style={{ "--rw-progress": ((index + 1) / N).toFixed(3) } as React.CSSProperties}
    >
      <div className="rw__grid">
        <div className="rw__left">
          <div className="rw__head">
            <div className="rw__intro">
              <h1 className="rw__title display">Vista o que você crê.</h1>
              <p className="rw__sub">
                Drop 01, seis peças oversized com a estampa nas costas. Toque na camiseta da frente para ver de perto.
              </p>
            </div>
            <span className="sr-only" aria-live="polite" aria-atomic="true">
              {`Peça ${index + 1}: ${look.product.name}`}
            </span>
          </div>

          <div
            ref={stageRef}
            className={`rw__stage ${sweep ? "is-sweep" : ""}`}
            tabIndex={0}
            role="region"
            aria-roledescription="carrossel"
            aria-label={stageLabel}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                next();
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                prev();
              }
            }}
          >
            <div className="rw__actors">
              {Array.from({ length: BODIES }, (_, a) => {
                const l = LOOKS[a % N];
                const c = colors[l.product.slug];
                const rank = mod(a - tgt, BODIES);
                const k = rank > BODIES / 2 ? rank - BODIES : rank;
                const isFront = a % N === index && k === 0;
                return (
                  <div
                    key={a}
                    ref={(el) => {
                      bodyRefs.current[a] = el;
                    }}
                    className="rw__model"
                    aria-hidden={isFront || Math.abs(k) > 2 ? true : undefined}
                  >
                    <span className="rw__shadow" />
                    <div className="rw__figure">
                      <img
                        key={c}
                        src={teeImage(l.product.slug, c, "back")}
                        alt=""
                        width={1025}
                        height={1100}
                        draggable={false}
                        loading={a < N ? "eager" : "lazy"}
                        decoding="async"
                        fetchPriority={a === 0 ? "high" : undefined}
                        className="rw__img"
                      />
                      <button
                        type="button"
                        className="rw__hit"
                        data-rw-go={a}
                        data-rw-front={isFront ? "true" : "false"}
                        tabIndex={isFront || (k !== 0 && Math.abs(k) <= 2) ? 0 : -1}
                        aria-label={isFront ? `Ver de perto: ${l.product.name}` : `Peça ${(a % N) + 1}: ${l.product.name}`}
                        onClick={() => {
                          if (performance.now() < flags.current.suppressUntil) return;
                          const kk = Math.round(
                            (() => {
                              const r = mod(a - sim.current.target, BODIES);
                              return r > BODIES / 2 ? r - BODIES : r;
                            })(),
                          );
                          if (kk === 0) openZoom();
                          else moveTo(Math.round(sim.current.target) + kk);
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <span className="rw__sweep" key={`sw${sweep}`} aria-hidden="true" />
            <span ref={cursorRef} className="rw__cursor" aria-hidden="true">
              <span className="rw__cursor-in">
                <span className="rw__cursor-label rw__cursor-drag">Arraste</span>
                <span className="rw__cursor-label rw__cursor-view">Ver</span>
              </span>
            </span>
            <span className="rw__walk" aria-hidden="true">
              <span className="rw__walk-line" />
            </span>
          </div>

          <div className="rw__controls">
            <button type="button" className="rw__icon rw__prev" onClick={prev} aria-label="Peça anterior">
              <svg width="26" height="14" viewBox="0 0 26 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M25 7H1M7 1L1 7l6 6" />
              </svg>
            </button>
            <div className="rw__ticks">
              {LOOKS.map((l, i) => (
                <button
                  key={l.product.slug}
                  type="button"
                  className={`rw__tick ${i < index ? "is-past" : ""} ${i === index ? "is-run" : ""}`}
                  aria-current={i === index}
                  aria-label={`Peça ${i + 1}: ${l.product.name}`}
                  onClick={() => go(i)}
                >
                  <span className="rw__tick-bar">
                    {i === index && <span key={run} className="rw__tick-fill" />}
                  </span>
                  <span className="rw__tick-label">
                    {pad(i + 1)}
                    {i === index && <span className="rw__tick-name">&nbsp;&nbsp;{l.product.name}</span>}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="rw__icon rw__auto"
              aria-pressed={playing}
              aria-label={playing ? "Pausar" : "Tocar"}
              onClick={() => {
                if (!playing) flags.current.engaged = false;
                setPlaying((p) => !p);
                setRun((r) => r + 1);
              }}
            >
              {playing ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M6.5 4.5h3.5v15H6.5zM14 4.5h3.5v15H14z" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M7 4.5v15l12.5-7.5z" />
                </svg>
              )}
            </button>
            <button type="button" className="rw__icon rw__next" onClick={next} aria-label="Próxima peça">
              <svg width="26" height="14" viewBox="0 0 26 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M1 7h24M19 1l6 6-6 6" />
              </svg>
            </button>
          </div>

          {/* ver de perto */}
          <div
            className={`rw__lb ${zoom === "open" ? "is-open" : ""}`}
            role="dialog"
            aria-label="Ver peça"
            aria-hidden={zoom !== "open"}
            onClick={(e) => {
              if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains("rw__lb-stage")) closeZoom();
            }}
          >
            {zoomed && (
              <>
                <div className="rw__lb-stage">
                  <div ref={lbFigRef} className="rw__lb-model">
                    <span className="rw__shadow" />
                    <img
                      key={`${activeColor}-${side}`}
                      src={teeImage(look.product.slug, activeColor, side)}
                      alt={`${look.product.name}, ${COLORS[activeColor].name}, ${side === "back" ? "costas" : "frente"}`}
                      width={1025}
                      height={1100}
                      className="rw__lb-img"
                      draggable={false}
                    />
                    <div className="rw__pins">
                      {pins.map((p) => (
                        <button
                          key={`${side}-${p.n}`}
                          type="button"
                          className={`rw__pin ${hotPin === p.n ? "is-hot" : ""}`}
                          style={{ left: `${p.x}%`, top: `${p.y}%`, "--pi": p.n } as React.CSSProperties}
                          data-tip={p.tip}
                          aria-label={`${p.n}: ${p.tip}`}
                          onClick={() => setHotPin((h) => (h === p.n ? null : p.n))}
                        >
                          <span className="rw__pin-dot">{p.n}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="rw__lb-top">
                  <p className="rw__lb-cap">
                    <span className="rw__lb-kicker">Peça {pad(index + 1)}</span>
                    <span className="rw__lb-name">
                      {look.product.name} · {COLORS[activeColor].name}
                    </span>
                  </p>
                  <div className="rw__lb-actions">
                    <div className="rw__seg" role="group" aria-label="Lado da peça">
                      {(["back", "front"] as const).map((sd) => (
                        <button
                          key={sd}
                          type="button"
                          aria-pressed={side === sd}
                          onClick={() => {
                            setSide(sd);
                            setHotPin(null);
                          }}
                        >
                          {sd === "back" ? "Costas" : "Frente"}
                        </button>
                      ))}
                    </div>
                    <button type="button" className="rw__lb-close" onClick={closeZoom} aria-label="Fechar">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                        <path d="M5 5l14 14M19 5L5 19" />
                      </svg>
                    </button>
                  </div>
                </div>
                <p className="rw__lb-hint">Toque nos pontos para ver os detalhes</p>
              </>
            )}
          </div>
        </div>

        {/* nesta peça */}
        <aside
          className="rw__panel"
          aria-label="Nesta peça"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") flags.current.panelHover = true;
          }}
          onPointerLeave={() => {
            flags.current.panelHover = false;
            setRun((r) => r + 1);
          }}
        >
          <div className="rw__panel-inner">
            <div className="rw__panel-head">
              <h2 className="rw__panel-title">Nesta peça</h2>
              <span key={index} className="rw__label rw__swap">
                {look.product.colors.length} cores
              </span>
            </div>
            <div key={index} className="rw__look-panel is-in">
              <div className="rw__mhead">
                <span className="rw__mhead-title">{look.product.name}</span>
                <span className="rw__label">{look.product.colors.length} cores</span>
              </div>
              <ul className="rw__items" role="list">
                {look.product.colors.map((c, i) => {
                  const key = lineKey(c);
                  const isAdded = !!added[key];
                  const isPicking = picking === c;
                  const sel = sizes[key];
                  return (
                    <li
                      key={c}
                      className={`rw__item ${c === activeColor ? "is-hot" : ""} ${isPicking ? "is-picking" : ""} ${isAdded ? "is-added" : ""}`}
                      style={{ "--i": i + 1 } as React.CSSProperties}
                    >
                      <button
                        type="button"
                        className="rw__media"
                        onClick={() => selectColor(c)}
                        aria-label={`Mostrar ${look.product.name} em ${COLORS[c].name}`}
                        aria-pressed={c === activeColor}
                      >
                        <img src={teeImage(look.product.slug, c, "back", true)} alt="" width={224} height={240} loading="lazy" decoding="async" />
                        <span className="rw__swatch" style={{ background: COLORS[c].fabric }} />
                      </button>
                      <div className="rw__info">
                        <span className="rw__type">{look.product.name}</span>
                        <button type="button" className="rw__name" onClick={() => selectColor(c)}>
                          {COLORS[c].name}
                        </button>
                        <span className="rw__price tabular">{formatBRL(PRICE_CENTS)}</span>
                      </div>
                      <button
                        type="button"
                        className="rw__add"
                        aria-expanded={isAdded ? undefined : isPicking}
                        aria-controls={`rw-pick-${key}`}
                        aria-label={isAdded ? `Na sacola: ${look.product.name} ${COLORS[c].name}` : `Escolher tamanho: ${look.product.name} ${COLORS[c].name}`}
                        onClick={() => {
                          engage();
                          if (isAdded) return;
                          setMsg("");
                          setPicking(isPicking ? null : c);
                        }}
                      >
                        <svg className="rw__add-plus" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                          <path d="M12 4v16M4 12h16" />
                        </svg>
                        <svg className="rw__add-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                          <path d="M4.5 12.5l5 5L19.5 7" />
                        </svg>
                      </button>

                      {isPicking && (
                        <div id={`rw-pick-${key}`} className="rw__picker">
                          {mobile && <button type="button" className="rw__pick-scrim" aria-hidden="true" tabIndex={-1} onClick={() => setPicking(null)} />}
                          <div className="rw__picker-sheet">
                            <div className="rw__picker-head">
                              <img src={teeImage(look.product.slug, c, "back", true)} alt="" width={112} height={120} />
                              <div>
                                <p className="rw__picker-title">
                                  {look.product.name} · {COLORS[c].name}
                                </p>
                                <p className="rw__picker-price tabular">{formatBRL(PRICE_CENTS)}</p>
                              </div>
                              <button type="button" className="rw__picker-close" onClick={() => setPicking(null)} aria-label="Fechar">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                                  <path d="M5 5l14 14M19 5L5 19" />
                                </svg>
                              </button>
                            </div>
                            <fieldset className="rw__opt">
                              <legend className="rw__opt-name">Tamanho</legend>
                              <div className="rw__opt-values">
                                {SIZES.map((sz) => (
                                  <label key={sz} className="rw__pill">
                                    <input
                                      type="radio"
                                      name={`rw-size-${key}`}
                                      value={sz}
                                      checked={sel === sz}
                                      onChange={() => {
                                        setSizes((m) => ({ ...m, [key]: sz }));
                                        setMsg("");
                                      }}
                                    />
                                    <span className="rw__pill-label">{sz}</span>
                                  </label>
                                ))}
                              </div>
                            </fieldset>
                            <button type="button" className="rw__confirm" disabled={!sel} onClick={() => addToBag(c)}>
                              {sel ? `Adicionar à sacola · ${sel}` : "Escolha o tamanho"}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="rw__bundle">
                <p className="rw__msg" role="status" aria-live="polite" hidden={!msg}>
                  {msg}
                </p>
                <div className="rw__bundle-row">
                  <div className="rw__bundle-copy">
                    <span className="rw__bundle-title">
                      {look.product.name} · {COLORS[activeColor].name}
                    </span>
                    <span className="rw__bundle-note">100% algodão · P ao XGG</span>
                  </div>
                  <strong className="rw__bundle-price tabular">{formatBRL(PRICE_CENTS)}</strong>
                </div>
                <Link href={`/produto/${look.product.slug}?cor=${activeColor}`} className="rw__cta">
                  <span>Ver a peça completa</span>
                  <svg width="22" height="12" viewBox="0 0 26 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 7h24M19 1l6 6-6 6" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className={`rw__toast ${toast ? "is-on" : ""}`} role="status" aria-live="polite">
        {toast ? (
          <>
            Peça na sacola.
            <button type="button" onClick={() => useCart.getState().setOpen(true)}>
              Ver sacola
            </button>
          </>
        ) : null}
      </div>
    </section>
  );
}
