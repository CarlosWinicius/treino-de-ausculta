/* Sons sintetizados. Cada chamada gera uma versão nova: a frequência cardíaca e
   os ruídos variam, para que se aprenda o achado e não uma gravação específica. */

export const SR = 22050;

export interface Evento { t: number; ate?: number; rotulo: string }
export interface Som { dados: Float32Array<ArrayBuffer>; sr: number; janela: number; eventos: Evento[] }

type Env = (x: number, t: number) => number;
interface Batimento { t: number; rr: number; s: number }

const entre = (a: number, b: number) => a + Math.random() * (b - a);
const volta = (i: number, n: number) => ((i % n) + n) % n;

function filtro(x: Float32Array, tipo: "lp" | "bp", f: number, q: number) {
  const w = (2 * Math.PI * f) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const [b0, b1, b2] = (tipo === "lp" ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [al, 0, -al]).map((v) => v / a0);
  const a1 = (-2 * c) / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const y = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const o = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = o; y[i] = o;
  }
  return y;
}
const branco = (n: number) => Float32Array.from({ length: n }, () => Math.random() * 2 - 1);
function normaliza(a: Float32Array) {
  let s = 0;
  for (const v of a) s += v * v;
  const r = Math.sqrt(s / a.length) || 1;
  return a.map((v) => v / r);
}
const faixa = (n: number, f: number, q: number) => normaliza(filtro(filtro(branco(n), "bp", f, q), "bp", f, q));
const grave = (n: number, f: number) => normaliza(filtro(filtro(branco(n), "lp", f, 0.7), "lp", f, 0.7));
const aspereza = (n: number, f: number, prof: number) =>
  grave(n, f).map((v) => 1 - prof + prof * Math.min(1.6, Math.abs(v)));

const borda = (a: number): Env => (x) => Math.max(0, Math.min(1, x / a, (1 - x) / a));
const diamante = (p: number): Env => (x) => Math.sin((Math.PI / 2) * (x < p ? x / p : (1 - x) / (1 - p)));

class Tela {
  n: number;
  dados: Float32Array<ArrayBuffer>;
  eventos: Evento[] = [];
  constructor(public dur: number) {
    this.n = Math.round(dur * SR);
    this.dados = new Float32Array(this.n);
  }
  env() { return new Float32Array(this.n); }
  ponto(t: number, rotulo: string) { this.eventos.push({ t, rotulo }); }
  trecho(t: number, ate: number, rotulo: string) { this.eventos.push({ t, ate, rotulo }); }
  desenha(e: Float32Array, t0: number, t1: number, f: (x: number) => number) {
    const i0 = Math.round(t0 * SR), l = Math.max(1, Math.round((t1 - t0) * SR));
    for (let k = 0; k < l; k++) {
      const j = volta(i0 + k, this.n), v = f(k / l);
      if (v > e[j]) e[j] = v;
    }
  }
  mistura(fonte: Float32Array, e: Float32Array, amp: number, mod?: Float32Array) {
    for (let i = 0; i < this.n; i++) if (e[i]) this.dados[i] += fonte[i] * e[i] * amp * (mod ? mod[i] : 1);
  }
  /** Som curto que decai: bulhas, cliques e estalidos. */
  bate(t: number, fs: number[], tau: number, amp: number, dur = tau * 7) {
    const i0 = Math.round(t * SR), l = Math.round(dur * SR), fase = fs.map(() => Math.random() * 6.28);
    for (let k = 0; k < l; k++) {
      const tt = k / SR, e = Math.exp(-tt / tau) * (1 - Math.exp(-tt / 0.0015));
      let v = 0;
      fs.forEach((f, j) => { v += Math.sin(2 * Math.PI * f * tt + fase[j]) / (j + 1); });
      this.dados[volta(i0 + k, this.n)] += v * e * amp;
    }
  }
  /** Som musical contínuo: sibilos, roncos e estridor. */
  canta(t0: number, t1: number, f0: number, f1: number, amp: number, harm: number[], e: Env) {
    const i0 = Math.round(t0 * SR), l = Math.round((t1 - t0) * SR);
    let fase = Math.random() * 6.28;
    for (let k = 0; k < l; k++) {
      const x = k / l;
      fase += (2 * Math.PI * (f0 + (f1 - f0) * x)) / SR;
      let v = 0;
      harm.forEach((h, j) => { v += h * Math.sin(fase * (j + 1)); });
      this.dados[volta(i0 + k, this.n)] += v * amp * e(x, k / SR);
    }
  }
  fim(janela: number, fundo: number): Som {
    const r = fundo ? grave(this.n, 150) : null;
    for (let i = 0; i < this.n; i++) this.dados[i] = Math.tanh(this.dados[i] + (r ? r[i] * fundo : 0));
    return { dados: this.dados, sr: SR, janela, eventos: this.eventos };
  }
}

