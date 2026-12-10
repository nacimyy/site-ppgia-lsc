'use strict';

// Página de um projeto: projeto.html?id=<id em data/projects.json>.
// Depende de site.js.

function sectionBlock(id, title, ...content) {
  const section = node('section');
  section.setAttribute('aria-labelledby', id);
  const head = node('div', 'shead');
  const heading = node('h2', '', title);
  heading.id = id;
  head.append(heading);
  section.append(head, ...content);
  return section;
}

function pageHead(project, ctx) {
  const head = node('div', 'page-head');
  const crumbs = node('p', 'crumbs');
  const home = node('a', '', 'Início');
  home.href = './index.html';
  const list = node('a', '', 'Projetos');
  list.href = './projetos.html';
  crumbs.append(home, ' / ', list, ' / ' + projectCodeById(ctx.projects, project.id));
  head.append(crumbs, node('h1', '', project.short_title || project.title));
  // Com título curto, o título oficial completo vira o subtítulo.
  const lead = project.short_title && project.short_title !== project.title ? project.title : project.summary;
  if (lead) head.append(node('p', 'lead', lead));
  const chips = node('div', 'chips head-chips');
  if (project.status) chips.append(node('span', 'chip on', project.status));
  asList(project.research_lines).forEach(id => {
    const line = ctx.lines.find(item => item.id === id);
    if (!line) return;
    const chip = node('a', 'chip', lineCode(ctx.lines, id) + ' · ' + line.name);
    chip.href = './projetos.html?linha=' + encodeURIComponent(id);
    chips.append(chip);
  });
  if (chips.childElementCount) head.append(chips);
  return head;
}

function metaTable(project) {
  const items = asList(project.metadata).filter(item => item.label && item.value);
  if (!items.length) return null;
  const list = node('dl', 'meta-table');
  items.forEach(item => {
    const entry = node('div');
    entry.append(node('dt', '', item.label), node('dd', '', item.value));
    list.append(entry);
  });
  return list;
}

function partnerBar(partner) {
  if (!partner || !partner.name) return null;
  const bar = node('div', 'partner');
  bar.append(node('span', 'label', 'Empresa parceira'));
  if (partner.logo) {
    const logo = node('img');
    logo.src = partner.logo;
    logo.alt = partner.name;
    logo.addEventListener('error', () => logo.replaceWith(node('strong', '', partner.name)), { once: true });
    bar.append(logo);
  } else bar.append(node('strong', '', partner.name));
  if (partner.url) {
    const link = externalLink('Visitar site ↗', partner.url);
    link.setAttribute('aria-label', 'Visitar o site de ' + partner.name);
    bar.append(link);
  }
  return bar;
}

function aboutPanel(project) {
  const panel = node('div', 'panel');
  if (project.description) panel.append(node('p', 'project-description', project.description));
  const sections = asList(project.sections);
  if (sections.length) {
    const columns = node('div', 'two-col project-sections');
    sections.forEach(section => {
      const block = node('div');
      if (section.title) block.append(node('h3', 'label', section.title));
      if (section.text) block.append(node('p', '', section.text));
      if (asList(section.items).length) {
        const list = node('ul', 'list-check');
        section.items.forEach(item => list.append(node('li', '', item)));
        block.append(list);
      }
      columns.append(block);
    });
    panel.append(columns);
  }
  return panel.childElementCount ? panel : null;
}

function teamGrid(project, people) {
  const team = people.filter(person => person.work && person.work.project === project.id);
  if (!team.length) return node('p', 'empty', 'Nenhuma pessoa vinculada a este projeto ainda.');
  const grid = node('div', 'grid three');
  team.forEach(person => {
    const card = node('a', 'cell');
    card.href = personUrl(person.id);
    card.append(node('p', 'code', ROLE_LABELS[person.role] || person.role), node('h3', '', person.name));
    if (person.work.title) card.append(node('p', '', person.work.title));
    grid.append(card);
  });
  return grid;
}

