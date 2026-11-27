# Mendes &amp; Silva — Advocacia Empresarial

Site institucional de página única para o escritório fictício **Mendes &amp; Silva Sociedade de Advogados** (São Paulo/SP).
Construído em **HTML5 semântico, CSS3 moderno e JavaScript ES6+ em modo estrito**, sem frameworks de UI e sem dependências de terceiros em tempo de execução.

---

## 1. Arquivos do projeto

| Arquivo | Papel |
| --- | --- |
| `index.html` | Marcação semântica de todo o conteúdo institucional, meta tags de segurança e CSP. |
| `style.css` | Sistema de design completo (tokens, layout, componentes, responsivo, `prefers-reduced-motion`). |
| `script.js` | Ponto de entrada ES Module: navegação, revelações, contadores, cards 3D, filtros, drawer de leitura. |
| `js/scene3d.js` | Renderizador 3D próprio sobre Canvas 2D (malha jurisdicional do hero). Sem WebGL, sem CDN. |
| `js/secure-form.js` | Sanitização, validação, honeypot, rate-limiting e higienização de memória do formulário. |
| `src/assets/portraits.css` | Retratos dos sócios embutidos como `data:` URI — zero requisições externas de imagem. |
| `.env.example` | Modelo de configuração server-side. **Nunca** versionar o `.env` real. |
| `.gitignore` | Bloqueia segredos, chaves privadas, certificados, logs e dumps de clientes. |

> O projeto roda sobre Vite apenas para empacotamento (`npm run dev` / `npm run build`).
> O código-fonte entregue é HTML, CSS e JS puros e pode ser servido por qualquer servidor estático.

---

## 2. Como executar

```bash
npm install
npm run dev      # ambiente de desenvolvimento
npm run build    # gera o artefato de produção em dist/
npm run preview  # serve o artefato gerado
```

---

## 3. Identidade visual

| Token | Valor | Uso |
| --- | --- | --- |
| Azul-marinho profundo | `#04080F` → `#0D2044` | Campos dominantes, fundo e superfícies |
| Cinza chumbo | `#151A24` → `#46536A` | Bordas, divisores, superfícies elevadas |
| Dourado fosco | `#C8A45C` (com `#E2C98F` e `#7A5F2B`) | Acento de marca, números, filetes e ícones |
| Semânticas | `#47A98B` · `#D9A441` · `#C85A4D` · `#5B8FD0` | Sucesso, atenção, erro, informação |

Tipografia: **Marcellus** (display, gravatas romanas — gravitas jurídica) + **Manrope** (texto) + **IBM Plex Mono** (rótulos técnicos e protocolos).

### Elemento 3D do hero
`js/scene3d.js` implementa um renderizador próprio: distribuição de Fibonacci de 184 nós sobre a esfera, grafo esparso de arestas por vizinhança, graticulado de latitudes e meridianos, 14 *hubs* dourados (jurisdições) e arcos de círculo máximo com pulso viajante. A rotação responde ao cursor com amortecimento, aceita arraste com inércia, pausa fora da viewport e quando a aba fica oculta, respeita `prefers-reduced-motion` e limita o `devicePixelRatio` a 2.

---

## 4. Segurança da informação

### 4.1 Nenhum segredo no front-end
Não há chave de API, token, webhook ou credencial em nenhum arquivo entregue ao navegador.
O formulário foi desenhado para chamar uma rota *same-origin* (`/api/consultoria`) atendida por um BFF, que é quem guarda SMTP, CRM e chaves — ver `.env.example`.

### 4.2 Content-Security-Policy
A política do artefato estático é declarada por `<meta http-equiv>` em `index.html`:

```
default-src 'self'; base-uri 'self'; object-src 'none'; frame-src 'none';
form-action 'self'; img-src 'self' data: blob:; connect-src 'self';
script-src 'self'; style-src 'self'; font-src 'self' data:
```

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
* A seção **Segurança** traz um laboratório ao vivo: digite uma carga maliciosa e veja exatamente o que chegaria ao backend.
* Todo `target="_blank"` usa `rel="noopener noreferrer external nofollow"`.

### 4.4 Sigilo de dados de clientes
* Nenhum dado pessoal é gravado em `localStorage`, `sessionStorage`, IndexedDB ou cookies. Não há cookies de rastreamento nem analytics de terceiros.
* Após o envio simulado, o payload é sobrescrito campo a campo com `null`, o objeto é liberado, o formulário é resetado e o recibo exibe a trilha de higienização.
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

* HTML semântico com marcos (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`) e hierarquia de títulos consistente.
* Link de salto para o conteúdo, foco visível em todos os controles, `aria-expanded` nos menus e acordeões, `role="status"` com `aria-live` no formulário.
* Drawer de leitura com `role="dialog"`, `aria-modal`, fechamento por `Esc`/scrim e contenção de foco por `Tab`.
* `prefers-reduced-motion` desativa animações, paralaxe, Ken Burns e rotação automática da cena 3D.
* Contraste verificado para texto sobre os campos azul-marinho.

---

## 6. Aviso legal

Escritório, sócios, números de inscrição na OAB, casos e valores são **fictícios**, criados para demonstração de portfólio. A estrutura de conteúdo segue o Provimento 205/2021 do Conselho Federal da OAB, que disciplina a publicidade na advocacia.