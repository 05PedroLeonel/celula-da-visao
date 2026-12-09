// Testes do núcleo (sem rede): rode com `npm test` (Node 22.18+ executa TypeScript direto).
import assert from "node:assert/strict";
import { test } from "node:test";
import { referenciaCompleta } from "../src/lib/biblia.ts";
import {
  abrirAlgumCofre,
  abrirAlgumCofreGeral,
  abrirCofreCelula,
  abrirToken,
  chaveDaCelula,
  cofresCelulaDe,
  cofresDe,
  cofresGeraisDe,
  criarGenese,
  fecharCofreCelula,
  normalizarSenha,
  tokenDoEndereco,
} from "../src/lib/celula.ts";
import {
  montarGab,
  montarProgramacao,
  montarTema,
  temasBasicos,
  temasEmOrdem,
  valoresDoGab,
  valoresDoTema,
  type Tema,
} from "../src/lib/conteudo.ts";
import * as C from "../src/lib/crypto.ts";
import { agora, atrasado, mesclar, type Doc } from "../src/lib/doc.ts";
import { abrirEnvelope, verificarEnvelope } from "../src/lib/envelope.ts";
import { configuracaoDe, senhaDeLider } from "../src/lib/lideres.ts";
import { abrirSala, chaveDaSala, identidadeNormalizada, selarSala } from "../src/lib/sala.ts";
import { classificar, topicos } from "../src/lib/topicos.ts";
import {
  distribuir,
  lerPlacar,
  montarGrupos,
  montarMembro,
  montarVivo,
  ocupadas,
  placarPorGrupo,
  pontuacao,
  ranking,
  escondida,
  reveladoVisivel,
  statusNoTema,
  type VisaoMembro,
  type Vivo,
} from "../src/lib/visao.ts";

/** Monta um documento com todas as entradas no mesmo momento. */
const doc = (valores: Record<string, unknown>, t = 1000, por = "x"): Doc => {
  const d: Doc = {};
  for (const [k, v] of Object.entries(valores)) d[k] = [t, por, v];
  return d;
};

test("documentos convergem em qualquer ordem", () => {
  const a: Doc = { x: [1, "a", 1], y: [5, "a", "velho"] };
  const b: Doc = { y: [7, "b", "novo"], z: [2, "b", true] };
  const ab = mesclar(a, b).doc;
  const ba = mesclar(b, a).doc;
  assert.deepEqual(ab, ba);
  assert.equal(ab.y[2], "novo");
  assert.equal(atrasado(b, ab), true);
  assert.equal(mesclar(ab, b).mudou, false);
  assert.ok(agora() < agora());
});

test("tópicos novos e referências bíblicas", () => {
  const t = topicos("ns/abc");
  assert.deepEqual(classificar("ns/abc", t.tema("espirito")), { tipo: "tema", id: "espirito" });
  assert.deepEqual(classificar("ns/abc", t.vivo("x1")), { tipo: "vivo", id: "x1" });
  assert.deepEqual(classificar("ns/abc", t.img("i1")), { tipo: "img", id: "i1" });
  assert.deepEqual(classificar("ns/abc", t.lider("p1")), { tipo: "lider", pid: "p1" });
  assert.deepEqual(classificar("ns/abc", t.grupos), { tipo: "grupos" });
  assert.equal(classificar("ns/abc", "ns/abc/tema/a/b"), null);
  assert.equal(classificar("ns/abc", "ns/abc/perfil/../x"), null);
  assert.equal(referenciaCompleta("1Pe 2:9"), "1 Pedro 2:9");
  assert.equal(referenciaCompleta("At 2:42-47"), "Atos 2:42-47");
});

test("quatro temas básicos, completos e coerentes", () => {
  const b = temasBasicos();
  assert.deepEqual(
    b.map((x) => x.tema.titulo),
    ["Seja cheio do Espírito Santo", "Célula Excelente", "Uma Célula que vive comunhão", "Quem nós somos?"],
  );
  for (const { tema, gab } of b) {
    assert.ok(tema.img.startsWith("g:"), "todo tema básico tem ilustração");
    assert.ok(tema.passos.length >= 6);
    assert.ok(tema.passos.some((p) => p.tipo === "alternativas" && p.pontos > 0), "tem pergunta que vale pontos");
    for (const p of tema.passos) {
      if (p.tipo === "alternativas") {
        assert.ok(p.opcoes.length >= 2);
        assert.ok(gab.certa[p.id] !== undefined && gab.certa[p.id] < p.opcoes.length, `certa de ${p.id}`);
      }
      if (p.tipo === "reflexao" || p.tipo === "livre") assert.ok(gab.preparada[p.id], `resposta preparada de ${p.id}`);
    }
    // ida e volta pelo documento
    const t2 = montarTema(tema.id, doc(valoresDoTema(tema)));
    assert.deepEqual(t2, tema);
    assert.deepEqual(montarGab(doc(valoresDoGab(gab))), gab);
  }
});

