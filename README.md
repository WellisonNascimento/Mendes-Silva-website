# Mendes &amp; Silva — Advocacia Empresarial

Site institucional de página única para o escritório fictício **Mendes &amp; Silva Sociedade de Advogados** (São Paulo/SP).
Construído em **HTML5 semântico, CSS3 moderno e JavaScript ES6+ em modo estrito**, sem frameworks de UI e sem dependências de terceiros em tempo de execução.

---

## 1. Arquivos do projeto

| Arquivo | Papel |
| --- | --- |
| `index.html` | Conteúdo institucional em HTML semântico, meta tags de SEO (Open Graph, canonical, JSON-LD `LegalService`) e CSP. |
| `style.css` | Sistema visual completo: tokens, tipografia, layout, responsivo e `prefers-reduced-motion`. |
| `script.js` | Entrada ES Module: cabeçalho e menu móvel, seção ativa, biografias, filtro de casos, leitor de publicações. |
| `js/docs.js` | Textos das publicações e dos documentos institucionais exibidos no leitor. |
| `js/secure-form.js` | Sanitização, validação, honeypot, limite de envios e limpeza do formulário. |
| `src/assets/socio-*.jpg` | Retratos dos sócios, carregados sob demanda (`loading="lazy"`). |
| `.env.example` | Modelo de configuração do servidor. **Nunca** versionar o `.env` real. |

O Vite é usado apenas para empacotar (`base: './'`, então o build funciona em domínio próprio ou em `github.io/<repositório>/`). Não há framework de UI.

---

## 2. Como executar

```bash
npm install
npm run dev      # ambiente de desenvolvimento
npm run build    # gera o site em dist/
npm run preview  # serve o build gerado
```

---

## 3. Identidade visual

O conceito é o papel almaço: fundo de papel frio, texto em grafite e uma linha de margem vermelho-rubi (a cor do anel de bacharel em Direito) que percorre a página. Os nomes das seções ficam na margem, como anotações. Em telas estreitas, a linha passa para a borda esquerda e as anotações sobem para cima do título.

| Token | Valor | Uso |
| --- | --- | --- |
| Papel | `#F4F5F2` | Fundo principal |
| Pedra | `#E8EAE5` | Seções alternadas |
| Grafite | `#23282E` / `#4A525B` / `#626A73` | Texto principal, secundário e de apoio |
| Rubi | `#8E1B2E` (hover `#6C1222`) | Linha de margem, botões, links, marcadores |
| Ardósia | `#283037` / `#1F262C` | Faixa de contato e rodapé |

Tipografia, servida pelo próprio site via `@fontsource` (sem Google Fonts):
- **Source Serif 4** (variável, com tamanho óptico) para títulos e texto corrido;
- **IBM Plex Sans** para interface: navegação, botões, rótulos, formulário e dados.

Movimento: um único momento na abertura (a linha de margem é traçada, o título aparece e a assinatura é desenhada). O restante responde apenas a ações do usuário. Tudo é desligado com `prefers-reduced-motion`.

---

## 4. Segurança da informação

### 4.1 Nenhum segredo no front-end
Não há chave de API, token, webhook ou credencial em nenhum arquivo entregue ao navegador.
O formulário foi desenhado para chamar uma rota *same-origin* (`/api/consultoria`) atendida por um BFF, que é quem guarda SMTP, CRM e chaves — ver `.env.example`.

### 4.2 Content-Security-Policy
A política do artefato estático é declarada por `<meta http-equiv>` em `index.html`:

```
default-src 'self'; base-uri 'self'; object-src 'none'; frame-src 'none';
form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
font-src 'self'; img-src 'self' data:; connect-src 'self'
```

`'unsafe-inline'` existe só em `style-src`, porque o servidor de desenvolvimento do Vite injeta CSS por `<style>`. No build, o CSS é um arquivo externo e o cabeçalho de produção pode omitir essa exceção.

Em produção, os cabeçalhos devem ser entregues pelo servidor/CDN (a diretiva `frame-ancestors`, por exemplo, é ignorada em `<meta>`).

