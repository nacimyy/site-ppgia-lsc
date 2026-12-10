'use strict';

// Página de publicações: lista por ano com filtros por tipo, linha de
// pesquisa e autor do lab. Depende de site.js.
// Aceita ?tipo=, ?linha=, ?autor= e #pub-<id> (destaca a publicação).

const pubFilters = { tipo: '', linha: '', autor: '' };

function readPubFilters() {
  const params = new URLSearchParams(location.search);
  Object.keys(pubFilters).forEach(key => { pubFilters[key] = params.get(key) || ''; });
}

function writePubFilters() {
  const params = new URLSearchParams();
  Object.entries(pubFilters).forEach(([key, value]) => { if (value) params.set(key, value); });
  const query = params.toString();
  history.replaceState(null, '', location.pathname + (query ? '?' + query : '') + location.hash);
}

// Linhas de uma publicação: as do projeto a que ela pertence.
function publicationLines(publication, projects) {
  const project = projects.find(item => item.id === publication.project);
  return project ? asList(project.research_lines) : [];
}

function matches(publication, ctx) {
  return (!pubFilters.tipo || publication.type === pubFilters.tipo) &&
    (!pubFilters.linha || publicationLines(publication, ctx.projects).includes(pubFilters.linha)) &&
    (!pubFilters.autor || asList(publication.lab_authors).includes(pubFilters.autor));
}

function typeButtons(types, onChange) {
  const group = node('div', 'filter');
  group.append(node('span', '', 'Tipo'));
  const options = [{ label: 'Todos', value: '' }, ...types.map(type => ({ label: PUBLICATION_TYPES[type] || type, value: type }))];
  const buttons = options.map(option => {
    const button = node('button', '', option.label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(pubFilters.tipo === option.value));
    button.addEventListener('click', () => {
      pubFilters.tipo = option.value;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      onChange();
    });
    return button;
  });
  group.append(...buttons);
  return group;
}

function selectFilter(id, label, key, options, onChange) {
  const group = node('div', 'filter');
  const labelEl = node('label', '', label);
  labelEl.htmlFor = id;
  const select = node('select');
  select.id = id;
  [{ label: key === 'linha' ? 'Todas' : 'Todos', value: '' }, ...options].forEach(option => {
    const item = node('option', '', option.label);
    item.value = option.value;
    if (pubFilters[key] === option.value) item.selected = true;
    select.append(item);
  });
  select.addEventListener('change', () => {
    pubFilters[key] = select.value;
    onChange();
  });
  group.append(labelEl, select);
  return group;
}

function renderPublications(publications, ctx) {
  const container = document.getElementById('publicacoes');
  const visible = publications.filter(publication => matches(publication, ctx));
  document.getElementById('contagem').textContent = !visible.length ? 'Nenhuma publicação encontrada'
    : visible.length === 1 ? '1 publicação encontrada' : visible.length + ' publicações encontradas';
  if (!visible.length) finish(container, node('p', 'empty', 'Nenhuma publicação com esses filtros.'));
  else finish(container, ...publicationsByYear(visible, ctx, 'h2'));
  writePubFilters();
}

function renderPubFilters(publications, ctx) {
  const types = Object.keys(PUBLICATION_TYPES).filter(type => publications.some(item => item.type === type));
  const lineIds = new Set(publications.flatMap(item => publicationLines(item, ctx.projects)));
  const lines = ctx.lines.filter(line => lineIds.has(line.id));
  const authorIds = new Set(publications.flatMap(item => asList(item.lab_authors)));
  const authors = ctx.people.filter(person => authorIds.has(person.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  // Filtro da URL que não existe nos dados é ignorado.
  if (pubFilters.tipo && !types.includes(pubFilters.tipo)) pubFilters.tipo = '';
  if (pubFilters.linha && !lines.some(line => line.id === pubFilters.linha)) pubFilters.linha = '';
  if (pubFilters.autor && !authors.some(person => person.id === pubFilters.autor)) pubFilters.autor = '';

  const update = () => renderPublications(publications, ctx);
  const box = document.getElementById('filtros');
  box.append(typeButtons(types, update));
  if (lines.length) {
    box.append(selectFilter('filtro-linha', 'Linha', 'linha', lines.map(line => ({
      label: lineCode(ctx.lines, line.id) + ' · ' + line.name, value: line.id
    })), update));
  }
  if (authors.length) {
    box.append(selectFilter('filtro-autor', 'Autor do lab', 'autor', authors.map(person => ({ label: person.name, value: person.id })), update));
  }
  box.hidden = false;
}

// #pub-<id>: mostra e destaca a publicação (limpa filtros que a escondam).
function showFromHash(publications, ctx) {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id.startsWith('pub-')) return;
  const publication = publications.find(item => 'pub-' + item.id === id);
  if (!publication) return;
  if (!matches(publication, ctx)) {
    Object.keys(pubFilters).forEach(key => { pubFilters[key] = ''; });
    document.querySelectorAll('#filtros [aria-pressed]').forEach(button => button.setAttribute('aria-pressed', String(button.textContent === 'Todos')));
    document.querySelectorAll('#filtros select').forEach(select => { select.value = ''; });
    renderPublications(publications, ctx);
  }
  const target = document.getElementById(id);
  document.querySelectorAll('.pub.is-target').forEach(item => item.classList.remove('is-target'));
  target.classList.add('is-target');
  target.scrollIntoView({ block: 'start' });
}

async function initPublications() {
  readPubFilters();
  const container = document.getElementById('publicacoes');
  try {
    const [lab, publications, projects, people] = await Promise.all(
      ['lab', 'publications', 'projects', 'people'].map(loadData));
    const ctx = { projects, people, lines: asList(lab.research_lines) };
    renderPubFilters(publications, ctx);
    renderPublications(publications, ctx);
    showFromHash(publications, ctx);
    window.addEventListener('hashchange', () => showFromHash(publications, ctx));
  } catch (error) {
    console.error('Erro ao carregar as publicações:', error);
    showError(container, 'Não foi possível carregar as publicações.');
  }
}

initPublications();
