# Auditoria de SEO: Mendes & Silva (dezembro de 2026)

Escopo: auditoria completa do site em `http://localhost:5174/` (versão com o redesign,
ainda não publicada) e da infraestrutura publicada em
`https://wellisonnascimento.github.io/Mendes-Silva-website/`.

Limites: nenhuma ferramenta de SEO (Ahrefs, Semrush) estava conectada. Volume e
dificuldade das palavras-chave são **estimativas qualitativas** feitas a partir das
buscas e do perfil dos resultados, não números medidos. O site não tem posições
de ranking hoje: o domínio do canonical é fictício e o site se declara portfólio.

## Resumo executivo

A base técnica é boa: HTML semântico, um único H1, `lang="pt-BR"`, dados
estruturados `LegalService`, nenhuma mudança de layout (CLS 0), imagens com
`loading="lazy"` e sem scripts de terceiros. Os três problemas que mais pesam são
estruturais:

1. **O canonical aponta para um domínio que não existe** (`www.mendessilva.adv.br`).
   O Google tende a ignorar ou não indexar a página publicada no github.io.
2. **Tudo está em uma única URL.** Áreas de atuação, sócios e artigos não têm página
   própria. Os artigos só existem dentro de um painel montado por JavaScript, e
   isso não forma URLs rastreáveis nem rankeáveis.
3. **Faltam `robots.txt`, `sitemap.xml` e imagem de compartilhamento (`og:image`).**

Avaliação geral: **precisa de trabalho**. A fundação técnica é sólida, mas a
arquitetura de página única limita o alcance orgânico a uma ou duas buscas de marca.

## Oportunidades de palavras-chave

| Palavra-chave | Dificuldade est. | Oportunidade | Ranking atual | Intenção | Tipo de conteúdo |
|---|---|---|---|---|---|
| exclusão do icms da base do pis cofins | Moderada | Alta | — | Informacional | Artigo pilar (já há um caso) |
| recuperação de créditos pis cofins empresa | Moderada | Alta | — | Comercial | Página de serviço |
| advogado tributarista empresarial são paulo | Difícil | Alta | — | Transacional | Página de área |
| reforma tributária cbs ibs contratos | Moderada | Alta | — | Informacional | Artigo (já existe no drawer) |
| transição cbs ibs empresas o que muda | Moderada | Alta | — | Informacional | Guia |
| dpo terceirizado / encarregado de dados como serviço | Fácil | Alta | — | Comercial | Página de serviço |
| resposta a incidente lgpd comunicação anpd prazo | Fácil | Alta | — | Informacional | Guia passo a passo |
| holding familiar planejamento sucessório | Difícil | Média | — | Comercial | Página de área + artigo |
| quando a holding familiar não vale a pena | Fácil | Alta | — | Informacional | Artigo (já existe no drawer) |
| acordo de sócios cláusulas essenciais | Moderada | Média | — | Informacional | Guia |
| due diligence societária checklist | Moderada | Média | — | Informacional | Checklist para download |
| advocacia trabalhista patronal são paulo | Moderada | Média | — | Transacional | Página de área |
| auditoria trabalhista preventiva | Fácil | Alta | — | Comercial | Página de serviço |
| controle de jornada home office prova | Fácil | Média | — | Informacional | Artigo (já existe no drawer) |
| art. 20 lgpd decisão automatizada | Fácil | Média | — | Informacional | Artigo (já existe no drawer) |
| governança de inteligência artificial empresas lgpd | Moderada | Média | — | Informacional | Artigo |
| defesa auto de infração carf | Moderada | Média | — | Comercial | Página de serviço |
| transação tributária pgfn empresas | Moderada | Média | — | Comercial | Artigo + serviço |
| escritório de advocacia empresarial faria lima | Fácil | Média | — | Navegacional/local | Página de contato + Google Business |
| advocacia empresarial são paulo | Difícil | Baixa | — | Transacional | Home (cauda curta, dominada por grandes bancas) |
| mendes e silva advogados | Fácil | Alta | — | Navegacional | Home (marca) |

Leitura: as cabeças ("advocacia empresarial são paulo") são dominadas por grandes
bancas (Mattos Filho, Machado Meyer, Cescon Barrieu) e por diretórios como Migalhas
e Análise. A janela real está na cauda longa técnica, em que o escritório já tem
conteúdo escrito (reforma tributária, holding, art. 20 da LGPD, jornada híbrida),
só que preso dentro de um painel em JavaScript.

## Problemas on-page

