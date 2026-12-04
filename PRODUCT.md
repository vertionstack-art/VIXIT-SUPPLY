# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router, TypeScript), hospedado na Vercel no início. Decidido na conversa com o dono da marca. Pagamento via Mercado Pago (Pix, cartão, boleto). Produção e envio via API da Dimona (print on demand). Sem banco de dados na v1: o pedido vive no Mercado Pago (metadata) e na Dimona.

## Users

Jovens de 16 a 30 anos, unissex, de dentro e de fora da igreja, que curtem streetwear e querem vestir a fé sem parecer camiseta de evento ou de acampamento. Compram pelo celular, chegam pelo Instagram/TikTok.

## Product Purpose

Loja própria da VIXIT SUPPLY, marca cristã de streetwear oversized. Vende camisetas oversized estampadas, feitas sob demanda. Sucesso = o visitante sente que é uma marca de streetwear de verdade (não loja de presente cristão) e compra no celular sem atrito.

## Positioning

Fé explícita com linguagem de streetwear: versículos e referências bíblicas claras (ex.: Apocalipse 22:16, "Estrela da Manhã") tratadas com o mesmo cuidado visual de uma marca de moda. Cada peça é produzida quando o cliente compra, no Brasil.

## Operating Context

- Fulfillment: Dimona produz e envia (Silk Digital HD / DTF). Modelo único: T-shirt Unissex Dimona Oversized, 100% algodão, fio 20.1 penteado, 220 g, gola em ribana.
- Cores disponíveis: Branco, Preto, Verde Musgo, Marrom, Offwhite. Tamanhos: P, M, G, GG, XGG.
- Códigos Dimona por cor/tamanho em `data/dimona-oversized.json` (formato de 11 vs 12 dígitos ainda a confirmar com a Dimona).
- Nota fiscal emitida pela Dimona com o valor de custo; não há etiqueta nem embalagem personalizada.
- Frete cotado em tempo real pela API da Dimona.

## Capabilities and Constraints

- Preço de venda: R$ 159,90 por peça (custo estimado ~R$ 84; a confirmar com a Dimona).
- Só oversized. Sem estoque próprio.
- Undecided: custo exato via API, formato do dimona_sku_id, tabela de medidas em cm, política de trocas por escrito, domínio.

## Brand Commitments

- Nome: VIXIT SUPPLY (logo "Vixit" com letras líquidas + "supply" manuscrito). Cor do logo: azul-marinho #1B2D55. Há versão branca do logo e o símbolo "V" isolado.
- Ideia de estampa do dono: logo pequeno no peito, estrela de 4 pontas grande nas costas e detalhes nas mangas.
- Referências de estampa citadas pelo dono: Coletivo Emaús e Berzerk (estampas grandes nas costas, títulos fortes, temas bíblicos).

## Evidence on Hand

- Logos: `public/brand/` (logo completo navy, símbolo V, logo branco).
- Estampas reais: ainda não enviadas. As estampas do site são provisórias e precisam ser trocadas.
- Não existem depoimentos, números de clientes ou fotos de modelo. Não inventar.

## Product Principles

1. Marca de moda primeiro, loja depois: o produto e a mensagem vêm antes de selos e banners de desconto.
2. Fé dita com clareza e sem clichê gospel.
3. Celular é a loja principal.
4. Nada prometido que a Dimona não garanta (prazos, embalagem, brindes).

## Accessibility & Inclusion

WCAG AA de contraste, navegação por teclado no carrinho e checkout, respeito a prefers-reduced-motion.
