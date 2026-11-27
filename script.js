'use strict';

/* ══════════════════════════════════════════════════════════════
   MENDES & SILVA — ADVOCACIA EMPRESARIAL
   script.js · ES6+ · modo estrito
   Regras invioláveis deste arquivo:
   · nenhum uso de innerHTML / outerHTML / eval / new Function
   · nenhum dado pessoal em localStorage ou sessionStorage
   · nenhum segredo, token ou webhook no cliente
   ══════════════════════════════════════════════════════════════ */

import { initGlobe } from './js/scene3d.js';
import { initSecureForm, initSanitizerLab } from './js/secure-form.js';

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ══ 1. Navegação, progresso e topo ═══════════════════════════ */
function initChrome() {
  const nav = $('#nav');
  const bar = $('#progressBar');
  const toTop = $('#toTop');
  const burger = $('#burger');
  const panel = $('#mobilePanel');
  let ticking = false;

  function onScroll() {
    const y = window.scrollY || window.pageYOffset;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, (y / max) * 100) : 0;

    if (nav) nav.classList.toggle('is-stuck', y > 24);
    if (bar) bar.style.width = pct.toFixed(2) + '%';
    if (toTop) toTop.classList.toggle('is-visible', y > 700);
    updateMethodProgress();
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    });
  }

  function closePanel() {
    if (!panel || !burger) return;
    panel.hidden = true;
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menu de navegação');
    document.body.style.overflow = '';
  }

  if (burger && panel) {
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') === 'true';
      if (open) {
        closePanel();
      } else {
        panel.hidden = false;
        burger.setAttribute('aria-expanded', 'true');
        burger.setAttribute('aria-label', 'Fechar menu de navegação');
        document.body.style.overflow = 'hidden';
      }
    });
    $$('a', panel).forEach((link) => link.addEventListener('click', closePanel));
  }

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') closePanel();
  });

  /* seção ativa no menu */
  const sections = $$('main section[id]');
  const links = $$('.nav__links a');
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          const hasLink = links.some((a) => a.getAttribute('data-nav') === id);
          if (!hasLink) return; /* seções sem item de menu mantêm o realce anterior */
          links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('data-nav') === id));
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach((s) => spy.observe(s));
  }
}

/* ══ 2. Revelações de scroll ══════════════════════════════════ */
function initReveal() {
  const items = $$('.reveal');
  if (!items.length) return;

  /* atraso escalonado entre irmãos que revelam juntos */
  const byParent = new Map();
  items.forEach((el) => {
    const p = el.parentElement;
    if (!byParent.has(p)) byParent.set(p, []);
    byParent.get(p).push(el);
  });
  byParent.forEach((group) => {
    if (group.length < 2) return;
    group.forEach((el, i) => {
      el.style.transitionDelay = Math.min(i * 0.08, 0.4).toFixed(2) + 's';
    });
  });

  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );
  items.forEach((el) => io.observe(el));
}

/* ══ 3. Título do hero (máscara de linha) ═════════════════════ */
function initHeroTitle() {
  const title = $('.hero__title');
  if (!title) return;
  window.requestAnimationFrame(() => {
    window.setTimeout(() => title.classList.add('is-in'), 90);
  });
}

/* ══ 4. Efeito de decodificação ═══════════════════════════════ */
function initScramble() {
  const el = $('[data-scramble]');
  if (!el || REDUCED) return;
  const target = el.getAttribute('data-scramble') || el.textContent;
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789§#/·';
  let frame = 0;
  const total = target.length * 3 + 18;

  function tick() {
    let out = '';
    for (let i = 0; i < target.length; i += 1) {
      const ch = target.charAt(i);
      if (ch === ' ') {
        out += ' ';
        continue;
      }
      const revealAt = i * 3;
      if (frame >= revealAt + 8) out += ch;
      else if (frame >= revealAt) out += glyphs.charAt(Math.floor(Math.random() * glyphs.length));
      else out += ' ';
    }
    el.textContent = out;
    frame += 1;
    if (frame <= total) window.requestAnimationFrame(tick);
    else el.textContent = target;
  }
  window.setTimeout(() => window.requestAnimationFrame(tick), 380);
}

