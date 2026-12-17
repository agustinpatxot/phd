// Triángulos de comparación: la desigualdad CAT(0) en la esfera, el plano y el plano hiperbólico.
//
// Un triángulo geodésico con vértices z, x0, x1, y x_t el punto de [x0, x1] a fracción t de x0.
// El triángulo de comparación es el del plano con los mismos lados (Bridson–Haefliger, II.1, p. 158).
// En el plano, por la ley del coseno, el punto de comparación de x_t está a distancia d̄ de z̄ con
//   d̄² = (1 − t) d²(z, x0) + t d²(z, x1) − t(1 − t) d²(x0, x1),
// así que la desigualdad CAT(0) desde el vértice z, d(z, x_t) ≤ d̄ (B–H, Prop. II.1.7 (2), p. 161),
// es la desigualdad (2.3) de Sturm 2003 (Prop. 2.3, p. 5). En el hiperbólico se cumple; en el plano es
// igualdad; en la esfera falla.
//
// Los modelos: la esfera unitaria vista desde el polo (proyección ortogonal del hemisferio de arriba),
// el plano, y el disco de Poincaré. Las geodésicas de la esfera se interpolan con la fórmula del seno;
// las del hiperbólico, con la misma fórmula con seno hiperbólico en el hiperboloide.
// Las posiciones de los vértices se guardan en coordenadas de pantalla normalizadas, comunes a los tres.
//
// Uso: <div class="sim-triangulos"></div> y este script.
(function () {
  const color = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, padre) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(e);
    return e;
  };
  const RMAX = 0.95; // los vértices no se acercan al borde del disco
  const K = 64; // puntos por geodésica

  // ── los tres espacios ──
  const dot3 = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const ESFERA = {
    nombre: "Esfera",
    kappa: "1",
    al: ([x, y]) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))],
    d: (u, v) => {
      const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      return Math.atan2(Math.sqrt(dot3(c, c)), dot3(u, v));
    },
    geo(u, v, t) {
      const d = this.d(u, v);
      if (d < 1e-12) return u;
      const s = Math.sin(d), a = Math.sin((1 - t) * d) / s, b = Math.sin(t * d) / s;
      return [a * u[0] + b * v[0], a * u[1] + b * v[1], a * u[2] + b * v[2]];
    },
    pant: (u) => [u[0], u[1]],
  };
  const PLANO = {
    nombre: "Plano",
    kappa: "0",
    al: ([x, y]) => [1.5 * x, 1.5 * y],
    d: (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]),
    geo: (u, v, t) => [(1 - t) * u[0] + t * v[0], (1 - t) * u[1] + t * v[1]],
    pant: (u) => [u[0] / 1.5, u[1] / 1.5],
  };
  const HIPERBOLICO = {
    nombre: "Hiperbólico",
    kappa: "−1",
    // del disco de Poincaré al hiperboloide x0² − x1² − x2² = 1
    al: ([x, y]) => {
      const r2 = x * x + y * y;
      return [(1 + r2) / (1 - r2), (2 * x) / (1 - r2), (2 * y) / (1 - r2)];
    },
    d: (u, v) => Math.acosh(Math.max(1, u[0] * v[0] - u[1] * v[1] - u[2] * v[2])),
    geo(u, v, t) {
      const d = this.d(u, v);
      if (d < 1e-12) return u;
      const s = Math.sinh(d), a = Math.sinh((1 - t) * d) / s, b = Math.sinh(t * d) / s;
      return [a * u[0] + b * v[0], a * u[1] + b * v[1], a * u[2] + b * v[2]];
    },
    pant: (u) => [u[1] / (1 + u[0]), u[2] / (1 + u[0])],
  };
  const ESPACIOS = [ESFERA, PLANO, HIPERBOLICO];
  const NOMBRES = ["z", "x0", "x1"];

  // Lado al cuadrado del triángulo de comparación, desde z̄ hasta el punto de comparación de x_t.
  const comparacion2 = (a, b, c, t) => (1 - t) * a * a + t * b * b - t * (1 - t) * c * c;

  function armar(raiz) {
    const R0 = 0.7;
    const inicio = () => [90, 210, 330].map((g) => [R0 * Math.cos((g * Math.PI) / 180), R0 * Math.sin((g * Math.PI) / 180)]);
    const estado = { esp: ESFERA, pos: inicio(), t: 0.5, arrastrando: -1 };

    raiz.classList.add("sim", "completo");
    raiz.innerHTML = "";
    const grillaDiv = document.createElement("div");
    grillaDiv.className = "sim-grilla";
    raiz.appendChild(grillaDiv);
    const W = 300, H = 312, CX = W / 2, CY = 170, RAD = 124;
    const svgE = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "El triángulo geodésico, con vértices que se arrastran" }, grillaDiv);
    svgE.style.touchAction = "none";
    svgE.style.userSelect = "none";
    const GW = 560, GH = 270;
    const svgG = el("svg", { viewBox: `0 0 ${GW} ${GH}`, role: "img", "aria-label": "El triángulo de comparación en el plano y la distancia de z a x_t contra la de comparación" }, grillaDiv);
    svgG.style.userSelect = "none";

    const pie = document.createElement("div");
    raiz.appendChild(pie);
    const lectura = document.createElement("div");
    lectura.className = "lectura";
    pie.appendChild(lectura);
    const controles = document.createElement("div");
    controles.className = "controles";
    pie.appendChild(controles);
    const boton = (texto, f) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = texto;
      b.addEventListener("click", f);
      controles.appendChild(b);
      return b;
    };
    const botones = ESPACIOS.map((E) => boton(`${E.nombre} · κ = ${E.kappa}`, () => { estado.esp = E; acotar(); dibujar(); }));
    boton("Volver al triángulo inicial", () => { estado.pos = inicio(); dibujar(); });
    const lt = document.createElement("label");
    lt.textContent = "t ";
    const inT = document.createElement("input");
    Object.assign(inT, { type: "range", min: 0, max: 1, step: 0.01, value: estado.t });
    const spanT = document.createElement("span");
    inT.addEventListener("input", () => { estado.t = Number(inT.value); dibujar(); });
    lt.append(inT, spanT);
    controles.appendChild(lt);

    // posiciones: en los discos, radio ≤ RMAX; en el plano, el cuadrado
    const acotar1 = (p) => {
      if (estado.esp === PLANO) return [Math.max(-RMAX, Math.min(RMAX, p[0])), Math.max(-RMAX, Math.min(RMAX, p[1]))];
      const r = Math.hypot(p[0], p[1]);
      return r <= RMAX ? p : [(RMAX * p[0]) / r, (RMAX * p[1]) / r];
    };
    const acotar = () => { estado.pos = estado.pos.map(acotar1); };
    const aPant = ([x, y]) => [CX + x * RAD, CY - y * RAD];
    const dePant = (sx, sy) => [(sx - CX) / RAD, (CY - sy) / RAD];

    // arrastre: la captura va al svg, que no se redibuja
    const local = (e) => {
      const p = svgE.createSVGPoint();
      p.x = e.clientX;
      p.y = e.clientY;
      return p.matrixTransform(svgE.getScreenCTM().inverse());
    };
    svgE.addEventListener("pointerdown", (e) => {
      const q = local(e);
      let mejor = -1, dmin = 20;
      estado.pos.forEach((p, i) => {
        const [sx, sy] = aPant(p);
        const dd = Math.hypot(sx - q.x, sy - q.y);
        if (dd < dmin) { dmin = dd; mejor = i; }
      });
      if (mejor < 0) return;
      estado.arrastrando = mejor;
      svgE.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    svgE.addEventListener("pointermove", (e) => {
      if (estado.arrastrando < 0) return;
      const q = local(e);
      estado.pos[estado.arrastrando] = acotar1(dePant(q.x, q.y));
      dibujar();
    });
    const soltar = () => { estado.arrastrando = -1; };
    svgE.addEventListener("pointerup", soltar);
    svgE.addEventListener("pointercancel", soltar);

    const uid = "tr" + Math.random().toString(36).slice(2, 7);
    const f2 = (x) => x.toFixed(2);

    function dibujar() {
      const acento = color("--acento"), ocre = color("--ocre"), gris = color("--gris"), linea = color("--linea"), tinta = color("--tinta"), papel = color("--papel"), cielo = color("--cielo");
      const E = estado.esp, t = estado.t;
      const txt = (attrs, s, padre, estilo) => {
        const tx = el("text", attrs, padre);
        if (estilo) tx.setAttribute("style", estilo);
        tx.textContent = s;
        return tx;
      };
      const rotulo = "font-size:9px;letter-spacing:.12em;fill:" + gris;
      botones.forEach((b, i) => {
        const activo = ESPACIOS[i] === E;
        b.style.borderColor = activo ? acento : "";
        b.style.color = activo ? acento : "";
      });
      spanT.textContent = " " + f2(t);

      // la geometría
      const [Z, X0, X1] = estado.pos.map((p) => E.al(p));
      const a = E.d(Z, X0), b = E.d(Z, X1), c = E.d(X0, X1);
      const Xt = E.geo(X0, X1, t);
      const dz = E.d(Z, Xt);
      const dbar = Math.sqrt(Math.max(0, comparacion2(a, b, c, t)));
      const curva = (s) => E.d(Z, E.geo(X0, X1, s)) ** 2;

      // ── el espacio ──
      svgE.replaceChildren();
      const defs = el("defs", {}, svgE);
      const rg = el("radialGradient", { id: uid + "d", cx: "42%", cy: "38%", r: "62%" }, defs);
      el("stop", { offset: "0", "stop-color": cielo, "stop-opacity": 0.9 }, rg);
      el("stop", { offset: "1", "stop-color": cielo, "stop-opacity": 0.12 }, rg);
      if (E === PLANO) {
        el("rect", { x: CX - RAD, y: CY - RAD, width: 2 * RAD, height: 2 * RAD, fill: cielo, opacity: 0.35 }, svgE);
        for (let k = -4; k <= 4; k++) {
          const s = (k / 4) * RAD;
          el("line", { x1: CX + s, y1: CY - RAD, x2: CX + s, y2: CY + RAD, stroke: linea, "stroke-width": 0.8 }, svgE);
          el("line", { x1: CX - RAD, y1: CY + s, x2: CX + RAD, y2: CY + s, stroke: linea, "stroke-width": 0.8 }, svgE);
        }
      } else {
        el("circle", { cx: CX, cy: CY, r: RAD, fill: `url(#${uid}d)` }, svgE);
        // grilla: en la esfera, paralelos y meridianos vistos desde el polo; en el disco, círculos
        // hiperbólicos alrededor del centro (radio euclídeo tanh(ρ/2)) y diámetros, que son geodésicas
        const radios = E === ESFERA ? [30, 60].map((g) => Math.sin((g * Math.PI) / 180)) : [1, 2, 3].map((r) => Math.tanh(r / 2));
        radios.forEach((r) => el("circle", { cx: CX, cy: CY, r: r * RAD, fill: "none", stroke: linea, "stroke-width": 0.8 }, svgE));
        for (let k = 0; k < 6; k++) {
          const g = (k * Math.PI) / 6;
          el("line", { x1: CX - RAD * Math.cos(g), y1: CY - RAD * Math.sin(g), x2: CX + RAD * Math.cos(g), y2: CY + RAD * Math.sin(g), stroke: linea, "stroke-width": 0.8 }, svgE);
        }
        el("circle", { cx: CX, cy: CY, r: RAD, fill: "none", stroke: tinta, "stroke-width": 1.2 }, svgE);
      }
      const camino = (U, V, hasta) => {
        let s = "";
        for (let k = 0; k <= K; k++) {
          const [x, y] = aPant(E.pant(E.geo(U, V, (k / K) * hasta)));
          s += `${k ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
        }
        return s;
      };
      // relleno del triángulo: los tres lados en orden
      el("path", { d: camino(Z, X0, 1) + camino(X0, X1, 1).replace("M", "L") + camino(X1, Z, 1).replace("M", "L") + "Z", fill: acento, opacity: 0.08, stroke: "none" }, svgE);
      [[Z, X0], [X0, X1], [X1, Z]].forEach(([U, V]) => el("path", { d: camino(U, V, 1), fill: "none", stroke: tinta, "stroke-width": 1.6, "stroke-linejoin": "round" }, svgE));
      el("path", { d: camino(Z, Xt, 1), fill: "none", stroke: acento, "stroke-width": 2.4 }, svgE);
      const [xtx, xty] = aPant(E.pant(Xt));
      el("circle", { cx: xtx, cy: xty, r: 4.2, fill: acento, stroke: papel, "stroke-width": 1.4 }, svgE);
      // rótulos fuera del triángulo: del baricentro de pantalla hacia afuera
      const sp = estado.pos.map(aPant);
      const gx = (sp[0][0] + sp[1][0] + sp[2][0]) / 3, gy = (sp[0][1] + sp[1][1] + sp[2][1]) / 3;
      const afuera = ([x, y], r) => {
        const dx = x - gx, dy = y - gy, n = Math.hypot(dx, dy) || 1;
        return [x + (r * dx) / n, y + (r * dy) / n];
      };
      sp.forEach(([x, y], i) => {
        el("circle", { cx: x, cy: y, r: 6.5, fill: papel, stroke: tinta, "stroke-width": 1.6, style: "cursor:grab" }, svgE);
        const [lx, ly] = afuera([x, y], 17);
        txt({ x: lx, y: ly + 4, "text-anchor": "middle" }, NOMBRES[i], svgE, `font-size:12px;fill:${tinta}`);
      });
      {
        const [lx, ly] = afuera([xtx, xty], 15);
        txt({ x: lx, y: ly + 4, "text-anchor": "middle" }, "x_t", svgE, `font-size:11px;fill:${acento}`);
      }
      txt({ x: 4, y: 22 }, "κ = " + E.kappa, svgE, `font-family:var(--display);font-size:22px;fill:${tinta}`);
      txt({ x: 4, y: 36 }, E === ESFERA ? "ESFERA, DESDE EL POLO" : E === PLANO ? "PLANO" : "DISCO DE POINCARÉ", svgE, rotulo);
      txt({ x: W - 4, y: 22, "text-anchor": "end" }, "ARRASTRÁ LOS VÉRTICES", svgE, rotulo);

      // ── el triángulo de comparación y la curva ──
      svgG.replaceChildren();
      const defsG = el("defs", {}, svgG);
      const lg = el("linearGradient", { id: uid + "a", x1: 0, y1: 0, x2: 0, y2: 1 }, defsG);
      el("stop", { offset: "0", "stop-color": acento, "stop-opacity": 0.22 }, lg);
      el("stop", { offset: "1", "stop-color": acento, "stop-opacity": 0.02 }, lg);
      // leyenda
      let lx = 8;
      const item = (marca, texto) => {
        marca(lx);
        txt({ x: lx + 24, y: 12 }, texto, svgG);
        lx += 34 + 6.1 * texto.length;
      };
      item((x) => el("line", { x1: x, y1: 8.5, x2: x + 18, y2: 8.5, stroke: acento, "stroke-width": 2.4 }, svgG), "en el espacio");
      item((x) => el("line", { x1: x, y1: 8.5, x2: x + 18, y2: 8.5, stroke: ocre, "stroke-width": 2, "stroke-dasharray": "5 3" }, svgG), "en el triángulo de comparación");

      // el triángulo de comparación: x̄0 → x̄1 con la dirección que tiene x0 → x1 en pantalla, y z̄ del
      // mismo lado que z, para que se lea como el de arriba
      const bx = 8, by = 44, bw = 196, bh = 206;
      txt({ x: bx, y: by - 8 }, "COMPARACIÓN EN EL PLANO", svgG, rotulo);
      const ux = c > 1e-9 ? (a * a - b * b + c * c) / (2 * c) : 0;
      const uy = Math.sqrt(Math.max(0, a * a - ux * ux));
      const ori = Math.sign((sp[1][0] - sp[0][0]) * (sp[2][1] - sp[0][1]) - (sp[1][1] - sp[0][1]) * (sp[2][0] - sp[0][0])) || 1;
      const th = Math.atan2(sp[2][1] - sp[1][1], sp[2][0] - sp[1][0]);
      // en coordenadas de pantalla: x̄0 = 0, x̄1 = (c, 0), z̄ = (ux, ±uy), girados por th
      const gir = ([x, y]) => [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)];
      const loc = [gir([ux, ori * uy]), [0, 0], gir([c, 0])];
      const xs = loc.map((p) => p[0]), ys = loc.map((p) => p[1]);
      const ancho = Math.max(...xs) - Math.min(...xs), alto = Math.max(...ys) - Math.min(...ys);
      const esc = Math.min((bw - 40) / (ancho || 1), (bh - 40) / (alto || 1));
      const ox = bx + bw / 2 - (esc * (Math.max(...xs) + Math.min(...xs))) / 2;
      const oy = by + bh / 2 - (esc * (Math.max(...ys) + Math.min(...ys))) / 2;
      const C = ([x, y]) => [ox + esc * x, oy + esc * y];
      const [Zc, X0c, X1c] = loc.map(C);
      const Xtc = [(1 - t) * X0c[0] + t * X1c[0], (1 - t) * X0c[1] + t * X1c[1]];
      el("polygon", { points: [Zc, X0c, X1c].map((p) => p.join(",")).join(" "), fill: cielo, opacity: 0.5, stroke: tinta, "stroke-width": 1.4, "stroke-linejoin": "round" }, svgG);
      el("line", { x1: Zc[0], y1: Zc[1], x2: Xtc[0], y2: Xtc[1], stroke: ocre, "stroke-width": 2, "stroke-dasharray": "6 4" }, svgG);
      el("circle", { cx: Xtc[0], cy: Xtc[1], r: 4, fill: papel, stroke: ocre, "stroke-width": 1.6 }, svgG);
      const gcx = (Zc[0] + X0c[0] + X1c[0]) / 3, gcy = (Zc[1] + X0c[1] + X1c[1]) / 3;
      const fuera = ([x, y], r) => {
        const dx = x - gcx, dy = y - gcy, n = Math.hypot(dx, dy) || 1;
        return [x + (r * dx) / n, y + (r * dy) / n];
      };
      [Zc, X0c, X1c].forEach((p, i) => {
        el("circle", { cx: p[0], cy: p[1], r: 2.6, fill: tinta }, svgG);
        const [qx, qy] = fuera(p, 13);
        txt({ x: qx, y: qy + 4, "text-anchor": "middle" }, NOMBRES[i], svgG, `font-size:11px;fill:${tinta}`);
      });
      // largos de los lados, en el medio de cada uno
      [[Zc, X0c, a], [X0c, X1c, c], [X1c, Zc, b]].forEach(([P, Q, L]) => {
        const [qx, qy] = fuera([(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2], 12);
        txt({ x: qx, y: qy + 3.5, "text-anchor": "middle" }, f2(L), svgG);
      });

      // la curva t ↦ d(z, x_t)² contra la parábola del plano
      const x0g = 252, x1g = GW - 10, a1 = 44, b1 = 226;
      txt({ x: x0g, y: a1 - 8 }, "d(z, x_t)², DE x0 A x1", svgG, rotulo);
      const ts = Array.from({ length: K + 1 }, (_, k) => k / K);
      const real = ts.map(curva), comp = ts.map((s) => comparacion2(a, b, c, s));
      const todos = real.concat(comp);
      let lo = Math.min(...todos), hi = Math.max(...todos);
      const m = 0.08 * (hi - lo || 1);
      lo = Math.max(0, lo - m);
      hi += m;
      const X = (s) => x0g + s * (x1g - x0g);
      const Y = (v) => b1 - ((v - lo) / (hi - lo || 1)) * (b1 - a1);
      [0.25, 0.5, 0.75].forEach((f) => el("line", { x1: x0g, y1: a1 + f * (b1 - a1), x2: x1g, y2: a1 + f * (b1 - a1), stroke: linea, "stroke-width": 0.8 }, svgG));
      el("line", { x1: x0g, y1: b1, x2: x1g, y2: b1, stroke: tinta, "stroke-width": 1 }, svgG);
      [0, 0.5, 1].forEach((s, j) => {
        el("line", { x1: X(s), y1: b1, x2: X(s), y2: b1 + 4, stroke: tinta }, svgG);
        txt({ x: X(s), y: b1 + 15, "text-anchor": j === 0 ? "start" : j === 2 ? "end" : "middle" }, ["t = 0", "1/2", "1"][j], svgG);
      });
      [lo, hi].forEach((v, j) => txt({ x: x0g - 4, y: Y(v) + (j ? 8 : 0), "text-anchor": "end" }, v.toFixed(1), svgG));
      const linea1 = (vals) => ts.map((s, k) => `${k ? "L" : "M"}${X(s).toFixed(1)},${Y(vals[k]).toFixed(1)}`).join("");
      el("path", { d: linea1(real) + `L${X(1).toFixed(1)},${b1}L${X(0).toFixed(1)},${b1}Z`, fill: `url(#${uid}a)`, stroke: "none" }, svgG);
      // el hueco entre las dos curvas: acento si el espacio queda por debajo, ocre si queda por arriba
      const hueco = linea1(real) + ts.slice().reverse().map((s, k) => `L${X(s).toFixed(1)},${Y(comp[K - k]).toFixed(1)}`).join("") + "Z";
      const arriba = real.reduce((sum, v, k) => sum + (v - comp[k]), 0) > 0;
      el("path", { d: hueco, fill: arriba ? ocre : acento, opacity: 0.3, stroke: "none" }, svgG);
      el("path", { d: linea1(comp), fill: "none", stroke: ocre, "stroke-width": 2, "stroke-dasharray": "6 4" }, svgG);
      el("path", { d: linea1(real), fill: "none", stroke: acento, "stroke-width": 2.4, "stroke-linejoin": "round" }, svgG);
      el("line", { x1: X(t), y1: a1, x2: X(t), y2: b1, stroke: tinta, "stroke-width": 1, "stroke-dasharray": "2 3" }, svgG);
      el("circle", { cx: X(t), cy: Y(dbar * dbar), r: 4, fill: papel, stroke: ocre, "stroke-width": 1.6 }, svgG);
      el("circle", { cx: X(t), cy: Y(dz * dz), r: 4.2, fill: acento, stroke: papel, "stroke-width": 1.4 }, svgG);

      // ── lectura ──
      const dif = dz * dz - dbar * dbar;
      let texto = `Lados: d(z, x0) = ${f2(a)}, d(x0, x1) = ${f2(c)}, d(x1, z) = ${f2(b)}. Con t = ${f2(t)}, d(z, x_t) = ${dz.toFixed(3)}, y en el triángulo de comparación, ${dbar.toFixed(3)}.`;
      if (E === PLANO) texto += " Son iguales: en el plano, el triángulo es su propio triángulo de comparación.";
      else if (Math.abs(dif) < 5e-4 * (1 + dbar * dbar)) texto += t === 0 || t === 1 ? " En las puntas del lado coinciden siempre." : " Prácticamente iguales: el triángulo está casi degenerado.";
      else if (dif > 0) texto += " En la esfera queda más lejos: la desigualdad CAT(0) falla.";
      else texto += " En el hiperbólico queda más cerca: se cumple la desigualdad CAT(0).";
      lectura.textContent = texto;
    }

    dibujar();
    // redibujar si cambia el modo claro/oscuro
    new MutationObserver(dibujar).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  const iniciar = () => document.querySelectorAll(".sim-triangulos").forEach(armar);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
