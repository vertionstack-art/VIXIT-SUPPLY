import type { CSSProperties } from "react";
import { StarPath } from "./brand";
import type { PrintId } from "@/lib/catalog";

/*
 * Estampas PROVISÓRIAS desenhadas em SVG para o site funcionar antes das artes finais.
 * Quando as artes reais chegarem, elas entram como imagem no lugar destes desenhos
 * (veja `printFiles` em src/lib/catalog.ts).
 */

const display = (wdth = 125, weight = 800): CSSProperties => ({
  fontFamily: "var(--font-display)",
  fontVariationSettings: `"wdth" ${wdth}`,
  fontWeight: weight,
});
const gothic: CSSProperties = { fontFamily: "var(--font-gothic)" };
const mono: CSSProperties = { fontFamily: "var(--font-mono)", letterSpacing: "0.14em" };

type P = { ink: string; uid: string };

/* ---------- costas (área 270 x 360) ---------- */

function EstrelaBack({ ink }: P) {
  return (
    <g fill={ink}>
      <ellipse cx="135" cy="168" rx="122" ry="34" fill="none" stroke={ink} strokeWidth="1.4" transform="rotate(-14 135 168)" opacity="0.75" />
      <StarPath cx={135} cy={168} r={60} stretch={2.3} waist={0.13} />
      <StarPath cx={208} cy={64} r={15} stretch={1.8} waist={0.15} />
      <StarPath cx={58} cy={258} r={8} stretch={1.8} waist={0.15} />
      <text x="135" y="338" textAnchor="middle" fontSize="20" textLength="252" lengthAdjust="spacingAndGlyphs" style={display()}>
        ESTRELA DA MANHÃ
      </text>
      <text x="135" y="356" textAnchor="middle" fontSize="8.5" style={mono}>
        APOCALIPSE 22:16
      </text>
    </g>
  );
}

function EisMeAquiBack({ ink }: P) {
  return (
    <g fill={ink}>
      <StarPath cx={135} cy={26} r={9} stretch={1.9} waist={0.15} />
      <text x="135" y="128" textAnchor="middle" fontSize="84" style={gothic}>Eis-me</text>
      <text x="135" y="226" textAnchor="middle" fontSize="104" style={gothic}>aqui</text>
      <rect x="20" y="252" width="230" height="1.2" />
      <text x="135" y="280" textAnchor="middle" fontSize="17" textLength="230" lengthAdjust="spacingAndGlyphs" style={display()}>
        ENVIA-ME A MIM
      </text>
      <rect x="20" y="292" width="230" height="1.2" />
      <text x="135" y="318" textAnchor="middle" fontSize="9" style={mono}>ISAÍAS 6:8</text>
    </g>
  );
}

function NaoTemasBack({ ink }: P) {
  return (
    <g fill={ink}>
      {[2, 1, 0].map((i) => (
        <g key={i} opacity={i === 0 ? 1 : 0.55 - i * 0.18} fill={i === 0 ? ink : "none"} stroke={i === 0 ? "none" : ink} strokeWidth="1.1" transform={`translate(0 ${i * 22})`}>
          <text x="135" y="104" textAnchor="middle" fontSize="96" textLength="236" lengthAdjust="spacingAndGlyphs" style={display()}>NÃO</text>
          <text x="135" y="178" textAnchor="middle" fontSize="70" textLength="250" lengthAdjust="spacingAndGlyphs" style={display()}>TEMAS</text>
        </g>
      ))}
      <text x="135" y="268" textAnchor="middle" fontSize="14" textLength="236" lengthAdjust="spacingAndGlyphs" style={display()}>
        PORQUE EU SOU CONTIGO
      </text>
      <StarPath cx={135} cy={300} r={7} stretch={1.9} waist={0.15} />
      <text x="135" y="336" textAnchor="middle" fontSize="9" style={mono}>ISAÍAS 41:10</text>
    </g>
  );
}

function SalDaTerraBack({ ink, uid }: P) {
  const pathId = `sal-${uid}`;
  return (
    <g fill={ink}>
      <defs>
        <path id={pathId} d="M 135 160 m -96 0 a 96 96 0 1 1 192 0 a 96 96 0 1 1 -192 0" />
      </defs>
      <circle cx="135" cy="160" r="116" fill="none" stroke={ink} strokeWidth="2.4" />
      <circle cx="135" cy="160" r="78" fill="none" stroke={ink} strokeWidth="1.2" />
      <text fontSize="17" style={display(118)}>
        <textPath href={`#${pathId}`} startOffset="0" textLength="590" lengthAdjust="spacingAndGlyphs">
          SAL DA TERRA • LUZ DO MUNDO • SAL DA TERRA • LUZ DO MUNDO •
        </textPath>
      </text>
      <StarPath cx={135} cy={160} r={34} stretch={1.75} waist={0.14} />
      <text x="135" y="314" textAnchor="middle" fontSize="15" textLength="220" lengthAdjust="spacingAndGlyphs" style={display()}>
        VÓS SOIS O SAL DA TERRA
      </text>
      <text x="135" y="336" textAnchor="middle" fontSize="9" style={mono}>MATEUS 5:13</text>
    </g>
  );
}

