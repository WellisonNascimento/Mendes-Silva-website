/* Mendes & Silva Advocacia Empresarial
   Regras deste código: nada de innerHTML, eval ou new Function; nenhum dado
   pessoal em localStorage/sessionStorage; nenhum segredo no cliente. */

import { DOCS } from './js/docs.js';
import { initSecureForm, initSanitizerLab } from './js/secure-form.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Trava a rolagem da página enquanto um painel (menu ou leitor) está aberto. */
let scrollLocks = 0;
function lockScroll(on) {
  scrollLocks = Math.max(0, scrollLocks + (on ? 1 : -1));
  document.documentElement.classList.toggle('is-locked', scrollLocks > 0);
}

/* ── Cabeçalho: borda ao rolar, menu móvel, seção ativa ───────── */
function initHeader() {
  const bar = $('#topbar');
  const toggle = $('#menuToggle');
  const menu = $('#mobileMenu');

  if (bar) {
    const sentinel = document.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'position:absolute;top:0;height:8px;width:1px;';
    document.body.prepend(sentinel);
    new IntersectionObserver(([entry]) => {
      bar.classList.toggle('is-scrolled', !entry.isIntersecting);
    }).observe(sentinel);
  }

  if (toggle && menu) {
    const label = $('.menu-toggle__label', toggle);
    const setOpen = (open, restoreFocus = true) => {
      if (open === !menu.hidden) return;
      menu.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? 'Fechar' : 'Menu';
      lockScroll(open);
      if (open) $('a', menu)?.focus();
      else if (restoreFocus) toggle.focus();
    };
    toggle.addEventListener('click', () => setOpen(menu.hidden));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false, false)));
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !menu.hidden) setOpen(false);
    });
    window.matchMedia('(min-width: 1025px)').addEventListener('change', (mq) => {
      if (mq.matches) setOpen(false, false);
    });
  }

  const links = $$('.topnav a[data-nav]');
  const ids = links.map((a) => a.dataset.nav);
  const sections = ids.map((id) => document.getElementById(id)).filter(Boolean);
  if (!sections.length) return;
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => {
          const active = a.dataset.nav === entry.target.id;
          a.classList.toggle('is-active', active);
          if (active) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    },
    { rootMargin: '-40% 0px -55% 0px' }
  );
  sections.forEach((s) => spy.observe(s));
}

/* ── "Consultar sobre…": pré-seleciona a área no formulário ───── */
function initConsultLinks() {
  $$('[data-consult]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const form = $('#consultForm');
      const receipt = $('#receipt');
      const select = $('#area');
      if (receipt) receipt.hidden = true;
      if (form) form.hidden = false;
      if (select) {
        select.value = btn.dataset.consult;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      $('#contato')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
      $('#nome')?.focus({ preventScroll: true });
    });
  });
}

/* ── Biografias dos sócios ────────────────────────────────────── */
function initPartners() {
  $$('[data-bio]').forEach((btn) => {
    const panel = document.getElementById('bio-' + btn.dataset.bio);
    const label = $('span', btn);
    if (!panel) return;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      if (label) label.textContent = open ? 'Recolher biografia' : 'Ler biografia';
    });
  });
}

/* ── Filtro de resultados ─────────────────────────────────────── */
function initCases() {
  const buttons = $$('.filter__btn');
  const cases = $$('#casesGrid .case');
  const count = $('#casesCount');
  const track = $('#casesGrid');
  const prev = $('#casesPrev');
  const next = $('#casesNext');
  if (!buttons.length || !cases.length) return;

  /* Setas do carrossel: rolam um card e desabilitam nas pontas. */
  const updateArrows = () => {
    if (!track || !prev || !next) return;
    const max = track.scrollWidth - track.clientWidth - 2;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max;
  };
  const step = (dir) => {
    const card = cases.find((c) => !c.hidden);
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const by = card ? card.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
    track.scrollBy({ left: dir * by, behavior: reducedMotion() ? 'auto' : 'smooth' });
  };
  if (track && prev && next) {
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    track.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    updateArrows();
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      let shown = 0;
      cases.forEach((item) => {
        const match = filter === 'todos' || item.dataset.area === filter;
        item.hidden = !match;
        if (match) shown += 1;
      });
      if (count) count.textContent = shown === 1 ? '1 caso' : shown + ' casos';
      if (track) track.scrollLeft = 0;
      updateArrows();
    });
  });
}