/* ══ 5. Contadores animados ═══════════════════════════════════ */
function initCounters() {
  const nodes = $$('.counter__value');
  if (!nodes.length) return;

  function format(value, decimals) {
    return new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  }

  function run(el) {
    const target = parseFloat(el.getAttribute('data-count')) || 0;
    const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    const prefix = el.getAttribute('data-prefix') || '';
    const suffix = el.getAttribute('data-suffix') || '';
    if (REDUCED) {
      el.textContent = prefix + format(target, decimals) + suffix;
      return;
    }
    const duration = 1900;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = prefix + format(target * eased, decimals) + suffix;
      if (t < 1) window.requestAnimationFrame(step);
      else el.textContent = prefix + format(target, decimals) + suffix;
    }
    window.requestAnimationFrame(step);
  }

  if (!('IntersectionObserver' in window)) {
    nodes.forEach(run);
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.4 }
  );
  nodes.forEach((el) => io.observe(el));
}

/* ══ 6. Cards 3D das áreas de atuação ═════════════════════════ */
function initTilt() {
  const cards = $$('.pcard');
  if (!cards.length) return;

  cards.forEach((card) => {
    if (!REDUCED && FINE_POINTER) {
      card.addEventListener('pointermove', (ev) => {
        const r = card.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width;
        const py = (ev.clientY - r.top) / r.height;
        const ry = (px - 0.5) * 13;
        const rx = (0.5 - py) * 11;
        card.classList.add('is-tilting');
        card.style.transform =
          'perspective(1100px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateZ(18px) scale(1.014)';
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-tilting');
        card.style.transform = '';
      });
    }

    card.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      const btn = $('.pcard__link', card);
      if (btn) {
        ev.preventDefault();
        btn.click();
      }
    });
  });

  /* "Consultar esta área" pré-seleciona o formulário */
  $$('[data-consult]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const area = btn.getAttribute('data-consult');
      const select = $('#area');
      const form = $('#consultForm');
      const receipt = $('#receipt');
      if (receipt && !receipt.hidden) receipt.hidden = true;
      if (form) form.hidden = false;
      if (select) {
        select.value = area;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const anchor = $('#contato');
      if (anchor) anchor.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      window.setTimeout(() => {
        const nome = $('#nome');
        if (nome) nome.focus({ preventScroll: true });
        const wrap = $('.contact__form-wrap');
        if (wrap && wrap.animate && !REDUCED) {
          wrap.animate(
            [
              { boxShadow: '0 0 0 0 rgba(200,164,92,0)' },
              { boxShadow: '0 0 0 7px rgba(200,164,92,0.26)' },
              { boxShadow: '0 0 0 0 rgba(200,164,92,0)' },
            ],
            { duration: 1500, easing: 'ease-out' }
          );
        }
      }, REDUCED ? 0 : 700);
    });
  });
}

/* ══ 7. Ticker infinito ═══════════════════════════════════════ */
function initTicker() {
  const track = $('#tickerTrack');
  if (!track) return;
  const originals = $$('#tickerTrack > *');
  originals.forEach((node) => track.appendChild(node.cloneNode(true)));
}

/* ══ 8. Biografias dos sócios ═════════════════════════════════ */
function initPartners() {
  $$('[data-bio]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-bio');
      const panel = document.getElementById('bio-' + id);
      if (!panel) return;
      const open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      panel.hidden = open;
      const label = $('span', btn);
      if (label) label.textContent = open ? 'Ver biografia' : 'Recolher biografia';
    });
  });
}

/* ══ 9. Filtro de resultados ══════════════════════════════════ */
function initCases() {
  const chips = $$('.chip');
  const cards = $$('#casesGrid .case');
  const count = $('#casesCount');
  if (!chips.length || !cards.length) return;

  function apply(filter) {
    let shown = 0;
    cards.forEach((card) => {
      const match = filter === 'todos' || card.getAttribute('data-area') === filter;
      if (match) {
        shown += 1;
        card.hidden = false;
        window.requestAnimationFrame(() => card.classList.remove('is-out'));
      } else {
        card.classList.add('is-out');
        window.setTimeout(() => {
          if (card.classList.contains('is-out')) card.hidden = true;
        }, REDUCED ? 0 : 340);
      }
    });
    if (count) {
      count.textContent = shown === 1 ? '1 caso exibido' : shown + ' casos exibidos';
    }
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      apply(chip.getAttribute('data-filter'));
    });
  });
}

/* ══ 10. Linha de progresso da metodologia ════════════════════ */
let methodListEl = null;

