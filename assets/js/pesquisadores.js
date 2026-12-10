'use strict';

// Página de pesquisadores: pessoas de data/people.json agrupadas por papel,
// com bio e publicações. Depende de site.js.
// Endereços como pesquisadores.html#<id> abrem o card da pessoa.

const GROUPS = [
  { id: 'coordenacao', title: 'Coordenação', roles: ['coordenacao'], columns: 'two' },
  { id: 'colaboradores', title: 'Pesquisadores colaboradores', roles: ['colaborador'] },
  { id: 'doutorado', title: 'Doutorado', roles: ['doutorado'] },
  { id: 'mestrado', title: 'Mestrado', roles: ['mestrado'] },
  { id: 'iniciacao', title: 'Iniciação científica', roles: ['pibic'] }
];

const LINK_LABELS = [
  ['lattes', 'Lattes', 'Currículo Lattes'],
  ['orcid', 'ORCID', 'ORCID'],
  ['scholar', 'Scholar', 'Google Scholar'],
  ['github', 'GitHub', 'GitHub'],
  ['linkedin', 'LinkedIn', 'LinkedIn']
];

function initials(name) {
  const words = name.split(/\s+/).filter(word => word.length > 2 || /^[A-ZÀ-Ú]/.test(word));
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
}

function avatar(person) {
  if (person.photo) {
    const image = node('img', 'avatar');
    image.src = person.photo;
    image.alt = '';
    image.width = 64;
    image.height = 64;
    image.loading = 'lazy';
    return image;
  }
  const box = node('span', 'avatar', initials(person.name));
  box.setAttribute('aria-hidden', 'true');
  return box;
}

function year(date) {
  return date ? String(date).slice(0, 4) : '';
}

function personFacts(person, ctx) {
  const facts = [];
  const advisor = ctx.people.find(item => item.id === person.advisor);
  if (person.since) facts.push(['Ingresso', year(person.since)]);
  if (advisor) {
    const link = node('a', '', advisor.name);
    link.href = '#' + advisor.id;
    facts.push(['Orientação', link]);
  }
  const work = person.work || {};
  if (work.title) facts.push(['Tema', work.title]);
  const project = ctx.projects.find(item => item.id === work.project);
  if (project) {
    const link = node('a', '', projectCodeById(ctx.projects, project.id));
    link.href = projectUrl(project.id);
    link.title = project.short_title || project.title;
    facts.push(['Projeto', link]);
  }
  if (!facts.length) return null;
  const list = node('dl');
  facts.forEach(([label, value]) => {
    const row = node('div');
    const dd = node('dd');
    dd.append(value);
    row.append(node('dt', '', label + ':'), dd);
    list.append(row);
  });
  return list;
}

function personLinks(person) {
  const links = person.links || {};
  const box = node('div', 'icons');
  LINK_LABELS.forEach(([key, label, description]) => {
    if (!links[key]) return;
    const link = externalLink(label, links[key]);
    link.setAttribute('aria-label', description + ' de ' + person.name);
    box.append(link);
  });
  return box.childElementCount ? box : null;
}

function personPublications(person, ctx) {
  return ctx.publications.filter(item => asList(item.lab_authors).includes(person.id))
    .sort((a, b) => (b.year || 0) - (a.year || 0));
}

function detailPanel(person, publications) {
  const panel = node('div', 'detail');
  panel.append(node('h4', '', 'Bio'));
  panel.append(node('p', person.bio ? '' : 'muted', person.bio || 'Bio ainda não cadastrada.'));
  const title = node('h4', '', 'Publicações');
  title.style.marginTop = '12px';
  const list = node('ul', 'list-check');
  if (!publications.length) list.append(node('li', 'muted', 'Nenhuma publicação cadastrada.'));
  publications.forEach(publication => {
    const item = node('li');
    const link = node('a', '', publication.title);
    link.href = './publicacoes.html#pub-' + encodeURIComponent(publication.id);
    item.append(link, ' (' + [publication.venue, publication.year].filter(Boolean).join(', ') + ')');
    list.append(item);
  });
  panel.append(title, list);
  return panel;
}

