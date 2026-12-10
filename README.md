# Laboratório de Sistemas Ciberfísicos — PPGIA / PUCPR

Site do Laboratório de Sistemas Ciberfísicos (LSC) do Programa de Pós-Graduação em Informática (PPGIA) da PUCPR.

O site é feito só com **HTML, CSS e JavaScript**: não usa Jekyll, framework, instalação de pacotes nem etapa de build. Todo o conteúdo (pessoas, projetos, publicações e datasets) fica em arquivos JSON na pasta `data/`. **Para atualizar o site, quase sempre basta editar um JSON.**

---

## Sumário

1. [Ver o site no computador](#1-ver-o-site-no-computador)
2. [Páginas e de onde vêm os dados](#2-páginas-e-de-onde-vêm-os-dados)
3. [Estrutura de pastas](#3-estrutura-de-pastas)
4. [Guia de manutenção](#4-guia-de-manutenção)
5. [Regras gerais dos dados](#5-regras-gerais-dos-dados)
6. [Visual e código](#6-visual-e-código)
7. [Publicar no GitHub Pages](#7-publicar-no-github-pages)
8. [Lista de TODOs](#8-lista-de-todos)

---

## 1. Ver o site no computador

Os dados são lidos com `fetch()`, que não funciona abrindo o arquivo direto no navegador (`file://`). Use um servidor local:

```bash
python3 -m http.server 8000
```

Rode o comando na raiz do repositório e abra <http://localhost:8000/>. Depois de editar um JSON, recarregue a página.

Se uma seção mostrar "Não foi possível carregar…", abra o console do navegador (F12): quase sempre é uma vírgula sobrando ou faltando no JSON editado. Um validador como <https://jsonlint.com/> aponta a linha do erro.

## 2. Páginas e de onde vêm os dados

| Página | Endereço | Dados usados |
|---|---|---|
| Início | `index.html` | `lab.json`, `people.json`, `projects.json`, `publications.json` |
| Pesquisadores | `pesquisadores.html` | `people.json` (+ projetos e publicações para os links) |
| Projetos | `projetos.html` | `projects.json`, `people.json` (trabalhos em andamento) |
| Página de um projeto | `projeto.html?id=<id do projeto>` | todos |
| Publicações | `publicacoes.html` | `publications.json` (+ projetos, pessoas e linhas para os filtros) |
| Datasets | `datasets.html` | `datasets.json` |

O menu (Início · Pesquisadores · Projetos · Publicações · Datasets · Contato) e o rodapé são iguais em todas as páginas e são montados por `assets/js/site.js`. "Contato" leva à seção `#contato` da página inicial.

**Endereços úteis:**

- `projetos.html?linha=iot` e `projetos.html?status=em%20andamento` abrem a lista já filtrada.
- `publicacoes.html?tipo=conferencia&autor=<id da pessoa>` abre a lista de publicações filtrada.
- `pesquisadores.html#<id da pessoa>` abre o card da pessoa.
- `publicacoes.html#pub-<id da publicação>` e `datasets.html#<id do dataset>` destacam o item.
- `datasets.html?rascunhos=1` mostra também os datasets marcados como rascunho.

## 3. Estrutura de pastas

```
├── index.html, pesquisadores.html, projetos.html, projeto.html,
│   publicacoes.html, datasets.html     páginas
├── data/
│   ├── lab.json            dados do laboratório (missão, linhas, parceiros, contato, links)
│   ├── people.json         pessoas (atuais e egressos)
│   ├── projects.json       projetos de pesquisa e seus resultados
│   ├── publications.json   publicações
│   └── datasets.json       datasets
├── assets/
│   ├── css/site.css        todo o visual do site
│   └── js/
│       ├── site.js         comum a todas as páginas: menu, rodapé, leitura dos JSON e utilitários
│       ├── inicio.js       página inicial
│       ├── pesquisadores.js, projetos.js, projeto.js, publicacoes.js, datasets.js
├── laboratory.png          logo do laboratório (menu e ícone da aba)
├── partner-logos/          logos de parceiros
├── project-assets/         imagens e vídeos dos projetos (uma subpasta por resultado)
├── docs/index.html         guia visual: cores, tipografia, componentes e telas
└── propostas-visuais/      protótipos usados para escolher o visual (ver TODOs)
```

## 4. Guia de manutenção

Edite os arquivos direto no GitHub (ícone de lápis ✏️) ou no seu editor. Nos exemplos abaixo, campos sem valor ficam como `null` (ou `[]` para listas) e **simplesmente não aparecem no site**.

### 4.1 Adicionar ou atualizar uma pessoa (`data/people.json`)

```json
{
  "id": "maria-souza-silva",
  "name": "Maria Souza Silva",
  "role": "mestrado",
  "status": "ativo",
  "since": "2025-03-01",
  "advisor": "marco-antonio-simoes-teixeira",
  "photo": "./people-photos/maria-souza-silva.jpg",
  "bio": "Texto curto (2 a 3 frases) sobre a pessoa.",
  "work": {
    "title": "Título da dissertação ou do trabalho",
    "type": "dissertação",
    "project": "mining-teleoperation-safety"
  },
  "links": {
    "lattes": "http://lattes.cnpq.br/0000000000000000",
    "orcid": null,
    "scholar": null,
    "github": null,
    "linkedin": null
  }
}
```

- **`role`** define o grupo na página: `coordenacao`, `colaborador`, `doutorado`, `mestrado` ou `pibic`. Os egressos podem ter também `estudante`, quando o nível não é conhecido.
- **`status`**: `ativo` ou `egresso`. Egressos aparecem só na lista "Egressos" e não contam nas métricas da página inicial. Para egressos, use também `"until": "AAAA-MM-DD"`.
- **`advisor`** e **`work.project`** usam o `id` de outra pessoa e de um projeto.
- **`photo`**: sem foto, aparecem as iniciais. Use uma imagem quadrada (pelo menos 128×128 px). Ainda não existe pasta de fotos: crie `people-photos/` quando houver a primeira.
- A pessoa aparece automaticamente na **Equipe** do projeto indicado em `work.project`, na tabela **Trabalhos em andamento** (estudantes) e com suas publicações no card (pelo campo `lab_authors` das publicações).

### 4.2 Adicionar uma publicação (`data/publications.json`)

```json
{
  "id": "sobrenome-palavra-chave-2026",
  "title": "Título da publicação",
  "authors": ["Maria Souza Silva", "Marco Antonio Simões Teixeira"],
  "lab_authors": ["maria-souza-silva", "marco-antonio-simoes-teixeira"],
  "type": "periodico",
  "venue": "Nome da revista ou do evento",
  "year": 2026,
  "doi": "10.xxxx/xxxxx",
  "pdf_url": null,
  "repo_url": "https://github.com/PPGIA-Sistemas-Ciberfisicos/nome-do-repositorio",
  "dataset": null,
  "project": "mining-teleoperation-safety",
  "bibtex": "@article{...}"
}
```

- **`type`**: `periodico`, `conferencia`, `capitulo`, `dissertacao` ou `tese`. O botão do tipo só aparece no filtro quando há ao menos uma publicação dele.
- **`authors`** tem os nomes como devem aparecer, na ordem do artigo. **`lab_authors`** tem os `id` dos membros do lab. Para o destaque e o link funcionarem, o nome em `authors` precisa ser **idêntico** ao `name` da pessoa em `people.json`.
- **`doi`** vai sem o `https://doi.org/` (o site monta o link).
- **`project`**: a publicação aparece na página do projeto e herda as linhas de pesquisa dele (usadas no filtro "Linha").
- **`dataset`**: `id` de um dataset, para o botão "Dataset".
- A página inicial mostra as 5 publicações mais recentes.

### 4.3 Adicionar um projeto (`data/projects.json`)

```json
{
  "id": "nome-curto-do-projeto",
  "title": "Título oficial completo do projeto",
  "short_title": "Título curto para cards e para o topo da página",
  "status": "em andamento",
  "research_lines": ["ia-robotica-visao", "iot"],
  "featured": true,
  "image": "./project-assets/nome-do-resultado/figura.png",
  "summary": "Resumo de 1 a 2 frases (cards e descrição da página).",
  "description": "Texto completo sobre o projeto.",
  "sections": [
    { "title": "Objetivo", "text": "Texto do objetivo." },
    { "title": "Frentes de pesquisa", "items": ["Frente 1.", "Frente 2."] }
  ],
  "metadata": [
    { "label": "Instituições", "value": "PUCPR e Empresa X" },
    { "label": "Programa", "value": "Nome do edital ou programa" },
    { "label": "Período", "value": "01/03/2025 a 28/02/2027" }
  ],
  "partner": {
    "name": "Empresa X Ltda.",
    "url": "https://www.empresa-x.com.br/",
    "logo": "./partner-logos/empresa-x.svg"
  },
  "subprojects": []
}
```

- **`research_lines`** usa os `id` das linhas em `lab.json`. Os códigos LP-01, LP-02… seguem a ordem das linhas lá.
- **`featured: true`** põe o projeto em "Projetos em destaque" na página inicial.
- **`status`** vira etiqueta e filtro. Use sempre o mesmo texto para o mesmo status (por exemplo, `em andamento` e `concluído`).
- O código PRJ-01, PRJ-02… segue a **ordem dos projetos no arquivo**: adicione projetos novos **no fim** para não mudar os códigos dos existentes.
- O **período** mostrado nos cards vem do item de `metadata` com `"label": "Período"`.
- **`partner`** é opcional. Sem parceiro, use `null`. Sem `logo`, aparece o nome; sem `url`, não aparece o link.

### 4.4 Adicionar um resultado a um projeto (`subprojects`)

Cada resultado (artigo, protótipo, demonstração) é um item em `subprojects` do projeto:

```json
{
  "id": "nome-curto-do-resultado",
  "title": "Título do resultado ou do artigo",
  "category": "Visão computacional",
  "result_type": "Artigo científico",
  "description": "Resumo do que foi feito e dos resultados.",
  "media": [
    {
      "type": "image",
      "url": "./project-assets/nome-curto-do-resultado/figura.png",
      "caption": "Legenda da figura (também usada como texto alternativo)."
    }
  ],
  "publication": "sobrenome-palavra-chave-2026"
}
```

1. Crie a pasta `project-assets/nome-curto-do-resultado/` e coloque nela as imagens ou vídeos.
2. Em **`publication`**, use o `id` da publicação: os botões "Ler artigo" (DOI ou PDF) e "Repositório" vêm dela.
3. **Vídeo no lugar da imagem:** use `"type": "video"`.
   - Arquivos `.mp4`, `.webm` ou `.ogg` aparecem com controles, sem reprodução automática.
   - Para YouTube ou Vimeo, use o endereço de **incorporação** (*embed*), por exemplo `https://www.youtube-nocookie.com/embed/<código>`, e não o link comum da página.
4. A figura abre em tamanho original ao ser clicada.

### 4.5 Adicionar um dataset (`data/datasets.json`)

```json
{
  "id": "nome-curto-do-dataset",
  "name": "Nome do dataset",
  "description": "O que contém, como foi coletado e para que serve.",
  "modality": ["imagens RGB", "nuvens de pontos LiDAR"],
  "size": "12 GB",
  "license": "CC BY 4.0",
  "url": "https://link-para-download-ou-repositorio",
  "publication": "sobrenome-palavra-chave-2026",
  "citation": null,
  "project": "autonomous-vehicles",
  "people": ["gustavo-andreas-gunther"]
}
```

- **`citation`**: texto para citar o dataset. Se ficar `null`, o site usa o BibTeX da publicação de referência.
- **`"draft": true`** esconde o registro do site, para preencher aos poucos. Confira o resultado em `datasets.html?rascunhos=1` e apague a linha `draft` para publicar.

### 4.6 Dados do laboratório (`data/lab.json`)

Aqui ficam a missão, os parágrafos de "Sobre o grupo", as **linhas de pesquisa**, os **parceiros**, o **contato** (e-mails, telefone e endereço, usados na página inicial e no rodapé) e os **links institucionais** (PPGIA, PUCPR, Grupo no CNPq e GitHub, que aparecem na abertura da página inicial). Um link vazio (`""`) não aparece.

## 5. Regras gerais dos dados

- **`id`**: letras minúsculas sem acento, números e hífens (`maria-souza-silva`). Ele aparece em endereços e liga os arquivos entre si: **não mude o `id` de um item já publicado**, senão os links de outros arquivos param de funcionar.
- **Referências cruzadas** sempre usam `id`: `advisor`, `work.project`, `lab_authors`, `project`, `publication`, `dataset`, `people` e `research_lines`. Uma referência a um `id` inexistente é ignorada (e, no caso de `publication` em resultados, gera um aviso no console).
- **`_todo`**: lista do que ainda falta confirmar ou preencher no item. O site ignora esse campo; ele serve de lembrete. Apague o item da lista quando resolver.
- **`_source`**: de onde a informação veio (por exemplo, o espelho do grupo no CNPq).
- **Não invente dados.** Na dúvida, deixe `null` e registre em `_todo`.
- Datas no formato `AAAA-MM-DD`; textos em português.

## 6. Visual e código

- **Guia visual:** `docs/index.html` documenta a paleta (com contraste), a tipografia, os espaçamentos, os componentes e o mapa de telas.
- **Cores, fontes e medidas** são variáveis no início de `assets/css/site.css` (`:root`), por exemplo `--wine`, `--graphite`, `--paper`, `--section-gap` e `--block-gap`. Mudar a variável muda o site todo.
- **JavaScript:**
  - `site.js` é carregado em todas as páginas e cria o menu, o rodapé, a leitura dos JSON (`loadData`) e funções comuns (card de projeto, item de publicação, códigos LP/PRJ).
  - Cada página tem o próprio arquivo, carregado depois do `site.js`.
  - Não há módulos nem dependências: são scripts comuns com `defer`.
- **Acessibilidade:**
  - HTML semântico, link "Pular para o conteúdo" e menu com `aria-current`.
  - Botão "Menu" no celular com `aria-expanded` e Esc para fechar.
  - Filtros com `aria-pressed` e contagem anunciada a leitores de tela; foco visível em vinho.
  - Textos alternativos nas imagens e respeito a `prefers-reduced-motion`.
  - Sem JavaScript, o menu continua funcionando e cada página indica o JSON com os dados.
- **Caminhos** são sempre relativos (`./…`), para o site funcionar em subpasta no GitHub Pages.

## 7. Publicar no GitHub Pages

Em **Settings → Pages**, escolha a branch e a pasta raiz (`/`). Publique o repositório inteiro: páginas, `data/`, `assets/`, `laboratory.png`, `partner-logos/` e `project-assets/`. Não há build: o que está no repositório é o que vai ao ar. Depois de um `git push`, o Pages leva um ou dois minutos para atualizar.

## 8. Lista de TODOs

Dados que faltam ou precisam de confirmação. A lista detalhada por item está nos campos `_todo` de cada JSON.

### Laboratório (`lab.json`)

- [ ] Validar as descrições das 4 linhas de pesquisa (foram escritas a partir dos nomes no CNPq).
- [ ] Confirmar o e-mail `macelo@ppgia.pucpr.br`: veio do CNPq e pode ser erro de digitação de "marcelo".
- [ ] Informar ou criar a página do LinkedIn (`links.linkedin`).
- [ ] Logos do CNPq e da UTFPR em `partners` (hoje aparece o nome).
- [ ] Texto e links oficiais de processo seletivo e bolsas para a seção de contato da página inicial.
- [ ] Logos do PPGIA, da PUCPR e do CNPq para os links da abertura (hoje são ícones genéricos).

### Pessoas (`people.json`)

- [ ] **Todas as 17 pessoas ativas:** foto, bio, data de ingresso (`since`) e links (ORCID, Scholar, GitHub, LinkedIn).
- [ ] **Lattes:** só a coordenação tem. Faltam os colaboradores e os estudantes.
- [ ] **Estudantes (10):**
  - Falta orientador (`advisor`) e título e tipo do trabalho (`work`).
  - Falta o projeto (`work.project`) de todos, menos o Gustavo.
- [ ] **Edvaldo Rodrigues de Queiroz Junior:** no CNPq aparece como estudante de especialização; confirmar a categoria no site (hoje está como colaborador).
- [ ] **Hiudy Martinhago Carvalho:** confirmar se é PIBIC ou PIBITI.
- [ ] **Egressos (15, vindos do CNPq):**
  - Falta o nível (mestrado, doutorado ou IC) e o destino de cada um.
  - Falta a data de entrada da maioria.
  - As datas registradas são as de participação no grupo.

### Projetos (`projects.json`)

- [ ] **Sistemas ciberfísicos para agricultura, indústria e cidades inteligentes (PRJ-02):** confirmar o status e preencher período, financiador e instituições (`metadata`).

### Publicações (`publications.json`)

- [ ] **Mobile Phone Detection for Mining Teleoperation Safety (2026):**
  - Faltam os autores e o `lab_authors`.
  - Confirmar se é capítulo de livro ou artigo de conferência.
  - Completar o BibTeX com autores e páginas.
- [ ] **Perception System for Autonomous Vehicles (ICIT 2025):** o BibTeX tem "Joáo Pedro" (com á) no campo de autores. Conferir com a fonte e corrigir para "João".
- [ ] Cadastrar as demais publicações do grupo (dissertações, teses, artigos).

### Datasets (`datasets.json`)

- [ ] **Dataset do Edvaldo e do Luiz:** substituir o exemplo pelos dados reais e identificar qual "Luiz" (Celso Luiz Buiar ou Luis Fernando Piardi). Depois, apagar `"draft": true`.

### Repositório

- [ ] Decidir se a pasta `propostas-visuais/` (protótipos usados para escolher o visual) fica como referência ou é apagada. O `docs/index.html` usa o CSS dela.
- [ ] Unir este repositório ao repositório original do laboratório, quando aprovado.