/* ---------- coração ---------- */
const B1 = (c: Tela, t: number, a = 1) => {
  c.bate(t, [48, 80, 125], 0.028, 0.5 * a);
  c.bate(t + 0.022, [60, 100, 150], 0.022, 0.38 * a);
};
const B2 = (c: Tela, t: number, a = 1) => c.bate(t, [70, 115, 180], 0.018, 0.58 * a);
const P2 = (c: Tela, t: number, a = 1) => c.bate(t, [85, 140, 210], 0.015, 0.45 * a);
const B3 = (c: Tela, t: number, a = 1) => c.bate(t, [38, 62, 95], 0.04, 0.62 * a);
const B4 = (c: Tela, t: number, a = 1) => c.bate(t, [36, 58, 90], 0.035, 0.55 * a);

let ritmoFixo: number | null = null;
/** Gera o som com frequência cardíaca definida: nos casos, ela é a do paciente. */
export function comFrequencia(id: string, fc: number): Som {
  ritmoFixo = 60 / fc;
  try { return SINTESE[id](); } finally { ritmoFixo = null; }
}

interface Ciclo { c: Tela; b: Batimento; k: number; marca: (t: number, r: string) => void }

function coracao(rrBase: number, porBatimento: (x: Ciclo) => void, depois?: (c: Tela, rr: number, s: number) => void) {
  const rr = ritmoFixo ?? rrBase * entre(0.9, 1.15), s = 0.32 * Math.sqrt(rr / 0.86);
  const c = new Tela(rr * 8);
  for (let k = 0; k < 8; k++) {
    const b = { t: k * rr, rr, s };
    porBatimento({ c, b, k, marca: (t, r) => { if (k < 3) c.ponto(t, r); } });
  }
  depois?.(c, rr, s);
  return c.fim(rr * 2, 0.012);
}

/** Coração com um ruído contínuo recortado por um envelope em cada batimento. */
function comSopro(
  fonte: (n: number) => Float32Array,
  amp: number,
  porBatimento: (x: Ciclo, e: Float32Array) => void,
  depois?: (c: Tela, rr: number, s: number) => void,
  mod?: (n: number) => Float32Array,
) {
  let e: Float32Array | undefined;
  return coracao(0.86, (x) => { e ??= x.c.env(); porBatimento(x, e); }, (c, rr, s) => {
    c.mistura(fonte(c.n), e!, amp, mod?.(c.n));
    depois?.(c, rr, s);
  });
}

