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

// ---------------------------------------------------------------------------
// Utilitários de dados usados por várias páginas
// ---------------------------------------------------------------------------

const PUBLICATION_TYPES = {
  periodico: 'periódico',
  conferencia: 'conferência',
  capitulo: 'capítulo',
  dissertacao: 'dissertação',
  tese: 'tese'
};

const ROLE_LABELS = {
  coordenacao: 'coordenação',
  colaborador: 'colaborador(a)',
  doutorado: 'doutorado',
  mestrado: 'mestrado',
  pibic: 'iniciação científica (PIBIC)',
  estudante: 'estudante'
};

function twoDigits(value) {
  return String(value).padStart(2, '0');
}

// Código curto de uma linha de pesquisa (LP-01…), pela ordem em lab.json.
function lineCode(lines, id) {
  const index = asList(lines).findIndex(line => line.id === id);
  return index < 0 ? '' : 'LP-' + twoDigits(index + 1);
}

// Código curto de um projeto (PRJ-01…), pela ordem em projects.json.
function projectCodeById(projects, id) {
  const index = asList(projects).findIndex(project => project.id === id);
  return index < 0 ? '' : 'PRJ-' + twoDigits(index + 1);
}

function metadataValue(project, label) {
  const item = asList(project.metadata).find(entry => entry.label === label);
  return item ? item.value : '';
}

function projectUrl(id) {
  return './projeto.html?id=' + encodeURIComponent(id);
}

function personUrl(id) {
  return './pesquisadores.html#' + encodeURIComponent(id);
}

function doiUrl(doi) {
  return doi ? 'https://doi.org/' + doi : '';
}

// Troca o conteúdo de um contêiner e marca o fim do carregamento.
function finish(container, ...children) {
  container.replaceChildren(...children);
  container.setAttribute('aria-busy', 'false');
}

function showError(container, message) {
  // Dentro de <dl> e <ul> só valem <div> e <li>.
  const tag = { DL: 'div', UL: 'li' }[container.tagName] || 'p';
  const state = node(tag, 'state error', message);
  state.setAttribute('role', 'alert');
  finish(container, state);
}

function copyText(button, text, doneLabel) {
  const original = button.textContent;
  navigator.clipboard.writeText(text).then(() => {
    button.textContent = doneLabel;
  }).catch(() => {
    button.textContent = 'Erro ao copiar';
  }).finally(() => {
    setTimeout(() => { button.textContent = original; }, 2000);
  });
}

// Item de publicação no formato de lista (páginas de projeto e de publicações).
// ctx: { people, projects, lines }
function publicationItem(publication, ctx) {
  const article = node('article', 'pub');
  article.id = 'pub-' + publication.id;

  const ref = node('p', 'ref');
  const labIds = asList(publication.lab_authors);
  const labPeople = labIds.map(id => asList(ctx.people).find(person => person.id === id)).filter(Boolean);
  const authors = asList(publication.authors);
  authors.forEach((author, index) => {
    const member = labPeople.find(person => person.name === author);
    if (member) {
      const link = node('a', '', author);
      link.href = personUrl(member.id);
      ref.append(link);
    } else ref.append(author);
    ref.append(index < authors.length - 1 ? ', ' : '. ');
  });
  ref.append(publication.title + '. ');
  if (publication.venue) ref.append(node('em', '', publication.venue), ', ');
  ref.append((publication.year || 's.d.') + '.');
  article.append(ref);

  const meta = node('p', 'meta');
  const parts = [PUBLICATION_TYPES[publication.type] || publication.type];
  const project = asList(ctx.projects).find(item => item.id === publication.project);
  if (project) asList(project.research_lines).forEach(id => parts.push(lineCode(ctx.lines, id)));
  meta.append(parts.filter(Boolean).join(' · '));
  if (project) {
    meta.append(' · ');
    const link = node('a', '', 'Projeto ' + projectCodeById(ctx.projects, project.id));
    link.href = projectUrl(project.id);
    meta.append(link);
  }
  article.append(meta);

  const actions = node('div', 'btn-group');
  const add = (label, url, extra) => {
    const link = externalLink(label, url, 'btn btn-sm' + (extra || ''));
    link.setAttribute('aria-label', label + ': ' + publication.title);
    actions.append(link);
  };
  if (publication.doi) add('DOI', doiUrl(publication.doi), ' btn-wine');
  if (publication.pdf_url) add('PDF', publication.pdf_url);
  if (publication.repo_url) add('Código', publication.repo_url);
  if (publication.dataset) {
    const link = node('a', 'btn btn-sm', 'Dataset');
    link.href = './datasets.html#' + encodeURIComponent(publication.dataset);
    actions.append(link);
  }
  if (publication.bibtex && navigator.clipboard) {
    const button = node('button', 'btn btn-sm', 'Copiar BibTeX');
    button.type = 'button';
    button.setAttribute('aria-label', 'Copiar BibTeX: ' + publication.title);
    button.addEventListener('click', () => copyText(button, publication.bibtex, 'BibTeX copiado'));
    actions.append(button);
  }
  if (actions.childElementCount) article.append(actions);
  return article;
}

// Card de projeto (home e página de projetos).
// options.fullPeriod: mostra as datas completas em vez dos anos;
// options.summary: inclui o resumo do projeto.
function projectCard(project, ctx, options = {}) {
  const article = node('article');
  const card = node('a', 'cell proj');
  card.href = projectUrl(project.id);
  if (project.image) {
    const image = node('img');
    image.src = project.image;
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once: true });
    card.append(image);
  }
  const code = [projectCodeById(ctx.projects, project.id)];
  const period = metadataValue(project, 'Período');
  if (period && options.fullPeriod) code.push(period.replace(' a ', ' – '));
  else if (period) {
    const years = period.match(/\d{4}/g);
    if (years) code.push([...new Set(years)].join('–'));
  }
  if (project.partner && project.partner.name) code.push(project.partner.name.split(/\s+/)[0]);

  const body = node('div', 'body');
  body.append(node('p', 'code', code.join(' · ')), node('h3', '', project.short_title || project.title));
  if (options.summary && project.summary) body.append(node('p', '', project.summary));
  const chips = node('div', 'chips');
  if (project.status) chips.append(node('span', 'chip on', project.status));
  asList(project.research_lines).forEach(id => {
    const lineCodeText = lineCode(ctx.lines, id);
    if (lineCodeText) chips.append(node('span', 'chip', lineCodeText));
  });
  if (chips.childElementCount) body.append(chips);
  card.append(body);
  article.append(card);
  return article;
}

// Lista de publicações agrupada por ano, do mais recente para o mais antigo.
function publicationsByYear(publications, ctx) {
  const years = new Map();
  [...publications].sort((a, b) => (b.year || 0) - (a.year || 0)).forEach(publication => {
    const year = publication.year || 's.d.';
    if (!years.has(year)) years.set(year, []);
    years.get(year).push(publication);
  });
  return [...years].map(([year, items]) => {
    const block = node('div', 'year-block');
    const row = node('div', 'year');
    const list = node('div');
    list.append(...items.map(item => publicationItem(item, ctx)));
    row.append(node('h3', '', String(year)), list);
    block.append(row);
    return block;
  });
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
