import { projectsData } from './data/projects.js';
import { createStradivariusDress } from './garments/stradivarius-dress.js';
import { createEmeraldCorset } from './garments/emerald-corset.js';

/*
  Proyectos del carrusel: contenido (js/data/projects.js) + prenda 3D.
  El índice 0 del carrusel es el maniquí desnudo; cada proyecto suma uno.
  Para añadir un proyecto: sus datos en data/projects.js, su prenda en
  garments/ (opcional) y su HTML en projects/<slug>.html.
*/
const garments = {
  'stradivarius-rgb': createStradivariusDress,
  'emerald-corset': createEmeraldCorset,
};

export const projects = projectsData.map((p) => ({
  ...p,
  url: `projects/${p.slug}.html`,
  create: garments[p.slug] || null,
}));
