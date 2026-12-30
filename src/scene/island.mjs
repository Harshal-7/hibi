// The island: one long way around a lagoon, past the places of the other three pictures. The hiker of Fort trek and the dog walk it.
import { S, cloud, mist, rng, stars } from "./draw.mjs";
import { at, bridge, copy, crag, dots, grow, lerp, line, loop, path, rocks, rough, shapes, snowtop, spread, tufts, v } from "./island-kit.mjs";
import { PLACES, falls, ropes } from "./island-places.mjs";
import { walker } from "./walker.mjs";

export const meta = { ground: "deep" };

export const materials = {
  deep: ["#2f8abb", 0.1], shelf: ["#58b7cb", 0.08], shallow: ["#9fdfd6", 0.06], foam: ["#ffffff", 0.05],
  sand: ["#f4d59c", 0.04], sand2: ["#dcb47a", 0.02], cliff: ["#b98f6b", 0.06], cliff2: ["#8d6853", 0.03],
  turf: ["#afcd6b", 0.12], turf2: ["#8bba5b", 0.07], turf3: ["#66a553", 0.03], grove2: ["#2f744b", 0.02], field: ["#d0d870", 0.1], field2: ["#ead27a", 0.1], paddy: ["#9fd0c2", 0.12],
  rock: ["#7a6a74", 0.2], rockl: ["#a8948f", 0.16], fuji: ["#7088b0", 0.44], snow: ["#ffffff", 0.22], far: ["#86a7a0", 0.62],
  leaf: ["#519d57", 0.08], leaf2: ["#33784a", 0.02], pine: ["#3d8757", 0.14], trunk: ["#70564a", 0.02], ptrunk: ["#86684f", 0], palm: ["#3f9258", 0], palm2: ["#2d7549", 0], bamboo: ["#8fbf5a", 0.05], bamboo2: ["#5f9a48", 0.02], blossom: ["#ffb3cb", 0.04, 0.2],
  wall: ["#fff2df", 0.04], stone: ["#d9cbb8", 0.08], fort: ["#b6a08c", 0.1], roof: ["#df6a49", 0.04, 0.12], roof2: ["#4f6a97", 0.04], thatch: ["#cfa05e", 0], wood: ["#7d5443", 0.02], door: ["#7d4b42", 0], plaster: ["#fff0d8", 0.05], torii: ["#e2492f", 0.02, 0.35], ink: ["#3a3040", 0, 0.3],
  trail: ["#fff2d2", 0.02, 0.14], trail2: ["#c79a66", 0.02], saffron: ["#ff8412", 0, 0.82], pale: ["#ffe9c9", 0, 0.25], gold: ["#f3bf4c", 0, 0.4], turbine: ["#ffffff", 0.2], sail: ["#ffffff", 0.05], hull: ["#b0524c", 0], hull2: ["#2f7fa8", 0], sun: ["#ffcb2e", 0, 0.2], turtle: ["#8a7a4a", 0], violet: ["#8d6fc4", 0, 0.2],
  train: ["#e2503a", 0, 0.35], cream: ["#fff3df", 0, 0.3], glass: ["#cfe6ee", 0.02], coat: ["#ffd21c", 0, 0.62], pack: ["#11808c", 0, 0.5], cap: ["#e8463f", 0, 0.5], skin: ["#b97a52", 0, 0.4], pants: ["#333f63", 0, 0.4], boot: ["#5a3626", 0, 0.3], mat: ["#fff1dc", 0, 0.4], dog: ["#c07a3e", 0, 0.4], dogl: ["#f0cf9f", 0, 0.4],
};
/** The sea takes its colour from the sky. */
export const times = {
  morning: { sunx: "520px", suny: "250px", deep: "#7fb2cd", shelf: "#a9d3d6", shallow: "#d8ebdc" }, day: { sunx: "1700px", suny: "170px" },
  evening: { sunx: "1640px", suny: "330px", deep: "#8079b4", shelf: "#b593c0", shallow: "#e9b6b8", foam: "#ffe6dc" },
  night: { sunx: "1700px", suny: "160px", deep: "#1b2a63", shelf: "#294484", shallow: "#41649f", foam: "#a9b8ea", trail: "#cfcbe2", trail2: "#4a4a78", snow: "#c3cdf3", sand: "#6d6f9b", "sand-l": "#8587b3", sand2: "#565988" },
};