| Página | Problema | Severidade | Correção |
|---|---|---|---|
| Home | `<link rel="canonical">` aponta para `www.mendessilva.adv.br`, que não existe | Crítica | Apontar para a URL publicada (github.io) ou registrar o domínio |
| Home | Artigos só existem no painel em JS (`js/docs.js`), sem URL própria | Alta | Gerar uma página HTML por artigo (`/publicacoes/<slug>/`) |
| Home | Áreas de atuação sem página própria | Alta | Criar `/areas/tributario/` e as demais, com H1 e conteúdo próprios |
| Home | H2s são slogans sem termo de busca ("Quatro etapas, um só método") | Média | Manter o tom e incluir o termo: "Áreas de atuação em direito empresarial" |
| Home | Meta description com 168 caracteres (corte em ~160) | Média | Encurtar para cerca de 150 caracteres e terminar com chamada |
| Home | H1 sem "São Paulo" | Média | Ex.: "Advocacia empresarial em São Paulo, sem improviso" |
| Home | Sem `og:image` nem `twitter:card` | Média | Imagem 1200×630 local + meta tags |
| Home | Rodapé usa `<h2>` em "Áreas", "Escritório" e "Contato" | Baixa | Trocar por `<p>` estilizado ou `<h3>` |
| Home | 13 imagens com `alt=""` (decorativas: cards e avatares) | Baixa | Correto para decoração; as fotos dos sócios já têm alt |
| Home | Nenhum link interno para páginas além de âncoras | Baixa | Resolvido quando existirem páginas de área e de artigo |

## Lacunas de conteúdo

| Tema | Por que importa | Formato | Prioridade | Esforço |
|---|---|---|---|---|
| Artigos existentes como páginas próprias | O conteúdo já está escrito e cobre a cauda longa | Página por artigo | Alta | Moderado (meio dia) |
| Uma página por área de atuação | Intenção comercial e transacional; hoje só a home compete | Landing page | Alta | Substancial |
| Guia de reforma tributária CBS/IBS | Demanda crescente até 2033 e tema do escritório | Pilar + série | Alta | Substancial |
| Guia de resposta a incidente LGPD | Buscas urgentes, de alta intenção | Passo a passo | Média | Moderado |
| Páginas de sócio (Person schema) | E-E-A-T: autoria e credencial pesam em YMYL jurídico | Perfil | Média | Moderado |
| FAQ de honorários e primeira consulta | Já há FAQ; falta schema e mais perguntas | FAQ ampliada | Média | Rápido |
| Checklists (due diligence, acordo de sócios) | Conteúdo linkável e capta backlinks | PDF + página | Baixa | Moderado |

## Checklist técnico

| Verificação | Status | Detalhes |
|---|---|---|
| HTTPS | Passa | GitHub Pages serve com TLS |
| `robots.txt` | Falha | 404 no site e na raiz do github.io |
| `sitemap.xml` | Falha | 404 |
| Canonical | Falha | Domínio fictício (ver tabela on-page) |
| Meta robots | Passa | `index, follow` |
| `lang` / viewport | Passa | `pt-BR`, viewport responsivo |
| Dados estruturados | Aviso | `LegalService` presente; faltam `logo`, `image`, `geo`, `sameAs`, `FAQPage`, `Person`, `Article` |
| Um H1 por página | Passa | 1 H1 |
| CLS | Passa | 0 medido no preview |
| LCP | Aviso | Elemento LCP é a foto do hero (140 KB, `fetchpriority="high"`). O texto do hero entra com animação de opacidade de 0,9s, o que pode atrasar o LCP se o H1 virar o maior elemento em telas pequenas |
| Peso da página | Aviso | ~970 KB no carregamento, ~1 MB só do vídeo da balança. Usar `preload="none"` e só carregar ao entrar na tela |
| Mobile | Passa | Layout responsivo verificado em 375 px |
| Conteúdo dependente de JS | Aviso | Artigos e termos/privacidade só existem via JS. O texto das seções é HTML estático (bom) |
| Links quebrados | Passa | Apenas âncoras, `tel:` e o link da OAB-SP |
| Fontes | Passa | Locais (`font-src 'self'`), woff2 |

## Concorrentes

Sem ferramenta de backlinks, a comparação é qualitativa, a partir dos resultados de
busca e dos sites citados nos diretórios.

