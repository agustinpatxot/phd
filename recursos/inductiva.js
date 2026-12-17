// Media inductiva contra media de Fréchet, en el círculo.
//
// Misma P que frechet.js: mezcla, con pesos 1/2 y 1/2, de dos uniformes sobre arcos de semiancho s,
// centrados en 0 y en π − δ. Sobre la misma muestra corren dos medias:
//   · la de Fréchet, el mínimo de F_n(x) = (1/n) Σ d(x, Y_i)², en una grilla;
//   · la inductiva de Sturm (2003, Def. 4.6): S_1 = Y_1 y S_n el punto a fracción 1/n de la
//     geodésica de S_{n−1} a Y_n. En el círculo, S_n = S_{n−1} + Δ/n, con Δ el arco con signo más
//     corto de S_{n−1} a Y_n. Si Y_n es antípoda de S_{n−1} hay dos geodésicas: se elige una al azar.
// «Reordenar» corre las dos sobre la misma muestra en otro orden (Sturm 2003, Obs. 4.8 (i)).
//
// Uso: <div class="sim-inductiva"></div> y este script.
(function () {
  const TAU = 2 * Math.PI;
  const envolver = (x) => ((((x + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const dist = (x, y) => Math.abs(envolver(x - y));
  const color = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, padre) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(e);
    return e;
  };
  const NMAX = 5000;

  function grilla(m) {
    return Array.from({ length: m }, (_, i) => -Math.PI + (i * TAU) / m);
  }
  function muestra(s, delta) {
    const centro = Math.random() < 0.5 ? 0 : Math.PI - delta;
    return centro + (2 * Math.random() - 1) * s;
  }
  // Arco con signo más corto de a hasta b; en el antípoda, una de las dos geodésicas al azar.
  function arco(a, b) {
    const d = envolver(b - a);
    if (Math.abs(Math.abs(d) - Math.PI) < 1e-12) return Math.random() < 0.5 ? Math.PI : -Math.PI;
    return d;
  }
  function Fpoblacional(xs, s, delta) {
    const k = 120, nodos = [];
    for (let j = 0; j < k; j++) {
      const u = -s + ((j + 0.5) * 2 * s) / k;
      nodos.push(u, Math.PI - delta + u);
    }
    return xs.map((x) => nodos.reduce((a, y) => a + dist(x, y) ** 2, 0) / nodos.length);
  }
  // Mínimos locales de F en la grilla circular; marca cuáles son globales (con tolerancia).
  function pozos(F) {
    const m = F.length, lo = Math.min(...F), hi = Math.max(...F), out = [];
    for (let i = 0; i < m; i++) {
      const a = F[(i - 1 + m) % m], b = F[(i + 1) % m];
      if (F[i] <= a && F[i] < b) out.push({ i, global: F[i] <= lo + 1e-4 * Math.max(1, hi - lo) });
    }
    return out;
  }

  function armar(raiz) {
    const M = 360, xs = grilla(M);
    const estado = { s: 0.35, delta: 0, Y: [], Fn: new Float64Array(M), trF: [], trI: [], S: 0, corriendo: false, reps: null, nota: "" };
    estado.Fpob = Fpoblacional(xs, estado.s, estado.delta);

    raiz.classList.add("sim", "completo");
    raiz.innerHTML = "";
    const grillaDiv = document.createElement("div");
    grillaDiv.className = "sim-grilla";
    raiz.appendChild(grillaDiv);
    const W = 300, R = 112, C = W / 2;
    const svgC = el("svg", { viewBox: `0 0 ${W} ${W}`, role: "img", "aria-label": "La muestra sobre el círculo, la media de Fréchet y la media inductiva" }, grillaDiv);
    const GW = 560, GH = 300;
    const svgG = el("svg", { viewBox: `0 0 ${GW} ${GH}`, role: "img", "aria-label": "Los recorridos de las dos medias a medida que crece n" }, grillaDiv);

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
      v.textContent = " " + Number(valor).toFixed(2);
      i.addEventListener("input", () => { v.textContent = " " + Number(i.value).toFixed(2); f(Number(i.value)); });
      l.append(i, v);
      controles.appendChild(l);
    };

    // Suma un punto ya sorteado y actualiza las dos medias.
    function sumar(y) {
      estado.Y.push(y);
      const n = estado.Y.length;
      for (let i = 0; i < M; i++) estado.Fn[i] += dist(xs[i], y) ** 2;
      let im = 0;
      for (let i = 1; i < M; i++) if (estado.Fn[i] < estado.Fn[im]) im = i;
      estado.trF.push(xs[im]);
      estado.S = n === 1 ? y : envolver(estado.S + arco(estado.S, y) / n);
      estado.trI.push(estado.S);
    }
    function vaciar() {
      estado.Y = [];
      estado.Fn = new Float64Array(M);
      estado.trF = [];
      estado.trI = [];
    }
    function reiniciar() {
      vaciar();
      estado.reps = null;
      estado.nota = "";
      dibujar();
    }
    function agregar(k) {
      for (let j = 0; j < k && estado.Y.length < NMAX; j++) sumar(muestra(estado.s, estado.delta));
      estado.nota = "";
      dibujar();
    }
    function cambiarP() {
      estado.Fpob = Fpoblacional(xs, estado.s, estado.delta);
      reiniciar();
    }
    // La misma muestra, en otro orden.
    function reordenar() {
      const Y = estado.Y.slice(), n = Y.length;
      if (n < 2) return;
      const antes = { f: estado.trF[n - 1], i: estado.trI[n - 1] };
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [Y[i], Y[j]] = [Y[j], Y[i]];
      }
      vaciar();
      Y.forEach(sumar);
      const lado = (t) => Math.sin(t) > 0;
      estado.nota = `Reordené la muestra: la de Fréchet terminó en el mismo punto; la inductiva, ${lado(antes.i) === lado(estado.trI[n - 1]) ? "del mismo lado" : "del otro lado"}.`;
      dibujar();
    }
    // Muchas muestras del tamaño actual: de qué lado termina cada media.
    function repetir() {
      const n = Math.max(estado.Y.length, 50), veces = 400, m = 180, g = grilla(m);
      let fA = 0, iA = 0, hechas = 0;
      const tanda = () => {
        for (let r = 0; r < 20 && hechas < veces; r++, hechas++) {
          const F = new Float64Array(m);
          let S = 0;
          for (let j = 0; j < n; j++) {
            const y = muestra(estado.s, estado.delta);
            for (let i = 0; i < m; i++) F[i] += dist(g[i], y) ** 2;
            S = j === 0 ? y : envolver(S + arco(S, y) / (j + 1));
          }
          let im = 0;
          for (let i = 1; i < m; i++) if (F[i] < F[im]) im = i;
          if (Math.sin(g[im]) > 0) fA++;
          if (Math.sin(S) > 0) iA++;
        }
        estado.reps = { fA, iA, hechas, n };
        dibujar();
        if (hechas < veces) setTimeout(tanda, 0);
      };
      tanda();
    }

    boton("+1 punto", () => agregar(1));
    boton("+10", () => agregar(10));
    boton("+100", () => agregar(100));
    const play = boton("Animar", () => { estado.corriendo = !estado.corriendo; play.textContent = estado.corriendo ? "Pausar" : "Animar"; });
    boton("Reiniciar", reiniciar);
    boton("Reordenar", reordenar);
    boton("Repetir 400 veces", repetir);
    deslizador("asimetría δ", 0, 0.6, 0.01, 0, (v) => { estado.delta = v; cambiarP(); });
    deslizador("ancho s", 0.05, 0.9, 0.01, 0.35, (v) => { estado.s = v; cambiarP(); });

    const uid = "si" + Math.random().toString(36).slice(2, 7);

    function dibujar() {
      const acento = color("--acento"), ocre = color("--ocre"), gris = color("--gris"), linea = color("--linea"), tinta = color("--tinta"), papel = color("--papel"), cielo = color("--cielo");
      const n = estado.Y.length;
      const pz = pozos(estado.Fpob);
      const txt = (attrs, s, padre, estilo) => {
        const t = el("text", attrs, padre);
        if (estilo) t.setAttribute("style", estilo);
        t.textContent = s;
        return t;
      };
      const rotulo = "font-size:9px;letter-spacing:.12em;fill:" + gris;

      // ── círculo ──
      svgC.replaceChildren();
      const defsC = el("defs", {}, svgC);
      const rg = el("radialGradient", { id: uid + "d", cx: "45%", cy: "40%", r: "65%" }, defsC);
      el("stop", { offset: "0", "stop-color": papel }, rg);
      el("stop", { offset: "1", "stop-color": cielo }, rg);
      const P = (th, r) => [C + r * Math.cos(th), C - r * Math.sin(th)];
      el("circle", { cx: C, cy: C, r: R, fill: `url(#${uid}d)`, stroke: tinta, "stroke-width": 1.4 }, svgC);
      [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((t) => {
        const [x1, y1] = P(t, R - 5), [x2, y2] = P(t, R);
        el("line", { x1, y1, x2, y2, stroke: tinta, "stroke-width": 1.2 }, svgC);
      });
      [0, Math.PI - estado.delta].forEach((c) => {
        const [x1, y1] = P(c - estado.s, R), [x2, y2] = P(c + estado.s, R);
        el("path", { d: `M${x1},${y1} A${R},${R} 0 0 0 ${x2},${y2}`, fill: "none", stroke: acento, "stroke-width": 8, "stroke-linecap": "round", opacity: 0.22 }, svgC);
      });
      const pilas = new Map(), ult = estado.Y.slice(-600), L = ult.length;
      ult.forEach((y, j) => {
        const k = Math.round(((y % TAU) + TAU) % TAU / 0.035);
        const h = (pilas.get(k) || 0) + 1;
        pilas.set(k, h);
        const [x, yy] = P(y, R + 7 + 3.4 * ((h - 1) % 9));
        const edad = (j + 1) / L;
        el("circle", { cx: x, cy: yy, r: 1.8, fill: acento, opacity: 0.3 + 0.6 * edad * edad }, svgC);
        if (j === L - 1) el("circle", { cx: x, cy: yy, r: 4.5, fill: "none", stroke: acento, "stroke-width": 1.2 }, svgC);
      });
      // pozos de F: baricentros (anillo tinta con halo) y mínimos locales que no lo son (punteado)
      pz.forEach(({ i, global }) => {
        const [x, y] = P(xs[i], R);
        if (global) {
          el("circle", { cx: x, cy: y, r: 14, fill: cielo, opacity: 0.9 }, svgC);
          el("circle", { cx: x, cy: y, r: 13, fill: "none", stroke: tinta, "stroke-width": 1.4 }, svgC);
        } else {
          el("circle", { cx: x, cy: y, r: 13, fill: "none", stroke: gris, "stroke-width": 1.2, "stroke-dasharray": "2 3" }, svgC);
        }
      });
      if (n) {
        const mF = estado.trF[n - 1], mI = estado.trI[n - 1];
        const [xf, yf] = P(mF, R), [xi, yi] = P(mI, R);
        el("line", { x1: C, y1: C, x2: xf, y2: yf, stroke: acento, "stroke-width": 1.6, opacity: 0.55 }, svgC);
        el("line", { x1: C, y1: C, x2: xi, y2: yi, stroke: ocre, "stroke-width": 1.6, opacity: 0.75 }, svgC);
        el("circle", { cx: C, cy: C, r: 2.2, fill: tinta }, svgC);
        el("circle", { cx: xi, cy: yi, r: 9, fill: "none", stroke: ocre, "stroke-width": 2.6 }, svgC);
        el("circle", { cx: xf, cy: yf, r: 5.5, fill: acento, stroke: papel, "stroke-width": 1.6 }, svgC);
      }
      // contador en la esquina, fuera del círculo y de la muestra (como en frechet.js)
      const cont = txt({ x: 4, y: 20 }, "", svgC, rotulo);
      el("tspan", { style: `font-family:var(--display);font-size:20px;letter-spacing:0;fill:${tinta}` }, cont).textContent = String(n);
      el("tspan", { dx: 5 }, cont).textContent = n === 1 ? "PUNTO" : "PUNTOS";

      // ── recorridos ──
      svgG.replaceChildren();
      const izq = 44, der = GW - 8;
      // leyenda
      let lx = izq;
      const item = (marca, texto) => {
        marca(lx);
        txt({ x: lx + 14, y: 12 }, texto, svgG);
        lx += 22 + 6.2 * texto.length;
      };
      item((x) => el("circle", { cx: x + 5, cy: 8.5, r: 4.5, fill: acento }, svgG), "Fréchet");
      item((x) => el("circle", { cx: x + 5, cy: 8.5, r: 4.5, fill: "none", stroke: ocre, "stroke-width": 2.2 }, svgG), "inductiva");
      item((x) => el("circle", { cx: x + 5, cy: 8.5, r: 4.5, fill: cielo, stroke: tinta, "stroke-width": 1.2 }, svgG), "baricentro");
      item((x) => el("circle", { cx: x + 5, cy: 8.5, r: 4.5, fill: "none", stroke: gris, "stroke-width": 1.2, "stroke-dasharray": "2 2" }, svgG), "mínimo local");

      // eje n en escala logarítmica
      const Nax = Math.max(100, n);
      const Xn = (k) => izq + (Math.log(k) / Math.log(Nax)) * (der - izq);
      const franjas = [
        { tr: estado.trF, col: acento, nombre: "MEDIA DE FRÉCHET", a: 46, b: 138, escalon: true },
        { tr: estado.trI, col: ocre, nombre: "MEDIA INDUCTIVA", a: 176, b: 268, escalon: false },
      ];
      franjas.forEach(({ tr, col, nombre, a, b, escalon }) => {
        const Y = (t) => b - ((t + Math.PI) / TAU) * (b - a);
        const medio = Y(0);
        txt({ x: izq, y: a - 8 }, nombre, svgG, rotulo);
        el("rect", { x: izq, y: Y(Math.PI), width: der - izq, height: medio - Y(Math.PI), fill: cielo, opacity: 0.55 }, svgG);
        el("line", { x1: izq, y1: medio, x2: der, y2: medio, stroke: linea }, svgG);
        el("line", { x1: izq, y1: b, x2: der, y2: b, stroke: linea }, svgG);
        pz.forEach(({ i, global }) => {
          el("line", { x1: izq, y1: Y(xs[i]), x2: der, y2: Y(xs[i]), stroke: global ? tinta : gris, "stroke-width": 1, "stroke-dasharray": global ? "5 4" : "2 3", opacity: global ? 0.7 : 0.9 }, svgG);
        });
        txt({ x: izq - 6, y: Y(Math.PI / 2) + 3, "text-anchor": "end" }, "arriba", svgG);
        txt({ x: izq - 6, y: Y(-Math.PI / 2) + 3, "text-anchor": "end" }, "abajo", svgG);
        if (n > 1) {
          let d = `M${Xn(1).toFixed(1)},${Y(tr[0]).toFixed(1)}`;
          for (let k = 2; k <= n; k++) {
            const x = Xn(k).toFixed(1), y = Y(tr[k - 1]).toFixed(1);
            // el recorrido de la inductiva es continuo salvo cuando da la vuelta por ±π
            const salto = Math.abs(tr[k - 1] - tr[k - 2]) > Math.PI;
            d += escalon ? `H${x}V${y}` : `${salto ? "M" : "L"}${x},${y}`;
          }
          if (escalon) el("path", { d: `M${Xn(1).toFixed(1)},${medio}L` + d.slice(1) + `V${medio}Z`, fill: col, opacity: 0.14 }, svgG);
          else {
            const pts = tr.map((t, k) => `${Xn(k + 1).toFixed(1)},${Y(t).toFixed(1)}`);
            el("path", { d: `M${Xn(1).toFixed(1)},${medio}L` + pts.join("L") + `L${Xn(n).toFixed(1)},${medio}Z`, fill: col, opacity: 0.16 }, svgG);
          }
          el("path", { d, fill: "none", stroke: col, "stroke-width": 1.8, "stroke-linejoin": "round" }, svgG);
          el("circle", { cx: Xn(n), cy: Y(tr[n - 1]), r: 3.5, fill: col }, svgG);
          const arriba = tr.filter((t) => Math.sin(t) > 0).length;
          const cambios = tr.reduce((s, t, k) => s + (k && Math.sin(t) > 0 !== Math.sin(tr[k - 1]) > 0 ? 1 : 0), 0);
          txt({ x: der, y: a - 8, "text-anchor": "end" }, `arriba ${Math.round((100 * arriba) / n)}% · cambió de lado ${cambios} ${cambios === 1 ? "vez" : "veces"}`, svgG, `fill:${tinta}`);
        }
      });
      el("line", { x1: izq, y1: 268, x2: der, y2: 268, stroke: tinta, "stroke-width": 1 }, svgG);
      for (let p = 1; p <= Nax; p *= 10) {
        el("line", { x1: Xn(p), y1: 268, x2: Xn(p), y2: 272, stroke: tinta }, svgG);
        txt({ x: Xn(p), y: 284, "text-anchor": "middle" }, String(p), svgG);
      }
      txt({ x: der, y: 296, "text-anchor": "end" }, "n, EN ESCALA LOGARÍTMICA", svgG, rotulo);

      const glob = pz.filter((p) => p.global).length, locales = pz.length - glob;
      let texto = glob > 1 ? `F tiene ${glob} mínimos globales: el baricentro no es único.` : "F tiene un solo mínimo global: el baricentro es único.";
      if (glob === 1 && locales) texto += ` Tiene además ${locales === 1 ? "un mínimo local" : locales + " mínimos locales"} que no es baricentro.`;
      if (n >= NMAX) texto += ` Llegó al tope de ${NMAX} puntos.`;
      if (estado.nota) texto += " " + estado.nota;
      if (estado.reps) {
        const { fA, iA, hechas, n: nr } = estado.reps;
        texto += ` En ${hechas} muestras de tamaño ${nr}, terminan arriba: Fréchet ${Math.round((100 * fA) / hechas)}%, inductiva ${Math.round((100 * iA) / hechas)}%.`;
      }
      lectura.textContent = texto;
    }

    // animación: en escala logarítmica conviene ir más rápido a medida que crece n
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
    new MutationObserver(dibujar).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  const iniciar = () => document.querySelectorAll(".sim-inductiva").forEach(armar);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
