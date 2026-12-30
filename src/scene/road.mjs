// Scene A: a hill road from the Sahyadri plateau down to the sea. A small red car drives it.
import { rng, f, v, path, at, roundTree, bush, pine, tuft, cloud, stars, mist } from "./draw.mjs";

export const meta = { name: "Hill road", goal: "to the sea", unit: "stop", end: "You’re at the sea. Day done.", ground: "land3b", more: { left: 460, up: 500, down: 1500 }, still: { view: "470 322 640 407", done: 4 } };
export const ART = { x: -700, y: -440, w: 2800, h: 1440 };
export const FOCUS = { x: 30, y: 296, w: 1450, h: 470 };

export const materials = {
  far1: ["#8ba79a", 0.84], far2: ["#719f86", 0.6], land1: ["#9fc763", 0.2], land1b: ["#79b35c", 0.1], land2: ["#5da852", 0.02], land2b: ["#3f8a4a", 0], land3: ["#2a6a43", 0], land3b: ["#1d5138", 0],
  field: ["#c9d56e", 0.18], field2: ["#e3cf74", 0.16], sea1: ["#a3dbe2", 0.42], sea2: ["#2b8fc0", 0.06], sand: ["#f8e0b0", 0.05], sand2: ["#e6c386", 0.02], foam: ["#ffffff", 0.05],
  road: ["#b7bac5", 0.02], line: ["#fffaf0", 0], edge: ["#fbf4ea", 0], stone: ["#fffaf2", 0, 0.5], mark: ["#ffc02e", 0, 0.5],
  leaf: ["#519d57", 0.08], leaf2: ["#33784a", 0], pine: ["#3d8757", 0.12], pine2: ["#2a6a45", 0], trunk: ["#70564a", 0], ptrunk: ["#86684f", 0], palm: ["#3f9258", 0], palm2: ["#2d7549", 0],
  wall: ["#fff2df", 0.04], roof: ["#df6a49", 0.04], door: ["#7d4b42", 0], turbine: ["#ffffff", 0.34], hut: ["#a37055", 0], hut2: ["#dcab72", 0], thatch: ["#cfa05e", 0],
  sail: ["#ffffff", 0.08], hull: ["#b0524c", 0], light: ["#fff8ee", 0.12], car: ["#e94f3a", 0, 0.45], cream: ["#fff5e6", 0, 0.4], chrome: ["#dbd8d8", 0, 0.3], bag: ["#93603c", 0], bag2: ["#3f86ba", 0],
  flower: ["#ff9db5", 0], flower2: ["#ffcf52", 0], flower3: ["#fff4ea", 0], grass: ["#62ad60", 0], cloth: ["#f0a03c", 0],
};
export const times = {
  morning: { sunx: "560px", suny: "300px", sea1: "#e9dfd8", sea2: "#7fb6cf" }, day: { sunx: "1016px", suny: "186px" },
  evening: { sunx: "1122px", suny: "404px", sea1: "#f3bda8", sea2: "#8276b4" }, night: { sunx: "1130px", suny: "176px", sea1: "#565596", sea2: "#27346f" },
};

