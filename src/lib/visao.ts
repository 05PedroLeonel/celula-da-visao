// Visões derivadas (funções puras): inscrições, sessões ao vivo, grupos, pontos e placar.
// O aparelho do membro e o do líder usam exatamente as mesmas regras.
//
// Sessões: o mesmo tema pode ser apresentado várias vezes (um grupo de cada vez). Cada vez é uma
// "sessão" do tema. Quando o líder aprova uma inscrição, ela entra na sessão atual daquele tema;
// quem já participou de uma sessão anterior aparece como "concluído".
import type { GabTema, Passo, Programacao, Tema } from "./conteudo.ts";
import { idValido } from "./conteudo.ts";
import { valor, type Doc, type Entrada } from "./doc.ts";

// ---------------------------------------------------------------------------
// Zeramento: "Nova Célula da Visão" faz tudo o que veio antes deixar de valer.

export const zerado = (cfg: Doc | undefined): number => {
  const z = valor<number>(cfg, "zerado");
  return typeof z === "number" && Number.isFinite(z) ? z : 0;
};

/** Entrada válida depois do zeramento (e não apagada). */
const vale = (e: Entrada | undefined, z: number): e is Entrada => !!e && e[0] >= z && e[2] !== null && e[2] !== undefined;

// ---------------------------------------------------------------------------
// Grupos

export interface Grupo {
  id: string;
  nome: string;
  cor: string;
}

export interface Grupos {
  ativo: boolean;
  lista: Grupo[];
  /** pid -> id do grupo */
  de: Map<string, string>;
}

export const CORES_GRUPO = ["#3DB876", "#FFFFFF", "#5FD3E8", "#FFD166", "#FF8A65", "#B39DDB", "#94DBB5", "#9E9E9E"];

/** Cores já guardadas nas salas que mudaram de tom (o verde neon antigo e o azul-marinho de um teste). */
const CORES_ANTIGAS: Record<string, string> = {
  "#00E067": "#3DB876",
  "#7DFFB6": "#94DBB5",
  "#0B1F4A": "#3DB876",
};

/** A cor que aparece na tela (troca as cores antigas pelas novas, sem mexer no que está guardado). */
export const corVisivel = (cor: string): string => CORES_ANTIGAS[cor.toUpperCase()] ?? cor;

export function montarGrupos(doc: Doc | undefined): Grupos {
  const ativo = valor<boolean>(doc, "ativo") === true;
  const bruto = valor<unknown>(doc, "lista");
  const lista: Grupo[] = [];
  if (Array.isArray(bruto)) {
    for (const g of bruto.slice(0, 12)) {
      const x = g as Partial<Grupo>;
      if (!idValido(x?.id)) continue;
      lista.push({
        id: x.id,
        nome: typeof x.nome === "string" && x.nome.trim() ? x.nome.slice(0, 30) : "Grupo",
        cor: typeof x.cor === "string" && /^#[0-9A-Fa-f]{6}$/.test(x.cor) ? corVisivel(x.cor) : CORES_GRUPO[lista.length % CORES_GRUPO.length],
      });
    }
  }
  const ids = new Set(lista.map((g) => g.id));
  const de = new Map<string, string>();
  if (doc)
    for (const k of Object.keys(doc)) {
      if (!k.startsWith("g:")) continue;
      const v = doc[k][2];
      if (typeof v === "string" && ids.has(v)) de.set(k.slice(2), v);
    }
  return { ativo, lista, de };
}

/** Distribui as pessoas nos grupos, em ordem aleatória e com tamanhos parecidos. */
export function distribuir(pids: string[], grupos: string[], aleatorio: () => number = Math.random): Map<string, string> {
  const embaralhados = [...pids];
  for (let i = embaralhados.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [embaralhados[i], embaralhados[j]] = [embaralhados[j], embaralhados[i]];
  }
  const out = new Map<string, string>();
  if (!grupos.length) return out;
  embaralhados.forEach((pid, i) => out.set(pid, grupos[i % grupos.length]));
  return out;
}

// ---------------------------------------------------------------------------
// Sessões ao vivo

export type EstadoSessao = "espera" | "aovivo" | "fim";

export interface Revelado {
  /** alternativa certa (perguntas com alternativas) */
  c?: number;
  /** resposta enviada pelo líder */
  r?: string;
  t: number;
}

export interface Vivo {
  /** id da sessão atual (null = nenhuma sessão aberta) */
  sessao: string | null;
  /** 1ª, 2ª, 3ª vez que o tema é apresentado */
  numero: number;
  /** grupo desta sessão (opcional) */
  grupo: string | null;
  estado: EstadoSessao | null;
  passo: string | null;
  /** "sessao:passo" -> revelado */
  revelados: Map<string, Revelado>;
  /** sessão -> momento em que o líder escondeu as respostas reveladas até ali (os pontos continuam) */
  ocultas: Map<string, number>;
}

