// Teste de ponta a ponta pelos relays (públicos de verdade ou locais).
// Simula um líder e dois aparelhos de membros numa célula descartável e limpa tudo no fim.
// Rode com: node tests/rede.integracao.ts
// (para testar com brokers locais: RELAYS=ws://127.0.0.1:18831/mqtt,ws://127.0.0.1:18832/mqtt node tests/rede.integracao.ts)
import assert from "node:assert/strict";
import mqtt from "mqtt";
import * as Acoes from "../src/lib/acoes.ts";
import { criarGenese } from "../src/lib/celula.ts";
import { montarProgramacao, montarTema, temasEmOrdem, type Tema } from "../src/lib/conteudo.ts";
import { Motor } from "../src/lib/motor.ts";
import { RELAYS_PADRAO } from "../src/lib/relay.ts";
import { buscarSala, chaveDaSala, selarSala } from "../src/lib/sala.ts";
import {
  lerPlacar,
  montarGrupos,
  montarMembro,
  montarVivo,
  pontuacao,
  statusNoTema,
  zerado,
} from "../src/lib/visao.ts";

const SENHAS = ["Lider Um Teste", "LiderDoisTeste"];
const inicio = Date.now();
const log = (...a: unknown[]) => console.log(`[${((Date.now() - inicio) / 1000).toFixed(1)}s]`, ...a);

async function esperar(desc: string, cond: () => boolean, ms = 25_000) {
  const t0 = Date.now();
  while (!cond()) {
    if (Date.now() - t0 > ms) throw new Error(`Tempo esgotado esperando: ${desc}`);
    await new Promise((r) => setTimeout(r, 200));
  }
  log("ok:", desc, `(${Date.now() - t0} ms)`);
}

const URLS = process.env.RELAYS ? process.env.RELAYS.split(",").filter(Boolean) : RELAYS_PADRAO;

const temasDe = (m: Motor): Tema[] => {
  const mapa = new Map<string, Tema>();
  for (const [id, d] of m.docsDo("tema")) {
    const t = montarTema(id, d);
    if (t) mapa.set(id, t);
  }
  return temasEmOrdem(montarProgramacao(m.doc(m.t.cont)), mapa);
};
const z = (m: Motor) => zerado(m.doc(m.t.cfg));
const vivoDe = (m: Motor, id: string) => montarVivo(m.doc(m.t.vivo(id)), z(m));
const membroDe = (m: Motor, pid: string) => montarMembro(pid, m.doc(m.t.perfil(pid)), z(m), montarGrupos(m.doc(m.t.grupos)));
const pontosDe = (m: Motor, pid: string) => {
  const vivos = new Map(temasDe(m).map((t) => [t.id, vivoDe(m, t.id)]));
  return pontuacao(pid, temasDe(m), vivos, m.doc(m.t.aprov), m.docsDoMembro(pid), new Map(), z(m)).pts;
};

