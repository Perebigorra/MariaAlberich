/*
  Contenido de todos los proyectos (fuente única).
  Lo usan la landing (ficha lateral) y las páginas de detalle.
  Las rutas de imagen son relativas a la raíz del sitio.

  Plantilla de secciones (todas opcionales salvo concept, process, result):
    brief · concept · research · design · process · challenges · result
  Cada sección admite: title, body[], keywords[], palette[], specs[[k, v]],
  media[{ src, alt, caption, wide }], challenges[{ problem, solution, learning }],
  credits[[rol, nombre]].
*/

export const projectsData = [
  {
    slug: 'stradivarius-rgb',
    number: '01',
    title: 'Stradivarius x RGB',
    subtitle: 'Brand collaboration · Stradivarius (Inditex)',
    year: '2022',
    summary:
      'A capsule collection for Stradivarius that translates two codes of the digital screen — the chroma key and the RGB colour system — into clothing.',
    cover: {
      src: 'images/projects/stradivarius-rgb/cover.jpg',
      alt: 'Model in the green satin dress, reflected in a row of bathroom mirrors under fluorescent light.',
    },

    // Portada tipo ficha técnica (landing y cabecera del proyecto)
    accent: '#2f9e4f',
    sheet: {
      season: '2022',
      reference: 'Look 10',
      type: 'Brand collaboration',
      award: '3rd prize',
      fabrics: 'Green satin crepe, fine fusible interlining',
      techniques: 'Pattern making, CLO 3D, hand-sewn covered buttons',
      description:
        'Short seamless dress with a front opening closed by thirty covered buttons. Two gathered bust pieces hang from a single strap that crosses at the neck and again at the back, tied in a bow.',
      flats: {
        src: 'images/projects/stradivarius-rgb/flats.png',
        alt: 'Technical flat drawing of the dress, front and back.',
      },
      photo: {
        src: 'images/projects/stradivarius-rgb/cover.jpg',
        alt: 'Look 10 worn by a model, reflected in a row of mirrors.',
        position: '45% 55%',
      },
    },

    sections: [
      {
        id: 'brief',
        title: 'Brief',
        body: [
          'A collaboration project with Stradivarius (Inditex Group) to design a capsule collection for the brand. The proposal was awarded third prize.',
          'From the ten-look line-up, Look 10 — a satin mini dress with a matching mini drawstring bag — was produced as a physical garment.',
        ],
      },
      {
        id: 'concept',
        title: 'Concept',
        body: [
          'The collection explores the link between fashion and the digital era. It starts from two visual codes of screens and technology: the chroma key, the green backdrop that is replaced in post-production, and RGB, the colour model behind every pixel on the web.',
          'Both become a vivid palette and a reflection on identity in virtual environments.',
        ],
        keywords: ['Chroma key', 'RGB', 'Digital identity', 'Screen culture'],
      },
      {
        id: 'research',
        title: 'Moodboard & references',
        body: [
          'Screen glitches, pixel type and runway references with saturated colour. The palette is built on the three RGB primaries.',
        ],
        palette: [
          { hex: '#233FAB', name: 'Blue' },
          { hex: '#51B651', name: 'Green' },
          { hex: '#D2232B', name: 'Red' },
        ],
        media: [
          { src: 'images/projects/stradivarius-rgb/moodboard.jpg', alt: 'Moodboard with pixel type, glitch graphics, runway images and the RGB palette.', wide: true },
        ],
      },
      {
        id: 'design',
        title: 'Design development',
        body: [
          'Ten looks drawn front and back, combining denim, satin and sheer fabrics in the RGB palette.',
          'Part of the final outcome was developed in CLO 3D, so the digital world is not only the inspiration but also the working method.',
        ],
        media: [
          { src: 'images/projects/stradivarius-rgb/lineup.jpg', alt: 'Line-up of ten looks, front and back views.', caption: 'Line-up · Looks 1–10, front and back', wide: true },
          { src: 'images/projects/stradivarius-rgb/clo3d.jpg', alt: 'CLO 3D avatars wearing Look 2 and Look 10 from three angles.', caption: 'Looks 2 and 10 developed in CLO 3D', wide: true },
        ],
      },
      {
        id: 'process',
        title: 'Technical process',
        body: [
          'Look 10 was documented in a full technical sheet — flats, measurements, construction notes and fabrics & trims — for both the dress and the bag.',
        ],
        specs: [
          ['Fabric', 'Green polyester satin crepe · 2 m'],
          ['Interlining', 'Fine one-sided fusible'],
          ['Closure', '30 covered buttons, 1 cm'],
          ['Strap', '2.5 m × 4 cm, self fabric'],
          ['Size', 'Women 32/34'],
        ],
        media: [
          { src: 'images/projects/stradivarius-rgb/sheet-cover.jpg', alt: 'Technical sheet cover: front and back illustration of Look 10 with the mini bag.', caption: 'Technical sheet · cover' },
          { src: 'images/projects/stradivarius-rgb/sheet-measurements.jpg', alt: 'Technical sheet: flats with measurements.', caption: 'Measurements' },
          { src: 'images/projects/stradivarius-rgb/sheet-construction.jpg', alt: 'Technical sheet: construction notes.', caption: 'Construction' },
          { src: 'images/projects/stradivarius-rgb/sheet-bag.jpg', alt: 'Technical sheet: construction of the mini drawstring bag.', caption: 'Mini bag · construction' },
        ],
      },
      {
        id: 'challenges',
        title: 'Challenges & solutions',
        challenges: [
          {
            problem: 'Thirty buttons on one opening: if a single thread breaks, the whole row can come undone.',
            solution: 'Each button is hand-sewn 1.5 cm apart with two passes of double thread, back-tacked and linked to the next, so every button is connected to the others. They catch only the outer fabric, keeping the facing clean.',
          },
          {
            problem: 'One strap has to hold the whole bodice: it crosses at the neck, crosses again at the back and ties.',
            solution: 'A 2.5 m strap cut from the same satin crepe, overlocked and folded so the seam lies flat in the centre, then top-stitched. It runs inside the folded edge of the bust pieces.',
          },
          {
            problem: 'The mini bag had to open and close without hardware.',
            solution: 'Small ribbons pass through the main strap and wrap around it; pulling them opens the bag.',
          },
        ],
      },
      {
        id: 'result',
        title: 'Result',
        body: ['Editorial shot on location, alongside renders from CLO 3D.'],
        media: [
          { src: 'images/projects/stradivarius-rgb/look10-front.jpg', alt: 'Look 10 photographed in a sunlit hall, front view.' },
          { src: 'images/projects/stradivarius-rgb/look10-back.jpg', alt: 'Look 10 from the back, showing the crossed strap and bow.' },
          { src: 'images/projects/stradivarius-rgb/look10-detail.jpg', alt: 'Close-up of the gathered bust pieces, crossed strap and covered buttons.', wide: true },
          { src: 'images/projects/stradivarius-rgb/look10-clo3d.jpg', alt: 'CLO 3D renders of Look 10: front, three-quarter and back views.', caption: 'Look 10 in CLO 3D · front, three-quarter and back', wide: true },
          { src: 'images/projects/stradivarius-rgb/look2-platform.jpg', alt: 'Look 2 in blue on a train platform.', wide: true },
          { src: 'images/projects/stradivarius-rgb/look2-seated.jpg', alt: 'Look 2 seated on a stone bench.' },
          { src: 'images/projects/stradivarius-rgb/look2-render.jpg', alt: 'CLO 3D render of Look 2 against a red background.' },
        ],
        credits: [
          ['Photography', 'Lucas Salter'],
          ['Model', 'Kim Che-Young'],
        ],
      },
    ],
  },

  {
    slug: 'emerald-corset',
    number: '02',
    title: 'Emerald Corset',
    subtitle: 'Project details coming soon',
    year: '—',
    summary:
      'A paneled corset in emerald satin with a square neckline, wide straps and a pointed hem, finished with gold guipure roses and gold jacquard braid.',
    cover: {
      src: 'images/projects/emerald-corset/workshop.jpg',
      alt: 'Emerald satin corset laid on an ironing board, with gold rose appliqués and the gold braid being clipped to the hem.',
    },
    accent: '#b8913f',
    sheet: {
      season: '—',
      reference: '—',
      type: '—',
      award: '—',
      fabrics: 'Emerald satin, gold guipure, jacquard braid',
      techniques: 'Paneled corsetry, appliqué',
      description:
        'Paneled corset with square neckline and wide straps. Gold guipure roses over the bust; every edge finished with gold jacquard braid.',
      flats: null,
      photo: {
        src: 'images/projects/emerald-corset/worn.jpg',
        alt: 'The finished corset, worn.',
      },
    },
    sections: [
      {
        id: 'result',
        title: 'Result',
        body: ['Full project story — concept, process and challenges — coming soon.'],
        media: [
          { src: 'images/projects/emerald-corset/workshop.jpg', alt: 'The corset in the workshop, with the gold braid being applied to the hem.', caption: 'In the workshop' },
          { src: 'images/projects/emerald-corset/worn.jpg', alt: 'The finished corset worn with a dark mini skirt under purple and red stage lights.', caption: 'Finished piece, worn' },
        ],
      },
    ],
  },
];

export const findProject = (slug) => projectsData.find((p) => p.slug === slug);
