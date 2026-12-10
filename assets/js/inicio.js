'use strict';

// Página inicial: preenche as seções do index.html a partir de ./data/*.json.
// Depende de site.js (utilitários de DOM e de dados).

const RESEARCHER_ROLES = ['coordenacao', 'colaborador'];
const STUDENT_ROLES = ['doutorado', 'mestrado', 'pibic'];
const RECENT_PUBLICATIONS = 5;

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

function renderFeaturedProjects(projects, lab) {
  const ctx = { projects, lines: asList(lab.research_lines) };
  const featured = projects.filter(project => project.featured);
  const container = document.getElementById('projetos-destaque');
  if (!featured.length) finish(container, node('p', 'state', 'Nenhum projeto em destaque no momento.'));
  else finish(container, ...featured.map(project => projectCard(project, ctx)));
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

function publicationLinks(publication) {
  const cell = node('td', 'lk');
  const links = node('div', 'links');
  const add = (text, url, label) => {
    const link = externalLink(text, url);
    link.setAttribute('aria-label', label + ': ' + publication.title);
    links.append(link);
  };
  if (publication.doi) add('[doi]', doiUrl(publication.doi), 'DOI');
  if (publication.pdf_url) add('[pdf]', publication.pdf_url, 'PDF');
  if (publication.repo_url) add('[code]', publication.repo_url, 'Código');
  if (publication.bibtex && navigator.clipboard) {
    const button = node('button', 'link-btn', '[bib]');
    button.type = 'button';
    button.setAttribute('aria-label', 'Copiar BibTeX: ' + publication.title);
    button.addEventListener('click', () => copyText(button, publication.bibtex, '[copiado]'));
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

// Ícones simples (traço em currentColor). O do GitHub é a marca oficial.
const LINK_ICONS = {
  ppgia: '<path d="M12 4 2 9l10 5 10-5-10-5Z"/><path d="M6 11.2V16c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.8"/>',
  pucpr: '<path d="M3 10h18L12 4 3 10Z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  cnpq: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>'
};

function linkIcon(key) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.6');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = LINK_ICONS[key] || '';
  return svg;
}

// Links institucionais na abertura (dados em lab.links).
function renderHeroLinks(lab) {
  const container = document.getElementById('links-institucionais');
  const links = lab.links || {};
  const items = [['ppgia', 'PPGIA'], ['pucpr', 'PUCPR'], ['cnpq', 'Grupo no CNPq'], ['github', 'GitHub']]
    .filter(([key]) => links[key]);
  container.replaceChildren(...items.map(([key, label]) => {
    const item = node('li');
    const link = externalLink('', links[key]);
    link.append(linkIcon(key), node('span', '', label));
    link.setAttribute('aria-label', label + ' (abre em nova aba)');
    item.append(link);
    return item;
  }));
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
    renderHeroLinks(lab);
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