const palm = (x, y, h, lean) => {
  const fr = (dx, dy, b, c) => `<path d="M0 0Q${f(dx * 0.5)} ${f(dy * 0.5 - b - 5)} ${dx} ${dy}Q${f(dx * 0.51)} ${f(dy * 0.5 - b + 9)} 0 0Z" fill="${v(c)}" stroke="${v(c)}" stroke-width="1.5" stroke-linejoin="round"/>`;
  return at(x, y, 1, `<path d="M-4 2C${f(lean * 0.1 - 3)} ${f(-h * 0.45)} ${f(lean * 0.55 - 3)} ${f(-h * 0.8)} ${lean - 2} ${-h}L${lean + 3} ${-h}C${f(lean * 0.6 + 4)} ${f(-h * 0.78)} ${f(lean * 0.15 + 5)} ${f(-h * 0.45)} 5 2Z" fill="${v("ptrunk")}"/>
<g transform="translate(${lean} ${-h})"><g class="crown">${fr(-44, 20, 20, "palm2")}${fr(42, 22, 20, "palm2")}${fr(-22, 34, 12, "palm2")}${fr(24, 34, 12, "palm2")}${fr(-52, -2, 16, "palm")}${fr(50, 0, 17, "palm")}${fr(-34, -22, 10, "palm-l")}${fr(33, -23, 10, "palm")}${fr(2, -32, 2, "palm-l")}<circle cx="-4" cy="4" r="3.4" fill="${v("ptrunk-d")}"/><circle cx="4" cy="5" r="3.4" fill="${v("ptrunk-d")}"/></g></g>`);
};
const house = (x, y, s, flip = 1) => `<g transform="translate(${x} ${y}) scale(${f(s) * flip} ${f(s)})"><rect x="-20" y="-20" width="40" height="21" fill="${v("wall")}"/><rect x="5" y="-20" width="15" height="21" fill="${v("wall-d")}"/>
<path d="M-27-18L-16-36L16-36L27-18Z" fill="${v("roof")}" stroke="${v("roof")}" stroke-width="2" stroke-linejoin="round"/><path d="M4-36L16-36L27-18L8-18Z" fill="${v("roof-d")}"/><path d="M-22-25H22M-18.5-31H18.500" stroke="${v("roof-d")}" stroke-width="1" opacity=".5"/>
<rect x="-15" y="-14" width="9" height="9" rx="1" fill="${v("win")}"/><rect x="10" y="-14" width="7" height="9" rx="1" fill="${v("win")}"/><rect x="-2.5" y="-13" width="7" height="14" rx="1" fill="${v("door")}"/></g>`;
/** Thin things far away. They step aside for words. */
const fine = (inner) => `<g class="fine">${inner}</g>`;
const turbine = (x, y, h, sec) => fine(at(x, y, 1, `<path d="M-2 0L-1${-h}L1${-h}L2 0Z" fill="${v("turbine")}"/><g transform="translate(0 ${-h})"><g class="blades" style="animation-duration:${sec}s">${[0, 120, 240].map((a) => `<path d="M-1.3 0Q-3.4-10 0-30Q2-10 1.3 0Z" fill="${v("turbine")}" transform="rotate(${a})"/>`).join("")}</g><circle r="2" fill="${v("turbine")}"/></g>`));

const FAR = "M-1200 520L-1200 420L-1130 412L-1096 384L-990 376L-950 400L-850 410L-740 398L-664 392L-640 366L-530 358L-494 382L-404 398L-346 356L-318 334L-168 330L-138 352L-66 382L-16 388L40 372L78 340L176 336L204 362L262 380L318 352L346 316L372 306L498 303L524 320L548 356L610 386L660 372L690 350L760 347L782 362L812 394L868 420L930 440L1000 455L1000 520Z";
const MID = "M-1200 462C-1080 470-880 516-740 470C-600 424-420 416-280 430S-90 450-20 440C40 410 110 396 180 404S300 446 380 444S520 394 610 392S760 436 830 446S950 486 1010 560L-1200 600Z";
const LAND1 = "M-1200 490C-1080 500-920 552-740 500C-560 448-360 440-220 452S-70 444-20 430C60 404 150 398 240 420S400 500 520 512S700 480 800 494S980 540 1060 584S1180 648 1250 672C1300 692 1350 730 1390 800L-1200 800Z";
const ROAD = "M-1240 600C-1120 624-920 658-760 612C-600 566-420 566-280 578S-120 558-80 548C40 522 150 520 270 546S460 622 600 626S800 590 930 612S1130 684 1270 690S1460 690 1680 694S1960 700 2160 696";
const LAND2 = "M-1200 626C-1090 648-880 676-740 632C-600 588-420 588-280 600S-90 588-20 566C60 542 160 540 268 566S460 642 600 646S800 610 928 632S1100 702 1196 710C1290 720 1390 780 1450 1020C1482 1148 1548 1250 1700 1320S1960 1398 2120 1414V2580H-1200Z";
const LAND3 = "M-1200 770C-1100 796-920 820-740 760C-560 700-420 690-280 706S-90 728-20 700C90 664 220 672 360 712S620 760 760 744S980 748 1090 800S1220 900 1260 1020S1352 1244 1480 1316S1860 1446 2120 1474V2580H-1200Z";