/* ── Leitor de publicações (diálogo lateral) ──────────────────── */
function initDrawer() {
  const drawer = $('#drawer');
  const panel = drawer && $('.drawer__panel', drawer);
  const titleEl = $('#drawerTitle');
  const kickerEl = $('#drawerKicker');
  const contentEl = $('#drawerContent');
  const closeBtn = $('#drawerClose');
  if (!drawer || !panel || !titleEl || !contentEl) return;

  let lastFocused = null;

  function render(key) {
    const doc = DOCS[key];
    if (!doc) return false;
    if (kickerEl) kickerEl.textContent = doc.kicker;
    titleEl.textContent = doc.title;
    contentEl.replaceChildren();
    doc.blocks.forEach((block) => {
      let node;
      if (block.t === 'p' || block.t === 'note') {
        node = document.createElement('p');
        if (block.t === 'note') node.className = 'drawer__note';
        node.textContent = block.v;
      } else if (block.t === 'h') {
        node = document.createElement('h3');
        node.textContent = block.v;
      } else if (block.t === 'ul') {
        node = document.createElement('ul');
        block.v.forEach((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          node.appendChild(li);
        });
      }
      if (node) contentEl.appendChild(node);
    });
    return true;
  }

  function open(key) {
    if (!render(key)) return;
    lastFocused = document.activeElement;
    drawer.hidden = false;
    lockScroll(true);
    const body = $('#drawerBody');
    if (body) body.scrollTop = 0;
    closeBtn?.focus();
  }

  function close(restoreFocus = true) {
    if (drawer.hidden) return;
    drawer.hidden = true;
    lockScroll(false);
    if (restoreFocus && lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  $$('[data-open-doc]').forEach((btn) => {
    btn.addEventListener('click', () => open(btn.dataset.openDoc));
  });
  closeBtn?.addEventListener('click', () => close());
  $$('[data-close-drawer]').forEach((el) => el.addEventListener('click', () => close()));
  $('#drawerCta')?.addEventListener('click', () => close(false));

  document.addEventListener('keydown', (ev) => {
    if (drawer.hidden) return;
    if (ev.key === 'Escape') close();
    if (ev.key !== 'Tab') return;
    const focusables = $$('a[href], button:not([disabled])', panel);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault();
      first.focus();
    }
  });
}

/* ── Animação de rolagem ──────────────────────────────────────
   Os blocos entram ao aparecer na tela e saem ao deixá-la, nos dois
   sentidos: descendo, sobem de baixo; subindo, descem de cima. */
const REVEAL = [
  '.sec-head',
  '.eyebrow--center',
  '.statement',
  '.center',
  '.figures > div',
  '.principles > div',
  '.filter',
  '.case',
  '.scales',
  '.steps li',
  '.area',
  '.also',
  '.partner',
  '.timeline__list li',
  '.faq-aside',
  '.faq',
  '.lab',
  '.post',
  '.contact__panel',
  '.office-card',
  '.farewell',
  '.footer__grid > *',
].join(',');

function initReveal() {
  if (reducedMotion() || !('IntersectionObserver' in window)) return;
  const root = document.documentElement;

  let lastY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 4) return;
      root.dataset.scroll = y > lastY ? 'down' : 'up';
      lastY = y;
    },
    { passive: true }
  );
  root.dataset.scroll = 'down';

  const items = $$(REVEAL);
  items.forEach((el) => {
    // Atraso em cascata entre irmãos do mesmo grupo (máx. 5 passos).
    const siblings = Array.from(el.parentElement?.children || []).filter((c) => c.matches(REVEAL));
    el.style.setProperty('--d', Math.min(siblings.indexOf(el), 5) * 80 + 'ms');
    el.classList.add('reveal');
  });

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-in', entry.isIntersecting);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
  );
  items.forEach((el) => io.observe(el));

  /* Parallax leve na abertura: retrato e nome gigante andam em ritmos diferentes. */
  const word = $('.hero__word');
  const portrait = $('.hero__portrait img') // na imagem, não no contêiner: transform no contêiner isolaria o blend;
  const hero = $('.hero');
  if (!hero) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = Math.min(window.scrollY, hero.offsetHeight);
    if (word) word.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
    if (portrait) portrait.style.transform = `translate3d(0, ${y * -0.08}px, 0)`;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
}

