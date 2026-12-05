import { projectsData, findProject } from './data/projects.js';

/*
  Plantilla de página de proyecto.
  Cada HTML de projects/ solo indica su slug en <body data-project="…">;
  todo el contenido sale de js/data/projects.js.
*/

const ROOT = '../';
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const src = (path) => ROOT + path;

const slug = document.body.dataset.project;
const project = findProject(slug);
const main = document.getElementById('project');

function mediaHtml(items = []) {
  if (!items.length) return '';
  return `<div class="media-grid">${items.map((m) => `
    <figure class="media${m.wide ? ' media--wide' : ''}">
      <button type="button" class="media-zoom" data-full="${esc(src(m.src))}" aria-label="Enlarge image: ${esc(m.alt)}">
        <img src="${esc(src(m.src))}" alt="${esc(m.alt)}" loading="lazy" decoding="async">
      </button>
      ${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}
    </figure>`).join('')}</div>`;
}

function sectionHtml(s, i) {
  const n = String(i + 1).padStart(2, '0');
  return `
    <section class="p-section" style="--accent:${esc(project.accent || '#111')}" id="${esc(s.id)}" aria-labelledby="${esc(s.id)}-title">
      <header class="p-section-head">
        <p class="p-section-num">${n}</p>
        <h2 class="p-section-title" id="${esc(s.id)}-title">${esc(s.title)}</h2>
      </header>
      <div class="p-section-body">
        ${s.quote ? `<blockquote class="pull-quote"><p>${esc(s.quote.text)}</p>${s.quote.cite ? `<cite>${esc(s.quote.cite)}</cite>` : ''}</blockquote>` : ''}

        ${(s.body || []).map((p) => `<p>${esc(p)}</p>`).join('')}

        ${s.stats ? `<dl class="stats">${s.stats.map((st) => `<div><dt>${esc(st.value)}</dt><dd>${esc(st.label)}</dd></div>`).join('')}</dl>` : ''}

        ${s.list ? `<ol class="item-list">${s.list.map((it) => `<li><p class="item-title">${esc(it.title)}</p>${it.text ? `<p class="item-text">${esc(it.text)}</p>` : ''}${it.media ? `<div class="item-media">${mediaHtml([].concat(it.media))}</div>` : ''}</li>`).join('')}</ol>` : ''}

        ${s.quotes ? `<div class="quotes">${s.quotes.map((q) => `<blockquote class="small-quote"><p>${esc(q.text)}</p>${q.cite ? `<cite>${esc(q.cite)}</cite>` : ''}</blockquote>`).join('')}</div>` : ''}

        ${s.keywords ? `<ul class="keywords" aria-label="Keywords">${s.keywords.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>` : ''}

        ${s.palette ? `<ul class="palette" aria-label="Colour palette">${s.palette.map((c) => `
          <li><span class="swatch" style="background:${esc(c.hex)}"></span><span class="swatch-name">${esc(c.name)}</span><span class="swatch-hex">${esc(c.hex)}</span></li>`).join('')}</ul>` : ''}

        ${s.steps ? `<div class="steps">${s.steps.map((st, k) => `
          <article class="step">
            <button type="button" class="step-img media-zoom" data-full="${esc(src(st.image.src))}" aria-label="Enlarge image: ${esc(st.image.alt)}">
              <img src="${esc(src(st.image.src))}" alt="${esc(st.image.alt)}" loading="lazy" decoding="async">
            </button>
            <p class="step-num">${String(k + 1).padStart(2, '0')}</p>
            <h3 class="step-title">${esc(st.title)}</h3>
            <p class="step-text">${esc(st.text)}</p>
          </article>`).join('')}
          ${s.specs ? `<article class="step step--specs"><h3 class="step-title">Specifications</h3><dl class="specs specs--compact">${s.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></article>` : ''}
        </div>` : ''}

        ${s.specs && !s.steps ? `<dl class="specs">${s.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}

        ${s.challenges ? `<ol class="challenges">${s.challenges.map((c) => `
          <li class="challenge">
            <p class="challenge-label">Challenge</p><p class="challenge-text">${esc(c.problem)}</p>
            <p class="challenge-label">Solution</p><p class="challenge-text">${esc(c.solution)}</p>
            ${c.learning ? `<p class="challenge-label">Learning</p><p class="challenge-text">${esc(c.learning)}</p>` : ''}
          </li>`).join('')}</ol>` : ''}

        ${mediaHtml(s.media)}

        ${s.looks ? `<div class="looks">${s.looks.map((l) => `
          <article class="look">
            <header class="look-head">
              <p class="look-num">${esc(l.name)}</p>
              <h3 class="look-title">${esc(l.title)}</h3>
            </header>
            <p class="look-text">${esc(l.text)}</p>
            ${l.ad ? `<p class="look-ad">${esc(l.ad)}</p>` : ''}
            ${mediaHtml(l.media)}
          </article>`).join('')}</div>` : ''}

        ${s.credits ? `<dl class="credits">${s.credits.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      </div>
    </section>`;
}

function render() {
  if (!project) {
    main.innerHTML = '<p class="p-missing">Project not found. <a href="../">Back to the dress form</a></p>';
    return;
  }

  const idx = projectsData.indexOf(project);
  const next = projectsData[(idx + 1) % projectsData.length];

  document.title = `${project.title} · Maria Alberich`;

  // botón de volver fijo a la izquierda, siempre visible
  const back = document.createElement('a');
  back.className = 'back-fixed';
  back.href = `../?project=${project.slug}`;
  back.innerHTML = '<svg class="back-arrow" viewBox="0 0 20 12" aria-hidden="true"><path d="M19 6H2M6.5 1.5 2 6l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span class="back-label">Back</span>';
  back.setAttribute('aria-label', 'Back to the dress form');
  document.body.appendChild(back);

  main.innerHTML = `
    <section class="p-hero">
      <div class="p-hero-text">
        <p class="p-num">${esc(project.number)}</p>
        <h1 class="p-title">${esc(project.title)}</h1>
        <p class="p-subtitle">${esc(project.subtitle)}</p>
        <p class="p-summary">${esc(project.summary)}</p>
        <nav class="p-index" aria-label="Sections">
          ${project.sections.map((s, i) => `<a href="#${esc(s.id)}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(s.title)}</a>`).join('')}
        </nav>
      </div>
      <figure class="p-cover">
        <img src="${esc(src(project.cover.src))}" alt="${esc(project.cover.alt)}" fetchpriority="high">
      </figure>
    </section>


    ${project.sections.map(sectionHtml).join('')}

    ${next && next !== project ? `
    <a class="p-next" href="${esc(next.slug)}.html">
      <span class="p-next-label">Next project</span>
      <span class="p-next-title">${esc(next.number)} · ${esc(next.title)} <span aria-hidden="true">&rarr;</span></span>
    </a>` : ''}
  `;
}

/* ---------- Visor de imágenes ---------- */
function setupLightbox() {
  const box = document.createElement('dialog');
  box.className = 'lightbox';
  box.innerHTML = '<img alt=""><button type="button" class="lightbox-close" aria-label="Close">&times;</button>';
  document.body.appendChild(box);
  const img = box.querySelector('img');

  main.addEventListener('click', (e) => {
    const btn = e.target.closest('.media-zoom');
    if (!btn) return;
    img.src = btn.dataset.full;
    img.alt = btn.querySelector('img').alt;
    box.showModal();
  });
  box.addEventListener('click', (e) => {
    if (e.target === box || e.target.closest('.lightbox-close')) box.close();
  });
}

render();
setupLightbox();