test("tema estragado ou apagado não aparece; ordem da programação", () => {
  const [a, c] = temasBasicos();
  assert.equal(montarTema("x", doc({ apagado: true, meta: { titulo: "X" } })), null);
  assert.equal(montarTema("x", doc({ passos: [] })), null);
  const ruim = montarTema("y", doc({ meta: { titulo: 5, vagas: -3 }, passos: ["a", "b"], "p:a": { tipo: "hack" }, "p:b": { tipo: "texto", texto: "oi" } }));
  assert.equal(ruim?.titulo, "Tema sem nome");
  assert.equal(ruim?.vagas, 0);
  assert.deepEqual(
    ruim?.passos.map((p) => p.id),
    ["b"],
  );
  const prog = montarProgramacao(doc({ ordem: [c.tema.id, a.tema.id], regras: { maxTemas: 2 } }));
  assert.equal(prog.maxTemas, 2);
  assert.equal(prog.placarVisivel, false);
  const mapa = new Map<string, Tema>([
    [a.tema.id, a.tema],
    [c.tema.id, c.tema],
  ]);
  assert.deepEqual(
    temasEmOrdem(prog, mapa).map((t) => t.id),
    [c.tema.id, a.tema.id],
  );
});

test("gênese: senhas pessoais abrem o painel; a geral só cria salas", async () => {
  const g = await criarGenese("Célula de jovens", ["Pedro Teste 1", "Maria-Teste-2"], { gerais: ["Geral Teste 9"] });
  const cel = await abrirToken(g.celula.token);
  assert.equal(tokenDoEndereco(`#c=${g.celula.token}`), g.celula.token);
  const t = topicos(cel.base);
  const cfg = g.docs.get(t.cfg);
  assert.equal(cofresDe(cfg).length, 2);
  assert.equal(cofresGeraisDe(cfg).length, 1);
  assert.ok(await abrirAlgumCofre(cel, cofresDe(cfg), "pedroteste1", g.publicas), "sem espaço e maiúscula");
  assert.equal(await abrirAlgumCofre(cel, cofresDe(cfg), "Geral Teste 9", g.publicas), null, "geral não abre o painel");
  assert.equal(await abrirAlgumCofreGeral(cel, cofresGeraisDe(cfg), "geralteste9"), true);
  assert.equal(await abrirAlgumCofreGeral(cel, cofresGeraisDe(cfg), "Pedro Teste 1"), false);
  assert.equal(normalizarSenha(" Ção  Ã "), "caoa");
  // envelopes de todos os documentos iniciais
  assert.deepEqual(Object.keys(g.envelopes).sort(), [
    "cfg",
    "cont",
    "gab/comunhao",
    "gab/espirito",
    "gab/excelente",
    "gab/identidade",
    "tema/comunhao",
    "tema/espirito",
    "tema/excelente",
    "tema/identidade",
  ]);
  const ver = await C.importarAssinaturaPub(g.publicas.sig);
  assert.ok(await verificarEnvelope(t.tema("espirito"), g.envelopes["tema/espirito"], ver));
  const chaveCel = await chaveDaCelula(cel);
  const temaDoc = await abrirEnvelope(t.tema("espirito"), g.envelopes["tema/espirito"], chaveCel);
  assert.equal(montarTema("espirito", temaDoc ?? undefined)?.titulo, "Seja cheio do Espírito Santo");
  assert.equal(await abrirEnvelope(t.gab("espirito"), g.envelopes["gab/espirito"], chaveCel), null, "gabarito não abre com a chave da célula");
  for (const env of Object.values(g.envelopes)) assert.ok(JSON.stringify(env).length < 90_000);
  // conferência pela página inicial ("Criar sala")
  const conf = await configuracaoDe(cel, [g.envelopes.cfg]);
  assert.equal((await senhaDeLider(cel, conf, "MARIA-teste-2")).status, "ok");
  assert.equal((await senhaDeLider(cel, conf, "GERAL TESTE 9")).status, "geral");
  assert.equal((await senhaDeLider(cel, conf, "nada-a-ver-123")).status, "senha");
  assert.equal((await senhaDeLider(cel, null, "x")).status, "sem-config");
});