/* ── Cursor personalizado ─────────────────────────────────────
   Ponto dourado que segue o mouse e anel que o acompanha com atraso.
   Só em dispositivos com mouse e sem preferência por menos movimento. */
function initCursor() {
  if (reducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const dot = document.createElement('div');
  const ring = document.createElement('div');
  const label = document.createElement('span');
  dot.className = 'cursor-dot';
  ring.className = 'cursor-ring';
  label.className = 'cursor-ring__label';
  ring.appendChild(label);
  [dot, ring].forEach((el) => el.setAttribute('aria-hidden', 'true'));
  document.body.append(ring, dot);
  document.documentElement.classList.add('has-cursor');

  let mx = -100;
  let my = -100;
  let rx = mx;
  let ry = my;
  let visible = false;

  window.addEventListener(
    'pointermove',
    (ev) => {
      if (ev.pointerType !== 'mouse') return;
      mx = ev.clientX;
      my = ev.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      if (!visible) {
        visible = true;
        rx = mx;
        ry = my;
        document.documentElement.classList.add('cursor-on');
      }
    },
    { passive: true }
  );
  document.addEventListener('pointerleave', () => {
    visible = false;
    document.documentElement.classList.remove('cursor-on');
  });
  window.addEventListener('pointerdown', () => ring.classList.add('is-down'));
  window.addEventListener('pointerup', () => ring.classList.remove('is-down'));

  const loop = () => {
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  /* Estados: sobre links/botões o anel cresce; sobre os casos mostra "Ver";
     sobre campos de texto o cursor some para dar lugar ao cursor de texto. */
  const INTERACTIVE = 'a, button, summary, label, select, [data-cursor], .steps li';
  const TEXT = 'input:not([type="radio"]):not([type="checkbox"]), textarea, .lab__result';
  document.addEventListener('pointerover', (ev) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    const isText = Boolean(t.closest(TEXT));
    const onCase = t.closest('.case');
    const onDark = t.closest('.hero, .section--dark, .footer, .case, .partner--dark, .lab, .office-card__info, .topbar, .mobile-menu');
    ring.classList.toggle('is-hover', !isText && Boolean(t.closest(INTERACTIVE)));
    ring.classList.toggle('is-label', Boolean(onCase) && !t.closest(INTERACTIVE));
    ring.classList.toggle('is-text', isText);
    dot.classList.toggle('is-text', isText);
    ring.classList.toggle('on-dark', Boolean(onDark));
    label.textContent = onCase ? 'Ver' : '';
  });
}

/* ── Vídeos sob demanda ───────────────────────────────────────
   O vídeo (cerca de 1 MB) só é baixado quando chega perto da tela, toca
   enquanto está visível e pausa fora dela. Quem pede menos movimento vê
   apenas a imagem de capa. */
function initLazyVideos() {
  const videos = $$('video[data-lazy-video]');
  if (!videos.length || reducedMotion() || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target: video, isIntersecting }) => {
        if (isIntersecting) {
          video.preload = 'auto';
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    },
    { rootMargin: '200px 0px' }
  );
  videos.forEach((v) => io.observe(v));
}

function boot() {
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
  document.documentElement.classList.add('js');

  initHeader();
  initConsultLinks();
  initPartners();
  initCases();
  initDrawer();
  initSecureForm();
  initSanitizerLab();
  initReveal();
  initCursor();
  initLazyVideos();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
