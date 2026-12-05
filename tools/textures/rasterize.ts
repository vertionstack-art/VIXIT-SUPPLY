/*
 * Transforma um <svg> que está na página em canvas, levando junto as fontes do site.
 * Um SVG carregado como imagem não enxerga as fontes da página, então as regras
 * @font-face usadas pelo desenho são embutidas como data URL antes de rasterizar.
 */

const fontCache = new Map<string, Promise<string>>();

function toDataUrl(url: string) {
  let p = fontCache.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => r.blob())
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(fr.result as string);
            fr.onerror = reject;
            fr.readAsDataURL(blob);
          }),
      );
    fontCache.set(url, p);
  }
  return p;
}

function fontFaceRules(): CSSFontFaceRule[] {
  const out: CSSFontFaceRule[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // folha de outro domínio
    }
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSFontFaceRule) out.push(rule);
    }
  }
  return out;
}

const unquote = (s: string) => s.trim().replace(/^["']|["']$/g, "");

async function embeddedFontCss(families: Set<string>) {
  const css: string[] = [];
  for (const rule of fontFaceRules()) {
    const family = unquote(rule.style.getPropertyValue("font-family"));
    if (!families.has(family)) continue;
    // só o subconjunto latino: é o que as estampas usam
    const range = rule.style.getPropertyValue("unicode-range");
    if (range && !/U\+0+-/i.test(range)) continue;
    let text = rule.cssText;
    const urls = Array.from(text.matchAll(/url\(["']?([^"')]+)["']?\)/g)).map((m) => m[1]);
    for (const u of urls) {
      // caminho relativo à folha de estilo, não à página
      const abs = new URL(u, rule.parentStyleSheet?.href ?? location.href).href;
      text = text.replace(u, await toDataUrl(abs));
    }
    css.push(text);
  }
  return css.join("\n");
}

export async function rasterizeSvg(svg: SVGSVGElement, width: number, background?: string): Promise<HTMLCanvasElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const families = new Set<string>();

  // fontes resolvidas no original (as variáveis CSS não existem dentro da imagem)
  const srcTexts = svg.querySelectorAll("text");
  const dstTexts = clone.querySelectorAll("text");
  srcTexts.forEach((src, i) => {
    const cs = getComputedStyle(src);
    const dst = dstTexts[i];
    dst.style.fontFamily = cs.fontFamily;
    dst.style.fontWeight = cs.fontWeight;
    dst.style.fontVariationSettings = cs.fontVariationSettings;
    dst.style.letterSpacing = cs.letterSpacing;
    cs.fontFamily.split(",").forEach((f) => families.add(unquote(f)));
  });

  const vb = svg.viewBox.baseVal;
  const height = Math.round((width * vb.height) / vb.width);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.removeAttribute("class");

  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = await embeddedFontCss(families);
  clone.insertBefore(style, clone.firstChild);

  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    // fundo na cor do tecido: a borda do molde nunca pega pixel transparente
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}
