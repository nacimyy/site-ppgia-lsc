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

function buildHeader() {
  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  header.classList.add('site-header');
  const content = node('div', 'header-content wrap');

  const brand = node('a', 'brand');
  brand.href = './index.html';
  const logo = node('img');
  logo.src = './laboratory.png';
  logo.alt = '';
  logo.width = 112;
  logo.height = 112;
  const names = node('span', 'brand-names');
  names.append(node('strong', 'brand-title', 'Laboratório de Sistemas Ciberfísicos'), node('span', 'brand-subtitle', 'PPGIA / PUCPR'));
  brand.append(logo, names);
  brand.setAttribute('aria-label', 'Laboratório de Sistemas Ciberfísicos, PPGIA / PUCPR: página inicial');

  const nav = node('nav', 'site-nav');
  nav.setAttribute('aria-label', 'Menu principal');
  const toggle = node('button', 'nav-toggle', 'Menu');
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'site-nav-list');
  const list = node('ul', 'nav-list');
  list.id = 'site-nav-list';
  const page = currentPage();
  NAV_ITEMS.forEach(item => {
    const entry = node('li');
    const link = node('a', 'nav-link', item.label);
    link.href = item.href;
    if (item.page === page) link.setAttribute('aria-current', 'page');
    link.addEventListener('click', () => setMenuOpen(false));
    entry.append(link);
    list.append(entry);
  });

  function setMenuOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }
  toggle.addEventListener('click', () => setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenuOpen(false);
      toggle.focus();
    }
  });

  nav.append(toggle, list);
  content.append(brand, nav);
  header.replaceChildren(content);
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
  const content = node('div', 'footer-content wrap');

  const identity = node('div', 'footer-identity');
  identity.append(node('p', 'footer-title', lab.name), node('p', 'footer-text', lab.institution));
  if (lab.contact && lab.contact.address) {
    const address = node('address', 'footer-text', lab.contact.address);
    identity.append(address);
  }

  const nav = node('nav', 'footer-nav');
  nav.setAttribute('aria-label', 'Links institucionais');
  const list = node('ul', 'footer-list');
  footerLinks(lab).forEach(item => {
    const entry = node('li');
    entry.append(externalLink(item.label, item.url, 'footer-link'));
    list.append(entry);
  });
  nav.append(node('p', 'footer-label', 'Links'), list);

  const contact = node('div', 'footer-contact');
  const contactInfo = lab.contact || {};
  contact.append(node('p', 'footer-label', 'Contato'));
  asList(contactInfo.email).forEach(email => {
    const link = node('a', 'footer-link', email);
    link.href = 'mailto:' + email;
    contact.append(link);
  });
  if (contactInfo.phone) {
    const phone = node('a', 'footer-link', contactInfo.phone);
    phone.href = 'tel:+55' + contactInfo.phone.replace(/\D/g, '');
    contact.append(phone);
  }

  content.append(identity, nav, contact);
  const bottom = node('p', 'footer-bottom wrap', '© ' + new Date().getFullYear() + ' ' + lab.name + ' · ' + lab.institution);
  footer.replaceChildren(content, bottom);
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