function GracaBack({ ink }: P) {
  return (
    <g fill={ink}>
      <rect x="8" y="8" width="254" height="344" fill="none" stroke={ink} strokeWidth="1.6" />
      <rect x="15" y="15" width="240" height="330" fill="none" stroke={ink} strokeWidth="0.7" />
      <StarPath cx={135} cy={46} r={10} stretch={1.9} waist={0.15} />
      <text x="135" y="134" textAnchor="middle" fontSize="76" style={gothic}>Graça</text>
      <text x="135" y="166" textAnchor="middle" fontSize="13" textLength="96" lengthAdjust="spacingAndGlyphs" style={display()}>SOBRE</text>
      <text x="135" y="236" textAnchor="middle" fontSize="76" style={gothic}>Graça</text>
      <text x="135" y="282" textAnchor="middle" fontSize="7.6" style={mono}>TODOS NÓS RECEBEMOS DA</text>
      <text x="135" y="295" textAnchor="middle" fontSize="7.6" style={mono}>SUA PLENITUDE, E GRAÇA</text>
      <text x="135" y="308" textAnchor="middle" fontSize="7.6" style={mono}>SOBRE GRAÇA.</text>
      <text x="135" y="332" textAnchor="middle" fontSize="9" style={mono}>JOÃO 1:16</text>
    </g>
  );
}

const IDE_STARS: [number, number, number][] = [
  [30, 28, 5], [82, 52, 3], [150, 22, 4], [214, 44, 6], [246, 98, 3], [22, 96, 3],
  [118, 74, 2.5], [184, 82, 2.5], [58, 128, 2.5], [230, 140, 2.5],
];

function IdeBack({ ink }: P) {
  return (
    <g fill={ink}>
      <polyline points="30,28 82,52 118,74 150,22 214,44 246,98" fill="none" stroke={ink} strokeWidth="0.8" opacity="0.7" />
      {IDE_STARS.map(([x, y, r], i) => (
        <StarPath key={i} cx={x} cy={y} r={r} stretch={1.8} waist={0.16} />
      ))}
      <text x="135" y="262" textAnchor="middle" fontSize="150" textLength="252" lengthAdjust="spacingAndGlyphs" style={display()}>IDE</text>
      <text x="135" y="296" textAnchor="middle" fontSize="16" textLength="252" lengthAdjust="spacingAndGlyphs" style={display()}>
        POR TODO O MUNDO
      </text>
      <text x="135" y="322" textAnchor="middle" fontSize="9" style={mono}>MARCOS 16:15</text>
    </g>
  );
}

/* ---------- peito (área 90 x 60) ---------- */

function ChestMark({ id, ink, uid }: { id: PrintId; ink: string; uid: string }) {
  switch (id) {
    case "estrela":
      return (
        <g>
          <mask id={`v-${uid}`} style={{ maskType: "alpha" }}>
            <image href="/brand/vixit-v.png" x="31" y="6" width="28" height="32" />
          </mask>
          <rect x="31" y="6" width="28" height="32" fill={ink} mask={`url(#v-${uid})`} />
        </g>
      );
    case "eis-me-aqui":
      return <text x="45" y="30" textAnchor="middle" fontSize="15" fill={ink} style={gothic}>Eis-me aqui</text>;
    case "nao-temas":
      return (
        <g fill={ink}>
          <StarPath cx={45} cy={12} r={4} stretch={1.9} waist={0.16} />
          <text x="45" y="34" textAnchor="middle" fontSize="11" textLength="74" lengthAdjust="spacingAndGlyphs" style={display()}>NÃO TEMAS</text>
        </g>
      );
    case "sal-da-terra":
      return (
        <g fill={ink}>
          <circle cx="45" cy="22" r="17" fill="none" stroke={ink} strokeWidth="1.3" />
          <StarPath cx={45} cy={22} r={7} stretch={1.7} waist={0.15} />
        </g>
      );
    case "graca":
      return <text x="45" y="32" textAnchor="middle" fontSize="20" fill={ink} style={gothic}>Graça</text>;
    case "ide":
      return <text x="45" y="34" textAnchor="middle" fontSize="22" textLength="40" lengthAdjust="spacingAndGlyphs" fill={ink} style={display()}>IDE</text>;
  }
}

const BACKS: Record<PrintId, (p: P) => React.ReactNode> = {
  estrela: EstrelaBack,
  "eis-me-aqui": EisMeAquiBack,
  "nao-temas": NaoTemasBack,
  "sal-da-terra": SalDaTerraBack,
  graca: GracaBack,
  ide: IdeBack,
};

/** Estampa posicionada no sistema de coordenadas da camiseta (viewBox 600 x 660). */
export function PrintArt({ id, side, ink, uid }: { id: PrintId; side: "front" | "back"; ink: string; uid: string }) {
  if (side === "back") {
    const Back = BACKS[id];
    return (
      <svg x="165" y="112" width="270" height="360" viewBox="0 0 270 360" overflow="visible">
        <Back ink={ink} uid={uid} />
      </svg>
    );
  }
  return (
    <>
      <svg x="255" y="122" width="90" height="60" viewBox="0 0 90 60" overflow="visible">
        <ChestMark id={id} ink={ink} uid={uid} />
      </svg>
      {id === "estrela" && (
        <g fill={ink} transform="rotate(-34 68 178)">
          <StarPath cx={68} cy={178} r={7} stretch={2.2} waist={0.15} />
        </g>
      )}
    </>
  );
}
