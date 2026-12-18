// Ações do membro e do líder. Tudo vira escrita em documentos próprios (cifrados e assinados).
import {
  idValido,
  LIMITES,
  montarGab,
  montarProgramacao,
  montarTema,
  valoresDoGab,
  valoresDoTema,
  type GabTema,
  type MetaTema,
  type Tema,
} from "./conteudo.ts";
import { idAleatorio } from "./crypto.ts";
import { agora, valor, type Doc } from "./doc.ts";
import type { Motor } from "./motor.ts";
import {
  aprovacao,
  CORES_GRUPO,
  distribuir,
  montarGrupos,
  montarVivo,
  zerado,
  type Grupo,
  type ValorPlacar,
} from "./visao.ts";

export const MAX_RESPOSTA = 500;
export const MAX_RESPOSTA_LIDER = 1500;

function meuPid(m: Motor): string {
  if (!m.eu) throw new Error("Sem membro neste aparelho");
  return m.eu.pid;
}

// ---------------------------------------------------------------------------
// Membro

/** Inscreve (ou cancela a inscrição) num tema. O líder aprova depois. */
export function inscrever(m: Motor, temaId: string, sim: boolean): void {
  m.escrever(m.t.perfil(meuPid(m)), { [`insc:${temaId}`]: sim });
}

/** Resposta de uma pergunta (alternativa escolhida ou texto). Só o membro e os líderes leem. */
export function responder(m: Motor, temaId: string, passoId: string, r: { o?: number; t?: string }): void {
  const v: { o?: number; t?: string } = {};
  if (typeof r.o === "number") v.o = r.o;
  if (typeof r.t === "string") v.t = r.t.slice(0, MAX_RESPOSTA);
  m.escrever(m.t.priv(meuPid(m)), { [`r:${temaId}:${passoId}`]: v });
}

/** Último acesso (no máximo uma escrita a cada 30 minutos). */
export function registrarVisita(m: Motor): void {
  if (!m.eu || m.papel !== "jogador") return;
  const perfil = m.doc(m.t.perfil(m.eu.pid));
  if (!perfil?.p) return;
  const ultimo = perfil.visto?.[0] ?? 0;
  if (Date.now() - ultimo > 30 * 60_000) m.escrever(m.t.perfil(m.eu.pid), { visto: Date.now() });
}

export function atualizarPerfil(m: Motor, nome: string, cor: string): void {
  if (!m.eu) return;
  const p = valor<Record<string, unknown>>(m.doc(m.t.perfil(m.eu.pid)), "p");
  if (!p) return;
  m.escrever(m.t.perfil(m.eu.pid), { p: { ...p, nome, cor } });
}

/** Foto do personagem (já reduzida) ou null para tirar. */
export function definirFoto(m: Motor, foto: string | null): void {
  if (!m.eu) return;
  m.escrever(m.t.perfil(m.eu.pid), { foto });
}

// ---------------------------------------------------------------------------
// Líder: programação e temas

export function renomearCelula(m: Motor, nome: string): void {
  m.escrever(m.t.cfg, { nome: nome.trim().slice(0, 60) });
}

export function salvarRegras(m: Motor, maxTemas: number): void {
  m.escrever(m.t.cont, { regras: { maxTemas: Math.max(0, Math.min(LIMITES.temas, Math.round(maxTemas))) } });
}

export function mostrarPlacar(m: Motor, visivel: boolean): void {
  m.escrever(m.t.cont, { placar: { visivel } });
}

export function tituloDoEncontro(m: Motor, titulo: string): void {
  m.escrever(m.t.cont, { titulo: titulo.trim().slice(0, LIMITES.titulo) });
}

export function ordenarTemas(m: Motor, ids: string[]): void {
  m.escrever(m.t.cont, { ordem: ids.filter(idValido) });
}

export function novoIdTema(): string {
  return `t${idAleatorio(5)}`;
}

export function novoIdPasso(): string {
  return `p${idAleatorio(5)}`;
}

/** Salva um tema inteiro (e as respostas só dos líderes). Passos tirados da lista são apagados. */
export function salvarTema(m: Motor, tema: Tema, gab: GabTema): void {
  const topico = m.t.tema(tema.id);
  const antigo = m.doc(topico);
  const valores = valoresDoTema(tema);
  if (antigo)
    for (const k of Object.keys(antigo)) if (k.startsWith("p:") && !(k in valores) && antigo[k][2] !== null) valores[k] = null;
  m.escrever(topico, valores);
  const gabTopico = m.t.gab(tema.id);
  const gabAntigo = montarGab(m.doc(gabTopico));
  const gv = valoresDoGab(gab);
  for (const k of Object.keys(gabAntigo.certa)) if (!(`c:${k}` in gv)) gv[`c:${k}`] = null;
  for (const k of Object.keys(gabAntigo.preparada)) if (!(`r:${k}` in gv)) gv[`r:${k}`] = null;
  if (Object.keys(gv).length) m.escrever(gabTopico, gv);
  const prog = montarProgramacao(m.doc(m.t.cont));
  if (!prog.ordem.includes(tema.id)) ordenarTemas(m, [...prog.ordem, tema.id]);
}

