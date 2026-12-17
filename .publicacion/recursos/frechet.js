// Media de Fréchet en el círculo.
//
// P es la mezcla, con pesos 1/2 y 1/2, de dos uniformes sobre arcos de semiancho s: uno centrado
// en el ángulo 0 y otro en π − δ. La distancia es la geodésica del círculo,
// d(x, y) = |((x − y + π) mod 2π) − π|. Con δ = 0, P es simétrica respecto de los dos ejes y
// F(x) = ∫ d(x, y)² dP(y) tiene dos mínimos, cerca de ±π/2: el baricentro no es único.
// La muestra crece de a un punto; F_n se actualiza sumando d(x, Y_n)² en una grilla.
//
// Uso: <div class="sim-frechet" data-modo="portada|completo"></div> y este script.
(function () {
  const TAU = 2 * Math.PI;
  const dist = (x, y) => Math.abs((((x - y + Math.PI) % TAU) + TAU) % TAU - Math.PI);
  const color = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, padre) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(e);
    return e;
  };

  function grilla(m) {
    return Array.from({ length: m }, (_, i) => -Math.PI + (i * TAU) / m);
  }

  // Un punto de P: con probabilidad 1/2 de cada arco.
  function muestra(s, delta) {
    const centro = Math.random() < 0.5 ? 0 : Math.PI - delta;
    return centro + (2 * Math.random() - 1) * s;
  }

  // F poblacional por cuadratura (puntos medios sobre cada arco).
  function Fpoblacional(xs, s, delta) {
    const k = 120, nodos = [];
    for (let j = 0; j < k; j++) {
      const u = -s + ((j + 0.5) * 2 * s) / k;
      nodos.push(u, Math.PI - delta + u);
    }
    return xs.map((x) => nodos.reduce((a, y) => a + dist(x, y) ** 2, 0) / nodos.length);
  }

  // Índices de los mínimos globales (con tolerancia relativa), agrupando vecinos.
  function minimos(F, tol) {
    const m = Math.min(...F), out = [];
    F.forEach((v, i) => {
      if (v <= m + tol * Math.max(1, m) && !(out.length && i - out[out.length - 1] <= 2)) out.push(i);
    });
    if (out.length > 1 && out[0] === 0 && F.length - 1 - out[out.length - 1] <= 2) out.shift();
    return out;
  }

  function armar(raiz) {
    const completo = raiz.dataset.modo === "completo";
    const M = 360, xs = grilla(M);
    const estado = { s: 0.35, delta: 0, puntos: [], Fn: new Float64Array(M), tray: [], Fpob: null, corriendo: !completo, reps: null };
    estado.Fpob = Fpoblacional(xs, estado.s, estado.delta);

    raiz.classList.add("sim");
    raiz.innerHTML = "";
    const grillaDiv = document.createElement("div");
    grillaDiv.className = "sim-grilla";
    raiz.appendChild(grillaDiv);

    // ── círculo ──
    const W = 300, R = 112, C = W / 2;
    const svgC = el("svg", { viewBox: `0 0 ${W} ${W}`, role: "img", "aria-label": "La muestra sobre el círculo y su media de Fréchet" }, grillaDiv);
    // ── gráficos ──
    const GW = 560, GH = 330;
    const svgG = el("svg", { viewBox: `0 0 ${GW} ${GH}`, role: "img", "aria-label": "La función de Fréchet y la trayectoria de la media empírica" }, grillaDiv);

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
      estado.Fn = new Float64Array(M);
      estado.tray = [];
      estado.reps = null;
      dibujar();
    }
    function agregar(k) {
      for (let j = 0; j < k; j++) {
        const y = muestra(estado.s, estado.delta);
        estado.puntos.push(y);
        for (let i = 0; i < M; i++) estado.Fn[i] += dist(xs[i], y) ** 2;
        let im = 0;
        for (let i = 1; i < M; i++) if (estado.Fn[i] < estado.Fn[im]) im = i;
        estado.tray.push(xs[im]);
      }
      dibujar();
    }
    function cambiarP() {
      estado.Fpob = Fpoblacional(xs, estado.s, estado.delta);
      reiniciar();
    }

    // Repite el experimento muchas veces con el n actual y cuenta de qué lado cae la media.
    function repetir() {
      const n = Math.max(estado.puntos.length, 50), veces = 400, m = 180, g = grilla(m);
      let arriba = 0, hechas = 0;
      const tanda = () => {
        for (let r = 0; r < 25 && hechas < veces; r++, hechas++) {
          const F = new Float64Array(m);
          for (let j = 0; j < n; j++) {
            const y = muestra(estado.s, estado.delta);
            for (let i = 0; i < m; i++) F[i] += dist(g[i], y) ** 2;
          }
          let im = 0;
          for (let i = 1; i < m; i++) if (F[i] < F[im]) im = i;
          if (Math.sin(g[im]) > 0) arriba++;
        }
        estado.reps = { arriba, hechas, n };
        dibujar();
        if (hechas < veces) setTimeout(tanda, 0);
      };
      tanda();
    }

    if (completo) {
      boton("+1 punto", () => agregar(1));
      boton("+10", () => agregar(10));
      boton("+100", () => agregar(100));
      const play = boton("Animar", () => { estado.corriendo = !estado.corriendo; play.textContent = estado.corriendo ? "Pausar" : "Animar"; });
      boton("Reiniciar", reiniciar);
      boton("Repetir 400 veces", repetir);
      deslizador("asimetría δ", 0, 0.6, 0.01, 0, (v) => { estado.delta = v; cambiarP(); });
      deslizador("ancho s", 0.05, 0.9, 0.01, 0.35, (v) => { estado.s = v; cambiarP(); });
    } else {
      const play = boton("Pausar", () => { estado.corriendo = !estado.corriendo; play.textContent = estado.corriendo ? "Pausar" : "Seguir"; });
      boton("Empezar de nuevo", reiniciar);
    }

    function dibujar() {
      const acento = color("--acento"), ocre = color("--ocre"), gris = color("--gris"), linea = color("--linea"), tinta = color("--tinta");
      const n = estado.puntos.length;
      const Fpob = estado.Fpob;
      const minPob = minimos(Fpob, 1e-4);

      // círculo
      svgC.replaceChildren();
      const P = (th, r) => [C + r * Math.cos(th), C - r * Math.sin(th)];
      el("circle", { cx: C, cy: C, r: R, fill: "none", stroke: linea, "stroke-width": 1.2 }, svgC);
      // arcos del soporte de P
      [0, Math.PI - estado.delta].forEach((c) => {
        const [x1, y1] = P(c - estado.s, R), [x2, y2] = P(c + estado.s, R);
        el("path", { d: `M${x1},${y1} A${R},${R} 0 0 0 ${x2},${y2}`, fill: "none", stroke: gris, "stroke-width": 3, "stroke-linecap": "round", opacity: 0.35 }, svgC);
      });
      // puntos de la muestra, apilados hacia afuera
      const pilas = new Map();
      estado.puntos.slice(-600).forEach((y) => {
        const k = Math.round(((y % TAU) + TAU) % TAU / 0.035);
        const h = (pilas.get(k) || 0) + 1;
        pilas.set(k, h);
        const [x, yy] = P(y, R + 5 + 3.2 * ((h - 1) % 9));
        el("circle", { cx: x, cy: yy, r: 1.5, fill: tinta, opacity: 0.55 }, svgC);
      });
      // baricentros poblacionales: anillos ocre
      minPob.forEach((i) => {
        const [x, y] = P(xs[i], R);
        el("circle", { cx: x, cy: y, r: 7, fill: "none", stroke: ocre, "stroke-width": 2 }, svgC);
      });
      // media empírica
      if (n) {
        const b = estado.tray[n - 1];
        const [x, y] = P(b, R);
        el("line", { x1: C, y1: C, x2: x, y2: y, stroke: acento, "stroke-width": 1, opacity: 0.5 }, svgC);
        el("circle", { cx: x, cy: y, r: 4.5, fill: acento }, svgC);
      }
      el("text", { x: C, y: C + 4, "text-anchor": "middle" }, svgC).textContent = `n = ${n}`;

      // gráficos de la derecha
      svgG.replaceChildren();
      const izq = 34, der = GW - 8, a1 = 10, b1 = 175, a2 = 222, b2 = GH - 22;
      const X = (x) => izq + ((x + Math.PI) / TAU) * (der - izq);
      // F y F_n
      const Fn = n ? Array.from(estado.Fn, (v) => v / n) : null;
      const todos = Fn ? Fpob.concat(Fn) : Fpob;
      const lo = Math.min(...todos), hi = Math.max(...todos);
      const Y1 = (v) => b1 - ((v - lo) / (hi - lo || 1)) * (b1 - a1);
      el("line", { x1: izq, y1: b1, x2: der, y2: b1, stroke: linea }, svgG);
      [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI].forEach((t, j) => {
        el("line", { x1: X(t), y1: a1, x2: X(t), y2: b1, stroke: linea, "stroke-dasharray": "2 4" }, svgG);
        el("text", { x: X(t), y: b1 + 14, "text-anchor": "middle" }, svgG).textContent = ["−π", "−π/2", "0", "π/2", "π"][j];
      });
      const camino = (F, Y) => F.map((v, i) => `${i ? "L" : "M"}${X(xs[i]).toFixed(1)},${Y(v).toFixed(1)}`).join("");
      el("path", { d: camino(Fpob, Y1), fill: "none", stroke: ocre, "stroke-width": 1.6, "stroke-dasharray": "5 4" }, svgG);
      if (Fn) el("path", { d: camino(Fn, Y1), fill: "none", stroke: acento, "stroke-width": 1.8 }, svgG);
      el("text", { x: izq, y: a1 + 2 }, svgG).textContent = "F (punteada) y F_n";

      // trayectoria del ángulo de la media empírica
      const Y2 = (t) => b2 - ((t + Math.PI) / TAU) * (b2 - a2);
      el("text", { x: izq, y: a2 - 8 }, svgG).textContent = "dónde cae la media empírica, a medida que crece n";
      [Math.PI / 2, -Math.PI / 2].forEach((t) => {
        el("line", { x1: izq, y1: Y2(t), x2: der, y2: Y2(t), stroke: ocre, "stroke-dasharray": "3 4", opacity: 0.8 }, svgG);
      });
      el("text", { x: izq - 6, y: Y2(Math.PI / 2) + 3, "text-anchor": "end" }, svgG).textContent = "π/2";
      el("text", { x: izq - 6, y: Y2(-Math.PI / 2) + 3, "text-anchor": "end" }, svgG).textContent = "−π/2";
      if (n > 1) {
        const N = Math.max(n, 50);
        const Xn = (k) => izq + (k / (N - 1)) * (der - izq);
        const d = estado.tray.map((t, k) => `${k ? "L" : "M"}${Xn(k).toFixed(1)},${Y2(t).toFixed(1)}`).join("");
        el("path", { d, fill: "none", stroke: acento, "stroke-width": 1.3 }, svgG);
      }

      let texto = minPob.length > 1
        ? `F tiene ${minPob.length} mínimos: el baricentro de P no es único.`
        : "F tiene un solo mínimo: el baricentro de P es único.";
      if (n) {
        const cambios = estado.tray.reduce((a, t, k) => a + (k && Math.sign(Math.sin(t)) !== Math.sign(Math.sin(estado.tray[k - 1])) ? 1 : 0), 0);
        texto += ` La media empírica cambió de lado ${cambios} ${cambios === 1 ? "vez" : "veces"}.`;
      }
      if (estado.reps) {
        const { arriba, hechas, n: nr } = estado.reps;
        texto += ` En ${hechas} muestras de tamaño ${nr}: arriba ${Math.round((100 * arriba) / hechas)}%, abajo ${Math.round((100 * (hechas - arriba)) / hechas)}%.`;
      }
      lectura.textContent = texto;
    }

    // animación
    let ultimo = 0;
    function paso(t) {
      if (estado.corriendo && t - ultimo > (completo ? 60 : 110)) {
        ultimo = t;
        if (!completo && estado.puntos.length >= 500) reiniciar();
        agregar(1);
      }
      requestAnimationFrame(paso);
    }
    dibujar();
    requestAnimationFrame(paso);
    // redibujar si cambia el modo claro/oscuro
    new MutationObserver(dibujar).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  const iniciar = () => document.querySelectorAll(".sim-frechet").forEach(armar);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