/* ---------- pulmão: dois ciclos de 4 s ---------- */
const CICLO = 4;
function pulmao(porCiclo: (c: Tela, o: number, k: number) => void, rotulos: (c: Tela) => void) {
  const c = new Tela(CICLO * 2);
  for (let k = 0; k < 2; k++) porCiclo(c, k * CICLO, k);
  rotulos(c);
  return c.fim(CICLO, 0);
}
function vesicular(c: Tela, o: number, amp = 1, f = 230, exp = 0.8) {
  const e = c.env();
  c.desenha(e, o, o + 1.6, (x) => Math.min(1, 0.35 + x) * Math.min(1, x / 0.15, (1 - x) / 0.05));
  c.desenha(e, o + 1.6, o + 1.6 + exp, (x) => 0.42 * Math.min(1, x / 0.08) * (1 - x) ** 1.5);
  c.mistura(faixa(c.n, f, 0.5), e, 0.42 * amp);
}
function bronquica(c: Tela, o: number, expAte: number, amp = 0.42) {
  const e = c.env(), a = faixa(c.n, 800, 0.7), b = faixa(c.n, 1500, 1.4);
  c.desenha(e, o + 0.05, o + 1.25, (x) => borda(0.12)(x, 0));
  c.desenha(e, o + 1.55, o + expAte, (x) => borda(0.1)(x, 0) * (1 - 0.25 * x));
  c.mistura(a.map((v, i) => (v + 0.4 * b[i]) * 0.9), e, amp);
}
const fases = (exp: number) => (c: Tela) => { c.trecho(0, 1.6, "Inspiração"); c.trecho(1.6, 1.6 + exp, "Expiração"); };
const varios = (n: number, f: () => void) => { for (let i = 0; i < n; i++) f(); };
const HARM = [1, 0.8, 0.6, 0.45, 0.3, 0.2];

