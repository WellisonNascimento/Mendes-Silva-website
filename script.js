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
    window.matchMedia('(min-width: 961px)').addEventListener('change', (mq) => {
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
  if (!buttons.length || !cases.length) return;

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
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
