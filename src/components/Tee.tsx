"use client";

import { useId } from "react";
import { COLORS, type ColorId, type PrintId } from "@/lib/catalog";
import { PrintArt } from "./prints";

/*
 * Camiseta oversized desenhada em SVG: ombro caído, corpo quadrado, manga até o cotovelo.
 * Uma única silhueta; a gola muda entre frente e costas. Sombreamento em camadas
 * recortadas pela silhueta para a malha ganhar volume em qualquer cor.
 */

export const BODY =
  "M238 44 Q175 50 122 72 L12 218 L92 270 L114 240 L108 620 Q300 640 492 620 L486 240 L508 270 L588 218 L478 72 Q425 50 362 44 Z";

const NECK_FRONT = "M238 44 C262 100, 338 100, 362 44";
const NECK_BACK = "M238 44 C266 64, 334 64, 362 44";

type TeeProps = {
  color: ColorId;
  print?: PrintId;
  side?: "front" | "back";
  className?: string;
  title?: string;
  /** Sem o sombreamento pintado: usado como textura da cena 3D, onde a luz é real. */
  flat?: boolean;
};

export function Tee({ color, print, side = "front", className, title, flat = false }: TeeProps) {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, "");
  const uid = `t${raw}`;
  const c = COLORS[color];
  const shade = c.dark ? 0.55 : 0.2;
  const light = c.dark ? 0.09 : 0.35;

  return (
    <svg
      viewBox="0 0 600 660"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={`clip-${uid}`}>
          <path d={BODY} />
        </clipPath>
        <linearGradient id={`side-${uid}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity={shade} />
          <stop offset="0.2" stopColor="#000" stopOpacity={shade * 0.15} />
          <stop offset="0.5" stopColor="#fff" stopOpacity={light * 0.35} />
          <stop offset="0.8" stopColor="#000" stopOpacity={shade * 0.15} />
          <stop offset="1" stopColor="#000" stopOpacity={shade} />
        </linearGradient>
        <linearGradient id={`vert-${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={light * 0.5} />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.9" stopColor="#000" stopOpacity={shade * 0.25} />
          <stop offset="1" stopColor="#000" stopOpacity={shade * 0.55} />
        </linearGradient>
        <filter id={`soft-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id={`fold-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={`fabric-${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.16 0" />
        </filter>
      </defs>

      {title && <title>{title}</title>}

      <path d={BODY} fill={c.fabric} />

      <g clipPath={flat ? undefined : `url(#clip-${uid})`}>
        {/* textura da malha */}
        <rect x="0" y="0" width="600" height="660" filter={`url(#fabric-${uid})`} opacity={c.dark ? 0.7 : 0.45} />

        {!flat && (
        <>
        {/* volume lateral e vertical */}
        <rect x="0" y="0" width="600" height="660" fill={`url(#side-${uid})`} />
        <rect x="0" y="0" width="600" height="660" fill={`url(#vert-${uid})`} />

        {/* dobras: axilas, cintura, barra */}
        <g filter={`url(#fold-${uid})`} fill="none" stroke="#000" strokeOpacity={shade * 0.55} strokeWidth="10" strokeLinecap="round">
          <path d="M126 262 Q170 300 158 380" />
          <path d="M474 262 Q430 300 442 380" />
          <path d="M150 560 Q230 540 270 600" strokeOpacity={shade * 0.35} />
          <path d="M452 548 Q380 556 350 604" strokeOpacity={shade * 0.35} />
          <path d="M40 222 Q70 236 96 262" strokeOpacity={shade * 0.4} />
          <path d="M560 222 Q530 236 504 262" strokeOpacity={shade * 0.4} />
        </g>
        <g filter={`url(#soft-${uid})`} fill="#fff" opacity={light * 0.55}>
          <ellipse cx="300" cy="230" rx="120" ry="70" />
          <ellipse cx="190" cy="140" rx="40" ry="26" />
          <ellipse cx="410" cy="140" rx="40" ry="26" />
        </g>
        </>
        )}

        {/* costura do ombro caído */}
        <g fill="none" stroke="#000" strokeOpacity={shade * 0.5} strokeWidth="1.6">
          {/* no 3D (flat) a cava do molde é mais funda */}
          <path d={flat ? "M128 76 Q110 180 118 290" : "M128 76 Q110 160 116 238"} />
          <path d={flat ? "M472 76 Q490 180 482 290" : "M472 76 Q490 160 484 238"} />
        </g>
        {/* pespontos de barra e manga */}
        <g fill="none" stroke="#000" strokeOpacity={shade * 0.5} strokeWidth="1.2" strokeDasharray="5 4">
          <path d="M110 604 Q300 624 490 604" />
          {!flat && <path d="M22 226 L98 274" />}
          {!flat && <path d="M578 226 L502 274" />}
        </g>

        {print && <PrintArt id={print} side={side} ink={c.ink} uid={uid} />}
      </g>

      {/* gola */}
      {side === "front" ? (
        <>
          <path d={`M238 44 C266 64, 334 64, 362 44 C338 100, 262 100, 238 44 Z`} fill="#000" opacity={c.dark ? 0.55 : 0.22} />
          <path d={NECK_FRONT} fill="none" stroke={c.fabric} strokeWidth="15" strokeLinecap="round" />
          <path d={NECK_FRONT} fill="none" stroke="#000" strokeOpacity={shade * 0.55} strokeWidth="15" strokeLinecap="round" />
          <path d="M246 52 C268 96, 332 96, 354 52" fill="none" stroke="#000" strokeOpacity={shade * 0.5} strokeWidth="1" />
        </>
      ) : (
        <>
          <path d={NECK_BACK} fill="none" stroke={c.fabric} strokeWidth="14" strokeLinecap="round" />
          <path d={NECK_BACK} fill="none" stroke="#000" strokeOpacity={shade * 0.45} strokeWidth="14" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
