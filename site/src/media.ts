const M = `${import.meta.env.BASE_URL}media`

export const photos = [
  'foggy_appalachia_-_003.jpg',
  'foggy_appalachia_-_010.jpg',
  'foggy_appalachia_-_011.jpg',
  'p1022950.jpg',
  'p1023177.jpg',
  'p1033362.jpg',
  'p1033400.jpg',
  'p1033410.jpg',
  'p1033533.jpg',
  'p1034289.jpg',
  'p1034301.jpg',
  'p1034319.jpg',
  'p1034408.jpg',
  'p1034461.jpg',
  'p1034462.jpg',
  'p1034488.jpg',
  'p1034512.jpg',
  'p1034534.jpg',
  'p1034547.jpg',
  'p1035209.jpg',
  'p1035244.jpg',
  'p1035260.jpg',
  'p1035304.jpg',
  'p1035317.jpg',
  'p1035338.jpg',
  'p1035357.jpg',
  'whitetop_with_alexa_-_001.jpg',
  'whitetop_with_alexa_-_002.jpg',
  'whitetop_with_alexa_-_015.jpg',
  'whitetop_with_alexa_-_027.jpg',
  'whitetop_with_alexa_-_028.jpg',
  'whitetop_with_alexa_-_038.jpg',
  'whitetop_with_alexa_-_041.jpg',
].map((f) => `${M}/photography/${f}`)

export const designs = [
  { src: `${M}/design/design01.jpg`, title: 'CREATE WHATEVER YOU WANT' },
  { src: `${M}/design/the_ages.jpg`, title: 'THE AGES' },
  { src: `${M}/design/kjcovers.jpg`, title: 'KJ COVERS' },
  { src: `${M}/design/tracklist.jpg`, title: 'TRACKLIST' },
  { src: `${M}/design/wantedtomovecover8.jpg`, title: 'WANTED TO MOVE' },
  { src: `${M}/design/foicover5.jpg`, title: 'FOI COVER' },
  { src: `${M}/design/luther_poster3.jpg`, title: 'LUTHER' },
  { src: `${M}/design/pajamadayposterhalloweenpurple.jpg`, title: 'PAJAMA DAY — HALLOWEEN' },
]

export const films = [
  { src: `${M}/video/demon_dog.mp4`, title: 'DEMON DOG' },
  { src: `${M}/video/bugs.mp4`, title: 'BUGS' },
]

export const animationFilm = { src: `${M}/video/vet.mp4`, title: 'VET' }

export const pixel = {
  fireFrames: [0, 1, 2, 3].map((i) => `${M}/pixel/anim/fire_${i}.png`),
  sailFrames: [1, 2, 3].map((i) => `${M}/pixel/anim/sail${i}.png`),
  boats: [`${M}/pixel/boat2.png`, `${M}/pixel/boat3.png`, `${M}/pixel/boat4.png`],
  grass: `${M}/pixel/grassblock1.png`,
  nightTiles: `${M}/pixel/nighttilesground1.png`,
}
