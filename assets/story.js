/* Complete Remodeling Services - scroll story, drawn in code (vector: sharp on every screen, ~0 KB of images).
   One mountain home, three stages tied to the showcase captions:
     plan   (p 0.00-0.32)  blueprint: the elevation draws itself, dimensions + title block
     build  (p 0.32-0.64)  framing rises inside the drawing, sheathing closes the walls
     finish (p 0.64-1.00)  cladding, roof, glass; dusk sky, snowy peaks, pines; the lights come on
   API: const s = CRStory.build(svgElement); s.layout() on resize; s.update(p) with p in [0, 1]. */
(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const P = (arr) => arr.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ");

  // roof underside lines (house geometry, world units, ground at y = 0)
  const K = 1.28125;
  const mainTop = (x) => (x <= -70 ? -167 - (x + 230) * K : -372 + (x + 70) * K);
  const wingTop = (x) => -150 - (x - 90) * (16 / 240);
  const roofOut = (x) => (x <= -70 ? -142.9 - (x + 266) * K : -394 + (x + 70) * K);

  function ridge(ctrl, rough, seed, depth = 6) {
    const r = rng(seed);
    let pts = [ctrl[0]];
    for (let i = 0; i < ctrl.length - 1; i++) {
      let seg = [ctrl[i], ctrl[i + 1]];
      let amp = (ctrl[i + 1][0] - ctrl[i][0]) * rough;
      for (let d = 0; d < depth; d++) {
        const nxt = [seg[0]];
        for (let j = 0; j < seg.length - 1; j++) {
          const a = seg[j], b = seg[j + 1];
          nxt.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (r() * 2 - 1) * amp], b);
        }
        seg = nxt; amp *= 0.5;
      }
      pts = pts.concat(seg.slice(1));
    }
    return pts;
  }

  function build(svg) {
    const A = [];
    const mk = (tag, attrs = {}, parent = svg) => {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      parent.appendChild(e);
      return e;
    };
    const G = (parent = svg, attrs = {}) => mk("g", attrs, parent);
    // animation registry: kind draw | fade | rise | grow; dim = [p0, p1, level]; out = [p0, p1]
    const an = (e, a, b, kind, opt = {}) => {
      const x = Object.assign({ e, a, b, kind, last: -1 }, opt);
      if (kind === "draw") { x.len = e.getTotalLength(); e.style.strokeDasharray = x.len; e.style.strokeDashoffset = x.len; }
      if (kind === "rise" || kind === "grow") { e.style.transformBox = "fill-box"; e.style.transformOrigin = "50% 100%"; }
      e.style.opacity = 0;
      A.push(x);
      return e;
    };

    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    const defs = mk("defs");
    defs.innerHTML = `
      <pattern id="bpMinor" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#fff" stroke-opacity=".05" stroke-width="1"/></pattern>
      <pattern id="bpMajor" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="1.4"/></pattern>
      <linearGradient id="bpBg" x1="0" y1="-1400" x2="0" y2="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0a2246"/><stop offset="1" stop-color="#123a6c"/></linearGradient>
      <linearGradient id="dusk" x1="0" y1="-1500" x2="0" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#050f22"/><stop offset=".45" stop-color="#0c2448"/><stop offset=".8" stop-color="#2a4f84"/><stop offset=".93" stop-color="#7c86a6"/><stop offset="1" stop-color="#d9a46c"/></linearGradient>
      <linearGradient id="far" x1="0" y1="-640" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4b6d9c"/><stop offset="1" stop-color="#2a4874"/></linearGradient>
      <linearGradient id="mid" x1="0" y1="-400" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b4c7a"/><stop offset="1" stop-color="#1a355c"/></linearGradient>
      <linearGradient id="near" x1="0" y1="-200" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#14304f"/><stop offset="1" stop-color="#0e2440"/></linearGradient>
      <linearGradient id="snowG" x1="0" y1="0" x2="0" y2="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#cfd9e6"/><stop offset=".35" stop-color="#9fb0c8"/><stop offset="1" stop-color="#5f7392"/></linearGradient>
      <linearGradient id="glassG" x1="0" y1="-340" x2="0" y2="-30" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4b6fa0"/><stop offset="1" stop-color="#1f3b63"/></linearGradient>
      <linearGradient id="warmG" x1="0" y1="-340" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe7b0"/><stop offset=".6" stop-color="#ffc56f"/><stop offset="1" stop-color="#ef9f45"/></linearGradient>
      <radialGradient id="spill" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffc56f" stop-opacity=".55"/><stop offset="1" stop-color="#ffc56f" stop-opacity="0"/></radialGradient>
      <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd58a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient>
      <clipPath id="clipMain"><polygon points="-230,0 -230,-167 -70,-372 90,-167 90,0"/></clipPath>
      <clipPath id="clipWing"><polygon points="90,0 90,-150 330,-166 330,0"/></clipPath>
      <clipPath id="clipStone"><rect x="-236" y="-34" width="572" height="34"/></clipPath>
      <mask id="openings" maskUnits="userSpaceOnUse" x="-400" y="-500" width="900" height="600">
        <rect x="-400" y="-500" width="900" height="600" fill="#fff"/>
        <rect x="-200" y="-150" width="260" height="116"/><polygon points="-196,-168 -70,-330 56,-168"/>
        <rect x="116" y="-128" width="70" height="66"/><rect x="270" y="-128" width="44" height="66"/><rect x="208" y="-118" width="40" height="118"/>
      </mask>`;

    const BIG = { x: -3200, y: -3200, width: 6400, height: 4800 };
    const LINE = "#e6f0ff";
    const bpLine = (parent, tag, attrs) => mk(tag, Object.assign({ fill: "none", stroke: LINE, "stroke-linejoin": "round", "stroke-linecap": "round", class: "bp" }, attrs), parent);

    // ---------- sky: blueprint -> dusk
    const bg = mk("rect", Object.assign({ fill: "url(#bpBg)" }, BIG));
    an(bg, -1, -0.5, "fade", { out: [0.62, 0.84] });
    const dusk = an(mk("rect", Object.assign({ fill: "url(#dusk)" }, BIG)), 0.6, 0.84, "fade");
    const stars = G(svg, { class: "stars" });
    const sr = rng(21);
    for (let i = 0; i < 90; i++) {
      mk("circle", { cx: (sr() * 3600 - 1800).toFixed(0), cy: (-1450 + sr() * 930).toFixed(0), r: (0.7 + sr() * 1.6).toFixed(2), fill: "#fff",
        opacity: (0.35 + sr() * 0.6).toFixed(2), class: i % 7 === 0 ? "tw" : "" }, stars);
    }
    an(stars, 0.82, 0.96, "fade");
    const grid = G(svg);
    mk("rect", Object.assign({ fill: "url(#bpMinor)" }, BIG), grid);
    mk("rect", Object.assign({ fill: "url(#bpMajor)" }, BIG), grid);
    an(grid, -1, -0.5, "fade", { out: [0.5, 0.72] });

    // ---------- mountains + snow ground (finish)
    const far = ridge([[-1900, -380], [-1550, -520], [-1380, -450], [-1180, -610], [-1000, -500], [-820, -560], [-640, -470], [-470, -600], [-300, -520],
      [-120, -640], [60, -540], [240, -600], [420, -480], [600, -620], [790, -520], [980, -580], [1160, -470], [1360, -600], [1560, -500], [1900, -560]], 0.16, 7);
    const mid = ridge([[-1900, -260], [-1600, -340], [-1420, -300], [-1240, -390], [-1050, -310], [-860, -360], [-680, -280], [-500, -380], [-320, -300],
      [-140, -350], [40, -290], [220, -400], [400, -310], [580, -370], [760, -280], [940, -360], [1120, -300], [1300, -390], [1500, -320], [1900, -360]], 0.16, 11);
    const near = ridge([[-1900, -120], [-1500, -180], [-1200, -110], [-900, -200], [-600, -130], [-300, -170], [0, -100], [300, -190], [600, -120], [900, -180],
      [1200, -110], [1500, -170], [1900, -130]], 0.12, 5);
    far.forEach((q) => (q[1] *= 0.82));
    mid.forEach((q) => (q[1] *= 0.9));
    const fill = (pts) => `M${pts[0][0]} 40 L${P(pts).replace(/ /g, " L")} L${pts[pts.length - 1][0]} 40 Z`;
    const mFar = G(svg);
    mk("path", { d: fill(far), fill: "url(#far)" }, mFar);
    let cap = [], caps = "";
    far.forEach(([x, y], i) => {
      const t = Math.max(0, (-452 - y) * 0.6);
      if (t > 1) cap.push([x, y, t * (0.8 + 0.4 * Math.sin(i * 0.37))]);
      else if (cap.length) { caps += "M" + P(cap.map((c) => [c[0], c[1]])) + " L" + P(cap.slice().reverse().map((c) => [c[0], c[1] + c[2]])) + "Z"; cap = []; }
    });
    mk("path", { d: caps.replace(/ (?=-?\d)/g, " L"), fill: "#e4ecf6", opacity: ".8" }, mFar);
    an(mFar, 0.64, 0.82, "fade");
    an(mk("path", { d: fill(mid), fill: "url(#mid)" }), 0.68, 0.85, "fade");
    an(mk("path", { d: fill(near), fill: "url(#near)" }), 0.72, 0.88, "fade");
    const tl = G(svg), tr = rng(41);
    for (let x = -1900; x < 1900; x += 9 + tr() * 22) {
      if (x > -300 && x < 400) continue;
      const h = 34 + tr() * 62, w = h * 0.34;
      mk("polygon", { points: P([[x - w / 2, 2], [x, -h], [x + w / 2, 2]]), fill: tr() > 0.5 ? "#0d2532" : "#11303f" }, tl);
    }
    an(tl, 0.74, 0.9, "fade");
    const ground = G(svg);
    mk("path", { d: "M-3200 1600V2C-2400 -6 -1500 8 -900 3S-400 -5 0 0S700 7 1300 1S2400 -4 3200 3V1600Z", fill: "url(#snowG)" }, ground);
    const dr = rng(33);
    for (let i = 0; i < 26; i++) {
      const x = -1800 + dr() * 3600;
      if (x > -330 && x < 420) continue;
      const y = 14 + dr() * 140, w = 60 + dr() * 160;
      mk("ellipse", { cx: x.toFixed(0), cy: y.toFixed(0), rx: w.toFixed(0), ry: (w * 0.09).toFixed(1), fill: "#e3eaf3", opacity: (0.25 + dr() * 0.3).toFixed(2) }, ground);
    }
    an(ground, 0.64, 0.8, "fade");
    const spill = G(svg);
    mk("ellipse", { cx: -70, cy: 22, rx: 260, ry: 34, fill: "url(#spill)" }, spill);
    mk("ellipse", { cx: 220, cy: 16, rx: 150, ry: 22, fill: "url(#spill)" }, spill);
    an(spill, 0.88, 0.98, "fade");
    const path = G(svg);
    [[228, 18, 20, 6], [214, 42, 23, 7], [232, 70, 26, 8], [210, 104, 30, 9]].forEach(([cx, cy, rx, ry]) =>
      mk("ellipse", { cx, cy, rx, ry, fill: "#c9d5e4", stroke: "#b3c2d6", "stroke-width": 1.5 }, path));
    an(path, 0.78, 0.86, "fade");

    // ---------- pines (finish), behind and beside the house
    const pine = (x, h, delay, front) => {
      const t = G(svg);
      const w = h * 0.42;
      mk("rect", { x: x - h * 0.03, y: -h * 0.16, width: h * 0.06, height: h * 0.16, fill: "#2a1d16" }, t);
      for (let k = 0; k < 4; k++) {
        const y0 = -h * (0.14 + k * 0.2), y1 = y0 - h * 0.34, ww = w * (1 - k * 0.2);
        mk("polygon", { points: P([[x - ww / 2, y0], [x, y1], [x + ww / 2, y0]]), fill: front ? "#0f2a35" : "#163746" }, t);
        mk("polygon", { points: P([[x - ww * 0.18, y1 + h * 0.09], [x, y1], [x + ww * 0.2, y1 + h * 0.1], [x + ww * 0.05, y1 + h * 0.07]]), fill: "#e8eff6", opacity: ".85" }, t);
      }
      an(t, 0.74 + delay, 0.86 + delay, "grow");
    };
    [[-470, 270, 0], [-395, 165, 0.02], [520, 175, 0.03], [455, 250, 0.01]].forEach(([x, h, d]) => pine(x, h, d, false));

    // ---------- the house
    const H = G(svg);
    // chimney (behind the gable wall)
    const chim = G(H);
    mk("rect", { x: 26, y: -350, width: 38, height: 170, fill: "#6b7380" }, chim);
    const cr = rng(9);
    for (let yy = -346; yy < -190; yy += 13) for (let xx = 28 + (yy % 2 ? 0 : 6); xx < 62; xx += 14)
      mk("rect", { x: xx, y: yy, width: 11 + cr() * 3, height: 10, rx: 2.5, fill: cr() > 0.5 ? "#7f8794" : "#5d6572" }, chim);
    mk("rect", { x: 21, y: -358, width: 48, height: 9, rx: 2, fill: "#1c2430" }, chim);
    an(chim, 0.68, 0.76, "fade");
    const smoke = G(H, { class: "smoke" });
    ["M45 -366c-10-16 12-26 2-44s14-28 6-46", "M47 -366c8-14-10-28 4-42s-6-30 8-44", "M43 -366c-6-18 10-24 0-40s10-26 2-40"].forEach((d, i) =>
      mk("path", { d, fill: "none", stroke: "#dfe7f1", "stroke-width": 7 - i, "stroke-linecap": "round", opacity: 0.35 - i * 0.07, style: `animation-delay:${-i * 1.4}s` }, smoke));
    an(smoke, 0.9, 1, "fade");

    // framing (build)
    const frame = G(H);
    const LUM = "#d9b07a", LUM_D = "#b78b55";
    an(mk("rect", { x: -232, y: -7, width: 564, height: 7, fill: LUM, stroke: LUM_D, "stroke-width": 1 }, frame), 0.32, 0.36, "fade");
    let n = 0;
    for (let x = -224; x <= 86; x += 22, n++) {
      const top = mainTop(x) + 4;
      an(mk("rect", { x: x - 3, y: top, width: 6, height: -7 - top, fill: LUM, stroke: LUM_D, "stroke-width": 0.8 }, frame), 0.33 + n * 0.009, 0.38 + n * 0.009, "rise");
    }
    n = 0;
    for (let x = 98; x <= 324; x += 22, n++) {
      const top = wingTop(x) + 4;
      an(mk("rect", { x: x - 3, y: top, width: 6, height: -7 - top, fill: LUM, stroke: LUM_D, "stroke-width": 0.8 }, frame), 0.37 + n * 0.009, 0.42 + n * 0.009, "rise");
    }
    [["-230,-167 -70,-372"], ["-70,-372 90,-167"], ["90,-150 330,-166"], ["-200,-152 60,-152"], ["-200,-168 56,-168"]].forEach(([pts], i) =>
      an(mk("polyline", { points: pts, fill: "none", stroke: LUM, "stroke-width": 9, "stroke-linecap": "square" }, frame), 0.42 + i * 0.015, 0.5 + i * 0.015, "draw"));
    an(mk("rect", { x: -80, y: -386, width: 20, height: 18, fill: LUM, stroke: LUM_D }, frame), 0.5, 0.54, "fade");

    // sheathing (build), openings cut out
    const sheath = G(H, { mask: "url(#openings)" });
    const sm = G(sheath, { "clip-path": "url(#clipMain)" }), sw = G(sheath, { "clip-path": "url(#clipWing)" });
    const pr = rng(3);
    n = 0;
    for (let row = 0, y = -96; y > -420; y -= 96, row++) for (let x = -230 - (row % 2) * 32; x < 90; x += 64, n++) {
      const tone = 190 + Math.floor(pr() * 16);
      an(mk("rect", { x, y, width: 64, height: 96, fill: `rgb(${tone},${Math.round(tone * 0.83)},${Math.round(tone * 0.56)})`, stroke: "#9c7a48", "stroke-width": 1.2 }, sm),
        0.5 + (n % 13) * 0.008, 0.56 + (n % 13) * 0.008, "fade");
    }
    for (let row = 0, y = -85; y > -190; y -= 85, row++) for (let x = 90 - (row % 2) * 30; x < 330; x += 60, n++) {
      const tone = 190 + Math.floor(pr() * 16);
      an(mk("rect", { x, y, width: 60, height: 85, fill: `rgb(${tone},${Math.round(tone * 0.83)},${Math.round(tone * 0.56)})`, stroke: "#9c7a48", "stroke-width": 1.2 }, sw),
        0.53 + (n % 9) * 0.008, 0.59 + (n % 9) * 0.008, "fade");
    }

    // finish: cladding
    const cladM = G(H, { "clip-path": "url(#clipMain)" });
    mk("rect", { x: -240, y: -400, width: 340, height: 400, fill: "#1d2631" }, cladM);
    for (let x = -226; x < 90; x += 14) mk("rect", { x, y: -400, width: 2.4, height: 400, fill: "#2a3543" }, cladM);
    an(cladM, 0.66, 0.76, "fade");
    const cladW = G(H, { "clip-path": "url(#clipWing)" });
    mk("rect", { x: 88, y: -190, width: 250, height: 190, fill: "#9a6239" }, cladW);
    for (let y = -10; y > -190; y -= 11) mk("rect", { x: 88, y, width: 250, height: 1.6, fill: "#774626" }, cladW);
    an(cladW, 0.68, 0.78, "fade");
    const stone = G(H, { "clip-path": "url(#clipStone)" });
    mk("rect", { x: -236, y: -34, width: 572, height: 34, fill: "#5d6570" }, stone);
    const st = rng(17);
    for (let row = 0; row < 3; row++) for (let x = -240 + row * 9; x < 340; x += 16 + st() * 14) {
      const w = 13 + st() * 12;
      mk("rect", { x, y: -33 + row * 11, width: w, height: 9.5, rx: 3.5, fill: st() > 0.5 ? "#7a828d" : "#69717c" }, stone);
    }
    an(stone, 0.66, 0.74, "fade");

    // glass: dusk reflection, then warm interior light pane by pane
    const glassShapes = [
      ["polygon", { points: "-196,-168 -70,-330 56,-168" }], ["rect", { x: -200, y: -150, width: 52, height: 58 }], ["rect", { x: -148, y: -150, width: 52, height: 58 }],
      ["rect", { x: -96, y: -150, width: 52, height: 58 }], ["rect", { x: -44, y: -150, width: 52, height: 58 }], ["rect", { x: 8, y: -150, width: 52, height: 58 }],
      ["rect", { x: -200, y: -92, width: 52, height: 58 }], ["rect", { x: -148, y: -92, width: 52, height: 58 }], ["rect", { x: -96, y: -92, width: 52, height: 58 }],
      ["rect", { x: -44, y: -92, width: 52, height: 58 }], ["rect", { x: 8, y: -92, width: 52, height: 58 }],
      ["rect", { x: 116, y: -128, width: 70, height: 66 }], ["rect", { x: 270, y: -128, width: 44, height: 66 }]];
    const glass = G(H);
    glassShapes.forEach(([tag, at]) => mk(tag, Object.assign({ fill: "url(#glassG)" }, at), glass));
    mk("path", { d: "M-190 -40 L-120 -150 M-150 -40 L-80 -150 M120 -64 L160 -126", stroke: "#fff", "stroke-opacity": ".12", "stroke-width": 10 }, glass);
    an(glass, 0.72, 0.8, "fade");
    const order = [0, 7, 3, 9, 1, 5, 8, 2, 10, 4, 6, 11, 12];
    order.forEach((k, i) => {
      const [tag, at] = glassShapes[k];
      an(mk(tag, Object.assign({ fill: "url(#warmG)" }, at), H), 0.84 + i * 0.008, 0.88 + i * 0.008, "fade");
    });
    // interior: pendant + silhouettes of furniture against the light
    const inside = G(H);
    mk("line", { x1: -70, y1: -330, x2: -70, y2: -230, stroke: "#3a2a1c", "stroke-width": 2 }, inside);
    mk("path", { d: "M-92 -230 h44 l-8 -14 h-28 z", fill: "#3a2a1c" }, inside);
    mk("ellipse", { cx: -70, cy: -226, rx: 26, ry: 9, fill: "url(#glow)" }, inside);
    mk("path", { d: "M-188 -34 v-26 q0 -8 8 -8 h70 q8 0 8 8 v26 z M-30 -34 v-38 h46 v38 z M-2 -72 l10 -26 l10 26", fill: "#6b4526", opacity: ".55" }, inside);
    an(inside, 0.86, 0.93, "fade");

    // frames + mullions
    const fr = G(H, { fill: "none", stroke: "#111821", "stroke-width": 5, "stroke-linejoin": "round" });
    mk("polygon", { points: "-196,-168 -70,-330 56,-168" }, fr);
    mk("rect", { x: -200, y: -150, width: 260, height: 116 }, fr);
    mk("path", { d: "M-148 -150V-34M-96 -150V-34M-44 -150V-34M8 -150V-34M-200 -92H60M-128 -168V-255.4M-70 -168V-330M-12 -168V-255.4" }, fr);
    mk("rect", { x: -204, y: -170, width: 268, height: 20, fill: "#111821", stroke: "none" }, fr);
    mk("rect", { x: 116, y: -128, width: 70, height: 66 }, fr);
    mk("path", { d: "M151 -128V-62" }, fr);
    mk("rect", { x: 270, y: -128, width: 44, height: 66 }, fr);
    an(fr, 0.72, 0.8, "fade");

    // door + sconces
    const door = G(H);
    mk("rect", { x: 208, y: -118, width: 40, height: 118, fill: "#5a3420" }, door);
    mk("rect", { x: 216, y: -108, width: 8, height: 56, rx: 2, fill: "url(#warmG)" }, door);
    mk("rect", { x: 208, y: -118, width: 40, height: 118, fill: "none", stroke: "#111821", "stroke-width": 4 }, door);
    mk("circle", { cx: 240, cy: -58, r: 2.6, fill: "#c9a24a" }, door);
    an(door, 0.74, 0.82, "fade");
    const lamps = G(H);
    [196, 260].forEach((x) => {
      mk("circle", { cx: x, cy: -88, r: 30, fill: "url(#glow)", opacity: ".7" }, lamps);
      mk("rect", { x: x - 3.5, y: -96, width: 7, height: 14, rx: 1.5, fill: "#ffe2a0" }, lamps);
    });
    an(lamps, 0.9, 0.97, "fade");

    // roofs + snow
    const roof = G(H);
    mk("polygon", { points: "80,-165.3 352,-183.5 352,-167.5 80,-149.3", fill: "#1a222d" }, roof);
    mk("polygon", { points: "-266,-142.9 -70,-394 126,-142.9 126,-120.9 -70,-372 -266,-120.9", fill: "#1a222d" }, roof);
    mk("polyline", { points: "-266,-142.9 -70,-394 126,-142.9", fill: "none", stroke: "#334052", "stroke-width": 3 }, roof);
    an(roof, 0.7, 0.78, "fade");
    const snow = G(H);
    const sn = (x) => roofOut(x);
    const top = [], bot = [];
    for (let x = -270; x <= 130; x += 10) { top.push([x, sn(x) - 9 - (Math.abs(x + 70) < 12 ? 2 : 0)]); bot.push([x, sn(x) + 3 + ((x / 10) % 3 === 0 ? 4 : 0)]); }
    mk("polygon", { points: P(top.concat(bot.reverse())), fill: "#f4f8fc", stroke: "#d3deea", "stroke-width": 1.5 }, snow);
    mk("polygon", { points: "78,-166 354,-184.5 354,-193 78,-175", fill: "#f4f8fc", stroke: "#d3deea", "stroke-width": 1.5 }, snow);
    mk("rect", { x: 22, y: -366, width: 46, height: 8, rx: 4, fill: "#f4f8fc" }, snow);
    an(snow, 0.8, 0.88, "fade");

    // pines in front of the house corners
    [[-330, 205, 0.04], [395, 190, 0.05]].forEach(([x, h, d]) => pine(x, h, d, true));

    // ---------- blueprint drawing (plan), on top so it reads while the house is built
    const bp = G(svg);
    const bpA = (e, a, b) => an(e, a, b, "draw", { dim: [0.36, 0.48, 0.32], out: [0.6, 0.72] });
    bpA(bpLine(bp, "line", { x1: -720, y1: 0, x2: 900, y2: 0 }), 0.02, 0.09);
    const hatch = G(bp, { stroke: LINE, "stroke-width": 1, opacity: ".5" });
    for (let x = -260; x <= 360; x += 14) mk("line", { x1: x, y1: 2, x2: x - 10, y2: 14 }, hatch);
    an(hatch, 0.06, 0.14, "fade", { dim: [0.36, 0.48, 0.3], out: [0.6, 0.72] });
    bpA(bpLine(bp, "polygon", { points: "-230,0 -230,-167 -70,-372 90,-167 90,0" }), 0.04, 0.13);
    bpA(bpLine(bp, "polygon", { points: "90,0 90,-150 330,-166 330,0" }), 0.07, 0.14);
    bpA(bpLine(bp, "polygon", { points: "-266,-142.9 -70,-394 126,-142.9 126,-120.9 -70,-372 -266,-120.9" }), 0.09, 0.17);
    bpA(bpLine(bp, "polygon", { points: "80,-165.3 352,-183.5 352,-167.5 80,-149.3" }), 0.11, 0.17);
    bpA(bpLine(bp, "polyline", { points: `26,${roofOut(26).toFixed(1)} 26,-350 64,-350 64,${roofOut(64).toFixed(1)}` }), 0.12, 0.18);
    bpA(bpLine(bp, "polygon", { points: "-196,-168 -70,-330 56,-168" }), 0.13, 0.2);
    bpA(bpLine(bp, "rect", { x: -200, y: -150, width: 260, height: 116 }), 0.14, 0.2);
    bpA(bpLine(bp, "path", { d: "M-148 -150V-34M-96 -150V-34M-44 -150V-34M8 -150V-34M-200 -92H60M-128 -168V-255.4M-70 -168V-330M-12 -168V-255.4" }), 0.16, 0.24);
    bpA(bpLine(bp, "rect", { x: 116, y: -128, width: 70, height: 66 }), 0.16, 0.21);
    bpA(bpLine(bp, "rect", { x: 270, y: -128, width: 44, height: 66 }), 0.17, 0.22);
    bpA(bpLine(bp, "rect", { x: 208, y: -118, width: 40, height: 118 }), 0.17, 0.22);
    bpA(bpLine(bp, "line", { x1: -230, y1: -34, x2: 330, y2: -34 }), 0.18, 0.23);
    // dimensions + title block
    const dim = G(bp, { fill: LINE, stroke: "none", "font-family": "Montserrat, sans-serif", "font-weight": "600" });
    const dl = G(dim, { stroke: LINE, "stroke-width": 1.4, fill: "none" });
    mk("path", { d: "M-230 46H330M-230 38V54M330 38V54M-236 52L-224 40M324 52L336 40", class: "bp" }, dl);
    mk("path", { d: "M-292 0V-394M-300 0H-284M-300 -394H-284M-298 6L-286 -6M-298 -388L-286 -400", class: "bp" }, dl);
    mk("path", { d: "M-196 -262l24 0l0 -31z", class: "bp" }, dl);
    mk("text", { x: 50, y: 40, "text-anchor": "middle", class: "bpt" }, dim).textContent = "56'-0\"";
    const vt = mk("text", { x: -300, y: -197, "text-anchor": "middle", transform: "rotate(-90 -300 -197)", class: "bpt" }, dim);
    vt.textContent = "38'-6\"";
    mk("text", { x: -165, y: -266, class: "bpt bpt--s" }, dim).textContent = "15/12";
    const tb = G(dim);
    mk("rect", { x: 104, y: 58, width: 232, height: 58, fill: "none", stroke: LINE, "stroke-width": 1.4, class: "bp" }, tb);
    mk("path", { d: "M104 78H336M104 97H336", stroke: LINE, "stroke-width": 1, fill: "none", class: "bp" }, tb);
    mk("text", { x: 113, y: 73, class: "bpt" }, tb).textContent = "COMPLETE REMODELING";
    mk("text", { x: 113, y: 91.5, class: "bpt bpt--s" }, tb).textContent = "SOUTH ELEVATION  \u00b7  A-201";
    mk("text", { x: 113, y: 110.5, class: "bpt bpt--s" }, tb).textContent = "SUMMIT COUNTY, CO  \u00b7  1/4\" = 1'-0\"";
    an(dim, 0.18, 0.28, "fade", { out: [0.32, 0.42] });

    // ---------- camera: house on the right of wide screens (captions left), centred above the captions on phones
    let px = 1;
    function layout() {
      const box = svg.parentElement;                   // the frame (the svg itself is scaled by the intro zoom)
      const w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight;
      const ar = w / h;
      const wide = clamp((ar - 0.75) / (1.6 - 0.75));
      const Wv = 860 + wide * 500, Hv = Wv / ar;            // visible world width: phone 860 .. desktop 1360
      const x0 = 43 - (0.5 + wide * 0.2) * Wv;               // house centre (x 43) at 50% .. 70% of the width
      const y0 = -(0.44 + wide * 0.32) * Hv;                 // ground at 44% (above phone captions) .. 76% of the height
      svg.setAttribute("viewBox", `${x0.toFixed(1)} ${y0.toFixed(1)} ${Wv.toFixed(1)} ${Hv.toFixed(1)}`);
      px = Wv / w;                                      // world units per CSS pixel
      svg.style.setProperty("--u", px.toFixed(4));
      tb.style.display = wide < 0.35 ? "none" : "";    // title block only where there is room for it
    }

    function update(p) {
      for (const x of A) {
        const t = clamp((p - x.a) / (x.b - x.a));
        let o = 1;
        if (x.dim) o *= 1 - (1 - x.dim[2]) * clamp((p - x.dim[0]) / (x.dim[1] - x.dim[0]));
        if (x.out) o *= 1 - clamp((p - x.out[0]) / (x.out[1] - x.out[0]));
        const key = t * 4096 + o;
        if (key === x.last) continue;
        x.last = key;
        const k = ease(t), s = x.e.style;
        if (x.kind === "draw") { s.strokeDashoffset = (x.len * (1 - k)).toFixed(2); s.opacity = t > 0 ? o : 0; }
        else if (x.kind === "fade") s.opacity = (k * o).toFixed(3);
        else if (x.kind === "rise") { s.transform = `scaleY(${k.toFixed(4)})`; s.opacity = t > 0 ? o : 0; }
        else if (x.kind === "grow") { s.transform = `scale(${(0.2 + 0.8 * k).toFixed(4)})`; s.opacity = Math.min(1, t * 2.5) * o; }
      }
    }
    layout();
    return { layout, update };
  }
  window.CRStory = { build };
})();