const SALA = { celula: "Célula Teste", setor: "9", unidade: "Integração" };
const SENHA_SALA = "sala de teste 123";
const ks = await chaveDaSala(SALA, SENHA_SALA);
const g = await criarGenese("Célula de teste", SENHAS, {
  gerais: ["Geral De Teste 1"],
  extras: async (celula) => ({
    sala: { ...SALA, topico: ks.topico, env: await selarSala(ks.chave, ks.topico, { ...SALA, token: celula.token, criadoEm: Date.now() }) },
  }),
});
log("célula", g.celula.id);
const motores: Motor[] = [];
try {
  // Líder cria a célula e publica configuração, programação e os quatro temas.
  const lider = await Motor.abrir(g.celula, URLS);
  motores.push(lider);
  await lider.assumirLideranca(g.segredos, g.docs);
  lider.conectar();
  await esperar("líder conectado a um relay", () => lider.conexao.conectados > 0);

  // Sala fechada: com o nome e a senha certos, qualquer aparelho acha o link; com a senha errada, não.
  const achada = await buscarSala(ks.topico, ks.chave, URLS);
  assert.equal(achada.status === "achou" ? achada.dados.token : achada.status, g.celula.token);
  const outra = await chaveDaSala(SALA, "senha errada 999");
  assert.equal((await buscarSala(outra.topico, outra.chave, URLS, { espera: 2_500 })).status, "nao-achou");
  log("ok: sala fechada achada pelo nome e senha (e não com senha errada)");

  // Dois membros em aparelhos novos recebem tudo pelos relays (mensagens retidas).
  const ana = await Motor.abrir(g.celula, URLS);
  const bia = await Motor.abrir(g.celula, URLS);
  motores.push(ana, bia);
  ana.conectar();
  bia.conectar();
  await esperar("membros receberam configuração e os 4 temas", () => temasDe(ana).length === 4 && temasDe(bia).length === 4);
  await ana.criarJogador("Ana Teste", "#00E067");
  await bia.criarJogador("Bia Teste", "#FFFFFF");
  const pa = ana.eu!.pid;
  const pb = bia.eu!.pid;
  const tema = temasDe(ana)[0];
  assert.equal(tema.titulo, "Seja cheio do Espírito Santo");
  assert.equal(ana.docsDo("gab").size, 0, "membro não recebe o gabarito");

  // Inscrição: as duas se inscrevem; o líder vê as duas aguardando.
  Acoes.inscrever(ana, tema.id, true);
  Acoes.inscrever(bia, tema.id, true);
  await esperar("líder vê as inscrições", () =>
    [pa, pb].every((p) => statusNoTema(membroDe(lider, p), tema.id, lider.doc(lider.t.aprov), vivoDe(lider, tema.id), z(lider)) === "pendente"),
  );

  // Grupos: líder sorteia em 2 grupos e todo mundo vê o seu.
  Acoes.ativarGrupos(lider, true);
  Acoes.definirGrupos(lider, Acoes.gruposPadrao(2));
  Acoes.sortearGrupos(lider, [pa, pb]);
  await esperar("Ana vê o grupo dela", () => membroDe(ana, pa).grupo !== null);

  // Aprova só a Ana (turma 1), começa e vai para a 1ª alternativa.
  Acoes.aprovar(lider, tema.id, [pa]);
  const alt = tema.passos.find((p) => p.tipo === "alternativas")!;
  const certa = lider.docsDo("gab").size ? (lider.doc(lider.t.gab(tema.id))?.[`c:${alt.id}`]?.[2] as number) : -1;
  assert.ok(certa >= 0, "líder tem o gabarito");
  await esperar("Ana liberada e Bia ainda aguardando", () => {
    const v = vivoDe(ana, tema.id);
    return (
      statusNoTema(membroDe(ana, pa), tema.id, ana.doc(ana.t.aprov), v, z(ana)) === "liberado" &&
      statusNoTema(membroDe(bia, pb), tema.id, bia.doc(bia.t.aprov), vivoDe(bia, tema.id), z(bia)) === "pendente"
    );
  });
  Acoes.comecar(lider, tema.id, tema.passos[0].id);
  Acoes.irParaPasso(lider, tema.id, alt.id);
  await esperar("Ana vê a pergunta de alternativas ao vivo", () => {
    const v = vivoDe(ana, tema.id);
    return v.estado === "aovivo" && v.passo === alt.id;
  });

  // Ana responde certo; antes de revelar não vale ponto; depois vale.
  Acoes.responder(ana, tema.id, alt.id, { o: certa });
  await esperar("líder vê a resposta da Ana", () => lider.doc(lider.t.priv(pa))?.[`r:${tema.id}:${alt.id}`] !== undefined);
  assert.equal(pontosDe(ana, pa), 0, "ainda não revelada");
  Acoes.revelar(lider, tema.id, alt.id, { c: certa, r: "Explicação" });
  await esperar("Ana ganha 10 pontos quando o líder revela", () => pontosDe(ana, pa) === 10);

  // Resposta livre marcada pelo líder + bônus.
  const livre = tema.passos.find((p) => p.tipo === "livre" && p.pontos > 0)!;
  Acoes.irParaPasso(lider, tema.id, livre.id);
  Acoes.responder(ana, tema.id, livre.id, { t: "orar antes dos encontros" });
  await esperar("líder vê a resposta livre", () => lider.doc(lider.t.priv(pa))?.[`r:${tema.id}:${livre.id}`] !== undefined);
  Acoes.marcarAcerto(lider, pa, tema.id, livre.id, true);
  Acoes.definirBonus(lider, pa, 5);
  await esperar("Ana chega a 25 pontos", () => pontosDe(ana, pa) === 25);

  // Placar publicado pelo líder chega à Bia.
  const valores = new Map([[pa, { pts: pontosDe(lider, pa), ac: 2 }], [pb, { pts: 0, ac: 0 }]]);
  Acoes.publicarPlacar(lider, valores);
  await esperar("Bia vê o placar com a Ana em 25", () => lerPlacar(bia.doc(bia.t.placar), z(bia)).get(pa)?.pts === 25);

  // Encerra a turma 1; nova turma para a Bia: a Ana continua "concluído".
  Acoes.encerrar(lider, tema.id);
  Acoes.aprovar(lider, tema.id, [pb]);
  await esperar("Bia liberada na turma 2 e Ana concluída", () => {
    const v = vivoDe(bia, tema.id);
    return (
      v.numero === 2 &&
      statusNoTema(membroDe(bia, pb), tema.id, bia.doc(bia.t.aprov), v, z(bia)) === "liberado" &&
      statusNoTema(membroDe(ana, pa), tema.id, ana.doc(ana.t.aprov), vivoDe(ana, tema.id), z(ana)) === "concluido"
    );
  });
  assert.equal(pontosDe(bia, pb), 0, "a revelação da turma 1 não vale para a turma 2");

  // Senha geral não abre o painel; a pessoal abre.
  const caio = await Motor.abrir(g.celula, URLS);
  motores.push(caio);
  caio.conectar();
  await esperar("aparelho novo recebe a configuração", () => caio.temConfiguracao());
  assert.equal(await caio.entrarComoLider("Geral De Teste 1"), "geral");
  assert.equal(await caio.entrarComoLider(SENHAS[1]), "ok");
  await esperar("novo líder recebe as respostas da Ana", () => pontosDe(caio, pa) === 25);

  // Nova Célula da Visão: tudo zera para todos.
  Acoes.novaCelulaDaVisao(lider);
  await esperar("Ana volta a zero e o tema fica sem turma", () => pontosDe(ana, pa) === 0 && vivoDe(ana, tema.id).sessao === null);
  // Sala temporária vencida: a sala fechada não é mais encontrada e quem abre vê que venceu.
  const salaT = { celula: "Temporária Teste", setor: "", unidade: "" };
  const kt = await chaveDaSala(salaT, "sala vencida 1");
  const vencida = Date.now() - 1_000;
  const gt = await criarGenese("Temporária", ["lider da temporaria"], {
    extras: async (celula) => ({
      expiraEm: vencida,
      temporaria: true,
      sala: { ...salaT, topico: kt.topico, env: await selarSala(kt.chave, kt.topico, { ...salaT, token: celula.token, criadoEm: 1, expiraEm: vencida }) },
    }),
  });
  const lt = await Motor.abrir(gt.celula, URLS);
  motores.push(lt);
  await lt.assumirLideranca(gt.segredos, gt.docs);
  lt.conectar();
  await esperar("líder da temporária conectado", () => lt.conexao.conectados > 0);
  // vencida: o próprio aparelho não reenvia a sala fechada; publicamos o ponteiro à mão para testar a busca
  const relayT = mqtt.connect(URLS[0]);
  await new Promise<void>((ok) => relayT.on("connect", () => relayT.publish(kt.topico, JSON.stringify((gt.docs.get(lt.t.cfg)?.sala?.[2] as { env: unknown }).env), { retain: true, qos: 1 }, () => ok())));
  relayT.end();
  assert.equal((await buscarSala(kt.topico, kt.chave, URLS, { espera: 2_500 })).status, "expirou");
  const visitante = await Motor.abrir(gt.celula, URLS);
  motores.push(visitante);
  visitante.conectar();
  // vencida, só a configuração (que diz que venceu) continua nos relays: é o que a tela precisa
  await esperar("visitante vê que a sala venceu", () => visitante.expirada());
  log("TUDO CERTO ✔");
} finally {
  const topicos = new Set<string>([ks.topico]);
  for (const m of motores) {
    for (const t of m.docs.keys()) topicos.add(t);
    m.fechar();
  }
  await apagarRetidos([...topicos]);
  log(`limpeza: ${topicos.size} tópicos apagados`);
  setTimeout(() => process.exit(process.exitCode ?? 0), 300);
}

/** Apaga mensagens retidas nos relays (publica carga vazia com retain). */
async function apagarRetidos(topicos: string[]) {
  await Promise.all(
    URLS.map(
      (url) =>
        new Promise<void>((res) => {
          const c = mqtt.connect(url, { connectTimeout: 15_000, reconnectPeriod: 0 });
          const fim = setTimeout(() => {
            c.end(true);
            res();
          }, 20_000);
          c.on("connect", () => {
            let n = topicos.length;
            if (!n) return res();
            for (const t of topicos)
              c.publish(t, "", { qos: 1, retain: true }, () => {
                if (--n === 0) {
                  clearTimeout(fim);
                  c.end();
                  res();
                }
              });
          });
        }),
    ),
  );
}