export const defs = () => `<defs>
<linearGradient id="U-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-80" x2="0" y2="400"><stop offset="0" style="stop-color:${v("sky1")}"/><stop offset=".56" style="stop-color:${v("sky2")}"/><stop offset="1" style="stop-color:${v("sky3")}"/></linearGradient>
<linearGradient id="U-sea" gradientUnits="userSpaceOnUse" x1="0" y1="400" x2="0" y2="1500"><stop offset="0" style="stop-color:${v("shelf")}"/><stop offset=".24" style="stop-color:${v("deep")}"/><stop offset="1" style="stop-color:${v("deep-d")}"/></linearGradient>
<linearGradient id="U-turf" gradientUnits="userSpaceOnUse" x1="0" y1="460" x2="0" y2="1240"><stop offset="0" style="stop-color:${v("turf2")}"/><stop offset=".5" style="stop-color:${v("turf")}"/><stop offset="1" style="stop-color:${v("turf2")}"/></linearGradient>
<linearGradient id="U-fuji" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${v("fuji")}"/><stop offset=".72" style="stop-color:${v("far")}"/><stop offset="1" style="stop-color:${v("turf3")}"/></linearGradient>
<linearGradient id="U-ray"><stop offset="0" stop-color="#fff0b8" stop-opacity="0"/><stop offset=".5" stop-color="#fff0b8" stop-opacity=".7"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></linearGradient>
<radialGradient id="U-bow" gradientUnits="userSpaceOnUse" cx="8" cy="-2" r="66"><stop offset=".78" stop-color="#8f7be0" stop-opacity="0"/><stop offset=".82" stop-color="#7f9cf0" stop-opacity=".5"/><stop offset=".88" stop-color="#8fe0a8" stop-opacity=".5"/><stop offset=".94" stop-color="#ffe27a" stop-opacity=".5"/><stop offset=".98" stop-color="#ff8f8f" stop-opacity=".45"/><stop offset="1" stop-color="#ff8f8f" stop-opacity="0"/></radialGradient>
<radialGradient id="U-glow"><stop offset="0" style="stop-color:${v("glow")}" stop-opacity=".95"/><stop offset=".32" style="stop-color:${v("glow")}" stop-opacity=".42"/><stop offset="1" style="stop-color:${v("glow")}" stop-opacity="0"/></radialGradient>
<radialGradient id="U-warm"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="U-mist"><stop offset="0" style="stop-color:${v("cloud")}" stop-opacity=".9"/><stop offset="1" style="stop-color:${v("cloud")}" stop-opacity="0"/></radialGradient>
${shapes()}</defs>`;

export const css = `
.sc-island .lamp{opacity:calc(var(--lampO)*.95)}
.sc-island .beam{opacity:var(--beamO)}
.sc-island .shoot{opacity:var(--starsO)}
.sc-island .bow{opacity:calc(.9 - var(--lampO))}
.sc-island .blades{animation:sc-spin 9s linear infinite}
.sc-island .smoke path{animation:sc-smoke 3.6s ease-in-out infinite alternate}
.sc-island .bob{animation:sc-float 3.2s ease-in-out infinite alternate}
.sc-island .kite{transform-origin:-160px -110px;animation:sc-kite 4.4s ease-in-out infinite alternate}
.sc-island .train{animation:sc-train 46s ease-in-out infinite}
.sc-island .balloon{animation:sc-balloon 80s ease-in-out infinite alternate}
.sc-island .beam{transform-origin:2px -128px}
:is([data-time=evening],[data-time=night]) .sc-island .beam{animation:sc-beam 12s ease-in-out infinite}
.sc-island .shoot path{opacity:0}
[data-time=night] .sc-island .shoot path{animation:sc-shoot 11s linear infinite}
/* Only the next stop's flag waves. */
.sc-island .next .cloth{transform-box:fill-box;transform-origin:0 50%;animation:sc-flag 2.6s ease-in-out infinite alternate}
@keyframes sc-smoke{from{transform:translateX(-1.5px) scaleY(.96)}to{transform:translateX(2px) scaleY(1.04)}}
@keyframes sc-float{from{transform:translateY(-1.2px) rotate(-1.5deg)}to{transform:translateY(1.2px) rotate(1.5deg)}}
@keyframes sc-kite{from{transform:rotate(-7deg) translateY(3px)}to{transform:rotate(6deg) translateY(-4px)}}
@keyframes sc-train{0%,12%{transform:none}48%,62%{transform:translateX(-232px)}98%,100%{transform:none}}
@keyframes sc-balloon{from{transform:translate(-40px,8px)}to{transform:translate(70px,-14px)}}
@keyframes sc-beam{0%,100%{transform:scaleX(1)}50%{transform:scaleX(-.55)}}
@keyframes sc-shoot{0%,90%{opacity:0;transform:none}92%,94%{opacity:1}96%,100%{opacity:0;transform:translate(-39px,18px)}}
.sc-island .pen .on,.sc-island .pen.done .off{opacity:0}
.sc-island .pen.done .on{opacity:1}
`;