export const SINTESE: Record<string, () => Som> = {
  nl: () => coracao(0.86, ({ c, b, marca }) => {
    B1(c, b.t); B2(c, b.t + b.s); marca(b.t, "B1"); marca(b.t + b.s, "B2");
  }, (c, rr, s) => { c.trecho(0, s, "Sístole"); c.trecho(s, rr, "Diástole"); }),

  dfis: () => {
    const som = coracao(0.86, ({ c, b, k }) => {
      const t2 = b.t + b.s, d = 0.055 * Math.max(0, Math.sin((2 * Math.PI * (k + 0.37)) / 4));
      B1(c, b.t); B2(c, t2);
      if (k < 4) c.ponto(b.t, "B1");
      if (d > 0.015) { P2(c, t2 + d, 0.9); if (k < 4) c.ponto(t2, "A2 P2"); }
      else { P2(c, t2, 0.6); if (k < 4) c.ponto(t2, "B2"); }
    }, (c, rr) => { c.trecho(0, rr * 2, "Inspiração"); c.trecho(rr * 2, rr * 4, "Expiração"); });
    return { ...som, janela: som.janela * 2 };
  },

  dfix: () => comSopro((n) => faixa(n, 260, 0.9), 0.1, ({ c, b, marca }, e) => {
    B1(c, b.t); B2(c, b.t + b.s); P2(c, b.t + b.s + 0.055, 0.9);
    c.desenha(e, b.t + 0.07, b.t + b.s - 0.04, (x) => diamante(0.4)(x, 0));
    marca(b.t, "B1"); marca(b.t + b.s, "A2 P2");
  }, (c, _rr, s) => c.trecho(0.07, s - 0.04, "Sopro leve")),

  b3: () => coracao(0.75, ({ c, b, marca }) => {
    B1(c, b.t); B2(c, b.t + b.s); B3(c, b.t + b.s + 0.14);
    marca(b.t, "B1"); marca(b.t + b.s, "B2"); marca(b.t + b.s + 0.14, "B3");
  }),

  b4: () => coracao(0.86, ({ c, b, marca }) => {
    B4(c, b.t - 0.1); B1(c, b.t); B2(c, b.t + b.s);
    marca(b.t, "B1"); marca(b.t + b.s, "B2"); marca(b.t - 0.1, "B4");
  }),

  eao: () => comSopro((n) => { const g = faixa(n, 170, 0.9), a = faixa(n, 420, 1.1); return g.map((v, i) => v + 0.55 * a[i]); }, 0.42,
    ({ c, b, marca }, e) => {
      B1(c, b.t, 0.9); B2(c, b.t + b.s, 0.45);
      c.desenha(e, b.t + 0.06, b.t + b.s - 0.03, (x) => diamante(0.45)(x, 0));
      marca(b.t, "B1"); marca(b.t + b.s, "B2 fraca");
    }, (c, _rr, s) => c.trecho(0.06, s - 0.03, "Sopro em diamante"), (n) => aspereza(n, 45, 0.5)),

  im: () => comSopro((n) => faixa(n, 330, 1.1), 0.34, ({ c, b, marca }, e) => {
    B1(c, b.t, 0.55); B2(c, b.t + b.s, 0.75); B3(c, b.t + b.s + 0.15, 0.35);
    c.desenha(e, b.t + 0.02, b.t + b.s + 0.02, (x) => borda(0.06)(x, 0));
    marca(b.t, "B1 fraca"); marca(b.t + b.s, "B2");
  }, (c, _rr, s) => c.trecho(0.02, s + 0.02, "Sopro holossistólico")),

  civ: () => comSopro((n) => { const g = faixa(n, 210, 0.8), a = faixa(n, 480, 1); return g.map((v, i) => v + 0.6 * a[i]); }, 0.5,
    ({ c, b, marca }, e) => {
      B1(c, b.t, 0.7); B2(c, b.t + b.s, 0.7);
      c.desenha(e, b.t + 0.01, b.t + b.s + 0.01, (x) => borda(0.06)(x, 0));
      marca(b.t, "B1"); marca(b.t + b.s, "B2");
    }, (c, _rr, s) => c.trecho(0.01, s, "Sopro holossistólico rude"), (n) => aspereza(n, 40, 0.6)),

  pvm: () => comSopro((n) => faixa(n, 420, 1.2), 0.32, ({ c, b, marca }, e) => {
    const clique = b.t + b.s * 0.56;
    B1(c, b.t); c.bate(clique, [320, 560, 900], 0.005, 0.6); B2(c, b.t + b.s);
    c.desenha(e, clique + 0.02, b.t + b.s + 0.005, (x) => Math.min(1, 0.4 + x) * Math.min(1, x / 0.1, (1 - x) / 0.05));
    marca(b.t, "B1"); marca(clique, "Clique"); marca(b.t + b.s, "B2");
  }, (c, _rr, s) => c.trecho(s * 0.56 + 0.02, s, "Sopro")),

  iao: () => comSopro((n) => faixa(n, 650, 0.9), 0.36, ({ c, b, marca }, e) => {
    B1(c, b.t); B2(c, b.t + b.s);
    c.desenha(e, b.t + b.s + 0.005, b.t + b.rr - 0.08, (x) => Math.exp(-3 * x) * Math.min(1, x / 0.03));
    marca(b.t, "B1"); marca(b.t + b.s, "B2");
  }, (c, rr, s) => c.trecho(s, rr - 0.08, "Sopro em decrescendo")),

  em: () => comSopro((n) => faixa(n, 75, 0.8), 0.75, ({ c, b, marca }, e) => {
    const d = b.t + b.s, f = b.t + b.rr;
    B1(c, b.t, 1.5); c.bate(b.t, [180, 260], 0.008, 0.35); B2(c, d, 0.8);
    c.bate(d + 0.08, [140, 280, 430], 0.009, 0.7);
    c.desenha(e, d + 0.1, f - 0.17, (x) => 0.85 * Math.exp(-2.5 * x) * Math.min(1, x / 0.05) + 0.15);
    c.desenha(e, f - 0.17, f - 0.005, (x) => 0.3 + 0.7 * Math.sin((Math.PI / 2) * Math.min(1, x / 0.85)));
    marca(b.t, "B1 forte"); marca(d, "B2"); marca(d + 0.08, "Estalido");
  }, (c, rr, s) => { c.trecho(s + 0.1, rr - 0.17, "Ruflar"); c.trecho(rr - 0.17, rr, "Reforço"); }, (n) => aspereza(n, 25, 0.6)),

  pca: () => comSopro((n) => faixa(n, 230, 0.7), 0.42, ({ c, b, marca }, e) => {
    B1(c, b.t, 0.7); B2(c, b.t + b.s, 0.5);
    c.desenha(e, b.t, b.t + b.rr, (x) => 0.3 + 0.7 * Math.exp(-(((x * b.rr - b.s) / 0.2) ** 2)));
    marca(b.t, "B1"); marca(b.t + b.s, "B2");
  }, (c, rr) => c.trecho(0, rr, "Sopro contínuo"), (n) => aspereza(n, 30, 0.6)),

  atp: () => comSopro((n) => faixa(n, 750, 0.6), 0.42, ({ c, b, marca }, e) => {
    const sis = borda(0.2);
    B1(c, b.t, 0.65); B2(c, b.t + b.s, 0.55);
    c.desenha(e, b.t - 0.13, b.t - 0.04, (x) => sis(x, 0));
    c.desenha(e, b.t + 0.07, b.t + b.s - 0.07, (x) => sis(x, 0));
    c.desenha(e, b.t + b.s + 0.06, b.t + b.s + 0.17, (x) => sis(x, 0));
    marca(b.t, "B1"); marca(b.t + b.s, "B2");
  }, (c, rr, s) => {
    c.trecho(0.07, s - 0.07, "Sistólico"); c.trecho(s + 0.06, s + 0.17, "Diastólico"); c.trecho(rr - 0.13, rr - 0.04, "Atrial");
  }, (n) => grave(n, 90).map((v) => Math.min(2.5, Math.abs(v) ** 1.6))),

  fa: () => {
    const bs: Batimento[] = [];
    let t = 0;
    while (t < 9) { const rr = entre(0.42, 1.05); bs.push({ t, rr, s: 0.22 + 0.1 * Math.min(1, rr) }); t += rr; }
    const c = new Tela(t);
    for (const b of bs) {
      B1(c, b.t, entre(0.5, 1.3)); B2(c, b.t + b.s, entre(0.6, 0.9));
      if (b.t < 4) c.ponto(b.t, "B1");
    }
    return c.fim(4, 0.012);
  },

  mv: () => pulmao((c, o) => vesicular(c, o), fases(0.8)),
  mvd: () => pulmao((c, o) => vesicular(c, o, 0.28, 170), fases(0.8)),

  traq: () => pulmao((c, o) => bronquica(c, o, 2.85), (c) => {
    c.trecho(0.05, 1.25, "Inspiração"); c.trecho(1.25, 1.55, "Pausa"); c.trecho(1.55, 2.85, "Expiração");
  }),
  tub: () => pulmao((c, o) => bronquica(c, o, 3.45), (c) => {
    c.trecho(0.05, 1.25, "Inspiração"); c.trecho(1.25, 1.55, "Pausa"); c.trecho(1.55, 3.45, "Expiração longa");
  }),
  efb: () => pulmao((c, o) => {
    bronquica(c, o, 3.45, 0.24);
    varios(18, () => c.bate(o + entre(0.5, 1.22), [entre(600, 1000)], 0.0018, entre(0.5, 0.9), 0.01));
  }, (c) => { c.trecho(0.5, 1.22, "Estertores finos"); c.trecho(1.55, 3.45, "Expiração brônquica"); }),

  ef: () => pulmao((c, o) => {
    vesicular(c, o);
    varios(16, () => c.bate(o + entre(0.85, 1.56), [entre(500, 950)], 0.0015, entre(0.35, 0.75), 0.008));
  }, (c) => { c.trecho(0, 0.85, "Inspiração"); c.trecho(0.85, 1.56, "Estertores"); c.trecho(1.6, 2.4, "Expiração"); }),

  eg: () => pulmao((c, o) => {
    vesicular(c, o);
    varios(9, () => { const f = entre(140, 320); c.bate(o + entre(0.1, 0.8), [f, f * 1.6], 0.005, entre(0.5, 0.9), 0.03); });
    varios(5, () => { const f = entre(140, 300); c.bate(o + entre(1.7, 2.6), [f, f * 1.6], 0.005, entre(0.45, 0.8), 0.03); });
  }, (c) => { c.trecho(0.1, 0.8, "Início da inspiração"); c.trecho(1.7, 2.6, "Expiração"); }),

  sib: () => pulmao((c, o) => {
    vesicular(c, o, 0.8, 230, 1.9);
    varios(3, () => {
      const f = entre(360, 720);
      c.canta(o + 1.65 + entre(0, 0.35), o + 3.4 - entre(0, 0.4), f, f * entre(0.88, 1.1), 0.17, [1, 0.3, 0.1],
        (x, t) => borda(0.08)(x, t) * (0.75 + 0.25 * Math.sin(2 * Math.PI * 3 * t)));
    });
  }, (c) => { c.trecho(0, 1.6, "Inspiração"); c.trecho(1.65, 3.4, "Sibilos na expiração"); }),

  ron: () => pulmao((c, o, k) => {
    vesicular(c, o, 0.7);
    const e: Env = (x, t) => borda(0.1)(x, t) * (0.6 + 0.4 * Math.abs(Math.sin(2 * Math.PI * 6 * t + k)));
    c.canta(o + 1.65, o + 3.2, entre(120, 150), entre(110, 140), 0.13, HARM, e);
    c.canta(o + 0.45, o + 1.45, entre(140, 170), entre(140, 170), 0.08, HARM, e);
  }, (c) => { c.trecho(0.45, 1.45, "Roncos (inspiração)"); c.trecho(1.65, 3.2, "Roncos (expiração)"); }),

  est: () => pulmao((c, o) => {
    const e = c.env();
    c.desenha(e, o + 0.05, o + 1.5, (x) => borda(0.1)(x, 0));
    c.desenha(e, o + 1.6, o + 2.9, (x) => 0.7 * borda(0.1)(x, 0) * (1 - x));
    c.canta(o + 0.1, o + 1.45, 880, 1000, 0.28, [1, 0.55, 0.35, 0.2],
      (x, t) => borda(0.12)(x, t) * (0.75 + 0.25 * Math.sin(2 * Math.PI * 28 * t)));
    c.mistura(faixa(c.n, 700, 0.8), e, 0.3);
  }, (c) => { c.trecho(0.1, 1.45, "Estridor inspiratório"); c.trecho(1.6, 2.9, "Expiração"); }),

  gra: () => pulmao((c, o) => {
    vesicular(c, o);
    varios(6, () => c.bate(o + entre(0.8, 1.5), [entre(550, 900)], 0.0015, entre(0.3, 0.6), 0.008));
    c.canta(o + 1.05, o + 1.3, 270, 250, 0.3, [1, 0.5, 0.3], borda(0.2));
  }, (c) => { c.ponto(1.05, "Grasnido"); c.trecho(0, 1.6, "Inspiração"); c.trecho(1.6, 2.4, "Expiração"); }),

  atpl: () => pulmao((c, o) => {
    vesicular(c, o, 0.8);
    const e = c.env();
    for (const [t0, t1] of [[0.8, 1.56], [1.62, 2.35]]) {
      let t = o + t0;
      while (t < o + t1) { const d = entre(0.012, 0.024), g = entre(0.5, 1); c.desenha(e, t, t + d, (x) => Math.sin(Math.PI * x) * g); t += d + entre(0.012, 0.045); }
    }
    c.mistura(faixa(c.n, 380, 1), e, 0.75);
  }, (c) => { c.trecho(0.8, 1.56, "Fim da inspiração"); c.trecho(1.62, 2.35, "Início da expiração"); }),
};