function initMethod() {
  methodListEl = $('#methodList');
  updateMethodProgress();
}

function updateMethodProgress() {
  if (!methodListEl) return;
  const rect = methodListEl.getBoundingClientRect();
  if (!rect.height) return;
  const anchor = window.innerHeight * 0.62;
  const total = rect.height - 40;
  const passed = Math.max(0, Math.min(total, anchor - rect.top - 20));
  methodListEl.style.setProperty('--progress', passed.toFixed(1) + 'px');
}

/* ══ 11. Drawer de leitura ════════════════════════════════════ */
const DOCS = {
  reforma: {
    kicker: 'Tributário · 18 fev 2026 · 9 min de leitura',
    title: 'O que a transição CBS/IBS exige do seu contrato de longo prazo',
    blocks: [
      { t: 'p', v: 'A maior parte das empresas brasileiras tratou a reforma do consumo como assunto do departamento fiscal. É um erro de enquadramento: a substituição de PIS, COFINS, ICMS, ISS e IPI por CBS e IBS altera a formação de preço de contratos plurianuais assinados sob outra matriz tributária — e o risco dessa defasagem é contratual, não fiscal.' },
      { t: 'h', v: 'O problema não é a alíquota, é o preço' },
      { t: 'p', v: 'Contratos de fornecimento, concessão, prestação de serviço continuado e distribuição foram precificados com tributos embutidos no valor bruto. Quando a carga migra para um modelo de crédito amplo e cobrança no destino, o mesmo preço nominal passa a representar margens diferentes para cada parte. Sem cláusula de recomposição, o desequilíbrio é absorvido por quem tiver menos poder de barganha — e a discussão termina em arbitragem ou revisional.' },
      { t: 'h', v: 'Três ajustes que evitam renegociação litigiosa' },
      { t: 'ul', v: [
        'Cláusula de alteração de matriz tributária: define expressamente que a criação, extinção ou modificação de tributo sobre o consumo autoriza repactuação, com fórmula objetiva e prazo de negociação.',
        'Preço líquido de tributos: precificar o bem ou serviço em valor líquido, destacando o tributo incidente como parcela variável. Isso desloca a discussão do mérito econômico para uma conta aritmética.',
        'Dever de cooperação na apuração de créditos: obriga as partes a fornecer documentação fiscal apta ao aproveitamento de crédito, com penalidade pela recusa.',
      ] },
      { t: 'h', v: 'O que fazer nos próximos noventa dias' },
      { t: 'p', v: 'Levante todos os contratos com vigência superior a 24 meses, identifique os que não possuem cláusula de recomposição tributária e classifique-os por exposição financeira. Em paralelo, simule a carga efetiva no novo regime para os dez maiores contratos: é comum que 80% do risco esteja concentrado em menos de cinco instrumentos.' },
      { t: 'p', v: 'A renegociação amigável antes da entrada em vigor custa uma fração do litígio posterior. Nosso núcleo tributário mantém modelo de aditivo específico para essa transição, revisado a cada ato normativo publicado.' },
      { t: 'note', v: 'Material informativo do comitê técnico do Mendes & Silva. Não constitui parecer jurídico nem substitui análise do caso concreto.' },
    ],
  },
  ia: {
    kicker: 'Digital & LGPD · 27 jan 2026 · 11 min de leitura',
    title: 'Decisão automatizada e art. 20 da LGPD: o que o titular pode exigir',
    blocks: [
      { t: 'p', v: 'O art. 20 da Lei 13.709/2018 garante ao titular o direito de solicitar revisão de decisões tomadas unicamente com base em tratamento automatizado que afetem seus interesses. A redação é curta; a fiscalização, não. Concessão de crédito, precificação dinâmica, triagem de currículos e bloqueio antifraude já foram objeto de questionamento formal.' },
      { t: 'h', v: 'O que a empresa é obrigada a informar' },
      { t: 'p', v: 'A lei exige informação clara e adequada sobre os critérios e procedimentos utilizados na decisão automatizada. Não exige entrega do código-fonte nem dos pesos do modelo. A fronteira, portanto, está entre explicar a lógica de decisão e revelar segredo de negócio — e essa fronteira precisa estar documentada antes do primeiro pedido, não depois.' },
      { t: 'ul', v: [
        'Inventário de decisões automatizadas com finalidade, base legal e grau de impacto no titular.',
        'Documento de lógica do modelo em linguagem compreensível: variáveis consideradas, faixas de corte e regras de exceção.',
        'Canal de revisão humana efetivo, com prazo definido, responsável nomeado e registro da resposta.',
        'Relatório de impacto (RIPD) quando houver tratamento em larga escala ou dados sensíveis.',
      ] },
      { t: 'h', v: 'Onde os programas falham' },
      { t: 'p', v: 'O erro recorrente é tratar a revisão como atendimento de SAC. Sem trilha de auditoria que registre qual versão do modelo produziu a decisão, a empresa não consegue demonstrar conformidade nem se defender em processo administrativo. O segundo erro é o contrato com o fornecedor do modelo: se o provedor não se obriga contratualmente a fornecer explicabilidade, a exposição fica integralmente com o controlador.' },
      { t: 'p', v: 'Recomendamos cláusula específica de explicabilidade e cooperação em pedidos de titulares em todo contrato de licenciamento de sistema de decisão, além de teste semestral do canal de revisão com caso simulado.' },
      { t: 'note', v: 'Material informativo do comitê técnico do Mendes & Silva. Não constitui parecer jurídico nem substitui análise do caso concreto.' },
    ],
  },
  holding: {
    kicker: 'Societário · 09 dez 2025 · 8 min de leitura',
    title: 'Holding familiar: quando ela deixa de ser eficiente',
    blocks: [
      { t: 'p', v: 'A holding deixou de ser novidade e virou produto de prateleira. Estruturas idênticas são constituídas todos os meses sem qualquer diagnóstico da família que as utilizará — e é justamente aí que nascem os litígios da segunda geração.' },
      { t: 'h', v: 'Quatro pontos de falha recorrentes' },
      { t: 'ul', v: [
        'Protocolo genérico: cláusulas copiadas que não tratam do conflito real da família, como a entrada de agregados ou a saída de herdeiro que não trabalha no negócio.',
        'Governança decorativa: conselho previsto em contrato que nunca se reúne, sem ata e sem poder decisório efetivo.',
        'Confusão patrimonial: conta única para despesas da holding, dos sócios e das operacionais — convite à desconsideração da personalidade jurídica.',
        'Sucessão sem liquidez: quotas distribuídas sem regra de funding para compra da participação do herdeiro que deseja sair.',
      ] },
      { t: 'h', v: 'O teste dos dez anos' },
      { t: 'p', v: 'Antes de constituir a estrutura, projete três cenários: falecimento do fundador, divórcio de sócio e proposta de compra por terceiro. Se o contrato não responde objetivamente a nenhum dos três, ele não é um instrumento de planejamento — é apenas um custo tributário adicional.' },
      { t: 'p', v: 'Revisamos protocolos anualmente com as famílias assessoradas. A estrutura que funciona é a que acompanha a mudança de composição familiar e de patrimônio, não a que permanece intacta por vinte anos.' },
      { t: 'note', v: 'Material informativo do comitê técnico do Mendes & Silva. Não constitui parecer jurídico nem substitui análise do caso concreto.' },
    ],
  },
  teletrabalho: {
    kicker: 'Trabalhista · 14 nov 2025 · 7 min de leitura',
    title: 'Controle de jornada em regime híbrido: a prova que a empresa precisa ter',
    blocks: [
      { t: 'p', v: 'No trabalho remoto e híbrido, a ausência de registro confiável de jornada tende a inverter, na prática, o ônus da prova: presume-se verdadeira a jornada alegada na inicial quando a empresa não apresenta controle fidedigno. A defesa começa muito antes do processo.' },
      { t: 'h', v: 'O que os tribunais têm aceitado' },
      { t: 'ul', v: [
        'Registro eletrônico com trilha de auditoria imutável e acesso do próprio empregado ao espelho de ponto.',
        'Política formal de desconexão, com bloqueio de acesso a sistemas fora da jornada e comunicação documentada.',
        'Acordo individual escrito sobre o regime, com previsão expressa de controle de jornada ou de enquadramento em exceção legal.',
        'Registro de exceções: sobrejornada autorizada, compensada e paga, com aprovação nominal do gestor.',
      ] },
      { t: 'h', v: 'O risco silencioso do regime por exceção' },
      { t: 'p', v: 'Enquadrar todo o quadro remoto como cargo de gestão isento de controle é a prática mais comum e a mais frágil. Sem prova de fidúcia especial e de remuneração diferenciada, a exceção cai e a empresa fica sem qualquer registro de jornada para opor às horas extras pleiteadas.' },
      { t: 'p', v: 'A auditoria preventiva do escritório combina amostragem de registros, entrevista com lideranças e verificação de acessos a sistemas fora do horário, apontando a exposição real antes da citação.' },
      { t: 'note', v: 'Material informativo do comitê técnico do Mendes & Silva. Não constitui parecer jurídico nem substitui análise do caso concreto.' },
    ],
  },
  privacidade: {
    kicker: 'Documento institucional · vigente desde 02 jan 2026',
    title: 'Política de Privacidade',
    blocks: [
      { t: 'p', v: 'O Mendes & Silva Sociedade de Advogados trata dados pessoais com a mesma diligência que aplica ao sigilo profissional previsto no art. 7º, XIX, da Lei 8.906/1994. Esta política descreve o tratamento realizado por este site.' },
      { t: 'h', v: 'Dados coletados' },
      { t: 'ul', v: [
        'Dados fornecidos no formulário de consultoria: nome, empresa, cargo, CNPJ, e-mail, telefone, área de interesse, porte e relato do caso.',
        'Não utilizamos cookies de rastreamento, pixels de terceiros, ferramentas de analytics ou fingerprinting.',
        'Não há gravação de dados pessoais em localStorage, sessionStorage ou IndexedDB deste navegador.',
      ] },
      { t: 'h', v: 'Finalidade e base legal' },
      { t: 'p', v: 'Os dados são utilizados exclusivamente para análise de conflito de interesses e resposta à solicitação, com fundamento no art. 7º, V (procedimentos preliminares relacionados a contrato) e no consentimento manifestado no próprio formulário.' },
      { t: 'h', v: 'Retenção e descarte' },
      { t: 'p', v: 'Solicitações que não geram contratação são descartadas em até 90 dias. Havendo contratação, os dados passam a integrar o dossiê do matter, mantido pelo prazo legal aplicável e destruído de forma documentada ao seu término.' },
      { t: 'h', v: 'Direitos do titular' },
      { t: 'p', v: 'Confirmação, acesso, correção, anonimização, portabilidade, eliminação e revogação de consentimento podem ser exercidos junto ao encarregado de dados pelo canal indicado no rodapé deste site. O prazo de resposta é de 15 dias.' },
      { t: 'h', v: 'Segurança' },
      { t: 'p', v: 'Aplicamos política de segurança de conteúdo restritiva, transporte sob TLS 1.3, criptografia em repouso, segregação de acesso por matter, registro de auditoria e revisão semestral de permissões, conforme sistema de gestão certificado na norma ISO/IEC 27001:2022.' },
      { t: 'note', v: 'Documento meramente informativo. A versão integral assinada é fornecida mediante solicitação ao encarregado de dados.' },
    ],
  },
  termos: {
    kicker: 'Documento institucional · vigente desde 02 jan 2026',
    title: 'Termos de Uso',
    blocks: [
      { t: 'p', v: 'Este site tem finalidade exclusivamente institucional e informativa, em conformidade com o Provimento 205/2021 do Conselho Federal da OAB, que disciplina a publicidade na advocacia.' },
      { t: 'h', v: 'Ausência de relação profissional' },
      { t: 'p', v: 'O envio do formulário de consultoria não constitui relação advogado-cliente, não gera dever de patrocínio e não interrompe prazo prescricional ou decadencial. A relação profissional somente se estabelece com a assinatura de contrato de honorários e outorga de procuração.' },
      { t: 'h', v: 'Conteúdo' },
      { t: 'p', v: 'Os textos, análises e indicadores publicados não constituem parecer jurídico e não devem ser utilizados como fundamento único para decisão empresarial. Casos citados são reais, anonimizados e divulgados com autorização contratual.' },
      { t: 'h', v: 'Propriedade intelectual' },
      { t: 'p', v: 'Marca, identidade visual, textos e código deste site pertencem ao Mendes & Silva Sociedade de Advogados. A reprodução parcial é permitida mediante citação da fonte e link para a página original.' },
      { t: 'h', v: 'Links externos' },
      { t: 'p', v: 'Links para sites de terceiros são oferecidos por conveniência, abrem em nova aba com atributos de segurança (rel="noopener noreferrer") e não implicam endosso de conteúdo ou responsabilidade sobre práticas de privacidade alheias.' },
      { t: 'h', v: 'Foro' },
      { t: 'p', v: 'Aplica-se a legislação brasileira, elegendo-se o foro da Comarca de São Paulo, Estado de São Paulo, para dirimir eventuais controvérsias.' },
      { t: 'note', v: 'Dúvidas sobre estes termos podem ser encaminhadas ao encarregado de dados pelo canal indicado no rodapé.' },
    ],
  },
};

