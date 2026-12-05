# Design

Registro do sistema visual como foi construído. Produto e público estão em PRODUCT.md.

## Mundo

Estúdio de drop: fundo cinza de estúdio fotográfico (studio sweep com grão), tipografia larga e pesada estilo pôster de lançamento, o azul-marinho do logo como cor da marca em campos inteiros (marquee, manifesto, rodapé) e a estrela de quatro pontas (Apocalipse 22:16) como símbolo recorrente. Referências: Dolenga (header em grade com divisórias), pôster "The New Era" (cantos tipográficos, sombra no chão), Abluka (grade de nove células com visor de câmera), vídeo do dono (arara 3D girando e V cromado).

## Cor

| Token | Valor | Uso |
|---|---|---|
| studio | #e6e5e0 | fundo principal |
| paper | #f1f0eb | painéis, sacola, resumo |
| tile | #ecebe6 | fundo dos produtos |
| ink | #0e1220 | texto e botões primários |
| ink-soft | #4b5061 | texto secundário (AA sobre studio) |
| navy | #1b2d55 | marca: logo, títulos de destaque, campos inteiros |
| navy-deep | #101c38 | estrela de fundo no manifesto, hover |
| navy-ink | #c9d2e8 | texto secundário sobre navy |
| bone | #eeeae0 | texto sobre escuro |
| alert | #a3301f | erros |

Cores de tecido (Dimona): Preto #17171a, Branco #f5f5f2, Offwhite #e8e0cd, Verde Musgo #4a5036, Marrom #5b4134. Tinta da estampa: navy em tecido claro, bone em tecido escuro.

## Tipografia

- Display: Archivo no eixo `wdth` 125, peso 800, caixa-alta, entrelinha 0.88 (`.display`). Variante 112/700 em caixa normal (`.display-tight`).
- Texto: Geist 15 px.
- Rótulos e referências bíblicas: Geist Mono 11 px, caixa-alta, espaçamento 0.08em (`.label`).
- Citações e estampas: UnifrakturCook (gótico).

## Componentes

- Botão primário: pílula `ink`, rótulo mono, seta; hover vai para `navy`.
- Botão secundário: pílula com contorno `ink`.
- Header: células separadas por linhas de 1 px; sacola é a célula navy.
- Camiseta (`Tee`): SVG único com sombreamento em camadas, estampa trocável e frente/costas.
- Linhas: 1 px `line` (14% ink). Grades usam `gap-px` sobre fundo `line`.

## Movimento

Curva padrão `cubic-bezier(0.16, 1, 0.3, 1)`. Momento assinatura: a arara da primeira tela. As seis camisetas (fotos do Blender, tecido simulado) ficam num anel em perspectiva, a da frente nítida e as de trás desfocadas e menores rumo ao horizonte. Avança a cada 5 s com barra de progresso 01–06, gira arrastando com mola, abre a peça de perto (cresce do lugar dela, pontos numerados com detalhes, frente e costas) e tem cursor próprio "Arraste / Ver". Ao lado, "Nesta peça" lista as cores com tamanho e sacola; no celular vira fila diagonal e cartões deslizando. Na página de produto, a peça gira entre costas e frente arrastando. Entradas com `Reveal` (sobe 28 px e tira o desfoque), uma vez por elemento. `prefers-reduced-motion` desliga giros e marquee.