// ---------- The lie of the land ----------
/** Where sky and sea meet. */
const HORIZON = 400;
/** The coast, clockwise from the left end of the bridge: around the outside, then back along the lagoon. */
const COAST = [[986, 1188], [938, 1214], [868, 1234], [790, 1238], [716, 1228], [660, 1206], [610, 1174], [556, 1158], [500, 1166], [438, 1160], [386, 1122], [374, 1070], [360, 1028], [330, 1004], [286, 1000], [236, 984], [196, 948], [190, 908], [222, 878], [274, 866], [318, 846], [330, 806], [316, 764], [308, 712], [326, 662], [376, 620], [436, 588], [486, 556], [556, 536], [630, 524], [700, 528], [764, 512], [836, 486], [930, 470], [1030, 462], [1140, 458], [1250, 462], [1350, 474], [1430, 494], [1500, 504], [1576, 490], [1670, 480], [1770, 490], [1860, 516], [1940, 556], [2010, 606], [2064, 664], [2100, 730], [2112, 796], [2096, 852], [2056, 888], [2030, 930], [2044, 974], [2092, 1000], [2140, 1030], [2160, 1076], [2134, 1122], [2066, 1150], [1984, 1152], [1916, 1132], [1866, 1104], [1812, 1100], [1764, 1122], [1730, 1164], [1684, 1204], [1610, 1228], [1530, 1226], [1470, 1206], [1436, 1184],
  [1432, 1142], [1456, 1096], [1508, 1056], [1566, 1012], [1600, 956], [1596, 896], [1552, 846], [1480, 810], [1400, 788], [1310, 776], [1210, 768], [1110, 770], [1010, 780], [920, 800], [848, 836], [806, 886], [798, 944], [828, 1004], [884, 1054], [942, 1098], [980, 1144]];
/** The way around. A third number is a stop. */
const WAY = [[752, 1138, 0], [826, 1166], [900, 1166], [966, 1146], [1060, 1132], [1210, 1132, 1], [1360, 1132], [1450, 1146], [1552, 1162, 2], [1630, 1166], [1690, 1140], [1736, 1092, 3], [1784, 1064], [1850, 1062], [1920, 1084], [2010, 1100, 4], [2078, 1080], [2066, 1036], [2004, 1010], [1978, 960, 5], [1984, 910], [2030, 862], [2040, 806, 6], [2000, 770], [1930, 786], [1860, 816], [1780, 830, 7], [1712, 812], [1690, 772], [1730, 744], [1820, 742], [1910, 722, 8], [1976, 694], [1980, 654], [1916, 634], [1830, 626, 9], [1756, 606], [1744, 570], [1790, 544], [1850, 526], [1866, 494, 10], [1810, 486], [1744, 494], [1700, 510], [1634, 540, 11], [1566, 556], [1512, 582], [1480, 628, 12], [1462, 676], [1414, 706], [1348, 714, 13], [1280, 704], [1230, 676], [1176, 656, 14], [1118, 668], [1080, 702], [1030, 736, 15], [966, 744], [910, 724], [850, 724, 16], [796, 756], [744, 784], [688, 786, 17], [628, 770], [598, 736], [588, 702], [540, 688, 18], [480, 690], [424, 712, 19], [404, 764], [438, 804], [500, 816, 20], [556, 838], [548, 884], [480, 900], [404, 896], [330, 906, 21], [300, 940], [350, 962], [430, 972], [520, 976, 22], [600, 988], [634, 1030], [630, 1066], [600, 1096, 23], [614, 1130], [664, 1142], [712, 1128], [752, 1138]];
/** Where the stops are. Their names are in lib/planner/walk.ts. */
export const SPOTS = WAY.filter((p) => p.length > 2).map(([x, y]) => [x, y]);

