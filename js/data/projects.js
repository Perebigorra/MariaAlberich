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
          'Looks 10 and 2 were documented in full technical sheets — flats, measurements, construction notes and fabrics & trims.',
          'Look 2 combines a circular-knit crop top and cycling shorts joined with blind-anchor stitching, and a twill vest with red topstitching, snap buttons and an inner drawcord that gathers the waist.',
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
          { src: 'images/projects/stradivarius-rgb/sheet-look2-cover.jpg', alt: 'Technical sheet of Look 2: cover with front and back illustration.', caption: 'Look 2 · cover' },
          { src: 'images/projects/stradivarius-rgb/sheet-look2-top.jpg', alt: 'Technical sheet of Look 2: crop top measurements.', caption: 'Look 2 · crop top, measurements' },
          { src: 'images/projects/stradivarius-rgb/sheet-look2-vest.jpg', alt: 'Technical sheet of Look 2: vest measurements.', caption: 'Look 2 · vest, measurements' },
          { src: 'images/projects/stradivarius-rgb/sheet-look2-vest-construction.jpg', alt: 'Technical sheet of Look 2: vest construction.', caption: 'Look 2 · vest, construction' },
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
    slug: 'vacances-al-mar',
    number: '02',
    title: 'Vacances al Mar',
    subtitle: 'Final degree project',
    year: '2023',
    accent: '#2f6db5',
    summary:
      'A speculative, critical collection of inflatable garments for a future of rising seas — designed for the 1% who contribute most to the climate crisis and suffer it least.',
    cover: {
      src: 'images/projects/vacances-al-mar/cover.jpg',
      alt: 'Model biting a toy lobster, wearing the inflatable suit print with the lobster bib, against a blue sky.',
    },
    sheet: {
      season: '2022/2023',
      reference: 'Look 5',
      type: 'Final degree project',
      award: '—',
      fabrics: 'Patent PVC (gavafol charol)',
      techniques: 'Heat sealing, 3D-printed valve base, UV LED print',
      description:
        "Two inflatable pieces cut to the pattern of a men's T-shirt, joined at the shoulders and sides with plastic snap buttons, printed with a tailored suit and finished with an inflatable bib.",
      flats: {
        src: 'images/projects/vacances-al-mar/flats.png',
        alt: 'Pattern pieces of the inflatable front and back, with snap-button holes along the edges.',
      },
      photo: {
        src: 'images/projects/vacances-al-mar/cover.jpg',
        alt: 'Look 5 worn on location, with the lobster bib.',
        position: '50% 35%',
      },
    },
    sections: [
      {
        id: 'brief',
        title: 'Brief',
        body: [
          'Final degree project, 2022/2023: a collection of fifteen looks, each conceived as an inflatable garment with its own printed graphic. Look 5 — a tailored suit print with a lobster bib — was produced in full.',
        ],
      },
      {
        id: 'concept',
        title: 'Concept',
        body: [
          'The project starts from a personal concern for the planet and the consequences of climate change. It looks at the problem from the side of the wealthiest 1% — those who contribute most to environmental damage and, paradoxically, suffer it least.',
          'It imagines a future shaped by rising sea levels. Clothing becomes an inflatable object that merges survival and ostentation: garments made to float, yet designed as if they were their finest evening wear — an ironic reflection on privilege and adaptation.',
        ],
        keywords: ['Climate crisis', 'Speculative design', 'Inflatables', 'Privilege', 'Irony'],
      },
      {
        id: 'research',
        title: 'Moodboard & references',
        body: ['Inflatable fashion and art, luxury leisure and melting landscapes.'],
        media: [
          { src: 'images/projects/vacances-al-mar/moodboard.jpg', alt: 'Moodboard of inflatable fashion, beach leisure and icebergs.', wide: true },
        ],
      },
      {
        id: 'design',
        title: 'Design development',
        body: [
          'Fifteen looks sketched as front-and-back inflatable silhouettes, then redrawn as final illustrations with their accessories.',
          'Every print was designed by hand on a graphics tablet and finished in Adobe Illustrator — studying fashion also means moving between design disciplines.',
        ],
        media: [
          { src: 'images/projects/vacances-al-mar/lineup.jpg', alt: 'Line-up of fifteen inflatable looks, front and back sketches.', caption: 'Line-up · first sketches', wide: true },
          { src: 'images/projects/vacances-al-mar/final-looks.jpg', alt: 'Final illustrations of the looks with accessories.', caption: 'Final looks and accessories', wide: true },
        ],
      },
      {
        id: 'process',
        title: 'Technical process',
        body: [
          'First digital tests in CLO 3D, then physical experiments sealing plastic with a heat press and a provisional valve.',
          'The final pieces are cut flush, heat-sealed with an iron and joined with snap buttons placed 2 cm from the edge.',
        ],
        specs: [
          ['Material', 'Patent PVC (gavafol charol), 140 cm wide · 6 m'],
          ['Closures', '20 plastic snap buttons, 1.5 cm'],
          ['Valves', 'Rubber & PVC, 20 mm'],
          ['Valve base', '3D-printed PLA, 30 mm'],
          ['Print', 'UV LED · FUJIFILM Acuity Prime 30'],
        ],
        media: [
          { src: 'images/projects/vacances-al-mar/process.jpg', alt: 'Collage of CLO 3D tests and physical inflatable prototypes in yellow and red.', caption: 'CLO 3D tests and sealing experiments', wide: true },
          { src: 'images/projects/vacances-al-mar/sheet-cover.jpg', alt: 'Technical sheet cover of Look 5.', caption: 'Technical sheet · cover' },
          { src: 'images/projects/vacances-al-mar/sheet-measurements.jpg', alt: 'Technical sheet: measurements of the inflatable pieces.', caption: 'Measurements' },
          { src: 'images/projects/vacances-al-mar/sheet-process.jpg', alt: 'Technical sheet: sealing, snaps and valve placement.', caption: 'Sealing and valve' },
          { src: 'images/projects/vacances-al-mar/sheet-components.jpg', alt: 'Technical sheet: print components and Pantone colours.', caption: 'Print components' },
          { src: 'images/projects/vacances-al-mar/sheet-bib.jpg', alt: 'Technical sheet: lobster bib components.', caption: 'Lobster bib' },
        ],
      },
      {
        id: 'challenges',
        title: 'Challenges & solutions',
        challenges: [
          {
            problem: 'Making an inflatable garment from scratch: materials, sealing systems and valves were all new, and many early tests failed.',
            solution: 'After a long research process, patent PVC sealed with heat proved clean and reliable enough to wear.',
          },
          {
            problem: 'The valve had to be airtight and look neat on a printed surface.',
            solution: 'A 3D-printed base is glued inside the piece; a flat-tip soldering iron opens a hole through its centre for the valve, and only then are both layers sealed.',
          },
          {
            problem: 'The front and back had to separate so the piece could be put on.',
            solution: 'They join at the shoulders and sides with plastic snap buttons, 2 cm from the edge and evenly spaced.',
          },
        ],
      },
      {
        id: 'result',
        title: 'Result',
        body: [
          'Look 5: take away the bib and it is an ordinary suit. The bib adds the concept — eating lobster, once food for servants and children, today one of the most luxurious dishes there is.',
        ],
        media: [
          { src: 'images/projects/vacances-al-mar/look5-full.jpg', alt: 'Look 5 full length on the rocks by the sea.' },
          { src: 'images/projects/vacances-al-mar/look5-portrait.jpg', alt: 'Look 5 portrait, the model touching their lips.' },
          { src: 'images/projects/vacances-al-mar/look5-eating.jpg', alt: 'Look 5 on the rocks, eating.' },
          { src: 'images/projects/vacances-al-mar/look5-close.jpg', alt: 'Close portrait with the lobster bib.' },
          { src: 'images/projects/vacances-al-mar/look5-lobster.jpg', alt: 'Model biting a toy lobster.' },
        ],
        credits: [
          ['Photography', 'Álvaro Rubio (@rubiomateu)'],
          ['Styling', 'Edevania Possamai (@edifashionstylist)'],
          ['Make-up', 'Alejandra (@alejamakeup_)'],
          ['Models', 'Alexander, Alba Sánchez, Clèlia Sala, Oriol Magro'],
        ],
      },
    ],
  },

  {
    slug: 'napoleon-qipao',
    number: '03',
    title: 'Napoleon x Qipao',
    subtitle: 'Pattern Cutting III · academic project',
    year: '2020',
    accent: '#c49a3a',
    summary:
      'A Napoleonic military jacket whose lining grows into a Chinese qipao: two garments and two traditions built as a single piece.',
    cover: {
      src: 'images/projects/napoleon-qipao/jacket-avatar.jpg',
      alt: 'Illustration of the navy military jacket with gold frogging over the long qipao dress, front and back.',
    },
    sheet: {
      season: '2020/2021',
      reference: 'Models 001 + 002',
      type: 'Pattern Cutting III',
      award: '—',
      fabrics: 'Navy cool wool, taffeta, triacetate',
      techniques: 'Tailoring, hand-shaped gold cord frogging, piping',
      description:
        'A Napoleonic military jacket with tailored sleeves and a high mandarin collar, closed with Brandenburg frogging. Its lining extends and becomes a qipao dress.',
      flats: {
        src: 'images/projects/napoleon-qipao/flats.png',
        alt: 'Technical flat drawing of the jacket, front and back.',
      },
      photo: {
        src: 'images/projects/napoleon-qipao/jacket-front.jpg',
        alt: 'Illustration of the jacket and dress worn, front view.',
        position: '50% 18%',
      },
    },
    sections: [
      {
        id: 'brief',
        title: 'Brief',
        body: [
          'Academic project for the Pattern Cutting III course, 2020/2021. Two models documented in a full technical sheet: a jacket (001) and a dress (002).',
        ],
      },
      {
        id: 'concept',
        title: 'Concept',
        body: [
          'The structure of a Napoleonic military jacket on the outside, and a qipao that grows out of its lining: one piece that holds two garments and two traditions.',
        ],
        keywords: ['Military tailoring', 'Qipao', 'Hybrid garment', 'Gold cord'],
      },
      {
        id: 'design',
        title: 'Design development',
        body: [
          'Jacket: navy cool wool, tailored sleeve, high mandarin collar, fifteen buttons and Brandenburg closures. Gold cord is shaped by hand along the buttoning and the whole outline, including collar and cuffs.',
          'Dress: an imitation qipao cut from the jacket lining. The right front overlaps the left and closes with three Chinese knot buttons, with gold thread and cord details.',
        ],
        media: [
          { src: 'images/projects/napoleon-qipao/flats.png', alt: 'Technical flat drawing of the jacket, front and back.', caption: 'Jacket · flats', wide: true },
        ],
      },
      {
        id: 'process',
        title: 'Technical process',
        specs: [
          ['Shell', 'Navy cool wool (wool/polyester) · 2 m'],
          ['Lining', 'Navy and blue-black cotton taffeta, black triacetate'],
          ['Trim', 'Gold cord, 0.7 cm, shaped by hand'],
          ['Buttons', '10 gold metal buttons, 2 cm · 3 Chinese knot buttons'],
          ['Size', 'Women 38'],
        ],
        media: [
          { src: 'images/projects/napoleon-qipao/jacket-measurements.jpg', alt: 'Technical sheet: jacket measurements.', caption: 'Jacket · measurements' },
          { src: 'images/projects/napoleon-qipao/jacket-construction.jpg', alt: 'Technical sheet: jacket construction.', caption: 'Jacket · construction' },
          { src: 'images/projects/napoleon-qipao/jacket-details.jpg', alt: 'Technical sheet: gold cord frogging details.', caption: 'Frogging details' },
          { src: 'images/projects/napoleon-qipao/jacket-fabrics.jpg', alt: 'Technical sheet: fabrics and trims.', caption: 'Fabrics & trims' },
          { src: 'images/projects/napoleon-qipao/dress-measurements.jpg', alt: 'Technical sheet: dress measurements.', caption: 'Dress · measurements' },
          { src: 'images/projects/napoleon-qipao/dress-details.jpg', alt: 'Technical sheet: Chinese knot buttons and piping details.', caption: 'Dress · details' },
        ],
      },
      {
        id: 'challenges',
        title: 'Challenges & solutions',
        challenges: [
          {
            problem: 'Two garments in one: the jacket lining is also a dress.',
            solution: 'The jacket seams stop at a marked limit and continue as interior seams of the dress. The collar is sewn last: its opening is used to pull the lining through and stitch each inner structure.',
          },
          {
            problem: 'The gold frogging had to be shaped by hand and stay in place.',
            solution: 'Each cord is shaped — 67 cm of cord becomes a 19 cm motif — and stitched by hand through every groove, catching only the front, never the lining or facing, then tacked on the reverse.',
          },
          {
            problem: 'A sleeve whose lining shows on the outside.',
            solution: 'Each sleeve combines the shell, two linings and a facing: the outer lining is folded, sewn to the inner lining and facing, and the facing finally to the sleeve.',
          },
        ],
      },
      {
        id: 'result',
        title: 'Result',
        body: ['Final look illustrated on avatar: the jacket closed over the long qipao, and the dress on its own.'],
        media: [
          { src: 'images/projects/napoleon-qipao/jacket-avatar.jpg', alt: 'Jacket over the dress, front and back.', caption: 'Model 001 · jacket with dress' },
          { src: 'images/projects/napoleon-qipao/dress-avatar.jpg', alt: 'Qipao dress on its own, front and back.', caption: 'Model 002 · qipao dress' },
        ],
      },
    ],
  },

  {
    slug: 'zero-waste',
    number: '04',
    title: 'Zero Waste',
    subtitle: 'Zero-waste construction through origami',
    year: '—',
    accent: '#b8a37a',
    summary:
      'Garments folded from a single rectangle of fabric, with no cuts and no joining seams: sustainability built into the pattern itself.',
    cover: {
      src: 'images/projects/zero-waste/cover.jpg',
      alt: 'Model seated on the floor wearing the folded beige taffeta jacket and dress.',
    },
    sheet: {
      season: '—',
      reference: 'Look 8',
      type: 'Zero-waste design',
      award: '—',
      fabrics: 'Beige taffeta',
      techniques: 'Origami folding · no cuts, no joining seams',
      description:
        'Two pieces — a dress and a symmetrical jacket — each folded from one rectangular piece of taffeta. A strap adjusts the volume to the body.',
      flats: {
        src: 'images/projects/zero-waste/paper-look8.jpg',
        alt: 'Paper experiment of Look 8 on a figure.',
      },
      photo: {
        src: 'images/projects/zero-waste/jacket-front.jpg',
        alt: 'Look 8 worn: folded jacket over the long dress, front view.',
        position: '50% 30%',
      },
    },
    sections: [
      {
        id: 'concept',
        title: 'Concept',
        body: [
          'Zero Waste reflects my identity as a designer. It responds to overproduction in fast fashion and the environmental impact of textile waste.',
          'The proposal uses all of the material, removing waste from the pattern stage. Inspired by Japanese origami, the garments start from a geometric structural base that minimises or eliminates seams. Construction becomes the concept and the form of the piece: sustainability built in, without giving up aesthetic innovation.',
        ],
        keywords: ['Zero waste', 'Origami', 'One piece of fabric', 'No cuts', 'Structure'],
      },
      {
        id: 'research',
        title: 'Moodboard & references',
        body: ['Folded paper, raw natural textures and calm Japanese architecture, in a palette of off-white, sand and ochre.'],
        palette: [
          { hex: '#EAE9E5', name: 'Paper' },
          { hex: '#D3C0A8', name: 'Sand' },
          { hex: '#D5BA92', name: 'Taffeta' },
          { hex: '#BE9B57', name: 'Ochre' },
        ],
        media: [
          { src: 'images/projects/zero-waste/moodboard.jpg', alt: 'Moodboard of origami, paper, natural textures and Japanese architecture.', wide: true },
        ],
      },
      {
        id: 'design',
        title: 'Design development',
        body: [
          'The ten looks were first developed in paper: each one is folded from a single sheet and tried on the figure, so the pattern and the design are found at the same time.',
          'Look 8 — a dress and a symmetrical jacket — was chosen to be made in fabric.',
        ],
        media: [
          { src: 'images/projects/zero-waste/lineup.jpg', alt: 'Ten paper origami looks on a figure.', caption: 'Line-up · paper experiments, Looks 1–10', wide: true },
        ],
      },
      {
        id: 'process',
        title: 'Technical process',
        body: [
          'There is no technical sheet: the pattern is the fold itself. Following the same logic as the paper experiments, each garment starts as one rectangle of fabric, and strategic folds create both the dress and the jacket — no cuts and no joining seams.',
          'Taffeta was chosen for its stiffness and structure, which recall the texture and behaviour of paper.',
        ],
        specs: [
          ['Pieces', 'Dress + symmetrical jacket'],
          ['Pattern', 'One rectangle of fabric per garment'],
          ['Cuts / seams', 'None'],
          ['Fabric', 'Beige taffeta'],
          ['Fastening', 'Adjustable strap'],
        ],
      },
      {
        id: 'challenges',
        title: 'Challenges & solutions',
        challenges: [
          {
            problem: 'Holding a voluminous, rigid folded piece on the body.',
            solution: 'A strap was added to adjust the garment and fit it to the body, making it wearable without cutting the fabric.',
          },
          {
            problem: 'Scaling from paper to fabric: the dimensions were not calculated precisely.',
            solution: 'The final piece came out slightly wider than the original design, but it keeps the essence of the concept.',
            learning: 'Translate the paper model to fabric with exact measurements before folding.',
          },
        ],
      },
      {
        id: 'result',
        title: 'Result',
        body: [
          'In hindsight, the result recalls a Japanese-inspired garment — fitting, since the construction comes from origami, a Japanese discipline.',
        ],
        media: [
          { src: 'images/projects/zero-waste/look8-pose.jpg', alt: 'Look 8, model with an arm raised over her face.', wide: false },
          { src: 'images/projects/zero-waste/jacket-open.jpg', alt: 'Look 8 with the jacket folds opened out like wings.' },
          { src: 'images/projects/zero-waste/jacket-front.jpg', alt: 'Jacket and dress, front.' },
          { src: 'images/projects/zero-waste/jacket-back.jpg', alt: 'Jacket and dress, back.' },
          { src: 'images/projects/zero-waste/dress-front.jpg', alt: 'Dress on its own, front, with the orange strap.' },
          { src: 'images/projects/zero-waste/dress-side.jpg', alt: 'Dress on its own, side view showing the folds.' },
        ],
      },
    ],
  },

  {
    slug: 'emerald-corset',
    number: '05',
    title: 'Emerald Corset',
    subtitle: 'Project details coming soon',
    year: '—',
    summary:
      'A paneled corset in emerald satin with a square neckline, wide straps and a pointed hem, finished with gold guipure roses and gold jacquard braid.',
    cover: {
      src: 'images/projects/emerald-corset/workshop.jpg',
      alt: 'Emerald satin corset laid on an ironing board, with gold rose appliqués and the gold braid being clipped to the hem.',
    },
    accent: '#2e7d5b',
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