const ESTADOS: EstadoSessao[] = ["espera", "aovivo", "fim"];

export function montarVivo(doc: Doc | undefined, z: number): Vivo {
  const vazio: Vivo = { sessao: null, numero: 0, grupo: null, estado: null, passo: null, revelados: new Map(), ocultas: new Map() };
  if (!doc) return vazio;
  const s = doc.s;
  const revelados = new Map<string, Revelado>();
  const ocultas = new Map<string, number>();
  for (const k of Object.keys(doc)) {
    if (k.startsWith("oc:") && vale(doc[k], z) && doc[k][2]) ocultas.set(k.slice(3), doc[k][0]);
    if (!k.startsWith("rev:") || !vale(doc[k], z)) continue;
    const v = doc[k][2] as { c?: unknown; r?: unknown };
    const r: Revelado = { t: doc[k][0] };
    if (typeof v?.c === "number" && v.c >= 0 && v.c < 6) r.c = v.c;
    if (typeof v?.r === "string" && v.r.trim()) r.r = v.r.slice(0, 1500);
    revelados.set(k.slice(4), r);
  }
  if (!vale(s, z)) return { ...vazio, revelados, ocultas };
  const sv = s[2] as { id?: unknown; n?: unknown; grupo?: unknown };
  if (!idValido(sv?.id)) return { ...vazio, revelados, ocultas };
  const estado = vale(doc.estado, z) && ESTADOS.includes(doc.estado[2] as EstadoSessao) ? (doc.estado[2] as EstadoSessao) : "espera";
  const passo = vale(doc.passo, z) && idValido(doc.passo[2]) ? doc.passo[2] : null;
  return {
    sessao: sv.id,
    numero: typeof sv.n === "number" ? sv.n : 1,
    grupo: idValido(sv.grupo) ? sv.grupo : null,
    estado,
    passo,
    revelados,
    ocultas,
  };
}

export const revelado = (v: Vivo, sessao: string | null | undefined, passoId: string): Revelado | undefined =>
  sessao ? v.revelados.get(`${sessao}:${passoId}`) : undefined;

/** O líder escondeu esta resposta dos celulares ("Esconder todas")? Os pontos continuam valendo. */
export function escondida(v: Vivo, sessao: string | null | undefined, rev: Revelado | undefined): boolean {
  if (!sessao || !rev) return false;
  const ate = v.ocultas.get(sessao);
  return ate !== undefined && rev.t <= ate;
}

/** A resposta que os celulares mostram: a revelada, a não ser que o líder tenha escondido depois. */
export function reveladoVisivel(v: Vivo, sessao: string | null | undefined, passoId: string): Revelado | undefined {
  const rev = revelado(v, sessao, passoId);
  return escondida(v, sessao, rev) ? undefined : rev;
}

// ---------------------------------------------------------------------------
// Membro

export interface PerfilPublico {
  nome: string;
  cor: string;
  criadoEm: number;
}

export interface DocsDoMembro {
  perfil?: Doc;
  priv?: Doc;
  lider?: Doc;
}

export interface VisaoMembro {
  pid: string;
  nome: string;
  cor: string;
  foto: string | null;
  criadoEm: number;
  visto?: number;
  /** temas em que está inscrito (depois do zeramento) */
  inscritos: Set<string>;
  grupo: string | null;
}

export function fotoValida(x: unknown): string | null {
  return typeof x === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x) && x.length < 40_000 ? x : null;
}

export function montarMembro(pid: string, perfil: Doc | undefined, z: number, grupos: Grupos): VisaoMembro {
  const p = valor<PerfilPublico>(perfil, "p");
  const inscritos = new Set<string>();
  if (perfil)
    for (const k of Object.keys(perfil)) {
      if (k.startsWith("insc:") && vale(perfil[k], z) && perfil[k][2] === true) inscritos.add(k.slice(5));
    }
  return {
    pid,
    nome: typeof p?.nome === "string" && p.nome.trim() ? p.nome.slice(0, 24) : "Sem nome",
    cor: typeof p?.cor === "string" && /^#[0-9A-Fa-f]{6}$/.test(p.cor) ? corVisivel(p.cor) : "#3DB876",
    foto: fotoValida(valor(perfil, "foto")),
    criadoEm: typeof p?.criadoEm === "number" ? p.criadoEm : 0,
    visto: valor<number>(perfil, "visto"),
    inscritos,
    grupo: grupos.ativo ? (grupos.de.get(pid) ?? null) : null,
  };
}