| Dimensão | Mendes & Silva | Machado Meyer | Barbieri Advogados (nicho tributário) | Vantagem |
|---|---|---|---|---|
| Palavras-chave rankeadas | Nenhuma (canonical fictício) | Milhares, marca forte | Cauda longa tributária ("advogado tributarista são paulo") | Concorrentes |
| Profundidade de conteúdo | 1 página, 4 artigos escondidos | Centenas de publicações | Blog + calculadora de créditos | Concorrentes |
| Frequência de publicação | Parada | Semanal | Recorrente | Concorrentes |
| Backlinks | Nenhum | Migalhas, Análise, Chambers, imprensa | Diretórios e artigos | Machado Meyer |
| Técnica | Muito boa (CLS 0, sem terceiros) | Boa | Média | Mendes & Silva |
| Recursos de SERP | Nenhum | Painel de conhecimento | Snippets em perguntas tributárias | Concorrentes |

Lição do Barbieri: uma página por serviço com o termo exato
("advogado tributarista são paulo") e uma ferramenta simples (calculadora)
capturam a cauda longa que as grandes bancas não disputam.

## Plano de ação

### Quick wins (esta semana)

| Ação | Impacto | Esforço | Dependência |
|---|---|---|---|
| Corrigir o canonical para a URL real | Alto | 5 min | Decidir entre github.io e domínio próprio |
| Criar `public/robots.txt` com a linha `Sitemap:` | Médio | 10 min | — |
| Criar `public/sitemap.xml` | Médio | 15 min | Canonical definido |
| Encurtar a meta description para cerca de 150 caracteres | Baixo | 5 min | — |
| Incluir "São Paulo" no H1 e termos nos H2 | Médio | 30 min | — |
| Gerar `og:image` 1200×630 e meta tags OG/Twitter | Médio | 1 h | — |
| Adicionar `FAQPage` e completar `LegalService` no JSON-LD | Médio | 45 min | — |
| Vídeo da balança com `preload="none"`, carregado ao entrar na tela | Médio | 20 min | — |

**Status (5 dez 2026): todos os quick wins acima foram aplicados.** Observação:
no GitHub Pages o `robots.txt` fica em `/Mendes-Silva-website/robots.txt`, e
buscadores só leem esse arquivo na raiz do domínio. Até haver domínio próprio,
envie o `sitemap.xml` pelo Google Search Console.

### Investimentos estratégicos (este trimestre)

| Ação | Impacto | Esforço | Dependência |
|---|---|---|---|
| Transformar o site em multipágina (Vite multi-page): home, 4 áreas, 4+ artigos, sócios | Alto | 2 a 3 dias | — |
| Publicar os 4 artigos como páginas com `Article` schema e autor (sócio) | Alto | Meio dia | Multipágina |
| Pilar "Reforma tributária CBS/IBS para empresas" + 4 artigos satélite | Alto | 1 semana | Multipágina |
| Páginas de sócio com `Person` schema (OAB, formação, publicações) | Médio | 1 dia | Multipágina |
| Google Business Profile do endereço da Faria Lima | Alto (local) | 2 h | Escritório real |
| Inclusão em diretórios jurídicos (Migalhas, Análise, Leaders League) | Médio | Contínuo | Escritório real |

Conformidade: o Provimento 205/2021 da OAB permite marketing de conteúdo e SEO,
mas veda captação de clientela e promessa de resultado. Conteúdo informativo e
técnico, como o que o site já tem, é o formato seguro. Evitar títulos como
"garantimos a recuperação do seu crédito".

## Fontes

- [Provimento 205/2021 (OAB)](https://www.oab.org.br/leisnormas/legislacao/provimentos/205-2021)
- [OAB-SP: novo provimento sobre publicidade](https://www.oabsp.org.br/noticia/21-07-16-1620-aprovado-novo-provimento-sobre-publicidade-na-advocacia)
- [Projuris: regras de marketing jurídico](https://www.projuris.com.br/blog/provimento-205-2021/)
- [Migalhas: Machado Meyer](https://migalhas.com.br/catalogo/machado-meyer-advogados)
- [Migalhas: Cescon Barrieu](https://migalhas.com.br/catalogo/cescon-barrieu-advogados)
- [Barbieri Advogados: advogado tributarista São Paulo](https://www.barbieriadvogados.com/advogado-tributarista-sao-paulo/)
- [TaxUp: advogado tributarista](https://taxup.com.br/solucoes/advogado-tributarista/)
- [Migalhas: recuperação de créditos de PIS e COFINS](https://www.migalhas.com.br/depeso/422742/o-que-e-recuperacao-de-creditos-de-pis-e-cofins)
