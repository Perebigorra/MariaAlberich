import { createEmeraldCorset } from './garments/emerald-corset.js';

/*
  Lista de proyectos que se muestran sobre el maniquí, en orden.
  El índice 0 del carrusel es el maniquí desnudo; cada proyecto suma uno.
  Para añadir otro: crea su prenda en js/garments/ y su página en projects/.
*/
export const projects = [
  {
    slug: 'emerald-corset',
    number: '01',
    title: 'Emerald Corset',
    url: 'projects/emerald-corset.html',
    create: createEmeraldCorset,
  },
];
