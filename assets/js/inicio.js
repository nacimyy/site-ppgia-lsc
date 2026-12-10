'use strict';

// Página inicial: preenche as seções do index.html a partir de ./data/*.json.
// Depende de site.js (node, externalLink, loadData, asList).

const PUBLICATION_TYPES = {
  periodico: 'periódico',
  conferencia: 'conferência',
  capitulo: 'capítulo',
  dissertacao: 'dissertação',
  tese: 'tese'
};
const RESEARCHER_ROLES = ['coordenacao', 'colaborador'];
const STUDENT_ROLES = ['doutorado', 'mestrado', 'pibic'];
const RECENT_PUBLICATIONS = 5;

function twoDigits(value) {
  return String(value).padStart(2, '0');
}

function lineCode(lines, id) {
  const index = lines.findIndex(line => line.id === id);
  return index < 0 ? '' : 'LP-' + twoDigits(index + 1);
}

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

// Métricas: contam só registros ativos.
function renderMetrics(people, projects, publications) {
  const active = people.filter(person => person.status !== 'egresso');
  const count = roles => active.filter(person => roles.includes(person.role)).length;
  const items = [
    ['Pesquisadores', count(RESEARCHER_ROLES)],
    ['Estudantes', count(STUDENT_ROLES)],
    ['Projetos', projects.length],
    ['Publicações', publications.length]
  ];
  finish(document.getElementById('metricas'), ...items.map(([label, value]) => {
    const item = node('div');
    item.append(node('dt', '', label), node('dd', '', twoDigits(value)));
    return item;
  }));
}

// Sobre: parágrafos de lab.about divididos em duas colunas.
function renderAbout(lab) {
  const about = asList(lab.about);
  const half = Math.ceil(about.length / 2);
  const left = node('div');
  const right = node('div', 'muted');
  about.forEach((text, index) => (index < half ? left : right).append(node('p', '', text)));
  finish(document.getElementById('sobre'), left, right);
}

function renderLines(lab) {
  const lines = asList(lab.research_lines);
  finish(document.getElementById('linhas'), ...lines.map((line, index) => {
    const card = node('a', 'cell');
    card.href = './projetos.html?linha=' + encodeURIComponent(line.id);
    card.append(node('p', 'code', 'LP-' + twoDigits(index + 1)), node('h3', '', line.name));
    if (line.description) card.append(node('p', '', line.description));
    return card;
  }));
}

function projectCode(project, index) {
  const parts = ['PRJ-' + twoDigits(index + 1)];
  const period = asList(project.metadata).find(item => item.label === 'Período');
  const years = period ? period.value.match(/\d{4}/g) : null;
  if (years) parts.push([...new Set(years)].join('–'));
  if (project.partner && project.partner.name) parts.push(project.partner.name.split(/\s+/)[0]);
  return parts.join(' · ');
}

function renderFeaturedProjects(projects, lab) {
  const lines = asList(lab.research_lines);
  const featured = projects.map((project, index) => ({ project, index })).filter(item => item.project.featured);
  const container = document.getElementById('projetos-destaque');
  if (!featured.length) {
    finish(container, node('p', 'state', 'Nenhum projeto em destaque no momento.'));
    return;
  }
  finish(container, ...featured.map(({ project, index }) => {
    const article = node('article');
    const card = node('a', 'cell proj');
    card.href = './projeto.html?id=' + encodeURIComponent(project.id);
    if (project.image) {
      const image = node('img');
      image.src = project.image;
      image.alt = '';
      image.loading = 'lazy';
      image.addEventListener('error', () => image.remove(), { once: true });
      card.append(image);
    }
    const body = node('div', 'body');
    const chips = node('div', 'chips');
    if (project.status) chips.append(node('span', 'chip on', project.status));
    asList(project.research_lines).forEach(id => {
      const code = lineCode(lines, id);
      if (code) chips.append(node('span', 'chip', code));
    });
    body.append(node('p', 'code', projectCode(project, index)), node('h3', '', project.short_title || project.title));
    if (chips.childElementCount) body.append(chips);
    card.append(body);
    article.append(card);
    return article;
  }));
}

function surname(name) {
  return name.trim().split(/\s+/).pop();
}

// Referência curta: sobrenomes (membros do lab em negrito), título e veículo.
function reference(publication, people) {
  const ref = node('td', 'ref');
  const labNames = new Set(asList(publication.lab_authors)
    .map(id => people.find(person => person.id === id))
    .filter(Boolean)
    .map(person => person.name));
  const authors = asList(publication.authors);
  authors.forEach((author, index) => {
    ref.append(labNames.has(author) ? node('strong', '', surname(author)) : surname(author));
    ref.append(index < authors.length - 1 ? ', ' : '. ');
  });
  ref.append(publication.title + '. ');
  if (publication.venue) ref.append(node('em', '', publication.venue), '.');
  return ref;
}

function copyBibtex(button, bibtex) {
  navigator.clipboard.writeText(bibtex).then(() => {
    button.textContent = '[copiado]';
    setTimeout(() => { button.textContent = '[bib]'; }, 2000);
  }).catch(() => {
    button.textContent = '[erro]';
  });
}