// ---------------------------------------------------------------------------
// Inscrições e aprovações

export type Aprovacao = { s: string; t: number } | { nao: true; t: number };

export function aprovacao(aprov: Doc | undefined, temaId: string, pid: string, z: number): Aprovacao | null {
  const e = aprov?.[`ap:${temaId}:${pid}`];
  if (!vale(e, z)) return null;
  const v = e[2] as { s?: unknown; nao?: unknown };
  if (v?.nao === true) return { nao: true, t: e[0] };
  if (idValido(v?.s)) return { s: v.s, t: e[0] };
  return null;
}

export type StatusTema =
  | "livre" // pode se inscrever
  | "pendente" // inscrito, aguardando o líder
  | "liberado" // aprovado na sessão atual (espera ou ao vivo)
  | "concluido" // já participou (sessão encerrada ou anterior)
  | "recusado";

export function statusNoTema(m: VisaoMembro, temaId: string, aprov: Doc | undefined, vivo: Vivo, z: number): StatusTema {
  const a = aprovacao(aprov, temaId, m.pid, z);
  if (a && "nao" in a) return m.inscritos.has(temaId) ? "recusado" : "livre";
  if (a && "s" in a) {
    if (a.s === vivo.sessao && vivo.estado !== "fim") return "liberado";
    return "concluido";
  }
  return m.inscritos.has(temaId) ? "pendente" : "livre";
}

/** Sessão em que o membro participa (ou participou) do tema. */
export function sessaoDoMembro(aprov: Doc | undefined, temaId: string, pid: string, z: number): string | null {
  const a = aprovacao(aprov, temaId, pid, z);
  return a && "s" in a ? a.s : null;
}

/** Inscritos que ocupam vaga (inscritos e não recusados). */
export function ocupadas(membros: VisaoMembro[], temaId: string, aprov: Doc | undefined, z: number): number {
  let n = 0;
  for (const m of membros) {
    if (!m.inscritos.has(temaId)) continue;
    const a = aprovacao(aprov, temaId, m.pid, z);
    if (!(a && "nao" in a)) n++;
  }
  return n;
}

/** Pode se inscrever em mais um tema? (regra "até N temas") */
export function podeEscolherMais(m: VisaoMembro, prog: Programacao, temasExistentes: Set<string>): boolean {
  if (!prog.maxTemas) return true;
  let n = 0;
  for (const id of m.inscritos) if (temasExistentes.has(id)) n++;
  return n < prog.maxTemas;
}

// ---------------------------------------------------------------------------
// Respostas e pontos

export interface Resposta {
  /** alternativa escolhida */
  o?: number;
  /** resposta escrita */
  t?: string;
  quando: number;
}

export function resposta(priv: Doc | undefined, temaId: string, passoId: string, z: number): Resposta | null {
  const e = priv?.[`r:${temaId}:${passoId}`];
  if (!vale(e, z)) return null;
  const v = e[2] as { o?: unknown; t?: unknown };
  const r: Resposta = { quando: e[0] };
  if (typeof v?.o === "number" && v.o >= 0 && v.o < 6) r.o = v.o;
  if (typeof v?.t === "string" && v.t.trim()) r.t = v.t.slice(0, 500);
  return r.o === undefined && r.t === undefined ? null : r;
}

/** Acerto marcado pelo líder numa resposta livre (true, false ou sem marca). */
export function marca(lider: Doc | undefined, temaId: string, passoId: string, z: number): boolean | null {
  const e = lider?.[`ok:${temaId}:${passoId}`];
  return vale(e, z) && typeof e[2] === "boolean" ? e[2] : null;
}

export function bonus(lider: Doc | undefined, z: number): number {
  const e = lider?.bonus;
  return vale(e, z) && typeof e[2] === "number" && Number.isFinite(e[2]) ? Math.max(-1000, Math.min(1000, Math.round(e[2]))) : 0;
}

export interface ResultadoPasso {
  passo: Passo;
  resposta: Resposta | null;
  /** null = ainda não dá para saber (não revelada / não marcada) */
  acertou: boolean | null;
  pontos: number;
}

/**
 * Resultado de uma pergunta para um membro.
 * Alternativas: vale depois que o líder revela a resposta na sessão do membro.
 * Livre: vale quando o líder marca que acertou.
 */