export function apagarTema(m: Motor, id: string): void {
  m.escrever(m.t.tema(id), { apagado: true });
  const prog = montarProgramacao(m.doc(m.t.cont));
  ordenarTemas(
    m,
    prog.ordem.filter((x) => x !== id),
  );
}

/** Inscrições abertas ou fechadas num tema. */
export function abrirInscricoes(m: Motor, temaId: string, abertas: boolean): void {
  const tema = montarTema(temaId, m.doc(m.t.tema(temaId)));
  if (!tema) return;
  const meta: MetaTema = {
    titulo: tema.titulo,
    descricao: tema.descricao,
    img: tema.img,
    palestrante: tema.palestrante,
    horario: tema.horario,
    vagas: tema.vagas,
    abertas,
    versiculos: tema.versiculos,
  };
  m.escrever(m.t.tema(temaId), { meta });
}

/** Guarda uma imagem já reduzida e devolve a referência para usar no tema ("u:<id>"). */
export function salvarImagem(m: Motor, dataUrl: string): string {
  const id = `i${idAleatorio(6)}`;
  m.escrever(m.t.img(id), { d: dataUrl });
  return `u:${id}`;
}

// ---------------------------------------------------------------------------
// Líder: sessões ao vivo

function vivoAtual(m: Motor, temaId: string) {
  return montarVivo(m.doc(m.t.vivo(temaId)), zerado(m.doc(m.t.cfg)));
}

/** Abre uma sessão nova do tema (para o próximo grupo, por exemplo). Devolve o id da sessão. */
export function abrirSessao(m: Motor, temaId: string, grupo: string | null = null): string {
  const v = vivoAtual(m, temaId);
  const id = idAleatorio(6);
  m.escrever(m.t.vivo(temaId), { s: { id, n: v.numero + 1, grupo }, estado: "espera", passo: null });
  return id;
}

/** Sessão em que as próximas aprovações entram (abre uma nova se não houver ou se a última acabou). */
export function sessaoParaAprovar(m: Motor, temaId: string): string {
  const v = vivoAtual(m, temaId);
  if (v.sessao && v.estado !== "fim") return v.sessao;
  return abrirSessao(m, temaId);
}

export function definirGrupoDaSessao(m: Motor, temaId: string, grupo: string | null): void {
  const v = vivoAtual(m, temaId);
  if (!v.sessao) return;
  m.escrever(m.t.vivo(temaId), { s: { id: v.sessao, n: v.numero, grupo } });
}

export function comecar(m: Motor, temaId: string, primeiroPasso: string | null): void {
  sessaoParaAprovar(m, temaId);
  m.escrever(m.t.vivo(temaId), { estado: "aovivo", passo: primeiroPasso });
}

export function irParaPasso(m: Motor, temaId: string, passoId: string): void {
  m.escrever(m.t.vivo(temaId), { passo: passoId, estado: "aovivo" });
}

/** Revela a resposta na sessão atual: alternativa certa e/ou texto do líder. */
export function revelar(m: Motor, temaId: string, passoId: string, r: { c?: number; r?: string }): void {
  const v = vivoAtual(m, temaId);
  if (!v.sessao) return;
  const val: { c?: number; r?: string } = {};
  if (typeof r.c === "number") val.c = r.c;
  if (r.r?.trim()) val.r = r.r.trim().slice(0, MAX_RESPOSTA_LIDER);
  m.escrever(m.t.vivo(temaId), { [`rev:${v.sessao}:${passoId}`]: val });
}

export function esconderRevelacao(m: Motor, temaId: string, passoId: string): void {
  const v = vivoAtual(m, temaId);
  if (v.sessao) m.escrever(m.t.vivo(temaId), { [`rev:${v.sessao}:${passoId}`]: null });
}

/**
 * "Esconder todas as respostas": as respostas reveladas até agora somem dos celulares desta turma
 * (pergunta da vez e resumo do fim). Os pontos continuam; o que for revelado depois aparece normalmente.
 */
export function esconderTodas(m: Motor, temaId: string): void {
  const v = vivoAtual(m, temaId);
  if (v.sessao) m.escrever(m.t.vivo(temaId), { [`oc:${v.sessao}`]: { h: 1 } });
}

/** Mostra de novo as respostas que o líder escondeu. */
export function mostrarTodas(m: Motor, temaId: string): void {
  const v = vivoAtual(m, temaId);
  if (v.sessao) m.escrever(m.t.vivo(temaId), { [`oc:${v.sessao}`]: null });
}

export function encerrar(m: Motor, temaId: string): void {
  m.escrever(m.t.vivo(temaId), { estado: "fim" });
}

/** Volta a sessão encerrada para a sala de espera (ex.: encerrou sem querer). */
export function reabrir(m: Motor, temaId: string): void {
  m.escrever(m.t.vivo(temaId), { estado: "aovivo" });
}

