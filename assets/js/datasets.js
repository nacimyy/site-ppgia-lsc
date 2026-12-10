'use strict';

// Página de datasets: cards de data/datasets.json. Depende de site.js.
// Registros com "draft": true ficam ocultos; ?rascunhos=1 mostra todos
// (para conferir o layout). #<id> destaca um dataset.

function datasetFacts(dataset, ctx) {
  const facts = [];
  const add = (label, ...value) => facts.push([label, value]);
  if (asList(dataset.modality).length) add('Tipo de dado', dataset.modality.join(', '));
  if (dataset.size) add('Tamanho', dataset.size);
  if (dataset.license) add('Licença', dataset.license);
  const publication = ctx.publications.find(item => item.id === dataset.publication);
  if (publication) {
    const link = node('a', '', publication.title);
    link.href = './publicacoes.html#pub-' + encodeURIComponent(publication.id);
    add('Artigo de referência', link);
  }
  const people = asList(dataset.people).map(id => ctx.people.find(person => person.id === id)).filter(Boolean);
  if (people.length) {
    add('Responsáveis', ...people.flatMap((person, index) => {
      const link = node('a', '', person.name);
      link.href = personUrl(person.id);
      return index ? [', ', link] : [link];
    }));
  }
  const project = ctx.projects.find(item => item.id === dataset.project);
  if (project) {
    const link = node('a', '', projectCodeById(ctx.projects, project.id) + ' · ' + (project.short_title || project.title));
    link.href = projectUrl(project.id);
    add('Projeto', link);
  }
  if (!facts.length) return null;
  const list = node('dl');
  facts.forEach(([label, value]) => {
    const row = node('div');
    const dd = node('dd');
    dd.append(...value);
    row.append(node('dt', '', label), dd);
    list.append(row);
  });
  return list;
}

// Citação: a do próprio dataset ou, se não houver, o BibTeX do artigo.
function datasetCitation(dataset, ctx) {
  if (dataset.citation) return dataset.citation;
  const publication = ctx.publications.find(item => item.id === dataset.publication);
  return publication && publication.bibtex ? publication.bibtex : '';
}

function datasetCard(dataset, index, ctx) {
  const card = node('article', 'cell dataset');
  card.id = dataset.id;
  const code = node('p', 'code', 'DS-' + twoDigits(index + 1));
  if (dataset.draft) code.append(' · ', node('span', 'todo', 'rascunho'));
  card.append(code, node('h3', '', dataset.name));
  if (dataset.description) card.append(node('p', '', dataset.description));
  const facts = datasetFacts(dataset, ctx);
  if (facts) card.append(facts);

  const citation = datasetCitation(dataset, ctx);
  if (citation) card.append(node('p', 'label', 'Como citar'), node('pre', 'cite', citation));

  const buttons = node('div', 'btns');
  if (dataset.url) buttons.append(externalLink('Acessar dataset →', dataset.url, 'btn btn-wine'));
  if (citation && navigator.clipboard) {
    const copy = node('button', 'btn', 'Copiar citação');
    copy.type = 'button';
    copy.setAttribute('aria-label', 'Copiar citação: ' + dataset.name);
    copy.addEventListener('click', () => copyText(copy, citation, 'Citação copiada'));
    buttons.append(copy);
  }
  if (buttons.childElementCount) card.append(buttons);
  return card;
}

function highlightFromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  const target = id && document.getElementById(id);
  if (!target || !target.classList.contains('dataset')) return;
  document.querySelectorAll('.dataset.is-target').forEach(item => item.classList.remove('is-target'));
  target.classList.add('is-target');
  target.scrollIntoView({ block: 'start' });
}

async function initDatasets() {
  const container = document.getElementById('datasets');
  const showDrafts = new URLSearchParams(location.search).get('rascunhos') === '1';
  try {
    const [datasets, publications, projects, people] = await Promise.all(
      ['datasets', 'publications', 'projects', 'people'].map(loadData));
    const ctx = { publications, projects, people };
    const visible = datasets.filter(dataset => showDrafts || !dataset.draft);
    if (!visible.length) {
      const empty = node('p', 'state', 'Nenhum dataset publicado ainda. Para usar dados do laboratório, entre em contato pela ');
      const link = node('a', '', 'página inicial');
      link.href = './index.html#contato';
      empty.append(link, '.');
      finish(container, empty);
      return;
    }
    finish(container, ...visible.map((dataset, index) => datasetCard(dataset, index, ctx)));
    highlightFromHash();
    window.addEventListener('hashchange', highlightFromHash);
  } catch (error) {
    console.error('Erro ao carregar os datasets:', error);
    showError(container, 'Não foi possível carregar os datasets.');
  }
}

initDatasets();