**Nginx**
```nginx
add_header Content-Security-Policy "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; script-src 'self' 'nonce-$request_id'; style-src 'self' 'nonce-$request_id'; upgrade-insecure-requests" always;
add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(), camera=(), microphone=(), payment=(), usb=(), interest-cohort=()" always;
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Cross-Origin-Resource-Policy "same-origin" always;
```

**Vercel (`vercel.json`)**
```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Content-Security-Policy", "value": "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self'" },
        { "key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains; preload" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "geolocation=(), camera=(), microphone=(), payment=(), usb=()" }
      ]
    }
  ]
}
```

### 4.3 Blindagem contra XSS e injeção
* `innerHTML`, `outerHTML`, `document.write`, `eval` e `new Function` **não aparecem em nenhum arquivo**. Todo conteúdo dinâmico é escrito com `textContent` ou criado com `document.createElement`.
* `sanitizeText()` (em `js/secure-form.js`) aplica, nesta ordem: normalização Unicode NFKC → remoção de tags completas e truncadas → remoção de protocolos `javascript:`/`vbscript:`/`data:`/`file:` → remoção de *handlers* `on*=` → remoção de caracteres reservados `< > " ' \` \\` → remoção de sequências típicas de injeção SQL → remoção de caracteres de controle e de largura zero → colapso de espaços → corte por tamanho máximo.
* A seção **Sigilo e dados** tem uma demonstração recolhível: digite uma carga maliciosa e veja o que chegaria ao backend.
* Todo `target="_blank"` usa `rel="noopener noreferrer"`.
* Fontes, imagens e scripts são servidos pela própria origem: nenhuma requisição a terceiros.

### 4.4 Sigilo de dados de clientes
* Nenhum dado pessoal é gravado em `localStorage`, `sessionStorage`, IndexedDB ou cookies. Não há cookies de rastreamento nem analytics de terceiros.
* Após o envio simulado, o payload é sobrescrito campo a campo com `null`, o objeto é liberado e o formulário é limpo.
* CPF **não é coletado** — o formulário pede apenas CNPJ, aplicando minimização de dados (art. 6º, III, da LGPD).
* Contadores de rate-limit guardam apenas *timestamps* em memória volátil da aba; nada persiste após o reload.

### 4.5 Anti-abuso
| Controle | Implementação |
| --- | --- |
| Honeypot | Campo `#website` fora da tela, `aria-hidden`, `tabindex="-1"`, `autocomplete="off"`. Preenchimento bloqueia o envio. |
| Armadilha de tempo | Envios com menos de 2,5 s desde a montagem do formulário são recusados. |
| Rate-limiting | 3 envios por janela de 10 minutos e intervalo mínimo de 45 s, com estado exibido no cabeçalho do formulário. |
| Validação | Regras por campo (nome completo, e-mail, DDD + número, CNPJ de 14 dígitos, relato ≥ 40 caracteres) com erro inline e `aria-live`. |
| Consentimento | Checkbox obrigatório com base legal explícita (art. 7º, V, da LGPD). |

> Os limites do cliente são **experiência do usuário**, não defesa. A defesa real é replicada no servidor — os parâmetros correspondentes estão em `.env.example`.

---

## 5. Acessibilidade

* HTML semântico com marcos (`header`, `nav`, `main`, `section`, `footer`), `<address>`, telefone em link `tel:` e hierarquia de títulos consistente.
* Link de salto para o conteúdo e foco visível em todos os controles.
* Menu móvel e biografias com `aria-expanded`; filtro de casos com `aria-pressed`; item de menu da seção atual com `aria-current`.
* Erros do formulário associados aos campos por `aria-describedby` e `aria-invalid`; status em `role="status"`.
* Leitor de publicações com `role="dialog"`, `aria-modal`, fechamento por `Esc` ou clique fora, contenção de foco e retorno do foco ao botão de origem.
* Retratos em `<img>` com `alt`, dimensões declaradas (sem salto de layout) e carregamento sob demanda.
* `prefers-reduced-motion` desativa a animação de abertura, o leitor deslizante e a rolagem suave.

---

## 6. Aviso legal

Escritório, sócios, números de inscrição na OAB, casos e valores são **fictícios**, criados para demonstração de portfólio. A estrutura de conteúdo segue o Provimento 205/2021 do Conselho Federal da OAB, que disciplina a publicidade na advocacia.