// Primeira mídia do resultado: imagem (abre em tamanho original numa nova
// aba), arquivo de vídeo (MP4, WebM, Ogg) ou vídeo incorporado (YouTube, Vimeo).
function resultMedia(result) {
  const media = asList(result.media).find(item => item.url);
  if (!media) return null;
  if (media.type === 'video') {
    const box = node('div', 'result-media result-video');
    const isFile = /\.(mp4|webm|ogg|ogv)(?:[?#]|$)/i.test(media.url);
    const player = node(isFile ? 'video' : 'iframe');
    player.src = media.url;
    if (isFile) {
      player.controls = true;
      player.playsInline = true;
      player.preload = 'metadata';
      player.setAttribute('aria-label', 'Vídeo: ' + result.title);
      player.addEventListener('error', () => box.remove(), { once: true });
    } else {
      player.title = 'Vídeo: ' + result.title;
      player.allowFullscreen = true;
      player.loading = 'lazy';
    }
    box.append(player);
    return box;
  }
  const link = externalLink('', media.url, 'result-media');
  link.setAttribute('aria-label', 'Abrir a figura em tamanho original: ' + result.title);
  const image = node('img');
  image.src = media.url;
  image.alt = media.caption || 'Figura do resultado: ' + result.title;
  image.loading = 'lazy';
  image.addEventListener('error', () => link.remove(), { once: true });
  link.append(image);
  return link;
}

function resultCard(result, publications) {
  const article = node('article', 'result');
  const media = resultMedia(result);
  if (media) article.append(media);
  else article.classList.add('no-media');
  const body = node('div', 'body');
  const tag = [result.result_type, result.category].filter(Boolean).join(' · ');
  if (tag) body.append(node('p', 'tag', tag));
  body.append(node('h3', '', result.title));
  if (result.description) body.append(node('p', 'muted', result.description));
  const caption = asList(result.media)[0] && result.media[0].caption;
  if (caption) body.append(node('p', 'caption', caption));

  const publication = publications.find(item => item.id === result.publication);
  if (result.publication && !publication) console.warn('Publicação não encontrada:', result.publication);
  const paper = publication ? doiUrl(publication.doi) || publication.pdf_url : '';
  const repo = publication && publication.repo_url;
  const buttons = node('div', 'btns');
  if (paper) buttons.append(externalLink('Ler artigo →', paper, 'btn btn-wine'));
  if (repo) buttons.append(externalLink('Repositório →', repo, 'btn'));
  if (buttons.childElementCount) body.append(buttons);
  article.append(body);
  return article;
}

function datasetsList(project, datasets) {
  const items = datasets.filter(dataset => dataset.project === project.id);
  if (!items.length) return node('p', 'empty', 'Nenhum dataset publicado para este projeto.');
  const grid = node('div', 'grid two');
  items.forEach(dataset => {
    const card = node('a', 'cell');
    card.href = './datasets.html#' + encodeURIComponent(dataset.id);
    card.append(node('h3', '', dataset.name));
    if (dataset.description) card.append(node('p', '', dataset.description));
    grid.append(card);
  });
  return grid;
}

function notFound(main, id) {
  document.title = 'Projeto não encontrado — Laboratório de Sistemas Ciberfísicos — PPGIA / PUCPR';
  const head = node('div', 'page-head');
  const crumbs = node('p', 'crumbs');
  const home = node('a', '', 'Início');
  home.href = './index.html';
  const list = node('a', '', 'Projetos');
  list.href = './projetos.html';
  crumbs.append(home, ' / ', list);
  const back = node('a', 'btn btn-wine', 'Ver todos os projetos →');
  back.href = './projetos.html';
  const buttons = node('div', 'btns');
  buttons.append(back);
  head.append(crumbs, node('h1', '', 'Projeto não encontrado'),
    node('p', 'lead', id ? 'Não existe projeto com o identificador "' + id + '".' : 'Nenhum projeto foi indicado no endereço.'), buttons);
  finish(main, head);
}

async function initProject() {
  const main = document.getElementById('conteudo');
  const id = new URLSearchParams(location.search).get('id') || '';
  try {
    const [lab, projects, publications, people, datasets] = await Promise.all(
      ['lab', 'projects', 'publications', 'people', 'datasets'].map(loadData));
    const project = projects.find(item => item.id === id);
    if (!project) {
      notFound(main, id);
      return;
    }
    const ctx = { projects, people, lines: asList(lab.research_lines) };
    document.title = (project.short_title || project.title) + ' — Projetos — Laboratório de Sistemas Ciberfísicos — PPGIA / PUCPR';
    if (project.summary) document.querySelector('meta[name="description"]').content = project.summary;

    const results = asList(project.subprojects);
    const projectPublications = publications.filter(item => item.project === project.id);
    const resultsSection = sectionBlock('resultados-titulo', 'Resultados',
      ...(results.length ? results.map(result => resultCard(result, publications)) : [node('p', 'empty', 'Nenhum resultado publicado ainda.')]));
    if (results.length) resultsSection.querySelector('.shead').append(node('span', '', twoDigits(results.length)));

    finish(main, ...[
      pageHead(project, ctx),
      metaTable(project),
      partnerBar(project.partner),
      aboutPanel(project) && sectionBlock('sobre-titulo', 'Sobre o projeto', aboutPanel(project)),
      sectionBlock('equipe-titulo', 'Equipe', teamGrid(project, people)),
      resultsSection,
      sectionBlock('publicacoes-titulo', 'Publicações do projeto',
        ...(projectPublications.length ? publicationsByYear(projectPublications, ctx) : [node('p', 'empty', 'Nenhuma publicação cadastrada para este projeto.')])),
      sectionBlock('datasets-titulo', 'Datasets do projeto', datasetsList(project, datasets))
    ].filter(Boolean));
  } catch (error) {
    console.error('Erro ao carregar o projeto:', error);
    const state = main.querySelector('.page-head .state');
    if (state) {
      state.textContent = 'Não foi possível carregar o projeto.';
      state.classList.add('error');
      state.setAttribute('role', 'alert');
    }
    main.setAttribute('aria-busy', 'false');
  }
}

initProject();