// ---------------------------------------------------------------------------
// Líder: aprovações

/** Aprova inscrições na sessão atual do tema (abre uma se precisar). */
export function aprovar(m: Motor, temaId: string, pids: string[]): void {
  if (!pids.length) return;
  const s = sessaoParaAprovar(m, temaId);
  const v: Record<string, unknown> = {};
  for (const pid of pids) v[`ap:${temaId}:${pid}`] = { s };
  m.escrever(m.t.aprovt(temaId), v);
}

export function recusar(m: Motor, temaId: string, pid: string): void {
  m.escrever(m.t.aprovt(temaId), { [`ap:${temaId}:${pid}`]: { nao: true } });
}

/** Volta a pessoa para "aguardando" (desfaz aprovação ou recusa). */
export function desfazerAprovacao(m: Motor, temaId: string, pid: string): void {
  m.escrever(m.t.aprovt(temaId), { [`ap:${temaId}:${pid}`]: null });
}

export function estaAprovado(m: Motor, temaId: string, pid: string): boolean {
  const a = aprovacao(m.doc(m.t.aprov), temaId, pid, zerado(m.doc(m.t.cfg)));
  return !!a && "s" in a;
}

// ---------------------------------------------------------------------------
// Líder: acertos e pontos extras

/** Marca se a resposta livre acertou (null = tira a marca). */
export function marcarAcerto(m: Motor, pid: string, temaId: string, passoId: string, ok: boolean | null): void {
  m.escrever(m.t.lider(pid), { [`ok:${temaId}:${passoId}`]: ok });
}

export function definirBonus(m: Motor, pid: string, pontos: number): void {
  m.escrever(m.t.lider(pid), { bonus: Math.max(-1000, Math.min(1000, Math.round(pontos))) });
}

/** Publica o placar calculado (só o que mudou). */
export function publicarPlacar(m: Motor, valores: Map<string, ValorPlacar>): void {
  const atual = m.doc(m.t.placar);
  const z = zerado(m.doc(m.t.cfg));
  const mudou: Record<string, unknown> = {};
  for (const [pid, v] of valores) {
    const e = atual?.[`p:${pid}`];
    const antes = e && e[0] >= z ? (e[2] as Partial<ValorPlacar> | null) : null;
    if (!antes || antes.pts !== v.pts || antes.ac !== v.ac) mudou[`p:${pid}`] = v;
  }
  if (Object.keys(mudou).length) m.escrever(m.t.placar, mudou);
}

// ---------------------------------------------------------------------------
// Líder: grupos

export function ativarGrupos(m: Motor, ativo: boolean): void {
  const g = montarGrupos(m.doc(m.t.grupos));
  const valores: Record<string, unknown> = { ativo };
  if (ativo && !g.lista.length) valores.lista = gruposPadrao(4);
  m.escrever(m.t.grupos, valores);
}

export function gruposPadrao(n: number): Grupo[] {
  return Array.from({ length: n }, (_, i) => ({ id: `g${i + 1}`, nome: `Grupo ${i + 1}`, cor: CORES_GRUPO[i % CORES_GRUPO.length] }));
}

/** Troca a lista de grupos (quantidade e nomes). Quem estava num grupo que sumiu fica sem grupo. */
export function definirGrupos(m: Motor, lista: Grupo[]): void {
  const doc = m.doc(m.t.grupos);
  const ids = new Set(lista.map((g) => g.id));
  const valores: Record<string, unknown> = { lista };
  if (doc)
    for (const k of Object.keys(doc)) {
      const v = doc[k][2];
      if (k.startsWith("g:") && typeof v === "string" && !ids.has(v)) valores[k] = null;
    }
  m.escrever(m.t.grupos, valores);
}

export function moverParaGrupo(m: Motor, pid: string, grupo: string | null): void {
  m.escrever(m.t.grupos, { [`g:${pid}`]: grupo });
}

/** Sorteia todo mundo nos grupos, com tamanhos parecidos. */
export function sortearGrupos(m: Motor, pids: string[]): void {
  const g = montarGrupos(m.doc(m.t.grupos));
  const lista = g.lista.length ? g.lista : gruposPadrao(4);
  const mapa = distribuir(
    pids,
    lista.map((x) => x.id),
  );
  const valores: Record<string, unknown> = { ativo: true, lista };
  for (const [pid, grupo] of mapa) valores[`g:${pid}`] = grupo;
  m.escrever(m.t.grupos, valores);
}

// ---------------------------------------------------------------------------
// Líder: começar de novo

/**
 * "Nova Célula da Visão": inscrições, aprovações, respostas, sessões e pontos de antes deixam de valer.
 * Temas, grupos e membros continuam.
 */
export function novaCelulaDaVisao(m: Motor): void {
  m.escrever(m.t.cfg, { zerado: agora() });
  for (const id of m.docsDo("vivo").keys()) m.escrever(m.t.vivo(id), { s: null, estado: null, passo: null });
}

export function docVazio(d: Doc | undefined): boolean {
  return !d || Object.keys(d).length === 0;
}