export function art() {
  const r = rng(11);
  let g = `<defs>
<linearGradient id="U-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="460"><stop offset="0" style="stop-color:${v("sky1")}"/><stop offset=".56" style="stop-color:${v("sky2")}"/><stop offset="1" style="stop-color:${v("sky3")}"/></linearGradient>
<linearGradient id="U-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${v("sea1")}"/><stop offset=".8" style="stop-color:${v("sea2")}"/></linearGradient>
<radialGradient id="U-glow"><stop offset="0" style="stop-color:${v("glow")}" stop-opacity=".95"/><stop offset=".32" style="stop-color:${v("glow")}" stop-opacity=".42"/><stop offset="1" style="stop-color:${v("glow")}" stop-opacity="0"/></radialGradient>
<radialGradient id="U-warm"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="U-mist"><stop offset="0" style="stop-color:${v("cloud")}" stop-opacity=".9"/><stop offset="1" style="stop-color:${v("cloud")}" stop-opacity="0"/></radialGradient>
<linearGradient id="U-beam"><stop offset="0" stop-color="#fff0b8" stop-opacity=".85"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></linearGradient>
<linearGradient id="U-land1" gradientUnits="userSpaceOnUse" x1="0" y1="400" x2="0" y2="680"><stop offset="0" style="stop-color:${v("land1")}"/><stop offset="1" style="stop-color:${v("land1b")}"/></linearGradient>
<linearGradient id="U-land2" gradientUnits="userSpaceOnUse" x1="0" y1="540" x2="0" y2="800"><stop offset="0" style="stop-color:${v("land2")}"/><stop offset="1" style="stop-color:${v("land2b")}"/></linearGradient>
<linearGradient id="U-land3" gradientUnits="userSpaceOnUse" x1="0" y1="680" x2="0" y2="900"><stop offset="0" style="stop-color:${v("land3")}"/><stop offset="1" style="stop-color:${v("land3b")}"/></linearGradient>
<linearGradient id="U-far" gradientUnits="userSpaceOnUse" x1="0" y1="350" x2="0" y2="500"><stop offset="0" style="stop-color:${v("sky3")}" stop-opacity="0"/><stop offset="1" style="stop-color:${v("sky3")}"/></linearGradient>
<clipPath id="U-cf"><path d="${FAR}"/></clipPath><clipPath id="U-cm"><path d="${MID}"/></clipPath><clipPath id="U-c1"><path d="${LAND1}"/></clipPath>
</defs>`;
  // Sky
  g += `<rect x="-1160" y="-940" width="3260" height="1420" fill="url(#U-sky)"/>${stars(60, -1140, -680, -900, 330, rng(5))}${stars(150, -680, 2080, -420, 330, r)}${stars(50, -680, 2080, -940, -420, rng(3))}`;
  g += `<g class="sun"><circle r="250" fill="url(#U-glow)"/><circle r="42" fill="${v("sunc")}"/><g class="craters" fill="${v("glow")}"><circle cx="-12" cy="-8" r="7"/><circle cx="13" cy="4" r="9"/><circle cx="-6" cy="17" r="5"/></g></g>`;
  g += cloud(910, 176, 1, 1, "c1") + cloud(1096, 268, 0.62, 0.85, "c2") + cloud(1420, 210, 1.15, 0.85, "c3") + cloud(-330, 190, 1.1, 0.9, "c2") + cloud(-40, 268, 0.6, 0.7, "c1") + cloud(1840, 306, 0.7, 0.8, "c1") + cloud(560, 40, 0.8, 0.7, "c3") + cloud(-560, 20, 0.9, 0.6, "c3");
  g += `<g class="birds" fill="none" stroke="${v("bird")}" stroke-width="2.4" stroke-linecap="round"><path d="M846 318q8-9 15 0q8-9 15 0"/><path d="M888 298q6-7 12 0q6-7 12 0"/><path d="M818 296q5-6 10 0q5-6 10 0"/></g>`;
  // Flat-topped hills and the fort
  g += `<g stroke-linejoin="round"><path d="${FAR}" fill="${v("far1")}" stroke="${v("far1")}" stroke-width="10"/><g clip-path="url(#U-cf)">
<path d="M498 300L526 318L550 356L612 386L640 520L560 520L524 420ZM176 334L206 362L264 380L300 520L222 520L196 412ZM760 345L784 362L814 394L870 420L932 440L960 520L850 520L792 430ZM-168 328L-138 352L-66 382L-30 520L-120 520L-150 420ZM-530 356L-494 382L-404 398L-370 520L-470 520L-512 430Z" fill="${v("far1-d")}" opacity=".8"/>
<path d="M346 318L372 306L498 303L516 316L400 322L360 340L330 372L262 392L318 354ZM40 372L78 340L176 336L190 350L96 354L60 384ZM-346 356L-318 334L-168 330L-156 342L-300 348L-330 372Z" fill="${v("far1-l")}" opacity=".6"/>
<g fill="none" stroke="${v("far1-d")}" stroke-width="5" opacity=".5"><path d="M-740 424L-650 418L-624 390L-528 382L-498 406L-404 422L-334 380L-306 358L-168 354L-142 378L-66 406L46 394L84 362L172 358L200 384L262 402L322 374L352 340L376 329L494 326L518 342L544 380L610 410L662 396L694 373L756 370L778 384L810 418"/><path d="M-740 448L-640 442L-616 414L-524 406L-494 430L-400 446L-326 404L-300 382L-164 378L-140 402L-66 430L50 418L88 386L170 382L196 408L262 426L326 398L356 366L380 354L490 351L512 366L540 404L610 434L664 420L698 398L752 394L774 408L806 442"/></g>
<rect x="-1200" y="350" width="2220" height="170" fill="url(#U-far)" opacity=".62"/></g>
<g transform="translate(449.6 155.6) scale(.63)"><path d="M388 305V290h9v-6h9v6h20v-10h8v-5h9v5h8v10h24v-6h9v6h9V305Z" fill="${v("far1-d")}" stroke="${v("far1-d")}" stroke-width="2"/></g>${fine(at(449.6, 155.6, 0.63, `<path d="M438 276V252" stroke="${v("far1-d")}" stroke-width="2.4"/><path class="flag" d="M438 252l20 5.5l-20 7z" fill="${v("car")}"/>`))}</g>`;
  // Sea, headland, lighthouse, boats
  g += `<rect x="860" y="452" width="1260" height="270" fill="url(#U-sea)"/>`;
  g += `<path d="M1452 453C1490 438 1520 432 1556 430S1640 420 1700 404S1800 380 1880 386S2060 372 2120 366V453Z" fill="${v("far1")}"/><path d="M1700 404C1760 384 1800 380 1880 386S2060 372 2120 366V453H1790C1760 430 1740 412 1700 404Z" fill="${v("far1-d")}" opacity=".5"/>`;
  g += `<g class="house-l"><path d="M1744 392L1748 338L1762 338L1766 392Z" fill="${v("light")}"/><path d="M1746.500 372H1764M1747.500 354H1763" stroke="${v("car")}" stroke-width="7"/><rect x="1745" y="332" width="20" height="6" fill="${v("far1-d")}"/><rect x="1749" y="321" width="12" height="11" fill="${v("win")}"/><path d="M1746 321L1755 312L1764 321Z" fill="${v("car")}"/><g class="sweep"><path d="M1755 326L1500 284L1500 352Z" fill="url(#U-warm)" opacity=".8"/></g></g>`;
  for (let i = 0; i < 40; i++) { const y = 466 + r() * 170, w = 18 + r() * 46; g += `<rect x="${f(1080 + r() * 960)}" y="${f(y)}" width="${f(w)}" height="2" rx="1" fill="${v("foam")}" opacity="${f(0.16 + r() * 0.24)}"/>`; }
  g += `<g class="glitter" fill="${v("sunc")}">`;
  for (let i = 0; i < 19; i++) { const y = 457 + i * 8.2, w = 14 + r() * 52 + i * 2.6; g += `<rect x="${f(-w / 2 + (r() - 0.5) * 36)}" y="${f(y)}" width="${f(w)}" height="2.6" rx="1.3" opacity="${f(0.9 - i * 0.034)}"/>`; }
  g += `</g>`;
  const boat = (x, y, s) => at(x, y, s, `<g class="boat"><path d="M-20 0h42l-8 11h-27z" fill="${v("hull")}"/><path d="M1-4V-40L23-6Z" fill="${v("sail")}"/><path d="M-2-4V-33L-17-6Z" fill="${v("sail-d")}"/><path d="M-26 14h52" stroke="${v("foam")}" stroke-width="2" opacity=".5" stroke-linecap="round"/></g>`);
  g += boat(1002, 500, 0.8) + boat(1604, 482, 0.55) + boat(1880, 530, 0.95);
  // Middle hills
  g += turbine(572, 396, 58, 9) + turbine(632, 394, 66, 11) + turbine(694, 408, 52, 8) + turbine(-420, 422, 56, 10) + turbine(-352, 424, 48, 8);
  g += path(MID, v("far2")) + `<g clip-path="url(#U-cm)"><path d="M180 404C260 412 300 446 380 444L340 600L230 600C240 480 220 430 180 404ZM610 392C690 396 760 436 830 446L780 600L690 600C690 470 660 420 610 392ZM-420 418C-360 420-320 428-280 430L-300 600L-420 600C-390 500-400 450-420 418Z" fill="${v("far2-d")}" opacity=".7"/><path d="M-20 440C40 410 110 396 180 404C130 410 60 430 10 460ZM380 444C440 424 520 394 610 392C560 402 480 440 440 470Z" fill="${v("far2-l")}" opacity=".5"/></g>`;
  g += mist(300, 470, 900, 60, 0.35, "m1") + mist(840, 470, 520, 46, 0.3, "m2");
  // Beach
  g += path("M1010 640C1100 634 1190 646 1280 652S1470 650 1622 646S1900 640 2120 632V2580H1010Z", v("foam"), 'opacity=".8" class="surf"') + path("M1010 652C1100 646 1190 658 1280 664S1470 660 1622 657S1900 652 2120 644V2580H1010Z", v("sand")) + path("M1010 716C1160 706 1330 722 1622 712S1900 716 2120 708V2580H1010Z", v("sand2"), 'opacity=".75"');
  g += palm(1176, 664, 116, 20) + palm(1214, 668, 86, -15) + palm(1700, 672, 124, 22) + palm(1748, 676, 90, -12) + palm(1960, 668, 110, -20);
  g += `<circle class="shackglow" cx="1420" cy="640" r="130" fill="url(#U-warm)"/><rect x="1376" y="632" width="88" height="42" fill="${v("hut")}"/><rect x="1384" y="636" width="72" height="20" fill="${v("win")}"/><path d="M1398 656v-9a4 4 0 0 1 8 0v9M1430 656v-7h8v7M1444 656l2-12h5l1 12" fill="${v("hut-d")}"/><rect x="1370" y="656" width="100" height="18" rx="2" fill="${v("hut2")}"/><path d="M1376 662h88M1376 668h88" stroke="${v("hut2-d")}" stroke-width="1.4"/>
<rect x="1370" y="622" width="5" height="52" fill="${v("ptrunk-d")}"/><rect x="1465" y="622" width="5" height="52" fill="${v("ptrunk-d")}"/><path d="M1350 634L1380 598Q1420 588 1460 598L1490 634L1480 630L1472 638L1462 631L1452 639L1441 632L1430 640L1420 632L1409 640L1398 632L1388 639L1378 631L1367 638L1360 630Z" fill="${v("thatch")}" stroke="${v("thatch")}" stroke-width="3" stroke-linejoin="round"/><path d="M1392 600L1380 626M1408 597L1402 628M1432 597L1438 628M1448 600L1460 626" stroke="${v("thatch-d")}" stroke-width="2" stroke-linecap="round"/>
<path d="M1196 552Q1290 640 1362 628M1478 628Q1500 604 1500 566" fill="none" stroke="${v("ptrunk-d")}" stroke-width="1.6"/><g class="bulbs">${[[1218, 572], [1240, 590], [1264, 606], [1290, 618], [1316, 626], [1342, 629], [1488, 618], [1498, 592]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join("")}</g>`;
  g += palm(1524, 672, 128, -24) + palm(1572, 676, 92, 13);
  g += at(1300, 672, 1, `<path d="M-15 0L-8-15L-6-15L-13 0ZM15 0L6-15L8-15L17 0Z" fill="${v("ptrunk")}"/><path d="M-18-4L20-10" stroke="${v("cloth")}" stroke-width="4" stroke-linecap="round"/><path d="M0-10V-52" stroke="${v("ptrunk-d")}" stroke-width="2.4"/><path d="M-32-44Q0-74 32-44Q24-49 16-44Q8-50 0-44Q-8-50-16-44Q-24-49-32-44Z" fill="${v("car")}"/><path d="M-11-46Q-6-62 0-66Q6-62 11-46Q5-49 0-44Q-5-49-11-46Z" fill="${v("cream")}"/>`);
  // Upper slope with hairpin bends, fields and the village
  g += path(LAND1, "url(#U-land1)") + `<g clip-path="url(#U-c1)">
<path d="M240 420C340 446 400 500 520 512C420 540 330 520 268 486C240 470 232 440 240 420ZM800 494C900 512 980 540 1060 584L1262 676L1100 672C1000 640 880 560 800 494ZM-220 452C-120 456-80 446-20 430C-40 470-120 500-240 500Z" fill="${v("land1-d")}" opacity=".45"/>
<path d="M-20 430C60 404 150 398 240 420C190 414 90 420 20 446ZM520 512C600 508 700 480 800 494C720 492 620 516 560 530Z" fill="${v("land1-l")}" opacity=".7"/>
<g opacity=".9"><path d="M536 540C580 524 640 520 700 524L690 548C640 546 590 552 548 566Z" fill="${v("field")}"/><path d="M556 572C600 556 650 550 690 552L684 578C640 578 600 586 570 598Z" fill="${v("field2")}"/><path d="M706 552C750 548 800 552 846 564L830 584C790 574 750 572 704 576Z" fill="${v("field")}"/><path d="M-420 476C-370 466-310 466-260 472L-272 496C-320 490-370 494-410 502Z" fill="${v("field2")}"/><path d="M-250 474C-210 474-170 476-140 472L-150 498C-190 502-230 500-262 498Z" fill="${v("field")}"/></g>
<g fill="none" stroke="${v("field-d")}" stroke-width="1.6" opacity=".55"><path d="M546 548C590 534 640 530 698 533M544 557C590 543 640 539 694 541M566 580C606 566 650 560 688 561M570 589C608 575 650 569 686 570M710 560C750 556 794 560 838 571M708 568C750 564 790 567 832 578M-416 484C-370 474-314 474-264 480M-412 493C-366 483-316 482-268 488"/></g>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M196 402C262 414 300 430 238 440S110 448 98 464S196 486 176 502S60 508-20 520" stroke="${v("land1-d")}" stroke-width="13" opacity=".55" transform="translate(0 3)"/><path d="M196 402C262 414 300 430 238 440" stroke="${v("road")}" stroke-width="5"/><path d="M238 440C176 446 110 448 98 464" stroke="${v("road")}" stroke-width="7"/><path d="M98 464C90 480 196 486 176 502S60 508-40 522" stroke="${v("road")}" stroke-width="10"/><path d="M98 464C90 480 196 486 176 502S60 508-40 522" stroke="${v("line")}" stroke-width="1.4" stroke-dasharray="7 7" opacity=".8"/></g></g>`;
  g += [[-640, 482, 0.7], [-606, 474, 0.9], [-574, 470, 0.66], [24, 436, 0.42], [52, 430, 0.54], [82, 424, 0.42], [470, 512, 0.42], [497, 518, 0.56], [868, 522, 0.5], [896, 532, 0.4], [924, 544, 0.55]].map(([x, y, s]) => pine(x, y, s)).join("");
  g += [[-500, 470, 0.7], [-470, 474, 0.56], [352, 474, 0.62], [384, 490, 0.78], [416, 500, 0.6], [-90, 462, 0.62], [-58, 458, 0.5]].map(([x, y, s]) => roundTree(x, y, s, r)).join("");
  g += roundTree(632, 512, 0.6, r, "leaf2") + house(664, 508, 0.92) + house(766, 504, 0.86, -1) + `<path d="M735 500L739 478Q741 462 746 454Q751 462 753 478L757 500Z" fill="${v("wall")}"/><path d="M746 454Q751 462 753 478L757 500H748Z" fill="${v("wall-d")}"/><path d="M746 455V441" stroke="${v("trunk")}" stroke-width="1.6"/><path class="flag" d="M746 441l13 4l-13 5z" fill="${v("cloth")}"/>` + house(712, 503, 1.1) + roundTree(806, 506, 0.68, r, "leaf2") + roundTree(690, 516, 0.36, r, "leaf2");
  g += roundTree(998, 574, 0.62, r) + roundTree(1032, 588, 0.48, r) + bush(1068, 604, 0.5);
  // Chai stall by the road
  g += at(872, 594, 0.92, `<ellipse cx="2" cy="1" rx="40" ry="4" fill="${v("shadow")}" opacity=".2"/><circle class="stallglow" cx="0" cy="-20" r="62" fill="url(#U-warm)"/><path d="M-28 0V-38M28 0V-34" stroke="${v("trunk")}" stroke-width="3.4"/><rect x="-26" y="-18" width="52" height="18" fill="${v("bag2")}"/><path d="M-26-12H26" stroke="${v("bag2-d")}" stroke-width="1.4"/><rect x="-24" y="-34" width="48" height="16" fill="${v("win")}" opacity=".85"/><path d="M-12-18v-7h9v7M6-18v-5h7v5" fill="${v("chrome")}"/><path d="M-36-34L-30-46H31L37-31Z" fill="${v("cloth")}"/><path d="M-20-46l-4 12.5l12 .5l3-13zM4-46l1 14l12 .7l-2-14.7z" fill="${v("cream")}"/><path d="M44 0V-9H64V0M42-9H66" stroke="${v("trunk")}" stroke-width="3" fill="none"/>`);
  // The road and the near bank
  g += `<g fill="none" stroke-linecap="round"><path d="${ROAD}" stroke="${v("shadow")}" stroke-width="42" opacity=".14"/><path data-id="route" d="${ROAD}" stroke="${v("road")}" stroke-width="32"/><path d="${ROAD}" stroke="${v("road-l")}" stroke-width="4" opacity=".4" transform="translate(0 -13)"/><path d="${ROAD}" stroke="${v("line")}" stroke-width="2.6" stroke-dasharray="17 15" opacity=".95"/></g>`;
  g += path(LAND2, "url(#U-land2)") + `<path d="M268 566C390 594 460 642 600 646C520 672 420 660 340 620ZM928 632C1020 648 1100 702 1196 710C1120 740 1000 720 940 680Z" fill="${v("land2-d")}" opacity=".5"/>`;
  g += `<g data-id="edges"></g><g data-id="beam"></g><g data-id="stops"></g><g data-id="mover"></g>`;
  // Foreground
  g += `<g class="near">` + path(LAND3, "url(#U-land3)");
  g += [[44, 712, 0.95], [94, 722, 0.72], [-420, 712, 1.1], [-372, 716, 0.8], [-640, 740, 1]].map(([x, y, s]) => pine(x, y, s, "pine2")).join("") + roundTree(500, 752, 1, r, "leaf2") + roundTree(556, 762, 0.76, r, "leaf2") + bush(610, 764, 0.8, "leaf2") + bush(-180, 726, 0.9, "leaf2") + roundTree(-250, 722, 0.9, r, "leaf2");
  const yF = (x) => (x < -280 ? 706 + (-280 - x) * 0.05 : x < -20 ? 716 : x < 360 ? 690 + Math.abs(x - 150) * 0.05 : x < 760 ? 712 + (x - 360) * 0.09 : 746 + Math.max(0, x - 900) * 0.24);
  for (let i = 0; i < 120; i++) { const x = -690 + r() * 1760; g += tuft(x, yF(x) + 16 + r() * 60, 0.8 + r() * 0.5, "grass", r); }
  for (let i = 0; i < 74; i++) { const x = -680 + r() * 1740, y = yF(x) + 10 + r() * 72, c = ["flower", "flower2", "flower3", "flower"][Math.floor(r() * 4)], q = 2.6 + r() * 1.8; g += `<circle cx="${f(x)}" cy="${f(y - 14)}" r="${f(q)}" fill="${v(c)}"/>`; }
  // Further left, where the lists of the pages lie over it
  const q = rng(23), low = (x) => 800 - Math.abs(x + 950) * 0.06;
  g += [[-1120, 790, 0.9], [-1074, 800, 0.7], [-800, 792, 0.8]].map(([x, y, s]) => pine(x, y, s, "pine2")).join("") + roundTree(-930, 812, 0.9, q, "leaf2");
  for (let i = 0; i < 40; i++) g += tuft(-1150 + q() * 460, low(-920) + 6 + q() * 60, 0.8 + q() * 0.5, "grass", q);
  return g + `</g>`;
}