test("cofre da célula: qualquer senha pessoal da célula abre a sala criada; a senha da sala continua valendo", async () => {
  // célula padrão com duas senhas pessoais (dois líderes) e a geral
  const mae = await criarGenese("Célula de jovens", ["Pedro Teste 1", "Catarina Teste 2"], { gerais: ["Geral Teste 9"] });
  const celMae = await abrirToken(mae.celula.token);
  const cfgMae = await configuracaoDe(celMae, [mae.envelopes.cfg]);
  // Pedro cria a sala com a senha pessoal dele: a sala sai liberada para os líderes da célula
  const pedro = await senhaDeLider(celMae, cfgMae, "Pedro Teste 1");
  assert.equal(pedro.status, "ok");
  if (pedro.status !== "ok") return;
  const sala = await criarGenese("Sala da célula", ["lider-da-sala-1"], { maes: [{ celula: celMae, segredos: pedro.segredos }] });
  const celSala = await abrirToken(sala.celula.token);
  const cfgSala = sala.docs.get(topicos(celSala.base).cfg);
  assert.equal(cofresCelulaDe(cfgSala).length, 1);
  assert.equal(cofresCelulaDe(cfgSala)[0].c, celMae.id);
  // Catarina (outra senha pessoal) abre as mesmas chaves da célula, e por elas as da sala
  const catarina = await senhaDeLider(celMae, cfgMae, "catarinateste2");
  assert.equal(catarina.status, "ok");
  if (catarina.status !== "ok") return;
  const s = await abrirCofreCelula(celSala, cofresCelulaDe(cfgSala)[0], { celula: celMae, segredos: catarina.segredos }, sala.publicas);
  assert.deepEqual(s, sala.segredos, "a senha pessoal da Catarina abre a sala criada pelo Pedro");
  // a senha de líder da sala continua abrindo; a senha pessoal não é um cofre de senha da sala
  assert.ok(await abrirAlgumCofre(celSala, cofresDe(cfgSala), "lider-da-sala-1", sala.publicas));
  assert.equal(await abrirAlgumCofre(celSala, cofresDe(cfgSala), "Catarina Teste 2", sala.publicas), null);
  // chaves de outra célula não abrem; o cofre não serve em outra sala
  const outra = await criarGenese("Outra célula", ["Outra Senha 77"]);
  const celOutra = await abrirToken(outra.celula.token);
  assert.equal(await abrirCofreCelula(celSala, cofresCelulaDe(cfgSala)[0], { celula: celOutra, segredos: outra.segredos }, sala.publicas), null);
  assert.equal(await abrirCofreCelula(celSala, { ...cofresCelulaDe(cfgSala)[0], c: celOutra.id }, { celula: celMae, segredos: catarina.segredos }, sala.publicas), null);
  const sala2 = await criarGenese("Outra sala", ["lider-da-sala-2"]);
  const celSala2 = await abrirToken(sala2.celula.token);
  assert.equal(await abrirCofreCelula(celSala2, cofresCelulaDe(cfgSala)[0], { celula: celMae, segredos: catarina.segredos }, sala2.publicas), null);
  // sala liberada depois (salas antigas e temporárias): fecharCofreCelula com as chaves da sala
  assert.equal(cofresCelulaDe(sala2.docs.get(topicos(celSala2.base).cfg)).length, 0);
  const novo = await fecharCofreCelula(celSala2, sala2.segredos, { celula: celMae, segredos: pedro.segredos });
  assert.deepEqual(await abrirCofreCelula(celSala2, novo, { celula: celMae, segredos: catarina.segredos }, sala2.publicas), sala2.segredos);
});

test("sala fechada guarda a validade das salas temporárias", async () => {
  const id = { celula: "Ágape", setor: "2", unidade: "" };
  assert.equal(identidadeNormalizada(id), "agape|2|");
  const { topico, chave } = await chaveDaSala(id, "senha-sala");
  const token = "a".repeat(43) + "." + "b".repeat(22);
  const env = await selarSala(chave, topico, { ...id, token, criadoEm: 1, expiraEm: 5000 });
  assert.equal((await abrirSala(chave, topico, env))?.expiraEm, 5000);
  const env2 = await selarSala(chave, topico, { ...id, token, criadoEm: 1 });
  assert.equal((await abrirSala(chave, topico, env2))?.expiraEm, undefined);
});

