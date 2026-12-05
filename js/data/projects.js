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
    subtitle: 'Final degree project · BA Fashion Design',
    year: '2023',
    accent: '#b9bd1f',
    summary:
      'A speculative, satirical collection of inflatable garments for a future of rising seas — designed for the 1% who fuel the climate crisis and suffer it least. Aimed at the rich, but not the way they would like.',
    cover: {
      src: 'images/projects/vacances-al-mar/look9-cover.jpg',
      alt: 'Look 9: model standing in the sea under a lime umbrella, wearing the inflatable yellow gala dress with its long train floating on the water.',
    },
    sheet: {
      season: '2022/2023',
      reference: 'Look 9',
      type: 'Final degree project',
      award: '—',
      fabrics: 'Patent PVC (gavafol charol)',
      techniques: 'Heat sealing, 3D-printed valve base, UV LED print',
      description:
        "An inflatable gala gown: a men's T-shirt pattern blown up into a long floating dress, printed with a hand-drawn yellow evening dress, diamonds and a golden rose, with an inflatable train that drags along the water.",
      flats: {
        src: 'images/projects/vacances-al-mar/look9-illustration.png',
        alt: 'Final illustration of Look 9: front of the gala dress with the rose, and the long train with a bow.',
      },
      photo: {
        src: 'images/projects/vacances-al-mar/look9-cover.jpg',
        alt: 'Look 9 worn by the sea, with umbrella and train.',
        position: '50% 40%',
      },
    },
    sections: [
      {
        id: 'brief',
        title: 'Brief',
        body: [
          'Final degree project for the BA in Fashion Design, 2022/2023. A speculative collection of fifteen inflatable looks, seven of them produced and photographed by the sea.',
          'It starts from one question: how will fashion adapt to the climate of the future — and for whom will it adapt?',
        ],
        list: [
          { title: 'Use satire', text: 'Raise awareness of the biggest problem humanity faces today: climate change.' },
          { title: 'Build a fictional but plausible future', text: 'Start from one of its main consequences, the rise in sea level.' },
          { title: 'Design a speculative proposal', text: 'Fashion that makes people reflect on the problem instead of solving it.' },
          { title: 'Use humour to create debate', text: 'Make the viewer laugh first and think straight after.' },
          { title: 'Unmask the wealthy class', text: 'A social critique that mocks a lifestyle that is destroying the planet.' },
        ],
      },
      {
        id: 'message',
        title: 'The message',
        quote: {
          text: 'When the rich sneeze, the poor wipe their noses.',
          cite: 'Maria Alberich, project synopsis',
        },
        body: [
          'Climate change is mainly driven by the wealthiest 1%: the biggest consumers of energy and goods, with an enormous individual carbon footprint. Paradoxically, they are the ones who suffer its consequences least — while the humblest, who contribute least, are the most vulnerable.',
          'The project does not hide its anger. Society treats climate change as a tired topic, something to avoid like any debate that makes us uncomfortable with ourselves. Meanwhile, those who could afford to change the most fly a private jet to dinner, own several homes and live in permanent holidays — and that lifestyle is the one everybody admires. If we all lived like that, there would be no planet left.',
          '"Vacances al mar" is the answer: the rich will survive whatever nature has in store, because they have the resources to adapt. So the collection dresses them for it — but as a satire.',
        ],
        keywords: ['Climate crisis', 'Speculative design', 'Critical design', 'Satire', 'Class critique', 'Inflatables'],
      },
      {
        id: 'context',
        title: 'Research',
        body: [
          'To speculate about a plausible future, you first have to understand the present. The theoretical research looks at melting polar ice, rising sea levels, capitalism and the lifestyle of the wealthy class.',
        ],
        stats: [
          { value: '~20 cm', label: 'Sea-level rise since 1900' },
          { value: '60–110 cm', label: 'Possible rise by 2100, depending on emissions (IPCC, 2019)' },
          { value: '3 m', label: 'Rise if the vulnerable ice of Pine Island and Thwaites collapsed' },
          { value: '2030–2050', label: 'Forecast for the first ice-free September in the Arctic' },
        ],
        quotes: [
          { text: 'Larsen B, an Antarctic ice shelf the size of Luxembourg, broke up and disappeared in 2002.' },
          { text: 'Pacific islands are already being evacuated to New Zealand: those who pollute least are the first to suffer.' },
          { text: 'Capitalism and climate change are not compatible in their current form — profit first, the planet later.' },
          { text: 'In The Simpsons, Lisa is prescribed "Ignoritol" and sees smiley faces in a felled forest: a society that prefers not to know.' },
        ],
      },
      {
        id: 'research',
        title: 'Moodboard & references',
        body: [
          'Conceptual references: Cristina Martínez\'s climate-fiction story "Vacaciones en el mar", where Spain floods and people save up to live on an eternal luxury cruise; The Day After Tomorrow, the film that started it all; Dunne & Raby\'s speculative design; Gray Malin\'s "Antarctica", with pool floats and a VIP rope among the icebergs; and the satire of Don\'t Look Up and The White Lotus — the latter, the exact target this collection dresses.',
          'Aesthetic references: Marco Argüello, Yosigo, Tadao Cern\'s Comfort Zone, Martin Parr\'s Benidorm, Bambi no Muere, Fredrik Tjærandsen, San Kim, Yoshiki Kishinuma and the Water Walk of 1969.',
        ],
        media: [
          { src: 'images/projects/vacances-al-mar/moodboard.jpg', alt: 'Moodboard of inflatable fashion, beach leisure and icebergs.', wide: true },
        ],
      },
      {
        id: 'design',
        title: 'Design development',
        body: [
          'Designing took much longer than expected: the technique conditions the design. Without knowing how to make an inflatable, the collection could not be drawn freely — so the process became three steps: make an inflatable, research pattern cutting within its limits, and create the prints.',
          'After the first tutorial, the tutors suggested a much simpler pattern — a men\'s sleeveless T-shirt, exaggerated to 113 × 90.5 cm — and moving the design into the print. Each print illustrates the clothing the wealthy class wears for its everyday holiday rituals, drawn on purpose in a rough, irregular hand.',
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
          'How do you make an inflatable from scratch? Three things had to work at once: the material, the air-injection mechanism and the sealing technique. Weeks of home experiments followed, with few useful results — and the realisation that small test pieces fail where large ones hold, because the air pressure is different.',
          'Material: vinyl has bright colours but a fabric back that will not seal; thin PVC from fabric shops burned; cut-up pool toys wrinkled too much; handmade latex tore. The answer was the thicker PVC used for pool inflatables, from El Comercial del Caucho in Sabadell.',
          'Print: the flat pieces are printed at a photography company on a FUJIFILM Acuity Prime 30, UV ink cured with LED, on a 125 × 250 cm vacuum bed — the PVC held down with blue painter\'s tape, the only colour the printer does not burn.',
          'Assembly: pattern taped to the PVC (pins would puncture it), two layers back to back, cut flush, then heat-sealed with an iron between sheets of baking paper — twice, with at least 5 cm of margin. Front and back join at the shoulders and sides with white plastic snap buttons; accessories with snaps or velcro.',
        ],
        specs: [
          ['Material', 'Patent PVC (gavafol charol), 140 cm wide'],
          ['Base pattern', "Exaggerated men's sleeveless T-shirt, 113 × 90.5 cm"],
          ['Closures', 'White plastic snap buttons, 1.5 cm'],
          ['Valves', 'Rubber & PVC, 20 mm, on a 3D-printed PLA base'],
          ['Print', 'UV LED · FUJIFILM Acuity Prime 30'],
          ['Sealing', 'Iron + baking paper, two passes, 5 cm margin'],
        ],
        media: [
          { src: 'images/projects/vacances-al-mar/process.jpg', alt: 'Collage of CLO 3D tests and physical inflatable prototypes in yellow and red.', caption: 'CLO 3D tests and sealing experiments', wide: true },
          { src: 'images/projects/vacances-al-mar/memoria-valve.jpg', alt: 'Thesis spread: valve experiments with salvaged valves and the 3D-printed base.', caption: 'From the thesis · air-injection mechanism' },
          { src: 'images/projects/vacances-al-mar/memoria-sealing.jpg', alt: 'Thesis spread: sealing tests with a machine and an iron on different plastics.', caption: 'From the thesis · sealing tests' },
          { src: 'images/projects/vacances-al-mar/memoria-tape.jpg', alt: 'Thesis spread: heat-seal tape and glue tests.', caption: 'From the thesis · tape and glue tests' },
          { src: 'images/projects/vacances-al-mar/memoria-print.jpg', alt: 'Thesis spread: UV LED printing on PVC.', caption: 'From the thesis · printing the PVC' },
          { src: 'images/projects/vacances-al-mar/memoria-first-inflatable.jpg', alt: 'Thesis spread: first successful yellow inflatable.', caption: 'From the thesis · first successful inflatable' },
          { src: 'images/projects/vacances-al-mar/memoria-first-print.jpg', alt: 'Thesis spread: first printed inflatable worn.', caption: 'From the thesis · first printed piece' },
          { src: 'images/projects/vacances-al-mar/sheet-cover.jpg', alt: 'Technical sheet cover of Look 5.', caption: 'Technical sheet · Look 5' },
          { src: 'images/projects/vacances-al-mar/sheet-process.jpg', alt: 'Technical sheet: sealing, snaps and valve placement.', caption: 'Sealing and valve' },
        ],
      },
      {
        id: 'challenges',
        title: 'Challenges & solutions',
        challenges: [
          {
            problem: 'Inflating the garment: compressed-air capsules were the first idea.',
            solution: 'A specialist at Náutica y Seguridad Marítima advised against it: CO₂ capsules freeze on release and need certified, perfectly sealed materials. The project switched to air under pressure, with a valve.',
          },
          {
            problem: 'Loose valves were impossible to buy — the only supplier sold a minimum of 10,000 units.',
            solution: 'Valves were cut from pool floats and tested in four different ways: re-sealing around them, cut-out patches, heat-seal tape and PVC glue. Glue finally welded them airtight.',
          },
          {
            problem: 'The valve worked, but looked crude — and the tutors wanted it visible.',
            solution: 'A bike-style valve on a cylindrical base 3D-printed in PLA by her father: glued inside with the iron, a hole opened with a flat-tip soldering iron, the PVC dilated with a heat gun and the valve pushed through. Clean and professional.',
          },
          {
            problem: 'Sealing was the hardest part — she nearly changed concept. A bag sealer made jagged teeth; a semi-industrial sealer from a hardware shop burned one side; a soldering iron went through the PVC; glue left wrinkles and leaks.',
            solution: 'Her father even built a heated rolling wheel from Coca-Cola can aluminium. In the end the simplest tool won: an iron with baking paper, two passes and a 5 cm margin, which suits the simple T-shirt pattern.',
            learning: 'Test at full scale: small samples burst under pressures that large pieces hold.',
          },
          {
            problem: 'An elaborate first fitting inflatable added nothing to the concept.',
            solution: 'The tutors proposed a much simpler pattern and moving the design to the print — a relief that unlocked the collection.',
          },
          {
            problem: 'Printing metres of PVC seemed impossible to outsource.',
            solution: 'A photography company printed it on a UV LED flatbed, with the material vacuum-held and taped down in blue so the printer would not burn it.',
          },
        ],
      },
      {
        id: 'result',
        title: 'Result',
        body: [
          'Seven looks produced and photographed by the sea. Each one mocks a holiday ritual of the wealthy class, and each comes with its own satirical advert.',
        ],
        looks: [
          {
            name: 'Look 9',
            title: 'The gala dress',
            text: 'Fashion could do good, but it often becomes a tool to show off wealth. A gala dress you will only wear once — repeating it would ruin your reputation — while the world stops to admire you.',
            ad: '"Illustrated with diamonds, a girl\'s best friend. Colour customisable."',
            media: [
              { src: 'images/projects/vacances-al-mar/look9-0.jpg', alt: 'Look 9 on the rocks with the lime umbrella and the train.' },
              { src: 'images/projects/vacances-al-mar/look9-3.jpg', alt: 'Look 9 portrait under the umbrella.' },
            ],
          },
          {
            name: 'Look 5',
            title: 'The lobster bib',
            text: 'Take away the bib and it is an ordinary suit. Lobster — once food for servants and children, now one of the most luxurious dishes — for breakfast, lunch and dinner. Selfish with the planet, why not with the lobsters too?',
            ad: '"Book now and eat lobster every day — plus a free stain remover for the bib."',
            media: [
              { src: 'images/projects/vacances-al-mar/look5-full.jpg', alt: 'Look 5 full length on the rocks by the sea.' },
              { src: 'images/projects/vacances-al-mar/look5-lobster.jpg', alt: 'Model biting a toy lobster.' },
            ],
          },
          {
            name: 'Look 15',
            title: 'The football kit',
            text: 'Every four years football reminds us the world revolves around it. Barça — the home team, somehow broke — and the new kit fans must buy every season for life to make sense.',
            ad: '"Float and splash like a true culer. Més que un club."',
            media: [
              { src: 'images/projects/vacances-al-mar/look15-0.jpg', alt: 'Look 15, the inflatable Barça kit, on the rocks.' },
              { src: 'images/projects/vacances-al-mar/look15-3.jpg', alt: 'Look 15 close-up.' },
            ],
          },
          {
            name: 'Look 11',
            title: 'The bathrobe',
            text: 'All the money in the world, but if you are not attractive, who cares? A monogrammed bathrobe for endless hours at spas, beauty salons and cosmetic-surgery clinics — "drop-dead gorgeous".',
            ad: '"Personalise your robe and get 50% off every spa in the new world."',
            media: [
              { src: 'images/projects/vacances-al-mar/look11-0.jpg', alt: 'Look 11, the inflatable bathrobe, on the rocks.' },
              { src: 'images/projects/vacances-al-mar/look11-3.jpg', alt: 'Look 11 portrait with face mask.' },
            ],
          },
          {
            name: 'Look 13',
            title: 'The rich man\'s body',
            text: 'A man with money to spare does not need to look after himself: society will accept him with a belly and white hair. A life of endless holidays without lifting a finger.',
            ad: '"That\'s the dream!"',
            media: [
              { src: 'images/projects/vacances-al-mar/look13-0.jpg', alt: 'Look 13 on the beach next to a parasol.' },
              { src: 'images/projects/vacances-al-mar/look13-3.jpg', alt: 'Look 13 portrait.' },
            ],
          },
          {
            name: 'Look 7',
            title: 'Logomania',
            text: 'Why buy something if nobody can see the brand or how much you spent? The logo must show — and if the whole print is made of it, even better.',
            ad: '"Simple but stylish. Nothing but swag in your atmosphere."',
            media: [
              { src: 'images/projects/vacances-al-mar/look7-0.jpg', alt: 'Look 7, the logo-print inflatable, on the beach.' },
              { src: 'images/projects/vacances-al-mar/look7-3.jpg', alt: 'Look 7 portrait with sunglasses.' },
            ],
          },
          {
            name: 'Looks 8 & 8.1',
            title: 'Animal print',
            text: 'Our skin bores us, so we wear wild animals in unnatural colours. Once, killing thirty bison for a coat meant power. In the future, these prints will be all that is left of the animals we drove extinct.',
            ad: '"Your wild soul, in a bikini."',
            media: [
              { src: 'images/projects/vacances-al-mar/look8-0.jpg', alt: 'Looks 8 and 8.1, the animal-print bikinis, on the sand.' },
              { src: 'images/projects/vacances-al-mar/look8-2.jpg', alt: 'Looks 8 and 8.1 close-up.' },
            ],
          },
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