export const css = `
.sc-road .bulbs circle{fill:#fff4d2;opacity:.4;transition:opacity .6s,fill .6s}
.sc-road .shackglow,.sc-road .stallglow{opacity:0;transition:opacity 1.2s}
.sc-road .stallglow{opacity:calc(var(--lampO)*.55)}
.sc-road.arrived .bulbs circle{fill:#ffd45a;opacity:1}
.sc-road.arrived .shackglow{opacity:.9}
.sc-road.arrived .bulbs circle:nth-child(2n){transition-delay:.25s}
.sc-road.arrived .bulbs circle:nth-child(3n){transition-delay:.45s}
.sc-road .sweep{opacity:calc(var(--starsO)*.7);transform-origin:1755px 326px;animation:sc-sweep 9s ease-in-out infinite}
@keyframes sc-sweep{0%,100%{transform:scaleX(1)}50%{transform:scaleX(-.7)}}
.sc-road .glitter{transform:translate(var(--sunx),0);opacity:var(--glitterO)}
.sc-road .blades{animation:sc-spin 9s linear infinite}
.sc-road .crown{animation:sc-sway 6s ease-in-out infinite alternate}
.sc-road .boat{animation:sc-bob 5s ease-in-out infinite alternate}
.sc-road .stone-n{font:700 17px var(--display,Georgia);fill:#2a2540}
.sc-road .stone{transition:opacity .5s}
@keyframes sc-spin{to{transform:rotate(360deg)}}
@keyframes sc-sway{from{transform:rotate(-1.6deg)}to{transform:rotate(2deg)}}
@keyframes sc-bob{from{transform:translate(0,0) rotate(-1deg)}to{transform:translate(9px,3px) rotate(1.4deg)}}
`;