// ---------------------------------------------------------------------------
// Inscrição, sessões e pontos

const Z = 0;
const tema = temasBasicos()[0].tema; // espirito: passos 3 e 4 = alternativas (10 pts), 5 = livre (10 pts)
const gab = temasBasicos()[0].gab;
const alt1 = tema.passos[2];
const alt2 = tema.passos[3];
const livre = tema.passos[4];
const semGrupos = montarGrupos(undefined);

function membro(pid: string, insc: string[] = []): VisaoMembro {
  const perfil = doc({ p: { nome: pid.toUpperCase(), cor: "#00E067", criadoEm: 1 } });
  for (const t of insc) perfil[`insc:${t}`] = [1000, pid, true];
  return montarMembro(pid, perfil, Z, semGrupos);
}

test("inscrição: livre → aguardando → liberado → concluído; recusa e vagas", () => {
  const ana = membro("ana", ["espirito"]);
  const bia = membro("bia", ["espirito"]);
  const caio = membro("caio");
  let vivo: Vivo = montarVivo(undefined, Z);
  const aprov: Doc = {};
  assert.equal(statusNoTema(caio, "espirito", aprov, vivo, Z), "livre");
  assert.equal(statusNoTema(ana, "espirito", aprov, vivo, Z), "pendente");
  // líder abre a sessão 1 e aprova a Ana
  vivo = montarVivo(doc({ s: { id: "s1", n: 1 }, estado: "espera" }), Z);
  aprov["ap:espirito:ana"] = [1100, "l", { s: "s1" }];
  aprov["ap:espirito:bia"] = [1100, "l", { nao: true }];
  assert.equal(statusNoTema(ana, "espirito", aprov, vivo, Z), "liberado");
  assert.equal(statusNoTema(bia, "espirito", aprov, vivo, Z), "recusado");
  assert.equal(ocupadas([ana, bia, caio], "espirito", aprov, Z), 1, "recusado não ocupa vaga");
  // sessão encerrada: concluído; nova sessão (próximo grupo): continua concluído
  vivo = montarVivo(doc({ s: { id: "s1", n: 1 }, estado: "fim" }), Z);
  assert.equal(statusNoTema(ana, "espirito", aprov, vivo, Z), "concluido");
  vivo = montarVivo(doc({ s: { id: "s2", n: 2, grupo: "g2" }, estado: "espera" }), Z);
  assert.equal(vivo.numero, 2);
  assert.equal(vivo.grupo, "g2");
  assert.equal(statusNoTema(ana, "espirito", aprov, vivo, Z), "concluido");
});

test("pontos: alternativa só vale depois de revelada; livre quando o líder marca; bônus; zeramento", () => {
  const aprov = doc({ "ap:espirito:ana": { s: "s1" }, "ap:espirito:bia": { s: "s2" } });
  const privAna = doc({
    [`r:espirito:${alt1.id}`]: { o: gab.certa[alt1.id] },
    [`r:espirito:${alt2.id}`]: { o: (gab.certa[alt2.id] + 1) % 4 },
    [`r:espirito:${livre.id}`]: { t: "orar antes de cada encontro" },
  });
  const privBia = doc({ [`r:espirito:${alt1.id}`]: { o: gab.certa[alt1.id] } });
  // só a sessão da Ana revelou a 1ª alternativa
  const vivoDoc = doc({ s: { id: "s2", n: 2 }, estado: "aovivo", [`rev:s1:${alt1.id}`]: { c: gab.certa[alt1.id] }, [`rev:s1:${alt2.id}`]: { c: gab.certa[alt2.id] } });
  const vivos = new Map([["espirito", montarVivo(vivoDoc, Z)]]);
  const semGab = new Map();
  const ana = pontuacao("ana", [tema], vivos, aprov, { priv: privAna }, semGab, Z);
  assert.equal(ana.pts, 10, "acertou a 1ª, errou a 2ª, livre sem marca");
  assert.equal(ana.acertos, 1);
  const bia = pontuacao("bia", [tema], vivos, aprov, { priv: privBia }, semGab, Z);
  assert.equal(bia.pts, 0, "na sessão da Bia ainda não foi revelada");
  // líder marca a livre da Ana e dá 5 de bônus
  const liderAna = doc({ [`ok:espirito:${livre.id}`]: true, bonus: 5 });
  const ana2 = pontuacao("ana", [tema], vivos, aprov, { priv: privAna, lider: liderAna }, semGab, Z);
  assert.equal(ana2.pts, 25);
  assert.equal(ana2.porTema.get("espirito"), 20);
  // "Nova Célula da Visão" depois disso: nada vale mais
  const ana3 = pontuacao("ana", [tema], new Map([["espirito", montarVivo(vivoDoc, 5000)]]), aprov, { priv: privAna, lider: liderAna }, semGab, 5000);
  assert.equal(ana3.pts, 0);
});

