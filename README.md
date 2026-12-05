# VIXIT SUPPLY

Loja própria da VIXIT SUPPLY, streetwear cristão oversized. Cada camiseta é estampada e enviada pela Dimona (print on demand) quando o cliente paga pelo Mercado Pago.

## Como funciona um pedido

1. O cliente monta a sacola e preenche o checkout (`/checkout`). O frete é cotado na hora pela API da Dimona.
2. O servidor recalcula preço e frete, monta o pedido e abre o pagamento no Mercado Pago (Pix, cartão ou boleto).
3. Quando o pagamento é aprovado, o Mercado Pago chama `/api/webhooks/mercadopago`, que cria o pedido na Dimona com o mesmo número (`VX...`). A Dimona recusa número repetido, então não tem pedido duplicado.
4. A Dimona avisa cada mudança de status em `/api/webhooks/dimona`. O cliente acompanha em `/pedido`.

Na v1 não existe banco de dados: os dados do pedido viajam no próprio pagamento do Mercado Pago e ficam registrados na Dimona.

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # preencha as chaves
npm run dev                  # http://localhost:3000
```

Sem `DIMONA_API_KEY`, o frete aparece com valores de teste (só em desenvolvimento). Sem `MP_ACCESS_TOKEN`, o checkout avisa que o pagamento ainda não foi configurado.

## Antes de vender: checklist

- [ ] **Artes finais.** As estampas do site são desenhos provisórios em SVG (`src/components/prints.tsx`). Coloque os PNGs finais (300 dpi, fundo transparente) em `public/prints/` e preencha `printFiles` de cada produto em `src/lib/catalog.ts`, uma versão pra tecido claro (`dark`) e outra pra tecido escuro (`light`). **Enquanto `printFiles` estiver vazio, o checkout recusa o pedido daquela estampa.** É de propósito, pra Dimona nunca receber pedido sem arte.
- [ ] **Fotos/mockups reais.** Quando tiver, troque o `<Tee>` desenhado pelas fotos.
- [ ] **Confirmar com a Dimona:** se o `dimona_sku_id` leva zero à esquerda (`DIMONA_SKU_PAD`), o custo final por peça e como a API cobra os pedidos.
- [ ] **Chaves na Vercel:** todas as variáveis do `.env.example`.
- [ ] **Webhook do Mercado Pago:** `https://SEU-DOMINIO/api/webhooks/mercadopago`, evento "Pagamentos".
- [ ] **Webhook da Dimona:** `https://SEU-DOMINIO/api/webhooks/dimona` em camisadimona.com.br/loja/conta/avancado.
- [ ] **Teste de ponta a ponta** com uma compra real de valor baixo antes de divulgar.
- [ ] Política de trocas por escrito, Instagram e e-mail de contato (`NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`).

## Onde mexer

| O quê | Arquivo |
|---|---|
| Produtos, preço, cores, códigos Dimona | `src/lib/catalog.ts` e `data/dimona-oversized.json` |
| Estampas provisórias | `src/components/prints.tsx` |
| Desenho da camiseta | `src/components/Tee.tsx` |
| Cores e fontes do site | `src/app/globals.css` |
| Fotos das camisetas (Blender) | `tools/blender/` gera `public/tees/` |
| Primeira tela (arara + "Nesta peça") | `src/components/home/RunwayHero.tsx` e `runway.css` |
| Integração Dimona | `src/lib/dimona.ts` |
| Integração Mercado Pago | `src/lib/mercadopago.ts` |
| Regras do pedido | `src/lib/order.ts` |

## Fotos das camisetas

As camisetas da primeira tela são renders do Blender: a peça é modelada com simulação de tecido (moldes de frente e costas costurados num manequim invisível) e fotografada em cada estampa e cor, de frente e de costas, com fundo transparente. As estampas vêm do mesmo desenho das páginas. Para gerar de novo, com o Blender instalado e o site rodando (`npm run dev`):

```bash
# 1. modelo cru
blender --background --factory-startup --python tools/blender/build_tee.py -- tmp/tee.glb
# 2. texturas: desenha cada estampa em cada cor (página /dev-tex, só em desenvolvimento)
npx esbuild tools/textures/rasterize.ts --format=esm --outfile=tmp/ras.js
node tools/textures/export.mjs tmp/tex tmp/ras.js
# 3. fotos (PNG) e conversão para WebP em public/tees e public/tees/sm
blender --background --factory-startup --python tools/blender/render_tees.py -- tmp/tee.glb tmp/tex tmp/renders
for f in tmp/renders/*.png; do b=$(basename "$f" .png)
  ffmpeg -y -i "$f" -c:v libwebp -pix_fmt yuva420p -quality 82 "public/tees/$b.webp"
  ffmpeg -y -i "$f" -vf scale=-1:240 -c:v libwebp -pix_fmt yuva420p -quality 80 "public/tees/sm/$b.webp"
done
```

Peça nova ou cor nova no catálogo: rode os passos 2 e 3 (o 1 só quando o molde mudar).

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion, Zustand e Zod. Fotos das peças feitas no Blender. Hospedagem na Vercel.