function publicationLinks(publication) {
  const cell = node('td', 'lk');
  const links = node('div', 'links');
  const add = (text, url, label) => {
    const link = externalLink(text, url);
    link.setAttribute('aria-label', label + ': ' + publication.title);
    links.append(link);
  };
  if (publication.doi) add('[doi]', 'https://doi.org/' + publication.doi, 'DOI');
  if (publication.pdf_url) add('[pdf]', publication.pdf_url, 'PDF');
  if (publication.repo_url) add('[code]', publication.repo_url, 'Código');
  if (publication.bibtex && navigator.clipboard) {
    const button = node('button', 'link-btn', '[bib]');
    button.type = 'button';
    button.setAttribute('aria-label', 'Copiar BibTeX: ' + publication.title);
    button.addEventListener('click', () => copyBibtex(button, publication.bibtex));
    links.append(button);
  }
  cell.append(links);
  return cell;
}

function renderRecentPublications(publications, people) {
  const container = document.getElementById('publicacoes-recentes');
  const recent = [...publications].sort((a, b) => (b.year || 0) - (a.year || 0)).slice(0, RECENT_PUBLICATIONS);
  if (!recent.length) {
    finish(container, node('p', 'empty', 'Nenhuma publicação cadastrada.'));
    return;
  }
  const table = node('table');
  const head = node('thead');
  const headRow = node('tr');
  ['Ano', 'Referência', 'Tipo', 'Links'].forEach(label => {
    const th = node('th', '', label);
    th.scope = 'col';
    headRow.append(th);
  });
  head.append(headRow);
  const body = node('tbody');
  recent.forEach(publication => {
    const row = node('tr');
    row.append(
      node('td', 'y', publication.year ? String(publication.year) : '—'),
      reference(publication, people),
      node('td', 'type', PUBLICATION_TYPES[publication.type] || publication.type || ''),
      publicationLinks(publication)
    );
    body.append(row);
  });
  table.append(head, body);
  finish(container, table);
}

function renderPartners(lab) {
  finish(document.getElementById('parceiros'), ...asList(lab.partners).map(partner => {
    const item = node('li');
    const content = partner.url ? externalLink('', partner.url) : node('span');
    if (partner.logo) {
      const logo = node('img');
      logo.src = partner.logo;
      logo.alt = partner.name;
      logo.addEventListener('error', () => logo.replaceWith(partner.name), { once: true });
      content.append(logo);
    } else content.textContent = partner.name;
    item.append(content);
    return item;
  }));
}

function renderContact(lab) {
  const contact = lab.contact || {};
  const links = lab.links || {};
  const emails = asList(contact.email);
  const list = node('dl');
  const row = (label, ...content) => {
    const item = node('div');
    const value = node('dd');
    value.append(...content);
    item.append(node('dt', '', label), value);
    list.append(item);
  };
  if (emails.length) {
    row('E-mail', ...emails.flatMap((email, index) => {
      const link = node('a', '', email);
      link.href = 'mailto:' + email;
      return index ? [node('br'), link] : [link];
    }));
  }
  if (contact.phone) {
    const phone = node('a', '', contact.phone);
    phone.href = 'tel:+55' + contact.phone.replace(/\D/g, '');
    row('Telefone', phone);
  }
  if (contact.address) row('Endereço', contact.address);

  const invite = node('div');
  invite.append(node('p', '', 'Quer pesquisar com o laboratório? Entre em contato com a coordenação para conhecer os projetos em andamento e as oportunidades de mestrado, doutorado e iniciação científica.'));
  const buttons = node('div', 'btns');
  if (emails.length) {
    const mail = node('a', 'btn btn-wine', 'Enviar e-mail →');
    mail.href = 'mailto:' + emails[0];
    buttons.append(mail);
  }
  if (links.ppgia) buttons.append(externalLink('PPGIA →', links.ppgia, 'btn'));
  if (buttons.childElementCount) invite.append(buttons);
  finish(document.getElementById('contato-dados'), list, invite);
}

async function initHome() {
  let lab;
  try {
    lab = await loadData('lab');
    renderAbout(lab);
    renderLines(lab);
    renderPartners(lab);
    renderContact(lab);
  } catch (error) {
    console.error('Erro ao carregar data/lab.json:', error);
    ['sobre', 'linhas', 'parceiros', 'contato-dados'].forEach(id => showError(document.getElementById(id), 'Não foi possível carregar os dados do laboratório.'));
  }

  try {
    const [people, projects, publications] = await Promise.all([loadData('people'), loadData('projects'), loadData('publications')]);
    renderMetrics(people, projects, publications);
    if (lab) renderFeaturedProjects(projects, lab);
    else showError(document.getElementById('projetos-destaque'), 'Não foi possível carregar os projetos.');
    renderRecentPublications(publications, people);
  } catch (error) {
    console.error('Erro ao carregar pessoas, projetos ou publicações:', error);
    showError(document.getElementById('metricas'), 'Não foi possível carregar as métricas.');
    showError(document.getElementById('projetos-destaque'), 'Não foi possível carregar os projetos.');
    showError(document.getElementById('publicacoes-recentes'), 'Não foi possível carregar as publicações.');
  }
}

initHome();
