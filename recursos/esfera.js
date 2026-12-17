// Media de Fréchet en la esfera S².
//
// La distancia es la angular, d(x, y) = arccos⟨x, y⟩ (Burago–Burago–Ivanov, Ej. 1.2.25, p. 7).
// P es invariante por las rotaciones alrededor del eje de los polos: una fracción p de la masa en una
// franja alrededor del paralelo de colatitud α, y 1 − p en la franja alrededor de π − α. En cada
// franja, la colatitud es α + U(−s, s) y la longitud es uniforme. Como P es invariante, F solo depende
// de la colatitud, y el conjunto de baricentros es una unión de paralelos y polos
// (Bhattacharya–Patrangenaru 2003, Prop. 2.2 y Ej. 2.2, pp. 7–8).
//
// La media de la muestra: F_n se acumula en una grilla de Fibonacci sobre la esfera; desde los mejores
// puntos de la grilla (y desde la media anterior) se hacen pasos de Karcher,
// x ← exp_x((1/n) Σ log_x(Y_i)), y se queda el que da menor F_n.
//
// Uso: <div class="sim-esfera"></div> y este script.
(function () {
  const PI = Math.PI, TAU = 2 * PI, S = 0.12; // S: semiancho de cada franja
  const color = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, padre) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(e);
    return e;
  };

  // ── geometría de la esfera ──
  const punto = (th, ph) => [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
  const colat = (x) => Math.acos(Math.max(-1, Math.min(1, x[2])));
  const longi = (x) => Math.atan2(x[1], x[0]);
  const dist = (x, y) => Math.acos(Math.max(-1, Math.min(1, x[0] * y[0] + x[1] * y[1] + x[2] * y[2])));

  function fibonacci(m) {
    const g = [], oro = PI * (3 - Math.sqrt(5));
    for (let i = 0; i < m; i++) {
      const z = 1 - (2 * (i + 0.5)) / m, r = Math.sqrt(1 - z * z);
      g.push([r * Math.cos(oro * i), r * Math.sin(oro * i), z]);
    }
    return g;
  }

  // Un punto de P.
  function muestra(alfa, p) {
    const c = Math.random() < p ? alfa : PI - alfa;
    return punto(c + (2 * Math.random() - 1) * S, TAU * Math.random());
  }

  // F(θ) poblacional, por cuadratura en la franja y en la longitud.
  const TH = Array.from({ length: 181 }, (_, i) => (i * PI) / 180);
  function Fpoblacional(alfa, p) {
    const ku = 9, kf = 120, F = new Float64Array(TH.length);
    const cf = Array.from({ length: kf }, (_, j) => Math.cos((TAU * (j + 0.5)) / kf));
    [[alfa, p], [PI - alfa, 1 - p]].forEach(([c, w]) => {
      if (w === 0) return;
      for (let a = 0; a < ku; a++) {
        const b = c - S + ((a + 0.5) * 2 * S) / ku, cb = Math.cos(b), sb = Math.sin(b);
        TH.forEach((t, i) => {
          const ct = Math.cos(t), st = Math.sin(t);
          let suma = 0;
          for (let j = 0; j < kf; j++) suma += Math.acos(Math.max(-1, Math.min(1, ct * cb + st * sb * cf[j]))) ** 2;
          F[i] += (w * suma) / (kf * ku);
        });
      }
    });
    return F;
  }

  // Colatitudes donde F alcanza su mínimo global (mínimos locales a menos de tol del global).
  function minimos(F) {
    const m = Math.min(...F), out = [];
    for (let i = 0; i < F.length; i++) {
      const izq = i === 0 || F[i] <= F[i - 1], der = i === F.length - 1 || F[i] <= F[i + 1];
      if (izq && der && F[i] <= m + 1e-4 * Math.max(1, m)) out.push(TH[i]);
    }
    return out;
  }

  // F_n en x, y la media de Karcher desde x.
  const Fn = (x, ys) => ys.reduce((a, y) => a + dist(x, y) ** 2, 0) / ys.length;
  function karcher(x, ys, pasos) {
    for (let k = 0; k < pasos; k++) {
      const v = [0, 0, 0];
      for (const y of ys) {
        const d = dist(x, y);
        if (d < 1e-12 || d > PI - 1e-9) continue;
        const c = Math.cos(d), f = d / Math.sin(d);
        v[0] += f * (y[0] - c * x[0]); v[1] += f * (y[1] - c * x[1]); v[2] += f * (y[2] - c * x[2]);
      }
      v[0] /= ys.length; v[1] /= ys.length; v[2] /= ys.length;
      const nv = Math.hypot(v[0], v[1], v[2]);
      if (nv < 1e-7) break;
      const c = Math.cos(nv), s = Math.sin(nv) / nv;
      x = [c * x[0] + s * v[0], c * x[1] + s * v[1], c * x[2] + s * v[2]];
      const r = Math.hypot(x[0], x[1], x[2]);
      x = [x[0] / r, x[1] / r, x[2] / r];
    }
    return x;
  }
  // Mínimo de F_n: los mejores puntos de la grilla, separados entre sí, más candidatos extra.
  function minimizar(grilla, Fg, ys, extra, cuantos, pasos) {
    const orden = Array.from(Fg.keys()).sort((a, b) => Fg[a] - Fg[b]);
    const semillas = [...extra];
    for (const i of orden) {
      if (semillas.length >= cuantos + extra.length) break;
      if (semillas.every((x) => dist(x, grilla[i]) > 0.3)) semillas.push(grilla[i]);
    }
    let mejor = null, fm = Infinity;
    for (const x0 of semillas) {
      const x = karcher(x0, ys, pasos), f = Fn(x, ys);
      if (f < fm) { fm = f; mejor = x; }
    }
    return mejor;
  }

  function armar(raiz) {
    const grilla = fibonacci(2500), G = grilla.length;
    const estado = { alfa: 0.6, p: 0.5, puntos: [], Fg: new Float64Array(G), tray: [], Fpob: null, minPob: [], corriendo: false, reps: null, lam: 0.5, beta: 0.38 };
    const cambiarP = () => {
      estado.Fpob = Fpoblacional(estado.alfa, estado.p);
      estado.minPob = minimos(estado.Fpob);
    };
    cambiarP();

    raiz.classList.add("sim", "completo");
    raiz.innerHTML = "";
    const grillaDiv = document.createElement("div");
    grillaDiv.className = "sim-grilla";
    raiz.appendChild(grillaDiv);
    const W = 300, R = 118, C = W / 2;
    const svgE = el("svg", { viewBox: `0 0 ${W} ${W}`, role: "img", "aria-label": "La muestra sobre la esfera y su media de Fréchet" }, grillaDiv);
    svgE.style.cursor = "grab";
    svgE.style.touchAction = "none";
    const GW = 560, GH = 372;
    const svgG = el("svg", { viewBox: `0 0 ${GW} ${GH}`, role: "img", "aria-label": "La función de Fréchet sobre un meridiano y la colatitud y la longitud de la media" }, grillaDiv);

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

    function reiniciar() {
      estado.puntos = [];
      estado.Fg = new Float64Array(G);
      estado.tray = [];
      estado.reps = null;
      dibujar();
    }
    function agregar(k) {
      for (let j = 0; j < k; j++) {
        const y = muestra(estado.alfa, estado.p);
        estado.puntos.push(y);
        for (let i = 0; i < G; i++) estado.Fg[i] += dist(grilla[i], y) ** 2;
        const prev = estado.tray.length ? [estado.tray[estado.tray.length - 1]] : [];
        estado.tray.push(minimizar(grilla, estado.Fg, estado.puntos, prev, 5, 12));
      }
      dibujar();
    }

    // Muchas muestras del tamaño actual; guarda la media de cada una.
    function repetir() {
      const n = Math.max(estado.puntos.length, 100), veces = 400, g = fibonacci(900);
      const medias = [];
      const tanda = () => {
        for (let r = 0; r < 10 && medias.length < veces; r++) {
          const ys = Array.from({ length: n }, () => muestra(estado.alfa, estado.p));
          const F = new Float64Array(g.length);
          for (const y of ys) for (let i = 0; i < g.length; i++) F[i] += dist(g[i], y) ** 2;
          medias.push(minimizar(g, F, ys, [], 4, 10));
        }
        estado.reps = { medias, n };
        dibujar();
        if (medias.length < veces) setTimeout(tanda, 0);
      };
      tanda();
    }

    boton("+1 punto", () => agregar(1));
    boton("+10", () => agregar(10));
    boton("+100", () => agregar(100));
    const play = boton("Animar", () => { estado.corriendo = !estado.corriendo; play.textContent = estado.corriendo ? "Pausar" : "Animar"; });
    boton("Reiniciar", reiniciar);
    boton("Repetir 400 veces", repetir);
    deslizador("colatitud α", 0.05, 1.5, 0.01, estado.alfa, (v) => { estado.alfa = v; cambiarP(); reiniciar(); });
    deslizador("masa al norte p", 0.5, 0.85, 0.01, estado.p, (v) => { estado.p = v; cambiarP(); reiniciar(); });

    // girar la esfera arrastrando
    let arrastre = null;
    svgE.addEventListener("pointerdown", (e) => {
      arrastre = { x: e.clientX, y: e.clientY, lam: estado.lam, beta: estado.beta };
      svgE.setPointerCapture(e.pointerId);
      svgE.style.cursor = "grabbing";
    });
    svgE.addEventListener("pointermove", (e) => {
      if (!arrastre) return;
      const k = W / svgE.getBoundingClientRect().width / R;
      estado.lam = arrastre.lam - (e.clientX - arrastre.x) * k;
      estado.beta = Math.max(-1.4, Math.min(1.4, arrastre.beta + (e.clientY - arrastre.y) * k));
      dibujar();
    });
    const soltar = () => { arrastre = null; svgE.style.cursor = "grab"; };
    svgE.addEventListener("pointerup", soltar);
    svgE.addEventListener("pointercancel", soltar);

    const uid = "se" + Math.random().toString(36).slice(2, 7);

    // ¿qué es el conjunto de baricentros? y distancia de un punto a él
    const esPolo = (t) => t < 1e-9 || t > PI - 1e-9;
    const aBaricentros = (x) => Math.min(...estado.minPob.map((t) => Math.abs(colat(x) - t)));
    function describir() {
      const m = estado.minPob, partes = [];
      m.forEach((t) => {
        if (t < 1e-9) partes.push("el polo norte");
        else if (t > PI - 1e-9) partes.push("el polo sur");
        else if (Math.abs(t - PI / 2) < 0.006) partes.push("el ecuador entero");
        else partes.push(`el paralelo entero de colatitud ${t.toFixed(2)}`);
      });
      const unico = m.length === 1 && esPolo(m[0]);
      const lista = partes.length > 1 ? partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1] : partes[0];
      return (unico ? `El baricentro es único: ${lista}.` : `Los baricentros son ${lista}.`);
    }

    function dibujar() {
      const acento = color("--acento"), ocre = color("--ocre"), gris = color("--gris"), linea = color("--linea"), tinta = color("--tinta"), papel = color("--papel"), cielo = color("--cielo");
      const n = estado.puntos.length, media = n ? estado.tray[n - 1] : null;
      const txt = (attrs, s, padre, estilo) => {
        const t = el("text", attrs, padre);
        if (estilo) t.setAttribute("style", estilo);
        t.textContent = s;
        return t;
      };
      const rotulo = "font-size:9px;letter-spacing:.12em;fill:" + gris;

      // ── la esfera, en proyección ortogonal ──
      const cl = Math.cos(estado.lam), sl = Math.sin(estado.lam), cb = Math.cos(estado.beta), sb = Math.sin(estado.beta);
      const proy = (x) => {
        const xp = x[0] * cl + x[1] * sl, yp = -x[0] * sl + x[1] * cl;
        return [C + R * yp, C - R * (x[2] * cb - xp * sb), xp * cb + x[2] * sb];
      };
      // una curva sobre la esfera, partida en tramos de adelante y de atrás
      const curva = (pts, attrsDel, attrsAtr) => {
        let tramo = [], del = null;
        const cerrar = () => {
          if (tramo.length > 1) el("path", { d: "M" + tramo.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join("L"), fill: "none", ...(del ? attrsDel : attrsAtr) }, svgE);
          tramo = [];
        };
        pts.forEach((x) => {
          if (x === null) { cerrar(); del = null; return; }
          const q = proy(x), d = q[2] >= 0;
          if (del !== null && d !== del) { tramo.push(q); cerrar(); }
          del = d;
          tramo.push(q);
        });
        cerrar();
      };
      const paralelo = (t) => Array.from({ length: 121 }, (_, j) => punto(t, (TAU * j) / 120));

      svgE.replaceChildren();
      const defs = el("defs", {}, svgE);
      const rg = el("radialGradient", { id: uid + "d", cx: "42%", cy: "36%", r: "70%" }, defs);
      el("stop", { offset: "0", "stop-color": papel }, rg);
      el("stop", { offset: "1", "stop-color": cielo }, rg);
      el("circle", { cx: C, cy: C, r: R, fill: `url(#${uid}d)`, stroke: tinta, "stroke-width": 1.4 }, svgE);
      // retícula: paralelos cada 30°, meridianos cada 30°; el ecuador, un poco más marcado
      const fino = { stroke: linea, "stroke-width": 0.8 };
      [PI / 6, PI / 3, (2 * PI) / 3, (5 * PI) / 6].forEach((t) => curva(paralelo(t), fino, { ...fino, opacity: 0 }));
      curva(paralelo(PI / 2), { stroke: gris, "stroke-width": 0.9, opacity: 0.6 }, { stroke: gris, "stroke-width": 0.7, opacity: 0.25, "stroke-dasharray": "2 3" });
      for (let k = 0; k < 6; k++) curva(Array.from({ length: 61 }, (_, j) => punto((PI * j) / 60, (PI * k) / 6)), fino, { ...fino, opacity: 0 });
      // las franjas donde está la masa
      [[estado.alfa, estado.p], [PI - estado.alfa, 1 - estado.p]].forEach(([c, w]) => {
        if (w > 0) curva(paralelo(c), { stroke: acento, "stroke-width": 9, opacity: 0.1 + 0.25 * w, "stroke-linecap": "round" }, { stroke: acento, "stroke-width": 9, opacity: 0.04 + 0.08 * w });
      });
      // atrás: puntos de la muestra y de las repeticiones, más tenues
      const ult = estado.puntos.slice(-800), L = ult.length;
      const puntosMuestra = (adelante) => ult.forEach((y, j) => {
        const q = proy(y);
        if ((q[2] >= 0) !== adelante) return;
        const edad = (j + 1) / L;
        el("circle", { cx: q[0], cy: q[1], r: 1.7, fill: acento, opacity: adelante ? 0.3 + 0.6 * edad * edad : 0.12 }, svgE);
      });
      puntosMuestra(false);
      // baricentros: un paralelo ocre o un anillo en el polo
      estado.minPob.forEach((t) => {
        if (esPolo(t)) {
          const q = proy(punto(t, 0)), a = q[2] >= 0 ? 1 : 0.35;
          el("circle", { cx: q[0], cy: q[1], r: 13, fill: ocre, opacity: 0.18 * a }, svgE);
          el("circle", { cx: q[0], cy: q[1], r: 7, fill: papel, stroke: ocre, "stroke-width": 2.2, opacity: a }, svgE);
        } else {
          curva(paralelo(t), { stroke: ocre, "stroke-width": 10, opacity: 0.16, "stroke-linecap": "round" }, { stroke: ocre, "stroke-width": 10, opacity: 0.05 });
          curva(paralelo(t), { stroke: ocre, "stroke-width": 2.2 }, { stroke: ocre, "stroke-width": 1.4, opacity: 0.45, "stroke-dasharray": "4 3" });
        }
      });
      puntosMuestra(true);
      // las medias de las repeticiones
      if (estado.reps) estado.reps.medias.forEach((x) => {
        const q = proy(x);
        el("circle", { cx: q[0], cy: q[1], r: 2.4, fill: "none", stroke: tinta, "stroke-width": 1, opacity: q[2] >= 0 ? 0.7 : 0.18 }, svgE);
      });
      // el camino de la media y la media
      if (n) {
        const pts = [];
        estado.tray.forEach((x, k) => {
          if (k && dist(x, estado.tray[k - 1]) > 0.6) pts.push(null);
          if (!k || x !== estado.tray[k - 1]) pts.push(x);
        });
        curva(pts, { stroke: acento, "stroke-width": 1.3, opacity: 0.6, "stroke-linejoin": "round" }, { stroke: acento, "stroke-width": 1, opacity: 0.2 });
        const q = proy(media), adelante = q[2] >= 0;
        el("circle", { cx: q[0], cy: q[1], r: 6, fill: acento, stroke: papel, "stroke-width": 2, opacity: adelante ? 1 : 0.4 }, svgE);
      }
      // el polo norte, rotulado
      const qn = proy([0, 0, 1]);
      if (qn[2] >= 0) txt({ x: qn[0] + 8, y: qn[1] - 6 }, "N", svgE, `fill:${gris}`);
      const cont = txt({ x: 4, y: 20 }, "", svgE, rotulo);
      el("tspan", { style: `font-family:var(--display);font-size:20px;letter-spacing:0;fill:${tinta}` }, cont).textContent = String(n);
      el("tspan", { dx: 5 }, cont).textContent = n === 1 ? "PUNTO" : "PUNTOS";
      txt({ x: W - 4, y: W - 4, "text-anchor": "end" }, "arrastrar para girar", svgE, "font-size:9px");

      // ── gráficos de la derecha ──
      svgG.replaceChildren();
      const defsG = el("defs", {}, svgG);
      const lg = el("linearGradient", { id: uid + "a", x1: 0, y1: 0, x2: 0, y2: 1 }, defsG);
      el("stop", { offset: "0", "stop-color": acento, "stop-opacity": 0.26 }, lg);
      el("stop", { offset: "1", "stop-color": acento, "stop-opacity": 0.02 }, lg);
      const izq = 52, der = GW - 8, a1 = 30, b1 = 160;
      const X = (t) => izq + (t / PI) * (der - izq);

      // F sobre el meridiano de la media (o el de longitud 0, si no hay muestra)
      const phi = media ? longi(media) : 0;
      const FnMer = n ? TH.map((t) => Fn(punto(t, phi), estado.puntos)) : null;
      const todos = FnMer ? Array.from(estado.Fpob).concat(FnMer) : Array.from(estado.Fpob);
      const lo = Math.min(...todos), hi = Math.max(...todos);
      const Y1 = (v) => b1 - ((v - lo) / (hi - lo || 1)) * (b1 - a1);
      txt({ x: izq, y: 10 }, "F SOBRE UN MERIDIANO, DE POLO A POLO", svgG, rotulo);
      el("line", { x1: der - 230, y1: 7, x2: der - 210, y2: 7, stroke: ocre, "stroke-width": 2, "stroke-dasharray": "5 3" }, svgG);
      txt({ x: der - 204, y: 10 }, "F, de P", svgG);
      el("line", { x1: der - 150, y1: 7, x2: der - 130, y2: 7, stroke: acento, "stroke-width": 2.4 }, svgG);
      txt({ x: der - 124, y: 10 }, "F_n, meridiano de la media", svgG);
      [0.25, 0.5, 0.75].forEach((f) => el("line", { x1: izq, y1: a1 + f * (b1 - a1), x2: der, y2: a1 + f * (b1 - a1), stroke: linea, "stroke-width": 0.8 }, svgG));
      el("line", { x1: izq, y1: b1, x2: der, y2: b1, stroke: tinta, "stroke-width": 1 }, svgG);
      [[0, "0 · N"], [PI / 4, "π/4"], [PI / 2, "π/2 · ecuador"], [(3 * PI) / 4, "3π/4"], [PI, "π · S"]].forEach(([t, s]) => {
        el("line", { x1: X(t), y1: b1, x2: X(t), y2: b1 + 4, stroke: tinta }, svgG);
        txt({ x: X(t), y: b1 + 16, "text-anchor": t === 0 ? "start" : t === PI ? "end" : "middle" }, s, svgG);
      });
      const camino = (F, Y) => Array.from(F, (v, i) => `${i ? "L" : "M"}${X(TH[i]).toFixed(1)},${Y(v).toFixed(1)}`).join("");
      if (FnMer) el("path", { d: camino(FnMer, Y1) + `L${X(PI)},${b1}L${X(0)},${b1}Z`, fill: `url(#${uid}a)`, stroke: "none" }, svgG);
      el("path", { d: camino(estado.Fpob, Y1), fill: "none", stroke: ocre, "stroke-width": 2, "stroke-dasharray": "6 4" }, svgG);
      if (FnMer) el("path", { d: camino(FnMer, Y1), fill: "none", stroke: acento, "stroke-width": 2.4, "stroke-linejoin": "round" }, svgG);
      estado.minPob.forEach((t) => el("path", { d: `M${X(t)},${b1 - 1}l-5,-8h10z`, fill: ocre }, svgG));
      if (media) {
        const x = X(colat(media)), y = Y1(Fn(media, estado.puntos));
        el("line", { x1: x, y1: y, x2: x, y2: b1 - 10, stroke: acento, "stroke-width": 1, "stroke-dasharray": "2 3" }, svgG);
        el("circle", { cx: x, cy: y, r: 5, fill: acento, stroke: papel, "stroke-width": 2 }, svgG);
        txt({ x, y: y - 10, "text-anchor": "middle" }, "media", svgG, `fill:${acento}`);
      }

      // colatitud y longitud de la media, a medida que crece n
      const N = Math.max(n, 50), Xn = (k) => izq + (k / (N - 1)) * (der - izq);
      const tira = (a, b, titulo, rango, marcas, valor, lineas) => {
        const Y = (v) => a + ((v - rango[0]) / (rango[1] - rango[0])) * (b - a);
        txt({ x: izq, y: a - 8 }, titulo, svgG, rotulo);
        el("rect", { x: izq, y: a, width: der - izq, height: b - a, fill: "none", stroke: linea }, svgG);
        marcas.forEach(([v, s]) => txt({ x: izq - 6, y: Y(v) + 3, "text-anchor": "end" }, s, svgG));
        lineas.forEach((v) => el("line", { x1: izq, y1: Y(v), x2: der, y2: Y(v), stroke: ocre, "stroke-width": 1.2, "stroke-dasharray": "4 4" }, svgG));
        if (n > 1) {
          let d = "", antes = null;
          estado.tray.forEach((x, k) => {
            const v = valor(x);
            if (v === null) { antes = null; return; }
            d += (antes === null || Math.abs(v - antes) > 0.6 * Math.abs(rango[1] - rango[0]) ? "M" : "L") + `${Xn(k).toFixed(1)},${Y(v).toFixed(1)}`;
            antes = v;
          });
          if (d) el("path", { d, fill: "none", stroke: acento, "stroke-width": 1.6, "stroke-linejoin": "round" }, svgG);
          const v = valor(media);
          if (v !== null) el("circle", { cx: Xn(n - 1), cy: Y(v), r: 3.5, fill: acento }, svgG);
        }
      };
      tira(206, 266, "COLATITUD DE LA MEDIA, A MEDIDA QUE CRECE n", [0, PI], [[0, "N"], [PI / 2, "π/2"], [PI, "S"]], colat, estado.minPob);
      // cerca de un polo, la longitud no dice nada: ahí no se dibuja
      tira(300, 360, "LONGITUD DE LA MEDIA", [PI, -PI], [[-PI, "−π"], [0, "0"], [PI, "π"]], (x) => (colat(x) < 0.25 || colat(x) > PI - 0.25 ? null : longi(x)), []);

      let texto = describir();
      if (n) texto += ` La media está a ${aBaricentros(media).toFixed(3)} de ellos.`;
      if (estado.reps) {
        const { medias, n: nr } = estado.reps, h = medias.length;
        const dm = medias.reduce((a, x) => a + aBaricentros(x), 0) / h;
        texto += ` En ${h} muestras de tamaño ${nr}, la media quedó a ${dm.toFixed(3)} de los baricentros, en promedio.`;
        const fueraDelEje = medias.filter((x) => colat(x) > 0.25 && colat(x) < PI - 0.25);
        if (fueraDelEje.length > h / 2) {
          const q = [0, 0, 0, 0];
          fueraDelEje.forEach((x) => q[Math.min(3, Math.floor(((longi(x) + PI) / TAU) * 4))]++);
          texto += ` Longitud, por cuartos: ${q.map((c) => Math.round((100 * c) / fueraDelEje.length) + "%").join(" · ")}.`;
        } else {
          const norte = medias.filter((x) => x[2] > 0).length;
          texto += ` Norte ${Math.round((100 * norte) / h)}%, sur ${Math.round((100 * (h - norte)) / h)}%.`;
        }
      }
      lectura.textContent = texto;
    }

    let ultimo = 0;
    function paso(t) {
      if (estado.corriendo && t - ultimo > 70) {
        ultimo = t;
        agregar(1);
      }
      requestAnimationFrame(paso);
    }
    dibujar();
    requestAnimationFrame(paso);
    new MutationObserver(dibujar).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  const iniciar = () => document.querySelectorAll(".sim-esfera").forEach(armar);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