function initDrawer() {
  const drawer = $('#drawer');
  const panel = drawer ? $('.drawer__panel', drawer) : null;
  const titleEl = $('#drawerTitle');
  const kickerEl = $('#drawerKicker');
  const contentEl = $('#drawerContent');
  const closeBtn = $('#drawerClose');
  if (!drawer || !panel || !titleEl || !contentEl) return;

  let lastFocused = null;

  function renderDoc(key) {
    const doc = DOCS[key];
    if (!doc) return false;
    if (kickerEl) kickerEl.textContent = doc.kicker;
    titleEl.textContent = doc.title;
    while (contentEl.firstChild) contentEl.removeChild(contentEl.firstChild);

    doc.blocks.forEach((block) => {
      let node;
      if (block.t === 'p') {
        node = document.createElement('p');
        node.textContent = block.v;
      } else if (block.t === 'h') {
        node = document.createElement('h4');
        node.textContent = block.v;
      } else if (block.t === 'ul') {
        node = document.createElement('ul');
        block.v.forEach((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          node.appendChild(li);
        });
      } else if (block.t === 'note') {
        node = document.createElement('p');
        node.className = 'drawer__note';
        node.textContent = block.v;
      }
      if (node) contentEl.appendChild(node);
    });
    return true;
  }

  function open(key) {
    if (!renderDoc(key)) return;
    lastFocused = document.activeElement;
    drawer.hidden = false;
    document.body.style.overflow = 'hidden';
    const body = $('#drawerBody');
    if (body) body.scrollTop = 0;
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    drawer.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  $$('[data-open-doc]').forEach((btn) => {
    btn.addEventListener('click', () => open(btn.getAttribute('data-open-doc')));
  });

  if (closeBtn) closeBtn.addEventListener('click', close);
  $$('[data-close-drawer]').forEach((el) => el.addEventListener('click', close));
  document.addEventListener('keydown', (ev) => {
    if (drawer.hidden) return;
    if (ev.key === 'Escape') close();
    if (ev.key === 'Tab') {
      const focusables = $$('a[href], button:not([disabled])', panel);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (ev.shiftKey && document.activeElement === first) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && document.activeElement === last) {
        ev.preventDefault();
        first.focus();
      }
    }
  });

  const cta = $('#drawerCta');
  if (cta) cta.addEventListener('click', close);
}

