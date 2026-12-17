// Baricentro en un árbol: el trípode.
//
// T son tres segmentos de largo 1 (las ramas A, B, C) pegados en el centro o. Un punto es (i, s),
// con i la rama y s = d(o, ·). La distancia se mide por el árbol: |s − t| en la misma rama, s + t
// en ramas distintas (Sturm 2003, Ej. 3.2, p. 9).
// P: masa p_i en la rama i (tres deslizadores, normalizados), uniforme sobre el tramo [0, ℓ_i] de
// la rama, con ℓ_A = a (deslizador «alcance de A») y ℓ_B = ℓ_C = 1.
// Sobre la rama i, a distancia t de o,
//   F(t) = t² + 2t (Σ_{j≠i} r_j − r_i) + E|Y|²,   r_i = ∫_{rama i} d(o, y) dP(y),
// así que F es una parábola en cada rama y el baricentro es (i, b_i) si b_i = r_i − Σ_{j≠i} r_j > 0
// para algún i, y o si no (Sturm 2003, Prop. 5.7, p. 22). La regla va por el primer momento r_i,
// no por la masa p_i. La media de la muestra es la misma fórmula con los momentos empíricos.
//
// Uso: <div class="sim-arbol"></div> y este script.
(function () {
  const color = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, padre) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(e);
    return e;
  };
  const NOMBRES = ["A", "B", "C"];
  // A arriba, B abajo a la izquierda, C abajo a la derecha.
  const ANG = [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3];
  const NMAX = 5000;
  const TOL = 1e-9;

  // Baricentro a partir de los momentos por rama (Sturm 2003, Prop. 5.7).
  function baricentro(r) {
    const tot = r[0] + r[1] + r[2];
    for (let i = 0; i < 3; i++) {
      const b = 2 * r[i] - tot;
      if (b > TOL) return { rama: i, t: b };
    }
    return { rama: -1, t: 0 };
  }
  // F sobre la rama i, a distancia t de o; m2 = E|Y|².
  const Frama = (t, i, r, m2) => t * t + 2 * t * (r[0] + r[1] + r[2] - 2 * r[i]) + m2;
  // Distancia por el árbol; el centro es { rama: -1, t: 0 }.
  const distancia = (u, v) => (u.rama === v.rama ? Math.abs(u.t - v.t) : u.t + v.t);

  function armar(raiz) {
    const estado = { w: [0.5, 0.25, 0.25], a: 1, Y: [], cuenta: [0, 0, 0], s1: [0, 0, 0], s2: 0, corriendo: false };

    // Lo poblacional: masas, alcances, momentos.
    function poblacion() {
      const sw = estado.w[0] + estado.w[1] + estado.w[2];
      const p = sw > 0 ? estado.w.map((v) => v / sw) : [1 / 3, 1 / 3, 1 / 3];
      const l = [estado.a, 1, 1];
      const r = p.map((pi, i) => (pi * l[i]) / 2);
      const m2 = p.reduce((s, pi, i) => s + (pi * l[i] * l[i]) / 3, 0);
      return { p, l, r, m2, bar: baricentro(r) };
    }
    let pob = poblacion();

    raiz.classList.add("sim", "completo");
    raiz.innerHTML = "";
    const grillaDiv = document.createElement("div");
    grillaDiv.className = "sim-grilla";
    raiz.appendChild(grillaDiv);
    const W = 300, H = 250, R = 118, CX = W / 2, CY = 154;
    const svgT = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "El trípode con la muestra, el baricentro y la media de la muestra" }, grillaDiv);
    const GW = 560, GH = 290;
    const svgG = el("svg", { viewBox: `0 0 ${GW} ${GH}`, role: "img", "aria-label": "F sobre cada rama, y la masa y el primer momento de cada rama" }, grillaDiv);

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
    const deslizador = (rotulo, min, max, paso, valor, f) => {
      const l = document.createElement("label");
      l.textContent = rotulo + " ";
      const i = document.createElement("input");
      Object.assign(i, { type: "range", min, max, step: paso, value: valor });
      const v = document.createElement("span");
      i.addEventListener("input", () => f(Number(i.value)));
      l.append(i, v);
      controles.appendChild(l);
      return v;
    };

    function reiniciar() {
      estado.Y = [];
      estado.cuenta = [0, 0, 0];
      estado.s1 = [0, 0, 0];
      estado.s2 = 0;
      dibujar();
    }
    function sortear() {
      const u = Math.random();
      const i = u < pob.p[0] ? 0 : u < pob.p[0] + pob.p[1] ? 1 : 2;
      return { rama: i, t: pob.l[i] * Math.random() };
    }
    function agregar(k) {
      for (let j = 0; j < k && estado.Y.length < NMAX; j++) {
        const y = sortear();
        estado.Y.push(y);
        estado.cuenta[y.rama]++;
        estado.s1[y.rama] += y.t;
        estado.s2 += y.t * y.t;
      }
      dibujar();
    }
    function cambiarP() {
      pob = poblacion();
      reiniciar();
    }

    boton("+1 punto", () => agregar(1));
    boton("+10", () => agregar(10));
    boton("+100", () => agregar(100));
    const play = boton("Animar", () => { estado.corriendo = !estado.corriendo; play.textContent = estado.corriendo ? "Pausar" : "Animar"; });
    boton("Reiniciar", reiniciar);
    const spans = NOMBRES.map((nom, i) => deslizador("masa " + nom, 0, 1, 0.01, estado.w[i], (v) => { estado.w[i] = v; cambiarP(); }));
    const spanA = deslizador("alcance de A", 0.1, 1, 0.01, estado.a, (v) => { estado.a = v; cambiarP(); });

    const uid = "ar" + Math.random().toString(36).slice(2, 7);
    const pct = (x) => Math.round(100 * x) + "%";
    const lugar = (b) => (b.rama < 0 ? "en el centro" : `sobre la rama ${NOMBRES[b.rama]}, a ${b.t.toFixed(2)} del centro`);

    function dibujar() {
      const acento = color("--acento"), ocre = color("--ocre"), gris = color("--gris"), linea = color("--linea"), tinta = color("--tinta"), papel = color("--papel"), cielo = color("--cielo");
      const n = estado.Y.length;
      const txt = (attrs, s, padre, estilo) => {
        const t = el("text", attrs, padre);
        if (estilo) t.setAttribute("style", estilo);
        t.textContent = s;
        return t;
      };
      const rotulo = "font-size:9px;letter-spacing:.12em;fill:" + gris;
      spans.forEach((sp, i) => { sp.textContent = " " + pct(pob.p[i]); });
      spanA.textContent = " " + estado.a.toFixed(2);

      // momentos y baricentro de la muestra
      const rn = n ? estado.s1.map((s) => s / n) : null;
      const m2n = n ? estado.s2 / n : 0;
      const media = n ? baricentro(rn) : null;

      // ── el árbol ──
      svgT.replaceChildren();
      const defs = el("defs", {}, svgT);
      const rg = el("radialGradient", { id: uid + "d", cx: "50%", cy: "50%", r: "50%" }, defs);
      el("stop", { offset: "0", "stop-color": cielo, "stop-opacity": 1 }, rg);
      el("stop", { offset: "1", "stop-color": cielo, "stop-opacity": 0 }, rg);
      el("circle", { cx: CX, cy: CY, r: R + 18, fill: `url(#${uid}d)` }, svgT);
      const Pt = (i, s) => [CX + s * R * Math.cos(ANG[i]), CY - s * R * Math.sin(ANG[i])];
      const dens = pob.p.map((pi, i) => pi / pob.l[i]), dmax = Math.max(...dens);
      for (let i = 0; i < 3; i++) {
        const [x1, y1] = Pt(i, 1);
        if (pob.p[i] > 0) {
          const [x2, y2] = Pt(i, pob.l[i]);
          el("line", { x1: CX, y1: CY, x2, y2, stroke: acento, "stroke-width": 10, "stroke-linecap": "round", opacity: 0.06 + 0.3 * (dens[i] / dmax) }, svgT);
        }
        el("line", { x1: CX, y1: CY, x2: x1, y2: y1, stroke: tinta, "stroke-width": 1.4 }, svgT);
        el("circle", { cx: x1, cy: y1, r: 2.2, fill: tinta }, svgT);
        const [xl, yl] = Pt(i, 1.17);
        txt({ x: xl, y: yl + 6, "text-anchor": "middle" }, NOMBRES[i], svgT, `font-family:var(--display);font-size:18px;fill:${tinta}`);
      }
      // la muestra, apilada al costado de cada rama
      const pilas = new Map(), ult = estado.Y.slice(-600), L = ult.length;
      ult.forEach((y, j) => {
        const k = y.rama + ":" + Math.round(y.t / 0.03);
        const h = (pilas.get(k) || 0) + 1;
        pilas.set(k, h);
        const [x, yy] = Pt(y.rama, y.t);
        const off = 7 + 3.4 * ((h - 1) % 7);
        const px = x + off * Math.sin(ANG[y.rama]), py = yy + off * Math.cos(ANG[y.rama]);
        const edad = (j + 1) / L;
        el("circle", { cx: px, cy: py, r: 1.8, fill: acento, opacity: 0.3 + 0.6 * edad * edad }, svgT);
        if (j === L - 1) el("circle", { cx: px, cy: py, r: 4.5, fill: "none", stroke: acento, "stroke-width": 1.2 }, svgT);
      });
      el("circle", { cx: CX, cy: CY, r: 2.6, fill: tinta }, svgT);
      // baricentro de P
      const bP = pob.bar.rama < 0 ? [CX, CY] : Pt(pob.bar.rama, pob.bar.t);
      el("circle", { cx: bP[0], cy: bP[1], r: 13, fill: cielo, opacity: 0.85 }, svgT);
      el("circle", { cx: bP[0], cy: bP[1], r: 12, fill: "none", stroke: tinta, "stroke-width": 1.4 }, svgT);
      // media de la muestra
      if (media) {
        const [xm, ym] = media.rama < 0 ? [CX, CY] : Pt(media.rama, media.t);
        el("circle", { cx: xm, cy: ym, r: 5.5, fill: acento, stroke: papel, "stroke-width": 1.6 }, svgT);
      }
      // contador en la esquina, igual en todas las simulaciones
      const cont = txt({ x: 4, y: 20 }, "", svgT, rotulo);
      el("tspan", { style: `font-family:var(--display);font-size:20px;letter-spacing:0;fill:${tinta}` }, cont).textContent = String(n);
      el("tspan", { dx: 5 }, cont).textContent = n === 1 ? "PUNTO" : "PUNTOS";

      // ── F sobre cada rama ──
      svgG.replaceChildren();
      const defsG = el("defs", {}, svgG);
      const lg = el("linearGradient", { id: uid + "a", x1: 0, y1: 0, x2: 0, y2: 1 }, defsG);
      el("stop", { offset: "0", "stop-color": acento, "stop-opacity": 0.26 }, lg);
      el("stop", { offset: "1", "stop-color": acento, "stop-opacity": 0.02 }, lg);
      const izq = 8, der = GW - 8, hueco = 22, ancho = (der - izq - 2 * hueco) / 3;
      const a1 = 52, b1 = 150;
      // leyenda
      let lx = izq;
      const item = (marca, texto) => {
        marca(lx);
        txt({ x: lx + 24, y: 12 }, texto, svgG);
        lx += 34 + 6.1 * texto.length;
      };
      item((x) => el("line", { x1: x, y1: 8.5, x2: x + 18, y2: 8.5, stroke: ocre, "stroke-width": 2, "stroke-dasharray": "5 3" }, svgG), "F, de P");
      item((x) => el("line", { x1: x, y1: 8.5, x2: x + 18, y2: 8.5, stroke: acento, "stroke-width": 2.4 }, svgG), "F_n, de la muestra");
      item((x) => el("circle", { cx: x + 9, cy: 8.5, r: 4.5, fill: cielo, stroke: tinta, "stroke-width": 1.2 }, svgG), "baricentro");
      item((x) => el("circle", { cx: x + 9, cy: 8.5, r: 4.5, fill: acento }, svgG), "media de la muestra");

      const K = 60, ts = Array.from({ length: K + 1 }, (_, k) => k / K);
      const valores = [];
      for (let i = 0; i < 3; i++) ts.forEach((t) => {
        valores.push(Frama(t, i, pob.r, pob.m2));
        if (n) valores.push(Frama(t, i, rn, m2n));
      });
      const lo = Math.min(...valores), hi = Math.max(...valores);
      const Y = (v) => b1 - ((v - lo) / (hi - lo || 1)) * (b1 - a1);
      for (let i = 0; i < 3; i++) {
        const x0 = izq + i * (ancho + hueco);
        const X = (t) => x0 + t * ancho;
        txt({ x: x0, y: a1 - 18 }, "RAMA " + NOMBRES[i], svgG, rotulo);
        const pend = 2 * (pob.r[0] + pob.r[1] + pob.r[2] - 2 * pob.r[i]);
        txt({ x: x0 + ancho, y: a1 - 18, "text-anchor": "end" }, `F′ en o: ${pend >= 0 ? "+" : "−"}${Math.abs(pend).toFixed(2)}`, svgG, `fill:${pend < -TOL ? acento : tinta}`);
        [0.25, 0.5, 0.75].forEach((f) => el("line", { x1: x0, y1: a1 + f * (b1 - a1), x2: x0 + ancho, y2: a1 + f * (b1 - a1), stroke: linea, "stroke-width": 0.8 }, svgG));
        el("line", { x1: x0, y1: b1, x2: x0 + ancho, y2: b1, stroke: tinta, "stroke-width": 1 }, svgG);
        [0, 0.5, 1].forEach((t, j) => {
          el("line", { x1: X(t), y1: b1, x2: X(t), y2: b1 + 4, stroke: tinta }, svgG);
          txt({ x: X(t), y: b1 + 15, "text-anchor": j === 0 ? "start" : j === 2 ? "end" : "middle" }, ["o", "1/2", "punta"][j], svgG);
        });
        const camino = (r, m2) => ts.map((t, k) => `${k ? "L" : "M"}${X(t).toFixed(1)},${Y(Frama(t, i, r, m2)).toFixed(1)}`).join("");
        if (n) {
          el("path", { d: camino(rn, m2n) + `L${X(1).toFixed(1)},${b1}L${X(0).toFixed(1)},${b1}Z`, fill: `url(#${uid}a)`, stroke: "none" }, svgG);
        }
        el("path", { d: camino(pob.r, pob.m2), fill: "none", stroke: ocre, "stroke-width": 2, "stroke-dasharray": "6 4" }, svgG);
        if (n) el("path", { d: camino(rn, m2n), fill: "none", stroke: acento, "stroke-width": 2.4, "stroke-linejoin": "round" }, svgG);
        // el baricentro, si está en esta rama o en o (que es de las tres)
        if (pob.bar.rama === i || pob.bar.rama < 0) {
          const x = X(pob.bar.t), y = Y(Frama(pob.bar.t, i, pob.r, pob.m2));
          el("circle", { cx: x, cy: y, r: 5.5, fill: cielo, stroke: tinta, "stroke-width": 1.4 }, svgG);
        }
        if (media && (media.rama === i || media.rama < 0)) {
          const x = X(media.t), y = Y(Frama(media.t, i, rn, m2n));
          el("line", { x1: x, y1: y, x2: x, y2: b1, stroke: acento, "stroke-width": 1, "stroke-dasharray": "2 3" }, svgG);
          el("circle", { cx: x, cy: y, r: 3.8, fill: acento, stroke: papel, "stroke-width": 1.4 }, svgG);
        }
      }

      // ── masa y primer momento por rama ──
      const barra = (y0, titulo, partes) => {
        txt({ x: izq, y: y0 - 7 }, titulo, svgG, rotulo);
        const tot = partes.reduce((s, v) => s + v, 0) || 1;
        let x = izq;
        partes.forEach((v, i) => {
          const w = ((der - izq) * v) / tot;
          el("rect", { x, y: y0, width: w, height: 16, fill: acento, opacity: [0.75, 0.45, 0.2][i] }, svgG);
          if (w > 44) txt({ x: x + 6, y: y0 + 11.5 }, `${NOMBRES[i]} ${pct(v / tot)}`, svgG, `fill:${i === 0 ? papel : tinta}`);
          x += w;
        });
        el("rect", { x: izq, y: y0, width: der - izq, height: 16, fill: "none", stroke: linea }, svgG);
      };
      barra(196, "MASA DE CADA RAMA", pob.p);
      barra(240, "PRIMER MOMENTO DE CADA RAMA, r_i", pob.r);
      const xm = (izq + der) / 2;
      el("line", { x1: xm, y1: 186, x2: xm, y2: 262, stroke: tinta, "stroke-width": 1.2, "stroke-dasharray": "4 3" }, svgG);
      txt({ x: xm, y: 276, "text-anchor": "middle" }, "la mitad", svgG, `fill:${tinta}`);

      // ── lectura ──
      const M = pob.r[0] + pob.r[1] + pob.r[2];
      const iMax = [0, 1, 2].reduce((m, i) => (pob.r[i] > pob.r[m] ? i : m), 0);
      const share = pob.r[iMax] / M;
      let texto;
      if (pob.bar.rama >= 0) texto = `La rama ${NOMBRES[iMax]} tiene el ${pct(share)} del primer momento: el baricentro sale por ella, a ${pob.bar.t.toFixed(2)} del centro.`;
      else if (Math.abs(2 * pob.r[iMax] - M) <= TOL) texto = `La rama ${NOMBRES[iMax]} tiene justo la mitad del primer momento: el baricentro es el centro, como en el ejemplo de Sturm.`;
      else texto = `Ninguna rama tiene más de la mitad del primer momento (la que más, ${NOMBRES[iMax]}, ${pct(share)}): el baricentro es el centro.`;
      const iMasa = [0, 1, 2].reduce((m, i) => (pob.p[i] > pob.p[m] ? i : m), 0);
      if (pob.p[iMasa] > 0.5 && pob.bar.rama !== iMasa) texto += ` Ojo: ${NOMBRES[iMasa]} tiene el ${pct(pob.p[iMasa])} de la masa y aun así no alcanza.`;
      if (media) texto += ` La media de la muestra está ${lugar(media)}, a ${distancia(media, pob.bar).toFixed(3)} del baricentro.`;
      if (n >= NMAX) texto += ` Llegó al tope de ${NMAX} puntos.`;
      lectura.textContent = texto;
    }

    let ultimo = 0;
    function paso(t) {
      if (estado.corriendo && t - ultimo > 60) {
        ultimo = t;
        if (estado.Y.length >= NMAX) { estado.corriendo = false; play.textContent = "Animar"; }
        else agregar(Math.max(1, Math.floor(estado.Y.length / 40)));
      }
      requestAnimationFrame(paso);
    }
    dibujar();
    requestAnimationFrame(paso);
    // redibujar si cambia el modo claro/oscuro
    new MutationObserver(dibujar).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  const iniciar = () => document.querySelectorAll(".sim-arbol").forEach(armar);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
