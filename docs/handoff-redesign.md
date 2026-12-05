# Handoff Spec: Redesign "Espresso & Ouro" (Mendes & Silva)

Referência: *Lawyer Alexander's Landing Page* (Behance, galeria 246894147).
Implementado em `index.html`, `style.css` e `script.js`.

### Overview
Landing page de um escritório de advocacia empresarial. O visitante é um diretor
ou conselheiro avaliando se confia o caso ao escritório. A referência transmite
autoridade com fundo espresso, detalhes dourados e serifa de alto contraste; o
conteúdo, a segurança do formulário e o sigilo do site atual são mantidos.

### Layout
- Container: `--shell` 1180px, gutter `clamp(20px, 4vw, 48px)`.
- Ritmo: seções brancas intercaladas com blocos escuros (hero, áreas, rodapé).
  As transições escuro → branco usam gradiente de 160px, nunca corte seco.
- Cabeçalho de seção padrão: à esquerda *eyebrow* (ponto dourado + caixa alta
  11px) e título em duas linhas, a segunda em itálico; à direita um parágrafo
  curto alinhado à direita e a ação da seção (setas do carrossel ou pílula).

### Design Tokens Used
| Token | Valor | Uso |
|---|---|---|
| `--espresso` | #14100b | Fundo do hero, áreas e rodapé |
| `--espresso-2` | #241a10 | Cards escuros, gradientes |
| `--bronze` | #5a4127 | Brilho radial do hero |
| `--gold` | #c6a15b | Pílulas, ícones, ponto do eyebrow |
| `--gold-deep` | #a9843f | Hover das pílulas, texto dourado sobre branco |
| `--ink` | #15120e | Texto sobre branco |
| `--ink-2` | #5d574f | Texto secundário |
| `--line` | #ebe6de | Bordas de cards e campos |
| `--cream` | #f6f2eb | Fundo de chips e avatares |
| `--serif` | Playfair Display Variable | Títulos, nomes, números |
| `--sans` | Inter Variable | Texto corrido, botões, rótulos |
| `--radius-lg` | 22px | Cards |
| `--radius-pill` | 999px | Botões, chips, linhas das áreas |
| `--shadow` | 0 18px 50px -20px rgb(20 16 11 / .25) | Cards elevados |

Tipografia: `display` clamp(88px, 17vw, 260px)/0.8, peso 800 (palavra gigante);
`h1` clamp(44px, 6vw, 76px)/1.02; `h2` clamp(34px, 4.2vw, 52px)/1.05;
`statement` clamp(26px, 3.2vw, 40px)/1.35; corpo 16px/1.65.

### Components
| Componente | Variante | Notas |
|---|---|---|
| `.pill` | `--gold`, `--light`, `--ghost` | Círculo com seta à esquerda (36px), texto 14px/600. No hover a seta gira 45°. |
| `.eyebrow` | — | Ponto dourado 8px + caixa alta 11px, tracking .08em |
| `.round-btn` | `--outline`, `--gold` | 44px, setas do carrossel e accordion |
| `.case-card` | padrão, `.is-featured` | Foto do sócio do núcleo ao fundo, gradiente escuro embaixo, chips no topo. |
| `.area-row` | fechado / aberto | `<details>`: número, nome, chip, resumo e botão circular. Aberto = fundo branco. |
| `.step` | padrão / ativo | Número em círculo, linha tracejada entre os passos; o passo ativo vira card. |
| `.faq` | fechado / aberto | `<details>` em card branco com chevron circular. |
| `.partner-card` | padrão / escuro | O 2º card é escuro (como o depoimento em destaque da referência). |

### States and Interactions
| Elemento | Estado | Comportamento |
|---|---|---|
| Pílula | Hover | Fundo `--gold-deep`, seta gira 45°, 200ms |
| Pílula | Focus | Outline 2px dourado, offset 3px |
| Carrossel de casos | Setas | Rola um card; seta desabilitada no início/fim |
| Filtro de casos | Ativo | Chip escuro com texto branco; contagem anunciada via `aria-live` |
| Linha de área | Aberta | Fundo branco, texto escuro, botão dourado gira 45° |
| Passo do método | Hover/foco | Vira card branco com sombra |
| Formulário | Erro | Borda vermelha `#b3261e`, mensagem abaixo do campo |
| Botão enviar | Carregando | Spinner, `disabled` |

### Responsive Behavior
| Breakpoint | Mudanças |
|---|---|
| Desktop (>1024px) | Layout padrão; hero em três colunas (texto, retrato, número) |
| Tablet (768–1024px) | Navegação vira menu; hero em duas colunas; formulário e cartão de endereço empilham |
| Mobile (<768px) | Hero em coluna (retrato abaixo do texto); cabeçalhos de seção empilham; linhas das áreas escondem o resumo; carrossel com 85% de largura por card |

### Edge Cases
- **Nomes longos de área** quebram em duas linhas; o chip nunca quebra.
- **Filtro com um caso**: setas do carrossel desabilitadas.
- **Fotos lentas**: o card tem fundo `--espresso-2`, o texto continua legível.
- **Sem JS**: accordions são `<details>` nativos; o carrossel rola com o dedo/trackpad.

### Animation / Motion
| Elemento | Gatilho | Animação | Duração | Easing |
|---|---|---|---|---|
| Selo circular do hero | Carregamento | Rotação contínua | 24s | linear |
| Seta da pílula | Hover | rotate(45deg) | 200ms | `--ease` |
| Accordion | Abrir | Cor e fundo | 250ms | `--ease` |
Tudo desligado com `prefers-reduced-motion: reduce`.

### Accessibility Notes
- Ordem de foco: skip link → logo → navegação → CTA → conteúdo na ordem visual.
- A palavra gigante e o selo são decorativos (`aria-hidden`).
- Carrossel: região com `aria-label`, setas com rótulos "Caso anterior/Próximo caso".
- Dourado sobre branco só em elementos grandes; texto pequeno usa `--gold-deep` ou tinta.
