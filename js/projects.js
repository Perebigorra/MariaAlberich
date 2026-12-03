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
    lead: 'A paneled corset in emerald satin with a square neckline, wide straps and a pointed, slightly asymmetric hem, finished with gold guipure roses and gold jacquard braid.',
    specs: [
      ['Fabric', 'Emerald satin'],
      ['Embellishment', 'Gold guipure rose appliqués'],
      ['Finish', 'Gold jacquard braid'],
      ['Styled with', 'Mini skirt with front slit'],
    ],
    thumbs: [
      { src: 'images/projects/emerald-corset/workshop-thumb.jpg', alt: 'The corset in the workshop, with the gold braid being applied' },
      { src: 'images/projects/emerald-corset/worn-thumb.jpg', alt: 'The finished corset, worn' },
    ],
    create: createEmeraldCorset,
  },
];
