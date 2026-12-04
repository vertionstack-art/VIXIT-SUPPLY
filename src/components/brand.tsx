import type { CSSProperties } from "react";

/** Estrela de quatro pontas, alongada na vertical. O símbolo do drop (Ap 22:16). */
export function StarPath({ cx = 0, cy = 0, r = 50, stretch = 1.6, waist = 0.16 }: {
  cx?: number;
  cy?: number;
  r?: number;
  stretch?: number;
  waist?: number;
}) {
  const v = r * stretch;
  const w = r * waist;
  const d = [
    `M ${cx} ${cy - v}`,
    `C ${cx + w * 0.6} ${cy - w * 2.2}, ${cx + w * 2.2} ${cy - w * 0.6}, ${cx + r} ${cy}`,
    `C ${cx + w * 2.2} ${cy + w * 0.6}, ${cx + w * 0.6} ${cy + w * 2.2}, ${cx} ${cy + v}`,
    `C ${cx - w * 0.6} ${cy + w * 2.2}, ${cx - w * 2.2} ${cy + w * 0.6}, ${cx - r} ${cy}`,
    `C ${cx - w * 2.2} ${cy - w * 0.6}, ${cx - w * 0.6} ${cy - w * 2.2}, ${cx} ${cy - v}`,
    "Z",
  ].join(" ");
  return <path d={d} />;
}

export function StarIcon({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="-50 -80 100 160" className={className} style={style} aria-hidden="true" fill="currentColor">
      <StarPath r={50} stretch={1.6} waist={0.14} />
    </svg>
  );
}

type LogoProps = {
  variant?: "full" | "mark";
  className?: string;
  label?: string;
};

/** Logo como máscara: herda `color` do elemento pai. */
export function Logo({ variant = "full", className = "", label = "VIXIT SUPPLY" }: LogoProps) {
  const src = variant === "full" ? "/brand/vixit-logo.png" : "/brand/vixit-v.png";
  const ratio = variant === "full" ? "764 / 391" : "900 / 1040";
  return (
    <span
      role="img"
      aria-label={label}
      className={`logo-mask inline-block ${className}`}
      style={{ ["--logo" as string]: `url(${src})`, aspectRatio: ratio }}
    />
  );
}

export function ArrowRight({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3 10h13M11 4.5 16.5 10 11 15.5" strokeLinecap="square" />
    </svg>
  );
}

export function BagIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M5 8h14l-1 12H6L5 8Z" strokeLinejoin="round" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

export function CloseIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function MenuIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3 8h18M3 16h18" />
    </svg>
  );
}

export function PlusIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M10 3v14M3 10h14" />
    </svg>
  );
}

export function MinusIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3 10h14" />
    </svg>
  );
}

export function RotateIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M16 10a6 6 0 1 1-1.8-4.3" />
      <path d="M16 3.5V6.5h-3" strokeLinecap="square" />
    </svg>
  );
}
