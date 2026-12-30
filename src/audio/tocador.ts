import { useSyncExternalStore } from "react";
import { porId } from "../conteudo";
import { comFrequencia, SINTESE, type Som } from "./sintese";

/* Um único tocador para o app inteiro: iniciar um som para o anterior. */

let ctx: AudioContext | undefined;
let ganho: GainNode;
let contato: GainNode;
let fonte: { no: AudioBufferSourceNode; borda: GainNode } | null = null;
let pedido = 0;
let volume = 1;

export interface Estado { chave: string | null; som: Som | null; erro: string | null; inicio: number }
let estado: Estado = { chave: null, som: null, erro: null, inicio: 0 };
const ouvintes = new Set<() => void>();
const muda = (e: Partial<Estado>) => { estado = { ...estado, ...e }; ouvintes.forEach((f) => f()); };

export const useTocador = () =>
  useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => estado);

function contexto() {
  if (!ctx) {
    // No iPhone, sem isto o som some quando a chave lateral está no silencioso.
    const sessao = (navigator as { audioSession?: { type: string } }).audioSession;
    if (sessao) sessao.type = "playback";
    ctx = new AudioContext();
    ganho = ctx.createGain();
    ganho.gain.value = volume;
    // Acima do volume normal, segura os picos em vez de distorcer.
    const teto = ctx.createDynamicsCompressor();
    teto.threshold.value = -2; teto.knee.value = 0; teto.ratio.value = 20; teto.attack.value = 0.001; teto.release.value = 0.08;
    ganho.connect(teto).connect(ctx.destination);
    contato = ctx.createGain();
    contato.connect(ganho);
  }
  if (ctx.state !== "running") void ctx.resume();
  return ctx;
}

export const tempo = () => ctx?.currentTime ?? 0;
export function ajustaVolume(v: number) { volume = v; if (ctx) ganho.gain.value = v; }

/** Quanto do som chega ao estetoscópio: muda com o ponto e com a distância dele. */
export function ajustaContato(v: number) { if (ctx) contato.gain.setTargetAtTime(v, ctx.currentTime, 0.04); }

export function para() {
  pedido++;
  if (fonte && ctx) {
    // Descida rápida: cortar a onda no meio faz um estalo.
    const { no, borda } = fonte, t = ctx.currentTime;
    borda.gain.setTargetAtTime(0, t, 0.006);
    no.stop(t + 0.04);
  }
  fonte = null;
  if (estado.chave || estado.erro) muda({ chave: null, erro: null });
}

// Sem isto o som continua em repetição com a tela apagada ou em outro aplicativo.
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) para(); });

/** Prepara uma versão do som: gravação licenciada, quando existe, ou síntese. */
export async function prepara(id: string, fc?: number): Promise<Som> {
  const g = porId[id].gravacoes;
  if (!g.length) return fc ? comFrequencia(id, fc) : SINTESE[id]();
  const r = await fetch(`audio/${g[Math.floor(Math.random() * g.length)].arquivo}`);
  if (!r.ok) throw new Error("áudio indisponível");
  const b = await contexto().decodeAudioData(await r.arrayBuffer());
  const dados = new Float32Array(b.getChannelData(0));
  return { dados, sr: b.sampleRate, janela: Math.min(porId[id].categoria === "cardiaco" ? 4 : 8, b.duration), eventos: [] };
}

export async function toca(chave: string, som: Som | Promise<Som>, intensidade = 1) {
  para();
  const meu = pedido;
  try {
    const c = contexto();
    const s = await som;
    if (meu !== pedido) return;
    const buf = c.createBuffer(1, s.dados.length, s.sr);
    buf.copyToChannel(s.dados, 0);
    const no = c.createBufferSource(), borda = c.createGain();
    no.buffer = buf;
    no.loop = true;
    no.connect(borda).connect(contato);
    borda.gain.setValueAtTime(0, c.currentTime);
    borda.gain.linearRampToValueAtTime(1, c.currentTime + 0.012);
    contato.gain.cancelScheduledValues(c.currentTime);
    contato.gain.setValueAtTime(intensidade, c.currentTime);
    no.start();
    fonte = { no, borda };
    muda({ chave, som: s, erro: null, inicio: c.currentTime });
  } catch {
    if (meu === pedido) muda({ chave: null, erro: "Não foi possível tocar este som. Toque de novo." });
  }
}

/** Tom grave para conferir se o fone reproduz B3 e B4. */
export function tomGrave(): Som {
  const sr = 22050, n = sr * 2, dados = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = (i / sr) % 1;
    dados[i] = 0.5 * Math.sin(2 * Math.PI * 50 * t) * Math.min(1, t / 0.05, Math.max(0, (0.6 - t) / 0.05));
  }
  return { dados, sr, janela: 2, eventos: [] };
}
