// Example records. Biographical dates are from general knowledge and must be verified in authority files
// (VIAF / Wikidata / national libraries) before any real use. Objects marked "demo" are fictional.
export const EXAMPLES = [
  {
    id: 'RCAR-000101', title: 'Sklepy cynamonowe (The Cinnamon Shops)', type: 'book', typeLabel: 'Book · first edition',
    year: 1934, institution: 'Polish research library (example)', identifier: 'DEMO-BK-1934-0101',
    description: 'Short stories by Bruno Schulz, first edition (Rój, Warsaw, imprint 1934). Cover design by the author.',
    jurisdiction: 'PL', purpose: 'online', existingStatement: 'InC',
    components: [
      { label: 'Text', authors: [{ name: 'Bruno Schulz', born: 1892, died: 1942 }], published: 1934 },
      { label: 'Cover design', authors: [{ name: 'Bruno Schulz', born: 1892, died: 1942 }], published: 1934 },
    ],
  },
  {
    id: 'RCAR-000102', title: 'Bitwa pod Grunwaldem (Battle of Grunwald)', type: 'painting', typeLabel: 'Painting · oil on canvas',
    year: 1878, institution: 'National Museum in Warsaw', identifier: 'DEMO-PT-1878-0102',
    description: 'Jan Matejko, 1878. Digital reproduction made by the museum’s photographic studio.',
    jurisdiction: 'PL', purpose: 'commercial', existingStatement: 'CC BY-NC',
    components: [
      { label: 'Painting', authors: [{ name: 'Jan Matejko', born: 1838, died: 1893 }], created: 1878 },
      { label: 'Digital reproduction (photo)', kind: 'photo', reproductionOfPD: true, authors: [{ name: 'Museum photographer' }], created: 2019 },
    ],
  },
  {
    id: 'RCAR-000103', title: 'Kubuś Puchatek (Winnie-the-Pooh, PL translation)', type: 'book', typeLabel: 'Book · translation, illustrated',
    year: 1938, institution: 'Polish public library (example)', identifier: 'DEMO-BK-1938-0103',
    description: 'Polish translation by Irena Tuwim (J. Mortkowicz, 1938) of A. A. Milne’s text with E. H. Shepard’s illustrations. Three layers of rights.',
    jurisdiction: 'PL', purpose: 'online', existingStatement: null,
    components: [
      { label: 'Original text', authors: [{ name: 'A. A. Milne', born: 1882, died: 1956 }], published: 1926 },
      { label: 'Polish translation', authors: [{ name: 'Irena Tuwim', born: 1898, died: 1987 }], published: 1938 },
      { label: 'Illustrations', authors: [{ name: 'E. H. Shepard', born: 1879, died: 1976 }], published: 1926 },
    ],
  },
  {
    id: 'RCAR-000104', title: 'Bożki słowiańskie (Slavic Idols)', type: 'print', typeLabel: 'Print portfolio',
    year: 1918, institution: 'Regional museum (example)', identifier: 'DEMO-PR-1918-0104',
    description: 'Portfolio of reproductions after Zofia Stryjeńska’s cycle, Kraków 1918.',
    jurisdiction: 'PL', purpose: 'exhibition', existingStatement: 'UND',
    components: [
      { label: 'Artworks', authors: [{ name: 'Zofia Stryjeńska', born: 1891, died: 1976 }], published: 1918 },
    ],
  },
  {
    id: 'RCAR-000105', title: 'Press photograph, Kraków street scene (demo)', type: 'photo', typeLabel: 'Photograph · press print',
    year: 1956, institution: 'City archive (example)', identifier: 'DEMO-PH-1956-0105',
    description: 'Fictional object: photograph printed in a Polish weekly in 1956, no photographer credit, no copyright reservation.',
    jurisdiction: 'PL', purpose: 'online', existingStatement: null,
    components: [
      { label: 'Photograph', kind: 'photo', reservation: false, authors: [{ name: 'Unknown photographer', anonymous: true }], published: 1956 },
    ],
  },
  {
    id: 'RCAR-000106', title: 'Illustrated botanical handbook (demo)', type: 'book', typeLabel: 'Illustrated publication',
    year: 1932, institution: 'Example digital library', identifier: 'DEMO-PUB-1932-0417',
    description: 'Fictional object (mirrors the Lovable mock-up): text by a known author with unknown death date, plates by an unidentified illustrator.',
    jurisdiction: 'PL', purpose: 'online', existingStatement: 'PDM',
    components: [
      { label: 'Text', authors: [{ name: 'Jan Kowalski (demo)', born: 1880 }], published: 1932 },
      { label: 'Botanical plates', authors: [{ name: 'Unidentified illustrator' }], published: 1932 },
    ],
  },
  {
    id: 'RCAR-000107', title: 'Die Mütter (sheet 6 of the “Krieg” cycle)', type: 'print', typeLabel: 'Woodcut',
    year: 1922, institution: 'German print room (example)', identifier: 'DEMO-WC-1922-0107',
    description: 'Käthe Kollwitz, woodcut from the cycle “Krieg”, 1921–22.',
    jurisdiction: 'DE', purpose: 'ai', existingStatement: 'PDM',
    components: [
      { label: 'Woodcut', authors: [{ name: 'Käthe Kollwitz', born: 1867, died: 1945 }], published: 1923 },
    ],
  },
];
