/*
  Portada de ficha técnica, inspirada en las fichas de la autora:
  cuadrícula de líneas finas y etiquetas en cursiva, con la foto real
  junto al plano técnico (como las figuras de su PDF).
  En la landing solo lo esencial; en la página del proyecto, además tipo, premio y descripción.
  Se usa en la landing (panel lateral) y en la cabecera de cada proyecto.
*/

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const known = (v) => v && v !== 'Pending';

export function sheetHtml(p, { root = '', url = '', compact = false, description = false } = {}) {
  const s = p.sheet;
  const cell = (label, value, cls = '') =>
    `<div class="sheet-cell ${cls}"><span class="sheet-label">${esc(label)}:</span> <span class="sheet-value">${esc(value)}</span></div>`;

  const photo = s.photo
    ? `<figure class="sheet-photo">
        <img src="${esc(root + s.photo.src)}" alt="${esc(s.photo.alt)}" loading="lazy" decoding="async"${s.photo.position ? ` style="object-position:${esc(s.photo.position)}"` : ''}>
      </figure>`
    : '';
  const flats = s.flats
    ? `<figure class="sheet-flats"><img src="${esc(root + s.flats.src)}" alt="${esc(s.flats.alt)}" loading="lazy" decoding="async"></figure>`
    : '';

  return `
    <article class="sheet${compact ? ' sheet--compact' : ''}" style="--accent:${esc(p.accent || '#111')}">
      <div class="sheet-row sheet-row--meta">
        ${cell('Project', p.number)}
        ${cell('Season', s.season)}
        ${cell('Ref.', s.reference)}
      </div>

      ${photo || flats ? `
      <div class="sheet-row sheet-visual${photo && flats ? ' sheet-visual--pair' : ''}">
        ${photo}${flats}
      </div>` : ''}

      <div class="sheet-row sheet-head">
        <h2 class="sheet-title">${esc(p.title)}</h2>
        <p class="sheet-sub">${esc(p.subtitle)}</p>
      </div>

      <div class="sheet-row sheet-row--pair">
        ${cell('Fabrics', s.fabrics)}
        ${cell('Techniques', s.techniques)}
      </div>

      ${description && (known(s.type) || known(s.award)) ? `
      <div class="sheet-row sheet-row--pair">
        ${cell('Type', s.type)}
        ${cell('Award', known(s.award) ? s.award : 'None')}
      </div>` : ''}

      ${description ? `<div class="sheet-row">${cell('Description', s.description, 'sheet-cell--text')}</div>` : ''}

      <div class="sheet-row sheet-row--foot">
        <span class="sheet-author">Maria Alberich Pobeda</span>
        ${url ? `<a class="sheet-cta" href="${esc(url)}">View project <span aria-hidden="true">&rarr;</span></a>` : ''}
      </div>
    </article>`;
}