const place = (name, x, y, k = 1) => at(x, y, k, PLACES[name][0]());
/** Two cars of the little red train. */
const train = () => [-46, 46].map((x, i) => at(x, 0, 1, `<path d="M-43-5V-29Q-43-35-37-35H37Q43-35 43-29V-5Z" fill="${v("cream")}"/><path d="M-43-5V-16H43V-5Z" fill="${v("train")}"/><path d="M-43-5V-16H-30V-5Z" fill="${v("train-d")}"/><path d="M-37-30H-25V-20H-37ZM-20-30H-8V-20H-20ZM-3-30H9V-20H-3ZM14-30H26V-20H14ZM31-30H${i ? 40 : 38}V-20H31Z" fill="${v("win")}"/><path d="M-39-35H39V-38.5H-39Z" fill="${v("ink")}" opacity=".55"/><path d="M-34 0a5 5 0 0 1 10 0zM-20 0a5 5 0 0 1 10 0zM12 0a5 5 0 0 1 10 0zM26 0a5 5 0 0 1 10 0z" fill="${v("ink")}"/><path d="M-43-7.5H43" stroke="${v("train-d")}" stroke-width="2"/>`)).join("") + `<path d="M-3-12H3V-6H-3Z" fill="${v("ink")}"/><circle class="lamp" cx="90" cy="-12" r="26" fill="url(#U-warm)"/>`;