/** Runs in the browser. Puts n stops on the road and returns how to move the car. */
export function mount(svg, n, kit) {
  const q = (k) => svg.querySelector(`[data-id="${k}"]`), route = kit.way(q("route")), V = (k) => `var(--${k})`;
  for (const k of ["edges", "beam", "stops", "mover"]) q(k).innerHTML = "";
  const x0 = 150, x1 = 1352, gap = (x1 - x0) / n, stops = Array.from({ length: n + 1 }, (_, i) => kit.lenAtX(route, x0 + gap * i));
  for (let x = -1174; x < 1150; x += 44) { const p = kit.pose(route, kit.lenAtX(route, x)); kit.el("rect", { x: -7, y: 13, width: 14, height: 8, rx: 2, fill: V("edge"), transform: `translate(${p.x} ${p.y}) rotate(${p.deg})` }, q("edges")); }
  stops.slice(0, n).forEach((len, i) => {
    const p = kit.pose(route, len + Math.min(92, gap * 0.52));
    const s = kit.add(`<g class="stone" transform="translate(${p.x.toFixed(1)} ${(p.y - 14).toFixed(1)})"><ellipse cy="1" rx="19" ry="4" fill="${V("shadow")}" opacity=".2"/><path d="M-15 0V-26A15 15 0 0 1 15-26V0Z" fill="${V("stone")}"/><path d="M4 0V-40.5A15 15 0 0 1 15-26V0Z" fill="${V("stone-d")}" opacity=".5"/><path d="M-15-24V-26A15 15 0 0 1 15-26V-24Z" fill="${V("mark")}"/><text class="stone-n" y="-6" text-anchor="middle"></text></g>`, q("stops"));
    s.querySelector("text").textContent = String(n - i);
  });
  const beam = kit.add(`<g><polygon points="50,-19 226,-46 226,16" fill="url(#U-beam)" style="opacity:var(--beamO)"/></g>`, q("beam"));
  const car = kit.add(`<g><ellipse cy="1" rx="50" ry="5" fill="#000" opacity=".22"/>
<rect x="-19" y="-66" width="24" height="12" rx="2.5" fill="${V("bag")}"/><path d="M-11-66v12M-3-66v12" stroke="${V("bag-d")}" stroke-width="1.6"/><rect x="7" y="-64" width="17" height="10" rx="5" fill="${V("bag2")}"/><path d="M-22-53.5H27" stroke="${V("trunk-d")}" stroke-width="2.4" stroke-linecap="round"/>
<path d="M-47-12Q-49-27-39-30L-31-31L-23-46Q-21-51-14-51L15-51Q22-51 25-46L35-31L44-28Q50-26 49-15L48-10Q47-8 44-8L-43-8Q-47-8-47-12Z" fill="${V("car")}"/><path d="M-47-12Q-47.5-17-46-20H49L48-10Q47-8 44-8L-43-8Q-47-8-47-12Z" fill="${V("car-d")}" opacity=".6"/>
<path d="M-25-43L-23-46Q-21-51-14-51L15-51Q22-51 25-46L27-43Z" fill="${V("cream")}"/><path d="M-20-43L-26-31L-2-31L-2-43ZM2-43L2-31L30-31L22-43Z" fill="${V("win")}"/><path d="M-13-43L-18-31H-14L-9-43ZM10-43L11-31H15L13-43Z" fill="#fff" opacity=".4"/>
<path d="M0-31V-10M-47-20H49" stroke="#000" stroke-width="1.3" opacity=".18"/><rect x="4" y="-27" width="7" height="2.4" rx="1.2" fill="#fff" opacity=".7"/><rect x="43" y="-24" width="6.4" height="7" rx="3" fill="#fff2c2"/><rect x="-48.4" y="-24" width="4.4" height="7" rx="2" fill="#a8201a"/><rect x="-50" y="-13" width="100" height="4.6" rx="2.3" fill="${V("chrome")}"/>
<circle cx="-27" cy="-8" r="11.4" fill="#000" opacity=".25"/><circle cx="28" cy="-8" r="11.4" fill="#000" opacity=".25"/>${[-27, 28].map((x) => `<g class="wheel" data-x="${x}"><circle r="9.6" fill="#2a2733"/><circle r="4.6" fill="#e9e4da"/><path d="M0-4.6V4.600M-4.6 0H4.600" stroke="#2a2733" stroke-width="1.3"/></g>`).join("")}</g>`, q("mover"));
  const wheels = [...car.querySelectorAll(".wheel")];
  return {
    stops,
    place(len) {
      const p = kit.pose(route, len, 16), t = `translate(${p.x.toFixed(2)} ${(p.y + 6).toFixed(2)}) rotate(${p.deg.toFixed(2)}) scale(1.16)`;
      car.setAttribute("transform", t); beam.setAttribute("transform", t);
      wheels.forEach((w) => w.setAttribute("transform", `translate(${w.dataset.x} -8) rotate(${((len / 11.6) * 57.3).toFixed(1)})`));
    },
    point: route.at,
  };
}
