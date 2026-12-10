'use strict';

// Página de projetos: filtros por linha e status, cards e trabalhos de
// estudantes. Depende de site.js. Aceita ?linha=<id> e ?status=<texto>.

const STUDENT_ROLES = ['doutorado', 'mestrado', 'pibic'];
const filters = { linha: '', status: '' };

function readFiltersFromUrl() {
  const params = new URLSearchParams(location.search);
  filters.linha = params.get('linha') || '';
  filters.status = params.get('status') || '';
}

function writeFiltersToUrl() {
  const params = new URLSearchParams();
  if (filters.linha) params.set('linha', filters.linha);
  if (filters.status) params.set('status', filters.status);
  const query = params.toString();
  history.replaceState(null, '', location.pathname + (query ? '?' + query : ''));
}

function filterGroup(label, key, options, onChange) {
  const group = node('div', 'filter');
  group.append(node('span', '', label));
  const buttons = options.map(option => {
    const button = node('button', '', option.label);
    button.type = 'button';
    if (option.title) button.title = option.title;
    button.addEventListener('click', () => {
      filters[key] = option.value;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      onChange();
    });
    button.setAttribute('aria-pressed', String(filters[key] === option.value));
    return button;
  });
  group.append(...buttons);
  return group;
}

function renderProjects(projects, ctx) {
  const container = document.getElementById('projetos');
  const visible = projects.filter(project =>
    (!filters.linha || asList(project.research_lines).includes(filters.linha)) &&
    (!filters.status || project.status === filters.status));
  document.getElementById('contagem').textContent = !visible.length ? 'Nenhum projeto encontrado'
    : visible.length === 1 ? '1 projeto encontrado' : visible.length + ' projetos encontrados';
  if (!visible.length) finish(container, node('p', 'state', 'Nenhum projeto com esses filtros.'));
  else finish(container, ...visible.map(project => projectCard(project, ctx, { fullPeriod: true, summary: true })));
  writeFiltersToUrl();
}

function renderFilters(projects, ctx) {
  const lines = ctx.lines;
  // Um filtro da URL que não existe nos dados é ignorado.
  if (filters.linha && !lines.some(line => line.id === filters.linha)) filters.linha = '';
  const statuses = [...new Set(projects.map(project => project.status).filter(Boolean))];
  if (filters.status && !statuses.includes(filters.status)) filters.status = '';

  const update = () => renderProjects(projects, ctx);
  const box = document.getElementById('filtros');
  box.append(filterGroup('Linha', 'linha', [{ label: 'Todas', value: '' }, ...lines.map(line => ({
    label: lineCode(lines, line.id), title: line.name, value: line.id
  }))], update));
  if (statuses.length) {
    box.append(filterGroup('Status', 'status', [{ label: 'Todos', value: '' }, ...statuses.map(status => ({ label: status, value: status }))], update));
  }
  // Leitores de tela recebem o nome completo da linha.
  box.querySelectorAll('button[title]').forEach(button => button.setAttribute('aria-label', button.textContent + ': ' + button.title));
  box.hidden = false;
}

function renderWorks(people, projects) {
  const container = document.getElementById('trabalhos');
  const students = people.filter(person => STUDENT_ROLES.includes(person.role) && person.status !== 'egresso')
    .sort((a, b) => STUDENT_ROLES.indexOf(a.role) - STUDENT_ROLES.indexOf(b.role) || a.name.localeCompare(b.name, 'pt-BR'));
  if (!students.length) {
    finish(container, node('p', 'state', 'Nenhum trabalho em andamento cadastrado.'));
    return;
  }
  const table = node('table', 'works');
  const head = node('thead');
  const headRow = node('tr');
  const columns = ['Estudante', 'Nível', 'Título', 'Orientação', 'Projeto'];
  columns.forEach(label => {
    const th = node('th', '', label);
    th.scope = 'col';
    headRow.append(th);
  });
  head.append(headRow);
  const body = node('tbody');
  students.forEach(student => {
    const work = student.work || {};
    const advisor = people.find(person => person.id === student.advisor);
    const project = projects.find(item => item.id === work.project);
    const cell = (label, className, ...content) => {
      const td = node('td', className);
      td.dataset.label = label;
      if (!content.length) td.classList.add('is-empty');
      td.append(...(content.length ? content : ['—']));
      return td;
    };
    const name = node('a', '', student.name);
    name.href = personUrl(student.id);
    const projectLink = project ? node('a', '', projectCodeById(projects, project.id)) : null;
    if (projectLink) {
      projectLink.href = projectUrl(project.id);
      projectLink.title = project.short_title || project.title;
    }
    const row = node('tr');
    row.append(
      cell(columns[0], 'name', name),
      cell(columns[1], 'type', ROLE_LABELS[student.role] || student.role),
      cell(columns[2], 'wide', ...(work.title ? [work.title] : [])),
      cell(columns[3], '', ...(advisor ? [advisor.name] : [])),
      cell(columns[4], '', ...(projectLink ? [projectLink] : []))
    );
    body.append(row);
  });
  table.append(head, body);
  finish(container, table);
}

async function initProjects() {
  readFiltersFromUrl();
  try {
    const [lab, projects, people] = await Promise.all([loadData('lab'), loadData('projects'), loadData('people')]);
    const ctx = { projects, lines: asList(lab.research_lines) };
    renderFilters(projects, ctx);
    renderProjects(projects, ctx);
    renderWorks(people, projects);
  } catch (error) {
    console.error('Erro ao carregar os projetos:', error);
    showError(document.getElementById('projetos'), 'Não foi possível carregar os projetos.');
    showError(document.getElementById('trabalhos'), 'Não foi possível carregar os trabalhos.');
  }
}

initProjects();
