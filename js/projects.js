import { projectsData } from './data/projects.js';
import { createStradivariusDress } from './garments/stradivarius-dress.js';
import { createEmeraldCorset } from './garments/emerald-corset.js';
import { createVacancesInflatable } from './garments/vacances-inflatable.js';
import { createNapoleonQipao } from './garments/napoleon-qipao.js';
import { createZeroWasteOrigami } from './garments/zero-waste-origami.js';

/*
  Proyectos del carrusel: contenido (js/data/projects.js) + prenda 3D.
  El índice 0 del carrusel es el maniquí desnudo; cada proyecto suma uno.
  Para añadir un proyecto: sus datos en data/projects.js, su prenda en
  garments/ (opcional) y su HTML en projects/<slug>.html.
*/
const garments = {
  'stradivarius-rgb': createStradivariusDress,
  'vacances-al-mar': createVacancesInflatable,
  'napoleon-qipao': createNapoleonQipao,
  'zero-waste': createZeroWasteOrigami,
  'emerald-corset': createEmeraldCorset,
};

export const projects = projectsData.map((p) => ({
  ...p,
  url: `projects/${p.slug}.html`,
  create: garments[p.slug] || null,
}));
