// A célula: link, chaves dos líderes e os "cofres" que as senhas de líder abrem.
//
// Link: .../#c=<chave da célula (32 bytes)>.<impressão da chave de assinatura dos líderes (16 bytes)>
// - a chave da célula cifra o que é público dentro da célula (mapa, conteúdo);
// - a impressão fixa quem são os líderes: ninguém consegue se passar por líder trocando a configuração;
// - cada senha de líder abre um cofre (PBKDF2 + AES-GCM) com as chaves privadas dos líderes.
//   Pode haver várias senhas (um cofre para cada), todas abrindo as mesmas chaves.
//   A senha nunca fica no código nem trafega: só quem a digita consegue abrir o cofre.
// - senhas gerais (ex.: a de "líder central", que muita gente pode saber) ficam em outros cofres,
//   que NÃO guardam as chaves dos líderes: servem só para liberar a criação de salas temporárias.
// - "cofre da célula": numa sala criada, as chaves dos líderes da sala também ficam cifradas com a
//   chave só dos líderes da célula padrão. Assim qualquer líder da célula (com a própria senha pessoal)
//   abre o painel da sala, sem depender de qual senha pessoal foi usada para criar.
import { b64u, deB64u, deUtf8, hex, juntar, utf8, type Bytes } from "./b64.ts";
import * as C from "./crypto.ts";
import { programacaoInicial, temasBasicos, valoresDoGab, valoresDoTema } from "./conteudo.ts";
import { agora, valor, type Doc } from "./doc.ts";
import { selar, type Envelope } from "./envelope.ts";
import { topicos } from "./topicos.ts";

export const NS = "celula-visao/v1";

export interface Celula {
  token: string;
  chave: Bytes;
  fp: Bytes;
  id: string;
  base: string;
}