export function art() {
  const r = rng(11), coast = rough(COAST, 7, r), land = loop(coast), way = S(WAY);
  let g = defs();
  // Sky
  g += `<rect x="-3000" y="-3600" width="8400" height="${HORIZON + 3640}" fill="url(#U-sky)"/>${stars(150, -900, 3100, -900, 330, rng(3))}`;
  g += `<g class="sun"><circle r="250" fill="url(#U-glow)"/><circle r="42" fill="${v("sunc")}"/><g class="craters" fill="${v("glow")}"><circle cx="-12" cy="-8" r="7"/><circle cx="13" cy="4" r="9"/><circle cx="-6" cy="17" r="5"/></g></g>`;
  g += cloud(420, 176, 1.05, 0.9, "c1") + cloud(700, 84, 0.7, 0.75, "c2") + cloud(1560, 120, 0.8, 0.8, "c3") + cloud(2230, 250, 0.9, 0.85, "c1") + cloud(180, 300, 0.6, 0.7, "c3");
  // Sea, with islands far out, a ship on the edge of it and light on the water
  g += path(`M-420 ${HORIZON}Q-300 ${HORIZON - 34} -200 ${HORIZON - 30}T-20 ${HORIZON}ZM2330 ${HORIZON}Q2420 ${HORIZON - 52} 2500 ${HORIZON - 40}T2740 ${HORIZON}Z`, v("far-l"), 'opacity=".8"');
  g += `<rect x="-3000" y="${HORIZON}" width="8400" height="6000" fill="url(#U-sea)"/>` + mist(1200, HORIZON, 3400, 70, 0.6);
  const ripples = (n, x0, x1, y0, y1, o) => { let d = ""; for (let i = 0; i < n; i++) { const t = r() ** 1.3, w = 18 + r() * 50 * (0.6 + t); d += `M${Math.round(lerp(x0, x1, r()))} ${Math.round(lerp(y0, y1, t))}h${Math.round(w)}`; } return line(d, v("foam"), 2.4, `opacity="${o}"`); };
  g += ripples(60, -900, 3000, HORIZON + 20, 1700, 0.18) + ripples(40, -900, 3000, HORIZON + 14, 1700, 0.32);
  // Shoals, and the mountain mirrored in the lagoon
  g += path(loop(grow(coast, 84)), v("shelf"), 'opacity=".6"') + path(loop(grow(coast, 44)), v("shallow"), 'opacity=".75"');
  g += `<path d="M800 786C930 806 1010 900 1052 998Q1060 1016 1078 1012T1112 1018T1150 1012Q1166 1016 1174 998C1214 900 1294 806 1430 790Z" fill="${v("snow")}" opacity=".15"/>` + ripples(50, 880, 1440, 810, 1090, 0.5);
  g += line(loop(grow(coast, 15)), v("foam"), 3, 'opacity=".5" stroke-dasharray="60 26 110 34" transform="translate(0 22)"');
  // The land is a slab: grass on top, and a cliff wherever an edge faces us
  const face = coast.flatMap(([x, y], i) => { const [a, b] = coast[(i + 1) % coast.length]; return x > a + 3 ? Array.from({ length: Math.max(1, Math.round((x - a) / 15)) }, () => { const t = r(); return `M${Math.round(lerp(x, a, t))} ${Math.round(lerp(y, b, t) + 3 + r() * 6)}v${Math.round(7 + r() * 13)}`; }) : []; }).join("");
  g += `<g transform="translate(0 27)">${path(land, v("cliff2"))}</g><g transform="translate(0 12)">${path(land, v("cliff"))}</g>` + line(face, v("cliff2-d"), 2, 'opacity=".45"') + path(land, "url(#U-turf)");
  // Beaches
  g += path("M986 1186C930 1212 850 1246 770 1250S640 1226 604 1190S520 1180 470 1174C520 1140 560 1120 612 1134S700 1172 780 1180S930 1176 986 1160Z", v("sand")) + path("M2064 858C2040 900 2012 930 2030 970C2060 1000 2130 1020 2166 1066C2180 1110 2120 1166 2040 1170S1920 1150 1862 1122C1900 1100 1960 1130 2020 1118S2080 1060 2030 1030C1980 1000 1970 940 2000 900Z", v("sand")) + path("M1470 1224C1540 1246 1640 1240 1700 1204S1760 1130 1810 1112C1780 1100 1740 1110 1716 1146S1600 1202 1540 1200S1470 1190 1440 1184Z", v("sand"));
  g += line("M960 1206C900 1230 830 1240 770 1238S650 1214 612 1182M2050 890C2026 930 2016 950 2040 980S2130 1030 2152 1076S2100 1156 2030 1158", v("sand-l"), 5, 'opacity=".8"');
  // Meadows, woods and fields
  const patch = (d, c, o) => path(d, v(c), `opacity="${o}"`);
  g += patch("M330 760C360 660 480 590 600 560S800 520 840 580S760 720 700 760S560 800 480 860S300 860 330 760Z", "turf-l", 0.55) + patch("M760 540C900 490 1040 480 1200 480S1480 500 1560 540S1560 680 1470 760S1300 760 1210 750S980 760 900 780S700 620 760 540Z", "turf3", 0.7) + patch("M1640 520C1800 480 1980 580 2060 720S2060 840 1980 880S1760 960 1680 930S1620 640 1640 520Z", "turf3", 0.6) + patch("M560 900C660 860 760 880 790 960S860 1080 900 1120S700 1080 640 1060S480 960 560 900Z", "turf2", 0.6) + patch("M1620 960C1700 900 1840 900 1900 940S1900 1040 1800 1050S1660 1100 1600 1110S1560 1010 1620 960Z", "turf-l", 0.5);
  // Fields by the village
  g += at(690, 930, 1, `<path d="M-90-20L-20-46L20-26L-52 4Z" fill="${v("field")}"/><path d="M-46 8L26-22L66-2L-6 32Z" fill="${v("field2")}"/><path d="M-14-50L40-66L76-46L26-28Z" fill="${v("field2")}"/><path d="M-78-22L-10-48M-66-16L2-42M-58-8L12-34M-34 12L38-18M-22 18L50-12M-12 26L60-6M2-54L52-34M20-60L66-42" stroke="${v("turf3")}" stroke-width="1.8" opacity=".6"/>`);
  g += dots(spread(50, 480, 800, 860, 1040, r), "cream", 3.4, 'opacity=".8"') + dots(spread(46, 1640, 1900, 900, 1050, r), "blossom", 3.6) + dots(spread(40, 900, 1500, 745, 768, r), "sun", 3.2, 'opacity=".9"') + tufts(spread(26, 520, 800, 850, 1060, r), 9, "bamboo2", r) + tufts(spread(24, 1640, 1920, 890, 1060, r), 9, "bamboo2", r);
  // Woods along the back, the snow mountain, and the shoulder the river comes from
  g += Array.from({ length: 24 }, (_, i) => copy(i % 3 ? "te" : "td", 770 + i * 35 + r() * 16, 524 - Math.sin((i / 23) * 3.1) * 30 + r() * 12, 0.8 + r() * 0.14)).join("");
  g += snowtop(1120, 650, 800, 450) + mist(1120, 640, 760, 70, 0.55, "m1");
  g += path("M1390 640C1400 560 1440 520 1500 512S1580 520 1600 548L1590 640C1560 700 1500 720 1400 716Z", v("turf2")) + path("M1430 560C1460 530 1520 520 1570 532C1530 540 1470 560 1440 600Z", v("turf-l"), 'opacity=".8"');
  g += path("M1604 496C1640 500 1690 500 1716 508L1700 600L1660 700L1560 706L1590 600Z", v("rock-d")) + path("M1640 498C1660 500 1672 502 1684 508C1672 560 1620 590 1609 640H1580C1588 590 1630 550 1640 498Z", v("shelf")) + path("M1650 506Q1644 560 1590 632M1666 510Q1660 562 1600 634", "none", `stroke="${v("foam")}" stroke-width="2.2" opacity=".7"`);
  g += crag([[1520, 560], [1560, 548], [1600, 556]], [[1500, 700], [1546, 712], [1590, 690]], 6, r) + crag([[1668, 560], [1696, 552], [1730, 566]], [[1650, 716], [1690, 726], [1726, 706]], 5, r) + crag([[1484, 716], [1560, 690], [1650, 694], [1704, 716]], [[1476, 822], [1550, 858], [1610, 880], [1690, 830]], 12, r) + path("M1484 718C1500 706 1530 700 1544 694L1540 704C1520 708 1502 718 1488 728ZM1628 694C1660 696 1690 704 1706 718L1700 728C1680 714 1654 706 1630 706ZM1500 770C1514 762 1532 762 1540 768C1526 772 1512 774 1500 780ZM1622 790C1640 782 1664 784 1680 792C1662 796 1640 798 1622 800ZM1520 562C1540 550 1580 546 1600 556L1598 564C1576 556 1544 560 1522 572Z", v("turf2"));
  for (const [x, y, k] of [[760, 600, 0.5], [800, 622, 0.62], [842, 604, 0.5], [880, 640, 0.66], [926, 622, 0.52], [964, 656, 0.6], [1290, 652, 0.6], [1330, 634, 0.5], [1366, 664, 0.62]]) g += copy(x > 930 && x < 1300 ? "ps" : "pn", x, y, k);
  // The hills in the west and the fort on its mountain in the east
  g += path("M360 700C420 620 500 580 580 590S700 640 720 700S560 760 480 780S340 780 360 700Z", v("turf")) + path("M470 640C530 590 640 590 690 650C640 640 560 650 520 690Z", v("turf-l"), 'opacity=".8"') + path("M396 850C420 780 470 750 520 760S600 820 590 870S400 910 396 850Z", v("turf")) + path("M500 760C560 770 600 830 590 868C560 850 530 810 500 760Z", v("turf-l"));
  g += path("M1640 880C1650 770 1690 640 1730 570S1800 500 1860 500S1960 560 1990 640S2060 780 2070 830S1960 880 1860 900S1700 910 1640 880Z", v("turf3")) + path("M1860 520C1920 540 1960 580 1990 640S2060 780 2070 830S1980 866 1930 876C1980 780 1960 640 1860 520Z", v("turf2"), 'opacity=".85"');
  g += crag([[1722, 510], [1790, 494], [1880, 492], [1966, 512]], [[1690, 580], [1780, 600], [1880, 604], [1996, 590]], 13, r) + crag([[1664, 690], [1730, 676], [1800, 690]], [[1646, 764], [1730, 784], [1806, 760]], 7, r) + crag([[1890, 662], [1950, 656], [2020, 680]], [[1880, 712], [1950, 722], [2040, 740]], 7, r);
  g += place("fort", 1846, 498, 0.86);
  // The stone bridge with the train, and the way
  g += bridge(986, 1436, 1118, 78, 8) + line("M960 1110H1660", v("wood-d"), 5) + line("M960 1110H1660", v("cream"), 1.6, 'opacity=".7"') + `<path d="M954 1112V1096H960V1112Z" fill="${v("torii")}"/><g class="train">${at(1310, 1108, 0.86, train())}</g>`;
  g += line(way, v("trail2"), 18, 'opacity=".6"') + `<path data-id="route" d="${way}" fill="none" stroke="${v("trail")}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>` + ropes(1704, 512, 1566, 556, 16) + `${["before", "behind"].map((id) => `<path data-id="${id}" d="${way}" fill="none" stroke="${v("saffron")}" stroke-width="7.5" stroke-linecap="round"/>`).join("")}`;
  // Places and trees, from the back to the front
  const things = [], put = (y, svg) => things.push([y, svg]);
  put(851, at(1572, 852, 1, falls(140)));
  for (const [n, x, y, k] of [["cave", 1836, 612, 0.86], ["cabin", 1190, 640, 0.86], ["spring", 1350, 748, 0.86], ["tea", 1936, 706, 0.84], ["temple", 1776, 806, 0.86], ["banyan", 2072, 800, 0.9], ["bamboo", 704, 756, 0.84], ["rice", 528, 660, 0.74], ["mills", 404, 676, 0.88], ["sheep", 474, 742, 0.9], ["stars", 500, 798, 0.84], ["light", 238, 922, 0.96], ["flowers", 520, 953, 0.86], ["turtles", 2046, 962, 0.9], ["beach", 2060, 1112, 0.9], ["harbour", 1800, 1128, 0.96], ["village", 768, 1108, 1], ["hut", 508, 1128, 0.84], ["camp", 1750, 1000, 0.92], ["station", 1560, 1146, 1.02]]) put(y, place(n, x, y, k));
  put(900, `<g>${PLACES.gate[0]()}</g>`.replace("<g>", `<g transform="translate(1024 872) scale(.95)">`));
  for (const [id, x, y, k, m] of [["ca", 800, 716, 0.72, 1], ["cb", 858, 704, 0.7, 1], ["ca", 912, 706, 0.74, -1], ["cb", 966, 726, 0.7, 1], ["cb", 830, 760, 0.78, 1], ["ca", 896, 758, 0.7, 1]]) put(y, copy(id, x, y, k, m));
  for (const [x, y, id, k] of [[690, 856, "ta", 1], [736, 842, "tb", 1], [650, 838, "tb", 0.9], [772, 866, "tc", 0.9], [604, 926, "ta", 0.95], [790, 1000, "tb", 1], [848, 1040, "ta", 0.9], [566, 1036, "tc", 0.86], [470, 1032, "ta", 0.92], [430, 1078, "tb", 0.9], [884, 1096, "tb", 0.9], [1640, 916, "tc", 1], [1692, 930, "tb", 1], [1880, 912, "ta", 1], [1928, 938, "tc", 0.96], [1836, 886, "tb", 0.95], [1628, 1060, "ta", 1], [1670, 1088, "tb", 0.9], [1890, 1024, "tb", 0.9], [2014, 702, "te", 0.9], [2046, 742, "te", 0.86], [1770, 680, "te", 0.7], [1852, 680, "te", 0.74], [1846, 784, "td", 0.76], [1690, 868, "td", 0.8], [1740, 884, "te", 0.86], [460, 760, "tb", 0.8], [600, 860, "te", 0.8], [340, 880, "tb", 0.76], [1470, 600, "te", 0.7], [1430, 640, "te", 0.72]]) put(y, copy(id, x, y, k));
  for (const [x, y, k] of [[640, 640, 0.56], [672, 626, 0.6], [706, 638, 0.52], [740, 640, 0.6], [790, 668, 0.6], [830, 660, 0.52], [1010, 670, 0.56], [1050, 662, 0.5], [1246, 664, 0.56], [1400, 690, 0.56], [1724, 830, 0.62], [1700, 850, 0.56], [350, 800, 0.6], [376, 826, 0.62]]) put(y, copy("pn", x, y, k));
  g += things.sort((a, b) => a[0] - b[0]).map((t) => t[1]).join("");
  g += at(1330, 930, 0.9, `<g class="bob"><circle class="lamp" cx="30" cy="-26" r="44" fill="url(#U-warm)"/><path d="M-34-6Q0 2 34-8L24 6Q0 10-26 6Z" fill="${v("wood")}"/><path d="M-34-6Q0 2 34-8L32-5Q0 5-31-3Z" fill="${v("wood-l")}"/><path d="M28-6V-28H34" stroke="${v("wood-d")}" stroke-width="2" fill="none"/><path d="M31-28H39L37-17H33Z" fill="${v("win")}" stroke="${v("ink")}" stroke-width="1.2"/><path d="M-6-3V-14Q-6-19 0-19T6-14V-3Z" fill="${v("violet")}"/><circle cy="-23" r="3.8" fill="${v("skin")}"/><path d="M-8-23L0-30L8-23Z" fill="${v("thatch-l")}"/><path d="M4-14L24 8" stroke="${v("wood-l")}" stroke-width="2"/></g><path d="M-40 8h26M4 11h40" stroke="${v("foam")}" stroke-width="2" opacity=".6" stroke-linecap="round"/>`);
  g += [[880, 980, 1], [906, 996, 0.8], [858, 1000, 0.7], [1500, 1010, 0.9], [1474, 1026, 0.7]].map(([x, y, k], i) => at(x, y, k, `<path d="M-15 0A15 6 0 1 1 13 3L0 0Z" fill="${v("bamboo2")}"/>` + (i % 2 ? "" : `<path d="M0-1Q-7-6-5-9Q-1-8 0-3Q1-8 5-9Q7-6 0-1ZM0-1Q-3-8 0-12Q3-8 0-1Z" fill="${v("blossom")}"/>`))).join("") + [[1180, 1010, 1], [1204, 1016, 0.6], [1220, 1012, 0.6]].map(([x, y, k]) => at(x, y, k, `<path d="M-12-2Q-12-9-3-8Q3-8 6-14Q8-19 13-17L18-14L13-13Q12-4 6 0H-8Q-12 0-12-2Z" fill="${v("cream")}"/><path d="M13-16L18-14L13-13Z" fill="${v("saffron")}"/>`)).join("");
  g += `<g data-id="stops"></g><g data-id="mover"></g>`;
  // Out at sea: rocks, a small island with a chest, a whale
  g += rocks([[150, 1000, 40, 26], [118, 1014, 26, 16], [184, 1022, 24, 14], [2210, 880, 40, 40], [2246, 896, 30, 20], [2180, 1190, 34, 18]], r) + at(330, 1246, 1, `<ellipse rx="86" ry="22" cy="10" fill="${v("shallow")}" opacity=".8"/><path d="M-58 8C-50-10-20-20 6-18S60-6 62 8S-40 22-58 8Z" fill="${v("sand")}"/><path d="M-30-6C-14-18 20-18 36-4C20-2-10 0-30-6Z" fill="${v("turf")}"/>` + copy("pa", 8, -8, 0.8) + `<path d="M-34 6V-4H-14V6Z" fill="${v("wood")}"/><path d="M-34-4Q-34-11-24-11T-14-4Z" fill="${v("wood-l")}"/><path d="M-34-4H-14M-24-6V-1" stroke="${v("gold")}" stroke-width="2"/>`);
  g += `<g class="balloon fine">${place("balloon", 640, 236, 0.9)}</g>` + at(2222, 1000, 0.8, `<g class="bob"><path d="M-52 4Q-50-22-14-24T44-6Q54-4 60-16Q66-24 74-22Q68-14 72-8Q62-10 58-2Q50 8 30 8H-40Q-50 8-52 4Z" fill="${v("fuji")}"/><path d="M-52 4Q-30 0-10 8H-40Q-50 8-52 4Z" fill="${v("cream")}"/><circle cx="-36" cy="-6" r="1.8" fill="${v("ink")}"/><path d="M-20-24q-2-14-12-16M-20-24q2-14 12-16" fill="none" stroke="${v("foam")}" stroke-width="3" stroke-linecap="round"/></g><path d="M-70 9h50M10 11h60" stroke="${v("foam")}" stroke-width="2.6" opacity=".7" stroke-linecap="round"/>`);
  return g;
}
/** The part of the drawing the island is in. */
export const ISLAND = { x: 176, y: 176, w: 2010, h: 1084 };
/** Runs in the browser: plants the flags and returns how to set the walker. `ends[i]` is how far along the way stop i is, `ends[24]` is home again. */
export function mount(svg, kit) {
  const q = (k) => svg.querySelector(`[data-id="${k}"]`), behind = q("behind"), way = kit.way(q("route"), true), L = way.length, V = (k) => `var(--${k})`;
  const ends = WAY.flatMap(([, , stop], k) => (stop === undefined ? [] : way.joints[k])).concat(L);
  const flags = SPOTS.map(([x, y]) => kit.add(`<g class="pen" transform="translate(${x - 15} ${y - 7}) scale(1.15)"><path d="M-5 2Q-4.5-3 0-3T5 2Z" fill="${V("fort-d")}"/><g class="pen-in"><path d="M0 0V-37" stroke="${V("wood-d")}" stroke-width="2" stroke-linecap="round"/><g class="cloth"><path class="off" d="M.8-36.5L19-31L.8-25Z" fill="${V("pale")}"/><path class="on" d="M.8-37Q7-40.5 13-37.5T25-38L20-31.5L25-24.5Q18-22.5 12-25T.8-24Z" fill="${V("saffron")}"/></g></g></g>`, q("stops")));
  const step = walker(way, q("mover"), kit);
  return {
    ends, length: L, point: way.at,
    /** `len` goes on past home. After the first round all flags stay up, and the way behind starts anew over a paler one. */
    place(len, moving, size) {
      const rounds = Math.floor(len / L), here = len - rounds * L;
      step(len, moving, size);
      behind.setAttribute("stroke-dasharray", `${here.toFixed(1)} ${Math.ceil(L)}`);
      behind.style.visibility = here ? "" : "hidden";
      q("before").style.opacity = rounds ? 0.42 : 0;
      const next = ends.findIndex((l) => l > here + 0.5) % flags.length;
      flags.forEach((e, i) => { e.classList.toggle("done", rounds > 0 || ends[i] <= here + 0.5); e.classList.toggle("next", i === next); });
    },
  };
}