/* ══ 12. Copiar cabeçalhos de segurança ═══════════════════════ */
function initCopyHeaders() {
  const btn = $('#copyHeaders');
  const block = $('#headersBlock');
  const label = $('#copyLabel');
  if (!btn || !block) return;

  function feedback(text, done) {
    if (label) label.textContent = text;
    btn.classList.toggle('is-done', Boolean(done));
    window.setTimeout(() => {
      if (label) label.textContent = 'Copiar';
      btn.classList.remove('is-done');
    }, 2200);
  }

  btn.addEventListener('click', () => {
    const text = block.textContent || '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => feedback('Copiado', true),
        () => fallback(text)
      );
    } else {
      fallback(text);
    }
  });

  function fallback(text) {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', 'readonly');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      feedback('Copiado', true);
    } catch (err) {
      feedback('Use Ctrl+C', false);
    }
  }
}

/* ══ 13. Cena 3D e HUD ════════════════════════════════════════ */
function initScene() {
  const canvas = $('#globe');
  if (!canvas) return;
  const scene = initGlobe(canvas);
  const hud = $('#hudNodes');
  if (scene && hud) hud.textContent = scene.nodes + ' nós · ' + scene.hubs + ' jurisdições';
}

/* ══ 14. Boot ═════════════════════════════════════════════════ */
function boot() {
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  initChrome();
  initReveal();
  initHeroTitle();
  initScramble();
  initCounters();
  initTilt();
  initTicker();
  initPartners();
  initCases();
  initMethod();
  initDrawer();
  initCopyHeaders();
  initScene();
  initSecureForm();
  initSanitizerLab();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}