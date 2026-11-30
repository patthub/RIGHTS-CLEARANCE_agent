// Example records. Biographical dates are from general knowledge and must be verified in authority files
// (VIAF / Wikidata / national libraries) before any real use. Objects marked "demo" are fictional.
export const EXAMPLES = [
  {
    id: 'RCAR-000101', title: 'Sklepy cynamonowe (The Cinnamon Shops)', type: 'book', typeLabel: 'Book · first edition',
    year: 1934, institution: 'Polish research library (example)', identifier: 'DEMO-BK-1934-0101',
    description: 'Bruno Schulz, first edition, Rój, Warsaw. Cover by the author.',
    jurisdiction: 'PL', purpose: 'online', existingStatement: 'InC',
    components: [
      { label: 'Text', authors: [{ name: 'Bruno Schulz', born: 1892, died: 1942 }], published: 1934 },
      { label: 'Cover design', authors: [{ name: 'Bruno Schulz', born: 1892, died: 1942 }], published: 1934 },
    ],
  },
  {
    id: 'RCAR-000102', title: 'Bitwa pod Grunwaldem (Battle of Grunwald)', type: 'painting', typeLabel: 'Painting · oil on canvas',
    year: 1878, institution: 'National Museum in Warsaw', identifier: 'DEMO-PT-1878-0102',
    description: 'Jan Matejko, 1878. Scan made by the museum.',
    jurisdiction: 'PL', purpose: 'commercial', existingStatement: 'CC BY-NC',
    components: [
      { label: 'Painting', authors: [{ name: 'Jan Matejko', born: 1838, died: 1893 }], created: 1878 },
      { label: 'Digital reproduction (photo)', kind: 'photo', reproductionOfPD: true, authors: [{ name: 'Museum photographer' }], created: 2019 },
    ],
  },
  {
    id: 'RCAR-000103', title: 'Kubuś Puchatek (Winnie-the-Pooh, PL translation)', type: 'book', typeLabel: 'Book · translation, illustrated',
    year: 1938, institution: 'Polish public library (example)', identifier: 'DEMO-BK-1938-0103',
    description: 'Transl. Irena Tuwim, J. Mortkowicz 1938. Text A. A. Milne, ill. E. H. Shepard.',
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
    description: 'Zofia Stryjeńska, print portfolio, Kraków 1918.',
    jurisdiction: 'PL', purpose: 'exhibition', existingStatement: 'UND',
    components: [
      { label: 'Artworks', authors: [{ name: 'Zofia Stryjeńska', born: 1891, died: 1976 }], published: 1918 },
    ],
  },
  {
    id: 'RCAR-000105', title: 'Press photograph, Kraków street scene (demo)', type: 'photo', typeLabel: 'Photograph · press print',
    year: 1956, institution: 'City archive (example)', identifier: 'DEMO-PH-1956-0105',
    description: 'Fictional. Printed in a weekly, 1956. No credit, no © notice.',
    jurisdiction: 'PL', purpose: 'online', existingStatement: null,
    components: [
      { label: 'Photograph', kind: 'photo', reservation: false, authors: [{ name: 'Unknown photographer', anonymous: true }], published: 1956 },
    ],
  },
  {
    id: 'RCAR-000106', title: 'Illustrated historical publication (demo)', type: 'book', typeLabel: 'Illustrated publication',
    year: 1932, institution: 'Example digital library', identifier: 'DEMO-PUB-1932-0417',
    description: 'Text and botanical illustrations. Example from the proposal: main author died in 1951, illustrator unresolved, agreements unavailable.',
    jurisdiction: 'PL', purpose: 'online', existingStatement: 'PDM',
    components: [
      { label: 'Text', authors: [{ name: 'Jan Kowalski (demo)', born: 1880, died: 1951 }], published: 1932 },
      { label: 'Botanical plates', authors: [{ name: 'Unidentified illustrator' }], published: 1932 },
    ],
  },
  {
    id: 'RCAR-000107', title: 'Die Mütter (sheet 6 of the “Krieg” cycle)', type: 'print', typeLabel: 'Woodcut',
    year: 1922, institution: 'German print room (example)', identifier: 'DEMO-WC-1922-0107',
    description: 'Käthe Kollwitz, from the cycle Krieg, 1921–22.',
    jurisdiction: 'DE', purpose: 'ai', existingStatement: 'PDM',
    components: [
      { label: 'Woodcut', authors: [{ name: 'Käthe Kollwitz', born: 1867, died: 1945 }], published: 1923 },
    ],
  },
];

// Sample catalogue export for the collection view (library scenario from the proposal, scaled down).
// Real works with dates from general knowledge; rows marked (demo) are fictional. Text only: illustrators are not listed.
export const COLLECTION_CSV = `identifier;title;type;author;born;died;published;tdm_reservation
DL-0001;Lalka;book;Bolesław Prus;1847;1912;1890;
DL-0002;Quo vadis;book;Henryk Sienkiewicz;1846;1916;1896;
DL-0003;Chłopi, t. 1;book;Władysław Reymont;1867;1925;1904;
DL-0004;Przedwiośnie;book;Stefan Żeromski;1864;1925;1924;
DL-0005;Łąka;book;Bolesław Leśmian;1877;1937;1920;
DL-0006;Król Maciuś Pierwszy;book;Janusz Korczak;1878;1942;1923;
DL-0007;Sklepy cynamonowe;book;Bruno Schulz;1892;1942;1934;
DL-0008;Lokomotywa;book;Julian Tuwim;1894;1953;1938;
DL-0009;Szatan z siódmej klasy;book;Kornel Makuszyński;1884;1953;1937;
DL-0010;Granica;book;Zofia Nałkowska;1884;1954;1935;
DL-0011;Noce i dnie, t. 1;book;Maria Dąbrowska;1889;1965;1932;none
DL-0012;Akademia pana Kleksa;book;Jan Brzechwa;1898;1966;1946;reserved
DL-0013;Ferdydurke;book;Witold Gombrowicz;1904;1969;1937;
DL-0014;Kalendarz rolniczy na rok 1938 (demo);periodical;anonymous;;;1937;
DL-0015;Poradnik ogrodniczy (demo);book;Antoni Nowak (demo);1885;;1931;
DL-0016;Zielnik szkolny (demo);book;Unidentified author;;;1929;`;