export async function abrirToken(token: string): Promise<Celula> {
  const m = /^([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{22})$/.exec(token.trim());
  if (!m) throw new Error("Link da célula inválido");
  const chave = deB64u(m[1]);
  const fp = deB64u(m[2]);
  const id = hex(await C.sha256(utf8(`${NS}|celula|${m[1]}`))).slice(0, 24);
  return { token: `${m[1]}.${m[2]}`, chave, fp, id, base: `${NS}/${id}` };
}

export function tokenDoEndereco(hash: string): string | null {
  const m = /[#&]c=([A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{22})/.exec(hash);
  return m ? m[1] : null;
}

export function chaveDaCelula(celula: Celula): Promise<CryptoKey> {
  return C.hkdfAes(celula.chave, utf8(celula.id), "celula");
}

export interface ChavesPublicasLider {
  sig: JsonWebKey;
  dh: JsonWebKey;
}
export interface SegredosLider {
  sig: JsonWebKey;
  dh: JsonWebKey;
  /** chave simétrica só dos líderes (gabarito) */
  lk: string;
}
export interface Cofre {
  sal: string;
  iv: string;
  ct: string;
  it: number;
  /** 1 = a senha é comparada sem espaços, acentos ou maiúsculas ("Maria Silva" = "mariasilva") */
  n?: 1;
}

/** Senha "do jeito que a pessoa digita no celular": sem espaços, sem acentos e minúscula. */
export function normalizarSenha(senha: string): string {
  return senha
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

export const ITERACOES_COFRE = 600_000;

async function chaveDoCofre(celula: Celula, senha: string, sal: Bytes, it: number) {
  const salFinal = await C.sha256(juntar(utf8("cofre|"), celula.chave, sal));
  return C.pbkdf2Aes(senha, salFinal, it);
}

/**
 * Chaves de cofre já derivadas numa conferência de senha. Os cofres de uma célula usam o mesmo sal,
 * então a senha passa pela derivação (lenta de propósito) uma vez só, mesmo com muitas senhas de líder.
 * Vale para uma tentativa só: cada senha digitada usa um cache novo.
 */
export type CacheCofres = Map<string, Promise<CryptoKey>>;

function chaveDoCofreCom(celula: Celula, cofre: Cofre, senha: string, cache?: CacheCofres): Promise<CryptoKey> {
  const normal = cofre.n === 1;
  const gerar = () => chaveDoCofre(celula, normal ? normalizarSenha(senha) : senha, deB64u(cofre.sal), cofre.it);
  if (!cache) return gerar();
  const k = `${cofre.sal}|${cofre.it}|${normal ? 1 : 0}`;
  let p = cache.get(k);
  if (!p) {
    p = gerar();
    cache.set(k, p);
  }
  return p;
}

/** Sal dos cofres que a célula já tem (senhas novas usam o mesmo, para a conferência continuar rápida). */
export function salDosCofres(cofres: Cofre[]): Bytes | undefined {
  try {
    const sal = cofres[0] ? deB64u(cofres[0].sal) : null;
    return sal && sal.length === 16 ? sal : undefined;
  } catch {
    return undefined;
  }
}

export async function fecharCofre(
  celula: Celula,
  segredos: SegredosLider,
  senha: string,
  sal: Bytes = C.aleatorio(16),
): Promise<Cofre> {
  const chave = await chaveDoCofre(celula, normalizarSenha(senha), sal, ITERACOES_COFRE);
  const { iv, ct } = await C.cifrar(chave, utf8(JSON.stringify(segredos)), "cofre-lider");
  return { sal: b64u(sal), iv, ct, it: ITERACOES_COFRE, n: 1 };
}

export async function abrirCofre(
  celula: Celula,
  cofre: Cofre,
  senha: string,
  publicas: ChavesPublicasLider,
  cache?: CacheCofres,
): Promise<SegredosLider | null> {
  if (!cofre || typeof cofre.it !== "number" || cofre.it < 100_000 || cofre.it > 5_000_000) return null;
  try {
    const chave = await chaveDoCofreCom(celula, cofre, senha, cache);
    const s = JSON.parse(deUtf8(await C.decifrar(chave, cofre, "cofre-lider"))) as SegredosLider;
    if (!s?.sig?.d || !s.dh?.d || typeof s.lk !== "string") return null;
    if (s.sig.x !== publicas.sig.x || s.sig.y !== publicas.sig.y) return null;
    return s;
  } catch {
    return null;
  }
}

/** Cofre de senha geral: só prova que a pessoa sabe a senha (não guarda chave nenhuma). */
export async function fecharCofreGeral(celula: Celula, senha: string, sal: Bytes = C.aleatorio(16)): Promise<Cofre> {
  const chave = await chaveDoCofre(celula, normalizarSenha(senha), sal, ITERACOES_COFRE);
  const { iv, ct } = await C.cifrar(chave, utf8(JSON.stringify({ geral: 1 })), "cofre-geral");
  return { sal: b64u(sal), iv, ct, it: ITERACOES_COFRE, n: 1 };
}

export async function abrirCofreGeral(celula: Celula, cofre: Cofre, senha: string, cache?: CacheCofres): Promise<boolean> {
  if (!cofre || typeof cofre.it !== "number" || cofre.it < 100_000 || cofre.it > 5_000_000) return false;
  try {
    const chave = await chaveDoCofreCom(celula, { ...cofre, n: 1 }, senha, cache);
    const v = JSON.parse(deUtf8(await C.decifrar(chave, cofre, "cofre-geral"))) as { geral?: unknown };
    return v?.geral === 1;
  } catch {
    return false;
  }
}

const cofreValido = (c: unknown): c is Cofre =>
  !!c &&
  typeof c === "object" &&
  typeof (c as Cofre).sal === "string" &&
  typeof (c as Cofre).iv === "string" &&
  typeof (c as Cofre).ct === "string" &&
  typeof (c as Cofre).it === "number";

/** Cofres das senhas gerais (só criam salas temporárias). */
export function cofresGeraisDe(cfg: Doc | undefined): Cofre[] {
  const lista = valor<unknown>(cfg, "gerais");
  return Array.isArray(lista) ? lista.filter(cofreValido) : [];
}

export async function abrirAlgumCofreGeral(
  celula: Celula,
  cofres: Cofre[],
  senha: string,
  cache: CacheCofres = new Map(),
): Promise<boolean> {
  const r = await Promise.all(cofres.map((c) => abrirCofreGeral(celula, c, senha, cache)));
  return r.some(Boolean);
}

/** Cofres da configuração: a lista nova ("vaults") ou o cofre único das células antigas ("vault"). */
export function cofresDe(cfg: Doc | undefined): Cofre[] {
  const lista = valor<unknown>(cfg, "vaults");
  const brutos = Array.isArray(lista) ? lista : [valor<unknown>(cfg, "vault")];
  return brutos.filter(cofreValido);
}

/** Tenta a senha em todos os cofres ao mesmo tempo. Devolve os segredos e qual cofre abriu. */
export async function abrirAlgumCofre(
  celula: Celula,
  cofres: Cofre[],
  senha: string,
  publicas: ChavesPublicasLider,
  cache: CacheCofres = new Map(),
): Promise<{ segredos: SegredosLider; indice: number } | null> {
  const r = await Promise.all(cofres.map((c) => abrirCofre(celula, c, senha, publicas, cache)));
  const indice = r.findIndex((s) => !!s);
  return indice >= 0 ? { segredos: r[indice] as SegredosLider, indice } : null;
}

/** Cofre da célula: as chaves de líder da sala, cifradas para os líderes de outra célula (a célula padrão). */
export interface CofreCelula {
  /** id da célula cujos líderes abrem este cofre */
  c: string;
  iv: string;
  ct: string;
}

/** Líderes de uma célula: a célula e as chaves que a senha pessoal abriu. */
export interface LideresDe {
  celula: Celula;
  segredos: SegredosLider;
}

function chaveDoCofreCelula(sala: Celula, mae: LideresDe): Promise<CryptoKey> {
  return C.hkdfAes(deB64u(mae.segredos.lk), utf8(`${mae.celula.id}|${sala.id}`), "cofre-celula");
}

export async function fecharCofreCelula(sala: Celula, segredosSala: SegredosLider, mae: LideresDe): Promise<CofreCelula> {
  const chave = await chaveDoCofreCelula(sala, mae);
  const { iv, ct } = await C.cifrar(chave, utf8(JSON.stringify(segredosSala)), `cofre-celula|${sala.id}`);
  return { c: mae.celula.id, iv, ct };
}

export async function abrirCofreCelula(
  sala: Celula,
  cofre: CofreCelula,
  mae: LideresDe,
  publicas: ChavesPublicasLider,
): Promise<SegredosLider | null> {
  if (!cofre || cofre.c !== mae.celula.id) return null;
  try {
    const chave = await chaveDoCofreCelula(sala, mae);
    const s = JSON.parse(deUtf8(await C.decifrar(chave, cofre, `cofre-celula|${sala.id}`))) as SegredosLider;
    if (!s?.sig?.d || !s.dh?.d || typeof s.lk !== "string") return null;
    if (s.sig.x !== publicas.sig.x || s.sig.y !== publicas.sig.y) return null;
    return s;
  } catch {
    return null;
  }
}

const cofreCelulaValido = (c: unknown): c is CofreCelula =>
  !!c &&
  typeof c === "object" &&
  typeof (c as CofreCelula).c === "string" &&
  typeof (c as CofreCelula).iv === "string" &&
  typeof (c as CofreCelula).ct === "string";

/** Cofres das células cujos líderes também abrem esta sala (normalmente só a célula padrão). */
export function cofresCelulaDe(cfg: Doc | undefined): CofreCelula[] {
  const lista = valor<unknown>(cfg, "cofresCelula");
  return Array.isArray(lista) ? lista.filter(cofreCelulaValido) : [];
}

/** Identificador público do jogador: derivado da chave de assinatura dele. */
export async function pidDe(sigPub: JsonWebKey): Promise<string> {
  return b64u((await C.impressaoDigital(sigPub)).slice(0, 12));
}

export interface Genese {
  celula: Celula;
  segredos: SegredosLider;
  publicas: ChavesPublicasLider;
  /** documentos iniciais (tópico completo -> documento) */
  docs: Map<string, Doc>;
  /** envelopes para o arquivo de gênese (caminho relativo -> envelope), ex.: "cfg", "tema/espirito" */
  envelopes: Record<string, Envelope>;
}

export interface OpcoesGenese {
  /** senhas gerais (criam só salas temporárias; não abrem o painel) */
  gerais?: string[];
  /** campos extras da configuração (ex.: a sala fechada, a validade), já sabendo qual é a célula */
  extras?: (celula: Celula) => Promise<Record<string, unknown>>;
  /** líderes de outras células que também abrem o painel desta (cofre da célula) */
  maes?: LideresDe[];
  autor?: string;
}

/**
 * Cria uma célula nova: chaves, um cofre para cada senha de líder, os quatro temas básicos
 * (com as respostas só para os líderes) e a programação, tudo já selado.
 */
export async function criarGenese(nome: string, senhas: string | string[], opcoes: OpcoesGenese = {}): Promise<Genese> {
  const autor = opcoes.autor ?? "genese";
  const lista = (Array.isArray(senhas) ? senhas : [senhas]).filter((s) => normalizarSenha(s).length > 0);
  if (!lista.length) throw new Error("Informe pelo menos uma senha de líder");
  const chave = C.aleatorio(32);
  const sig = await C.gerarParAssinatura();
  const dh = await C.gerarParDh();
  const fp = (await C.impressaoDigital(sig.pub)).slice(0, 16);
  const celula = await abrirToken(`${b64u(chave)}.${b64u(fp)}`);
  const segredos: SegredosLider = { sig: sig.priv, dh: dh.priv, lk: b64u(C.aleatorio(32)) };
  const publicas: ChavesPublicasLider = { sig: sig.pub, dh: dh.pub };
  const sal = C.aleatorio(16); // o mesmo em todos os cofres: a conferência deriva a senha uma vez só
  const cofres: Cofre[] = [];
  for (const senha of lista) cofres.push(await fecharCofre(celula, segredos, senha, sal));
  const gerais: Cofre[] = [];
  for (const senha of opcoes.gerais ?? [])
    if (normalizarSenha(senha)) gerais.push(await fecharCofreGeral(celula, senha, sal));
  const t = agora();
  const doc = (valores: Record<string, unknown>): Doc => {
    const d: Doc = {};
    for (const [k, v] of Object.entries(valores)) d[k] = [t, autor, v];
    return d;
  };
  const cfgValores: Record<string, unknown> = { nome, lkeys: publicas, vaults: cofres, criadoEm: Date.now() };
  if (gerais.length) cfgValores.gerais = gerais;
  if (opcoes.maes?.length) cfgValores.cofresCelula = await Promise.all(opcoes.maes.map((m) => fecharCofreCelula(celula, segredos, m)));
  if (opcoes.extras) for (const [k, v] of Object.entries(await opcoes.extras(celula))) if (!(k in cfgValores)) cfgValores[k] = v;
  const top = topicos(celula.base);
  const basicos = temasBasicos();
  const docs = new Map<string, Doc>();
  const relativos = new Map<string, string>();
  const guardar = (rel: string, topico: string, d: Doc) => {
    docs.set(topico, d);
    relativos.set(topico, rel);
  };
  guardar("cfg", top.cfg, doc(cfgValores));
  guardar("cont", top.cont, doc(programacaoInicial(basicos.map((b) => b.tema.id))));
  for (const b of basicos) {
    guardar(`tema/${b.tema.id}`, top.tema(b.tema.id), doc(valoresDoTema(b.tema)));
    guardar(`gab/${b.tema.id}`, top.gab(b.tema.id), doc(valoresDoGab(b.gab)));
  }
  const chaveCel = await chaveDaCelula(celula);
  const chaveGab = await C.hkdfAes(deB64u(segredos.lk), utf8(celula.id), "gabarito");
  const assinante = await C.importarAssinaturaPriv(segredos.sig);
  const envelopes: Record<string, Envelope> = {};
  for (const [topico, d] of docs) {
    const rel = relativos.get(topico) as string;
    envelopes[rel] = await selar(topico, d, rel.startsWith("gab/") ? chaveGab : chaveCel, assinante);
  }
  return { celula, segredos, publicas, docs, envelopes };
}