function personCard(person, ctx) {
  const card = node('article', 'cell person-card');
  card.id = person.id;
  const header = node('div', 'person');
  const info = node('div');
  const name = node('h3', '', person.name);
  name.id = 'nome-' + person.id;
  card.setAttribute('aria-labelledby', name.id);
  info.append(name, node('p', 'role', ROLE_LABELS[person.role] || person.role));
  const facts = personFacts(person, ctx);
  if (facts) info.append(facts);
  const links = personLinks(person);
  if (links) info.append(links);

  const publications = personPublications(person, ctx);
  const toggle = node('button', 'more', 'Bio e publicações' + (publications.length ? ' (' + publications.length + ')' : ''));
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  const panel = detailPanel(person, publications);
  panel.id = 'detalhe-' + person.id;
  panel.hidden = true;
  toggle.setAttribute('aria-controls', panel.id);
  toggle.addEventListener('click', () => setCardOpen(card, toggle.getAttribute('aria-expanded') !== 'true'));
  info.append(toggle);

  header.append(avatar(person), info);
  card.append(header, panel);
  return card;
}

function setCardOpen(card, open) {
  const toggle = card.querySelector('.more');
  const panel = card.querySelector('.detail');
  if (!toggle || !panel) return;
  toggle.setAttribute('aria-expanded', String(open));
  panel.hidden = !open;
  card.classList.toggle('is-open', open);
}

function sectionWithCount(id, title, count, extra) {
  const section = node('section');
  section.setAttribute('aria-labelledby', id + '-titulo');
  const head = node('div', 'shead');
  const heading = node('h2', '', title);
  heading.id = id + '-titulo';
  head.append(heading, node('span', '', extra || twoDigits(count)));
  section.append(head);
  return section;
}

function alumniSection(alumni) {
  const section = sectionWithCount('egressos', 'Egressos', alumni.length, twoDigits(alumni.length) + ' · fonte: CNPq');
  const list = node('ul', 'alumni');
  [...alumni].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).forEach(person => {
    const item = node('li');
    item.id = person.id;
    const start = year(person.since);
    const end = year(person.until);
    const period = start && end ? start + '–' + end : end ? 'até ' + end : start ? 'desde ' + start : '';
    item.append(person.name + ' ');
    item.append(node('span', '', [ROLE_LABELS[person.role] || person.role, period].filter(Boolean).join(' · ')));
    list.append(item);
  });
  section.append(list, node('p', 'note', 'Períodos de participação no grupo, conforme o Diretório de Grupos de Pesquisa do CNPq.'));
  return section;
}

// Abre e mostra o card indicado no endereço (#id).
function openFromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  if (target.classList.contains('person-card')) setCardOpen(target, true);
  target.scrollIntoView({ block: 'start' });
  document.querySelectorAll('.is-target').forEach(item => item.classList.remove('is-target'));
  target.classList.add('is-target');
}

async function initPeople() {
  const container = document.getElementById('grupos');
  try {
    const [people, projects, publications] = await Promise.all([loadData('people'), loadData('projects'), loadData('publications')]);
    const ctx = { people, projects, publications };
    const active = people.filter(person => person.status !== 'egresso');
    const sections = GROUPS.map(group => {
      const members = active.filter(person => group.roles.includes(person.role))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      if (!members.length) return null;
      const section = sectionWithCount(group.id, group.title, members.length);
      const grid = node('div', 'grid people-grid' + (group.columns ? ' ' + group.columns : ''));
      grid.append(...members.map(person => personCard(person, ctx)));
      section.append(grid);
      return section;
    }).filter(Boolean);
    const alumni = people.filter(person => person.status === 'egresso');
    if (alumni.length) sections.push(alumniSection(alumni));
    finish(container, ...sections);
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
  } catch (error) {
    console.error('Erro ao carregar os pesquisadores:', error);
    showError(container, 'Não foi possível carregar os pesquisadores.');
  }
}

initPeople();