export function resultadoPasso(
  passo: Passo,
  temaId: string,
  sessao: string | null,
  vivo: Vivo,
  docs: DocsDoMembro,
  gab: GabTema | undefined,
  z: number,
): ResultadoPasso {
  const r = resposta(docs.priv, temaId, passo.id, z);
  if (passo.tipo === "alternativas") {
    const rev = revelado(vivo, sessao, passo.id);
    if (!rev) return { passo, resposta: r, acertou: null, pontos: 0 };
    const certa = rev.c ?? gab?.certa[passo.id];
    const acertou = r?.o !== undefined && certa !== undefined ? r.o === certa : false;
    return { passo, resposta: r, acertou, pontos: acertou ? passo.pontos : 0 };
  }
  if (passo.tipo === "livre") {
    const mk = marca(docs.lider, temaId, passo.id, z);
    return { passo, resposta: r, acertou: mk, pontos: mk ? passo.pontos : 0 };
  }
  return { passo, resposta: r, acertou: null, pontos: 0 };
}

export interface Pontuacao {
  pts: number;
  acertos: number;
  porTema: Map<string, number>;
  bonus: number;
}

export function pontuacao(
  pid: string,
  temas: Tema[],
  vivos: Map<string, Vivo>,
  aprov: Doc | undefined,
  docs: DocsDoMembro,
  gabs: Map<string, GabTema>,
  z: number,
): Pontuacao {
  const porTema = new Map<string, number>();
  let pts = 0;
  let acertos = 0;
  for (const t of temas) {
    const sessao = sessaoDoMembro(aprov, t.id, pid, z);
    const vivo = vivos.get(t.id) ?? montarVivo(undefined, z);
    let soma = 0;
    for (const p of t.passos) {
      if (p.pontos <= 0 || (p.tipo !== "alternativas" && p.tipo !== "livre")) continue;
      if (p.tipo === "alternativas" && !sessao) continue;
      const r = resultadoPasso(p, t.id, sessao, vivo, docs, gabs.get(t.id), z);
      if (r.acertou) {
        soma += r.pontos;
        acertos++;
      }
    }
    if (soma) porTema.set(t.id, soma);
    pts += soma;
  }
  const b = bonus(docs.lider, z);
  return { pts: pts + b, acertos, porTema, bonus: b };
}

// ---------------------------------------------------------------------------
// Placar (publicado pelos líderes, para todo mundo ver)

export interface ValorPlacar {
  pts: number;
  ac: number;
}

export function lerPlacar(doc: Doc | undefined, z: number): Map<string, ValorPlacar> {
  const out = new Map<string, ValorPlacar>();
  if (!doc) return out;
  for (const k of Object.keys(doc)) {
    if (!k.startsWith("p:") || !vale(doc[k], z)) continue;
    const v = doc[k][2] as Partial<ValorPlacar>;
    if (typeof v?.pts === "number" && Number.isFinite(v.pts))
      out.set(k.slice(2), { pts: Math.round(v.pts), ac: typeof v.ac === "number" ? Math.round(v.ac) : 0 });
  }
  return out;
}

export interface LinhaPlacar {
  pid: string;
  nome: string;
  cor: string;
  foto: string | null;
  grupo: string | null;
  pts: number;
  ac: number;
  posicao: number;
}

export function ranking(membros: VisaoMembro[], valores: Map<string, ValorPlacar>): LinhaPlacar[] {
  const linhas = membros.map((m) => {
    const v = valores.get(m.pid);
    return { pid: m.pid, nome: m.nome, cor: m.cor, foto: m.foto, grupo: m.grupo, pts: v?.pts ?? 0, ac: v?.ac ?? 0, posicao: 0 };
  });
  linhas.sort((a, b) => b.pts - a.pts || b.ac - a.ac || a.nome.localeCompare(b.nome, "pt-BR"));
  // empate = mesma posição
  linhas.forEach((l, i) => {
    const ant = linhas[i - 1];
    l.posicao = ant && ant.pts === l.pts && ant.ac === l.ac ? ant.posicao : i + 1;
  });
  return linhas;
}

export interface PlacarGrupo {
  grupo: Grupo;
  total: number;
  linhas: LinhaPlacar[];
  /** quem fez mais pontos no grupo (pode haver empate) */
  vencedores: LinhaPlacar[];
}

export function placarPorGrupo(linhas: LinhaPlacar[], grupos: Grupos): PlacarGrupo[] {
  const out = grupos.lista.map((g) => {
    const doGrupo = linhas.filter((l) => l.grupo === g.id);
    const total = doGrupo.reduce((s, l) => s + l.pts, 0);
    const max = doGrupo.length ? doGrupo[0].pts : 0;
    const vencedores = doGrupo.length && max > 0 ? doGrupo.filter((l) => l.pts === max) : [];
    return { grupo: g, total, linhas: doGrupo, vencedores };
  });
  return out.sort((a, b) => b.total - a.total);
}