test("esconder todas as respostas: somem dos celulares, os pontos ficam, o que vier depois aparece", () => {
  const aprov = doc({ "ap:espirito:ana": { s: "s1" } });
  const privAna = doc({ [`r:espirito:${alt1.id}`]: { o: gab.certa[alt1.id] } });
  const base = { s: { id: "s1", n: 1 }, estado: "aovivo" };
  const d: Doc = {
    ...doc(base, 1000),
    ...doc({ [`rev:s1:${alt1.id}`]: { c: gab.certa[alt1.id] } }, 1100),
    ...doc({ "oc:s1": { h: 1 } }, 1200),
    ...doc({ [`rev:s1:${alt2.id}`]: { c: gab.certa[alt2.id] } }, 1300),
  };
  const v = montarVivo(d, Z);
  assert.equal(reveladoVisivel(v, "s1", alt1.id), undefined, "revelada antes de esconder: some");
  assert.ok(escondida(v, "s1", v.revelados.get(`s1:${alt1.id}`)));
  assert.equal(reveladoVisivel(v, "s1", alt2.id)?.c, gab.certa[alt2.id], "revelada depois: aparece");
  const pts = pontuacao("ana", [tema], new Map([["espirito", v]]), aprov, { priv: privAna }, new Map(), Z);
  assert.equal(pts.pts, 10, "os pontos continuam valendo");
  // Mostrar de novo
  const v2 = montarVivo({ ...d, ...doc({ "oc:s1": null }, 1400) }, Z);
  assert.equal(reveladoVisivel(v2, "s1", alt1.id)?.c, gab.certa[alt1.id]);
  // Outra turma não é afetada
  assert.equal(escondida(v, "s2", { t: 1100 }), false);
});

test("placar, empates, vencedor por grupo e sorteio equilibrado", () => {
  const grupos = montarGrupos(
    doc({ ativo: true, lista: [{ id: "g1", nome: "Leões", cor: "#00E067" }, { id: "g2", nome: "Águias", cor: "#FFFFFF" }], "g:ana": "g1", "g:bia": "g1", "g:caio": "g2" }),
  );
  const ms = ["ana", "bia", "caio", "duda"].map((p) => montarMembro(p, doc({ p: { nome: p, cor: "#00E067" } }), Z, grupos));
  const placar = lerPlacar(doc({ "p:ana": { pts: 20, ac: 2 }, "p:bia": { pts: 20, ac: 2 }, "p:caio": { pts: 30, ac: 3 } }), Z);
  const linhas = ranking(ms, placar);
  assert.deepEqual(
    linhas.map((l) => [l.pid, l.posicao]),
    [
      ["caio", 1],
      ["ana", 2],
      ["bia", 2],
      ["duda", 4],
    ],
  );
  const pg = placarPorGrupo(linhas, grupos);
  assert.equal(pg[0].grupo.nome, "Leões", "grupo com mais pontos no total vem primeiro");
  assert.equal(pg[0].total, 40);
  assert.deepEqual(
    pg[0].vencedores.map((l) => l.pid),
    ["ana", "bia"],
  );
  assert.equal(linhas.find((l) => l.pid === "duda")?.grupo, null);
  const mapa = distribuir(["a", "b", "c", "d", "e", "f", "g"], ["g1", "g2", "g3"], () => 0.42);
  const contagem = [...mapa.values()].reduce<Record<string, number>>((acc, g) => ({ ...acc, [g]: (acc[g] ?? 0) + 1 }), {});
  assert.deepEqual(Object.values(contagem).sort(), [2, 2, 3]);
});
