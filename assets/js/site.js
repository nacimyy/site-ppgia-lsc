'use strict';

// Módulo compartilhado por todas as páginas: utilitários de DOM, leitura dos
// JSON em ./data/ e montagem do menu e do rodapé.

const NAV_ITEMS = [
  { page: 'inicio', label: 'Início', href: './index.html' },
  { page: 'pesquisadores', label: 'Pesquisadores', href: './pesquisadores.html' },
  { page: 'projetos', label: 'Projetos', href: './projetos.html' },
  { page: 'publicacoes', label: 'Publicações', href: './publicacoes.html' },
  { page: 'datasets', label: 'Datasets', href: './datasets.html' },
  { page: 'contato', label: 'Contato', href: './index.html#contato' }
];

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function externalLink(text, url, className) {
  const link = node('a', className, text);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

const jsonCache = new Map();

// Lê ./data/<name>.json uma única vez por página.
function loadData(name) {
  if (!jsonCache.has(name)) {
    const url = './data/' + name + '.json';
    jsonCache.set(name, fetch(url).then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status + ' em ' + url);
      return response.json();
    }).catch(error => {
      jsonCache.delete(name);
      throw error;
    }));
  }
  return jsonCache.get(name);
}

function asList(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  return value ? [value] : [];
}

function currentPage() {
  return document.body.dataset.page || 'inicio';
}

// Marca que o JavaScript está ativo: o CSS só esconde o menu atrás do botão
// "Menu" quando esta classe existe (sem JS os links ficam sempre visíveis).
document.documentElement.classList.add('js');

function buildBrand() {
  const brand = node('a', 'id');
  brand.href = './index.html';
  brand.setAttribute('aria-label', 'Laboratório de Sistemas Ciberfísicos, PPGIA / PUCPR: página inicial');
  const logo = node('img');
  logo.src = './laboratory.png';
  logo.alt = '';
  logo.width = 64;
  logo.height = 64;
  const names = node('span');
  names.append(node('b', '', 'Laboratório de Sistemas Ciberfísicos'), node('small', '', 'PPGIA / PUCPR · CPS-LAB'));
  brand.append(logo, names);
  return brand;
}

function buildHeader() {
  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  header.classList.add('site-header');
  const bar = node('div', 'wrap bar');

  const nav = node('nav', 'nav');
  nav.setAttribute('aria-label', 'Menu principal');
  const toggle = node('button', 'nav-toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'site-nav-list');
  const icon = node('span', 'nav-icon');
  icon.setAttribute('aria-hidden', 'true');
  const label = node('span', 'nav-label', 'Menu');
  toggle.append(icon, label);

  const list = node('ul');
  list.id = 'site-nav-list';
  const page = currentPage();
  NAV_ITEMS.forEach(item => {
    const entry = node('li');
    const link = node('a', '', item.label);
    link.href = item.href;
    if (item.page === page) link.setAttribute('aria-current', 'page');
    link.addEventListener('click', () => setMenuOpen(false));
    entry.append(link);
    list.append(entry);
  });

  // O botão só aparece até 900px de largura (ver site.css).
  function setMenuOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Fechar' : 'Menu';
  }
  toggle.addEventListener('click', () => setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenuOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (nav.classList.contains('is-open') && !nav.contains(event.target)) setMenuOpen(false);
  });

  nav.append(toggle, list);
  bar.append(buildBrand(), nav);
  header.replaceChildren(bar);
}

function footerLinks(lab) {
  const links = lab.links || {};
  return [
    { label: 'PPGIA', url: links.ppgia },
    { label: 'PUCPR', url: links.pucpr },
    { label: 'Grupo no CNPq', url: links.cnpq },
    { label: 'GitHub', url: links.github },
    { label: 'LinkedIn', url: links.linkedin }
  ].filter(item => item.url);
}

function buildFooter(lab) {
  const footer = document.querySelector('[data-site-footer]');
  if (!footer) return;
  footer.classList.add('site-footer');
  const content = node('div', 'wrap');

  footerLinks(lab).forEach(item => content.append(externalLink(item.label, item.url)));
  const contact = lab.contact || {};
  asList(contact.email).forEach(email => {
    const link = node('a', '', email);
    link.href = 'mailto:' + email;
    content.append(link);
  });
  if (contact.phone) {
    const phone = node('a', '', contact.phone);
    phone.href = 'tel:+55' + contact.phone.replace(/\D/g, '');
    content.append(phone);
  }
  content.append(node('span', 'copy', '© ' + new Date().getFullYear() + ' ' + lab.name + ' · ' + lab.institution));
  footer.replaceChildren(content);
}

async function initSite() {
  buildHeader();
  try {
    buildFooter(await loadData('lab'));
  } catch (error) {
    console.error('Erro ao carregar dados do laboratório:', error);
  }
}

initSite();
