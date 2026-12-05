/*
  Portada de ficha técnica, inspirada en las fichas de la autora:
  cuadrícula de líneas finas, etiquetas en cursiva y plano técnico.
  Se usa en la landing (panel lateral) y en la cabecera de cada proyecto.
*/

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function sheetHtml(p, { root = '', url = '', compact = false } = {}) {
  const s = p.sheet;
  const visual = s.flats || s.image;
  const cell = (label, value, cls = '') =>
    `<div class="sheet-cell ${cls}"><span class="sheet-label">${esc(label)}:</span> <span class="sheet-value">${esc(value)}</span></div>`;

  return `
    <article class="sheet${compact ? ' sheet--compact' : ''}">
      <div class="sheet-row sheet-row--meta">
        ${cell('Project', p.number)}
        ${cell('Season', s.season)}
        ${cell('Ref.', s.reference)}
      </div>
      <div class="sheet-row">
        <h2 class="sheet-title">${esc(p.title)}</h2>
      </div>
      <div class="sheet-row sheet-row--pair">
        ${cell('Type', s.type)}
        ${cell('Award', s.award)}
      </div>
      <div class="sheet-row sheet-row--pair">
        ${cell('Fabrics', s.fabrics)}
        ${cell('Techniques', s.techniques)}
      </div>
      <div class="sheet-row">
        ${cell('Description', s.description, 'sheet-cell--text')}
      </div>
      ${visual ? `
      <div class="sheet-row sheet-visual${s.flats ? ' sheet-visual--flats' : ''}">
        <img src="${esc(root + visual.src)}" alt="${esc(visual.alt)}" loading="lazy" decoding="async">
      </div>` : ''}
      <div class="sheet-row sheet-row--foot">
        <span class="sheet-author">Maria Alberich Pobeda</span>
        ${url ? `<a class="sheet-cta" href="${esc(url)}">View project <span aria-hidden="true">&rarr;</span></a>` : ''}
      </div>
    </article>`;
}
