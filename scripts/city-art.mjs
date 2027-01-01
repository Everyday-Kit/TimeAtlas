import { compose } from "./art-motif.mjs";
// Original outline motifs in the same 360 × 105 coordinate space as the core
// skyline. Names describe a regional subject, not a landmark in every town.
const ridge = {
  path: "M22 86l38-32 18 14 43-36 28 27 20-8 29 21 44-38 24 25 17-12 55 39",
  maskPath:
    "M22 86l38-32 18 14 43-36 28 27 20-8 29 21 44-38 24 25 17-12 55 39Z",
};
const river = {
  lineOnly: true,
  path: "M48 91h57m18 0h112m28 0h42M104 96h45m33 0h84",
};
const pine = (x) => ({
  path: "M" + x + " 86v-8h-12l9-14h-6l9-15 9 15h-6l9 14h-12",
  maskPath: "M" + x + " 78h-12l9-14h-6l9-15 9 15h-6l9 14Z",
});
const arch = {
  path: "M84 86Q180 4 276 86M101 86Q180 22 259 86M119 63v10m27-23v9m34-13v8m34-4v9m27 4v10",
  maskPath: "M84 86Q180 4 276 86H259Q180 22 101 86Z",
};
const gate = {
  path: "M116 86V60l-10-6q48 2 74-19 26 21 74 19l-10 6v26M116 60h128M166 86V74a14 11 0 0 1 28 0v12M130 67v11m12-11v11m76-11v11m12-11v11",
  maskPath:
    "M116 86V60l-10-6q48 2 74-19 26 21 74 19l-10 6v26H194V74a14 11 0 0 0-28 0v12Z",
};
const pagoda = {
  path: "M154 86V68l-10-6q36-5 36-16 0 11 36 16l-10 6v18M154 68h52M161 58V44l-10-5q29-3 29-17 0 14 29 17l-10 5v14M161 44h38M180 22V12m-6 74V74h12v12",
  maskPath:
    "M154 86V68l-10-6q36-5 36-16 0 11 36 16l-10 6v18ZM161 59V44l-10-5q29-3 29-17 0 14 29 17l-10 5v15Z",
};
const sail = {
  path: "M70 81h55l-7 5H77ZM96 79V39L75 74h21m5-25 19 25h-19Z",
  maskPath: "M70 81h55l-7 5H77ZM75 74l21-35v35ZM101 49l19 25h-19Z",
};
const tower = (x) => ({
  path: "M" + x + " 86V51l10-30 10 30V86m-20-35h20m-10 7v9",
  maskPath: "M" + x + " 86V51l10-30 10 30V86Z",
});
const hall = {
  path: "M115 86V58l17-14 16 14 16-14 16 14 16-14 16 14 16-14 17 14v28M115 61h130M124 68v10m16-10v10m16-10v10m16-10v10m16-10v10m16-10v10m16-10v10m16-10v10",
  maskPath: "M115 86V58l17-14 16 14 16-14 16 14 16-14 16 14 16-14 17 14v28Z",
};
const dome = {
  path: "M138 86V62h84v24m-73-24V46q0-20 31-28 31 8 31 28v16M149 47h62m-31-29V9m-6 77V70h12v16",
  maskPath: "M138 86V62h11V46q0-20 31-28 31 8 31 28v16h11v24Z",
};
const castle = {
  path: "M109 86V42h8v7h8v-7h8v7h8v-7h8v44m0-22h62m-45 22V76q14-14 28 0v10m17 0V42h8v7h8v-7h8v7h8v-7h8v44",
  maskPath:
    "M109 86V42h8v7h8v-7h8v7h8v-7h8v22h62V42h8v7h8v-7h8v7h8v-7h8v44H194V76q-14-14-28 0v10Z",
};
const mill = {
  path: "M94 86V61l28-16v16l28-16v16l28-16v16h45l3-38h12l3 63M108 69h7v9h-7zM130 69h7v9h-7zM153 69h7v9h-7zM188 69h7v9h-7z",
  maskPath: "M94 86V61l28-16v16l28-16v16l28-16v16h45l3-38h12l3 63Z",
};
// Only narrow load-bearing members are solid. The existing stroke mask
// covers braces, spokes and rim. Preserve the view through the wheel.
const mine = {
  path: "M144 86l20-50h32l20 50M154 61h52m-42-25 42 25m-10-25-42 25m26-25a11 11 0 1 1 .1 0M180 14v22m-11-11h22m-11 36v25",
  maskPath:
    "M143.6 86l20-50.4h32.8l20 50.4h-.8l-20-49.6h-31.2l-20 49.6ZM154 60.6h52v.8h-52Z",
};
const trees = compose(pine(75), pine(275), pine(301));
const towns = {
  Wrocław: [
    "Twin Cathedral Towers",
    compose(tower(116), tower(224), {
      path: "M136 86V57l44-19 44 19v29M170 86V66q10-17 20 0v20",
      maskPath: "M136 86V57l44-19 44 19v29H190V66q-10-17-20 0v20Z",
    }),
  ],
  Poznań: [
    "Renaissance Town Hall",
    compose(hall, {
      path: "M169 48V30l11-17 11 17v18M169 30h22",
      maskPath: "M169 48V30l11-17 11 17v18Z",
    }),
  ],
  Gdańsk: [
    "Harbour Crane",
    compose(
      sail,
      {
        path: "M152 86V44l18-11 18 11v42M214 86V44l18-11 18 11v42M188 77l-12-19h50l-12 19M188 44h26",
        maskPath:
          "M152 86V44l18-11 18 11v42ZM214 86V44l18-11 18 11v42ZM188 44h26v33h-26Z",
      },
      river,
    ),
  ],
  Łódź: ["Textile Mill", mill],
  Szczecin: ["Waterfront", compose(sail, hall, tower(263), river)],
  Katowice: [
    "Spodek",
    {
      path: "M92 52Q180 19 268 52L235 80H125ZM92 52q88 29 176 0M127 80v6m106-6v6",
      maskPath: "M92 52Q180 19 268 52L235 80H125Z",
    },
  ],
  Lublin: [
    "Castle Keep",
    compose(castle, {
      path: "M160 64V29q20-9 40 0v35M160 34h40m-20 7v12",
      maskPath: "M160 64V29q20-9 40 0v35Z",
    }),
  ],
  Toruń: ["Gothic Old Town", compose(hall, tower(90), tower(247), river)],
  Zakopane: [
    "Mountain Chalet",
    compose(ridge, pine(80), {
      path: "M141 86V67l39-29 39 29v19M128 74l52-44 52 44M167 86V67h26v19",
      maskPath: "M141 86V63l39-33 39 33v23Z",
    }),
  ],
  Sopot: [
    "Pier",
    compose(
      {
        path: "M32 65h296M32 70h296M52 70v16m40-16v16m40-16v16m40-16v16m40-16v16m40-16v16m40-16v16M146 65V45l34-17 34 17v20M146 45h68",
        maskPath: "M32 65h114V45l34-17 34 17v20h114v5H32Z",
      },
      river,
    ),
  ],
  Malbork: [
    "Brick Castle",
    compose(
      castle,
      {
        path: "M149 64V40l31-17 31 17v24M149 40h62",
        maskPath: "M149 64V40l31-17 31 17v24Z",
      },
      river,
    ),
  ],
  Wieliczka: ["Salt Mine", mine],
  Rzeszów: ["Town Hall", compose(hall, tower(168))],
  Białystok: [
    "Branicki Palace",
    compose(
      dome,
      {
        path: "M64 86V63h74m84 0h74v23M64 69h74m84 0h74",
        maskPath: "M64 86V63h74v23ZM222 86V63h74v23Z",
      },
      trees,
    ),
  ],
};
const regional = {
  "CN-TJ": ["Haihe Bridge", compose(arch, river)],
  "CN-HE": ["Great Wall", compose(castle, ridge)],
  "CN-SX": ["Ancient City Gate", compose(gate, trees)],
  "CN-NM": [
    "Grassland Yurt",
    {
      path: "M106 86V59Q180 14 254 59V86M106 59h148M168 86V65h24v21M166 40v-7h28v7",
      maskPath: "M106 86V59Q180 14 254 59V86ZM166 40v-7h28v7Z",
    },
  ],
  "CN-LN": ["Mukden Palace", compose(gate, pine(80))],
  "CN-JL": ["Changbai Mountains", compose(ridge, trees)],
  "CN-HL": ["Harbin Cathedral", compose(dome, tower(106), tower(234))],
  "CN-JS": ["Canal Bridge", compose(arch, river, pine(63))],
  "CN-ZJ": ["West Lake Pagoda", compose(pagoda, river)],
  "CN-AH": ["Huangshan", compose(ridge, pine(98), pine(233))],
  "CN-FJ": [
    "Tulou",
    {
      path: "M89 86V47a91 16 0 0 1 182 0v39M89 47a91 16 0 0 0 182 0M121 60v11m118-11v11M166 86V71h28v15",
      maskPath: "M89 86V47a91 16 0 0 1 182 0v39Z",
    },
  ],
  "CN-JX": ["Tengwang Pavilion", compose(pagoda, gate, river)],
  "CN-SD": ["Mount Tai", compose(ridge, gate)],
  "CN-HA": ["Songyue Pagoda", compose(pagoda, pine(240))],
  "CN-HB": ["Yellow Crane Tower", compose(pagoda, trees, river)],
  "CN-HN": ["Yuelu Academy", compose(gate, pine(275), river)],
  "CN-GX": [
    "Karst Peaks",
    compose(
      {
        path: "M45 86Q75-29 119 86Q164-60 215 86Q243-12 269 86Q300 21 329 86",
        maskPath:
          "M45 86Q75-29 119 86Q164-60 215 86Q243-12 269 86Q300 21 329 86Z",
      },
      river,
    ),
  ],
  "CN-HI": [
    "South Coast",
    compose(sail, river, {
      path: "M230 86q12-17 0-41q-15-20-40 0l40 0q23-25 43 0zM230 45q-8-20 1-23",
      maskPath: "M190 45q25-20 40 0ZM230 45q23-25 43 0l-43 41q12-17 0-41Z",
    }),
  ],
  "CN-GZ": ["Mountain Bridge", compose(arch, pine(72), pine(287))],
  "CN-YN": ["Dali Pagodas", compose(pagoda, tower(108), tower(232))],
  "CN-XZ": [
    "Palace Terraces",
    {
      path: "M72 86l5-23h36V43h39V22h56v21h39v20h36l5 23M152 28h56M113 49h134M77 69h206m-153 0v17m24-17v17m24-17v17m24-17v17m24-17v17",
      maskPath: "M72 86l5-23h36V43h39V22h56v21h39v20h36l5 23Z",
    },
  ],
  "CN-SN": [
    "Wild Goose Pagoda",
    {
      path: "M145 86V68h6V54h6V40h6V26h7V15h20v11h7v14h6v14h6v14h6v18M151 68h58M157 54h46M163 40h34M170 26h20m-10 60V74",
      maskPath: "M145 86V68h6V54h6V40h6V26h7V15h20v11h7v14h6v14h6v14h6v18Z",
    },
  ],
  "CN-GS": ["Jiayu Pass", compose(gate, castle)],
  "CN-QH": ["Qinghai Lake", compose(ridge, river)],
  "CN-NX": [
    "Western Xia Tombs",
    {
      path: "M139 86l8-12-2-3 10-12-2-4 11-12-2-3 11-18h14l11 18-2 3 11 12-2 4 10 12-2 3 8 12M147 74h66M155 59h50M164 43h32",
      maskPath:
        "M139 86l8-12-2-3 10-12-2-4 11-12-2-3 11-18h14l11 18-2 3 11 12-2 4 10 12-2 3 8 12Z",
    },
  ],
  "CN-XJ": ["Tian Shan", compose(ridge, pine(45), pine(312), river)],
  "PL-08": [
    "Vineyards",
    compose(hall, {
      lineOnly: true,
      path: "M30 86l72-24M58 86l44-15M330 86l-72-24M302 86l-44-15",
    }),
  ],
  "PL-16": [
    "Piast Tower",
    compose(
      {
        path: "M156 86V36l24-19 24 19v50M156 36h48m-48 6h48m-24 11v9m0 10v8",
        maskPath: "M156 86V36l24-19 24 19v50Z",
      },
      trees,
    ),
  ],
  "PL-18": [
    "Carpathian Church",
    compose(tower(138), ridge, {
      path: "M158 86V62l34-19 34 19v24",
      maskPath: "M158 86V62l34-19 34 19v24Z",
    }),
  ],
  "PL-20": [
    "Primeval Forest",
    compose(trees, pine(115), pine(227), {
      path: "M141 81l4-24q9-23 31-15l27 10 10-9-2 23-11 3-5 17m-45 0 5-19 32 1 2 18",
      maskPath:
        "M141 81l4-24q9-23 31-15l27 10 10-9-2 23-11 3-5 17h-6l-2-18-32-1-5 19Z",
    }),
  ],
  "PL-24": ["Mining Heritage", compose(mine, mill)],
  "PL-26": ["Holy Cross Monastery", compose(hall, tower(76), pine(284))],
  "PL-28": ["Masurian Lakes", compose(sail, castle, river)],
};
export const reuse = {
  "CN-BJ": "PEK",
  "CN-SH": "SHA",
  "CN-CQ": "CKG",
  "CN-SC": "CTU",
  "CN-GD": "CAN",
  "PL-12": "KRK",
  "PL-14": "WAW",
};
export const aliases = {
  "PL-02": "Wrocław",
  "PL-04": "Toruń",
  "PL-06": "Lublin",
  "PL-10": "Łódź",
  "PL-22": "Gdańsk",
  "PL-30": "Poznań",
  "PL-32": "Szczecin",
};
const ground = {
  lineOnly: true,
  path: "M8 86H352",
  detailPath: "M32 90h21m251 0h22",
};
export const artwork = {};
export function artFor(iso, en) {
  const town = iso.startsWith("PL-") && towns[en];
  const id = town ? "town-" + en : iso;
  const [subject, scene] = town || regional[iso] || towns[aliases[iso]] || [];
  if (!scene) return [reuse[iso]];

  artwork[id] = {
    ...compose(ground, scene),
    outline: true,
    sky: {
      stars: [
        [32, 31],
        [75, 17],
        [125, 25],
        [248, 14],
        [292, 29],
        [329, 19],
      ],
    },
  };
  return [id, subject];
}
