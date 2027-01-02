// Освещение проёма, верхний свет, пламя, металл и камень боковых ниш.
export type Motif = 'bones' | 'roots' | 'glass' | 'forge' | 'crystal' | 'gate'
export type Air = 'dust' | 'spores' | 'embers' | 'snow' | 'cinders'
function hall(motif: Motif, air: Air, gate: string, sky: string, torch: string, trim: string, rock: string) {
  return { motif, air, gate, sky, torch, trim, rock }
}
export type Hall = ReturnType<typeof hall>
export const halls = [
  hall('bones', 'dust', '#62b9cb', '#bdbbd0', '#ff9b43', '#c9a162', '#8f7761'),
  hall('roots', 'spores', '#9ed848', '#81b492', '#d6e965', '#9eac5c', '#536342'),
  hall('glass', 'dust', '#ff3658', '#ac98e2', '#ff7a37', '#f5b651', '#753243'),
  hall('forge', 'embers', '#ff6319', '#f78761', '#ff9e27', '#ef9538', '#57363b'),
  hall('crystal', 'cinders', '#a66cff', '#be88f5', '#ff883f', '#c898eb', '#503555'),
  hall('bones', 'snow', '#59d9ff', '#a2d7ff', '#73d6ff', '#d7ecff', '#6095b1'),
  hall('roots', 'spores', '#3de398', '#7fa38d', '#faca4d', '#a7c979', '#334e44'),
  hall('gate', 'dust', '#d7b885', '#9fbcd0', '#ffa350', '#d8bc8a', '#715c55'),
  hall('gate', 'snow', '#52cfff', '#abd2ff', '#ff8233', '#92bce6', '#435779'),
  hall('crystal', 'snow', '#4ce9f7', '#8ad2ff', '#62caff', '#b5ffff', '#38729b'),
  hall('glass', 'cinders', '#9c75fb', '#988ad5', '#bd85ff', '#cfadff', '#56395f'),
  hall('crystal', 'embers', '#ff9f3c', '#e7ba9b', '#ffc857', '#e6a14e', '#483439'),
  hall('forge', 'cinders', '#ff4222', '#c37572', '#ff6516', '#fa783d', '#752d2b'),
  hall('gate', 'cinders', '#b5caff', '#778ab0', '#9adaff', '#d9e7fc', '#39435b'),
  hall('glass', 'snow', '#6cdfff', '#bdedff', '#b3f6ff', '#e1faff', '#5798c6'),
]
export const rifts = [
  hall('crystal', 'cinders', '#fc579c', '#8d6aca', '#ee8cff', '#ffb18e', '#662e61'),
  hall('forge', 'embers', '#db3040', '#9974cb', '#ff6d2d', '#fa8b5c', '#592032'),
  hall('bones', 'spores', '#8c62ff', '#9b6fc1', '#43f4d0', '#bfa9ed', '#573891'),
]
