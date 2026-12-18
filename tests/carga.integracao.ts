// Teste de carga: 200 pessoas (200 aparelhos) numa sala da Célula da Visão, pelos relays.
// Cada "aparelho" é um motor de verdade (o mesmo do site), com as suas chaves e as suas conexões.
// O líder acompanha tudo; no fim, mede tempos, tamanhos e o que um celular novo precisa baixar.
//
// Rode com brokers locais (não use os relays públicos para isto):
//   RELAYS=ws://127.0.0.1:18831/mqtt,ws://127.0.0.1:18832/mqtt node tests/carga.integracao.ts
// CARGA_N muda a quantidade de pessoas (padrão 200).
import assert from "node:assert/strict";
import mqtt from "mqtt";
import * as Acoes from "../src/lib/acoes.ts";
import { criarGenese } from "../src/lib/celula.ts";
import { montarProgramacao, montarTema, temasEmOrdem, type Tema } from "../src/lib/conteudo.ts";
import { LIMITE_ENVELOPE } from "../src/lib/envelope.ts";
import { Motor } from "../src/lib/motor.ts";
import { Relay } from "../src/lib/relay.ts";
import { lerPlacar, montarGrupos, montarMembro, montarVivo, pontuacao, statusNoTema, zerado } from "../src/lib/visao.ts";

const N = Number(process.env.CARGA_N ?? 200);
const LOTE = 20;
const URLS = (process.env.RELAYS ?? "").split(",").filter(Boolean);
if (!URLS.length || URLS.some((u) => !/^ws:\/\/(127\.0\.0\.1|localhost)/.test(u))) {
  console.error("Use brokers locais: RELAYS=ws://127.0.0.1:18831/mqtt,ws://127.0.0.1:18832/mqtt");
  process.exit(2);
}

const inicio = Date.now();
const log = (...a: unknown[]) => console.log(`[${((Date.now() - inicio) / 1000).toFixed(1)}s]`, ...a);
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function esperar(desc: string, cond: () => boolean, ms = 180_000): Promise<number> {
  const t0 = Date.now();
  while (!cond()) {
    if (Date.now() - t0 > ms) throw new Error(`Tempo esgotado esperando: ${desc}`);
    await dormir(250);
  }
  const dt = Date.now() - t0;
  log("ok:", desc, `(${(dt / 1000).toFixed(1)} s)`);
  return dt;
}

// ------------------------------------------------------------------ medidas (sem mudar o site)
const pub = { n: 0, bytes: 0, maior: 0, maiorTopico: "" };
const recebido = new WeakMap<object, { msgs: number; bytes: number; pres: number }>();
const publicarOriginal = Relay.prototype.publicar;
Relay.prototype.publicar = function (this: Relay, topico: string, carga: string, opcoes?: Parameters<Relay["publicar"]>[2]) {
  pub.n++;
  pub.bytes += carga.length;
  if (carga.length > pub.maior) {
    pub.maior = carga.length;
    pub.maiorTopico = topico;
  }
  return publicarOriginal.call(this, topico, carga, opcoes);
};
const proto = Relay.prototype as unknown as { conectar(url: string, idx: number): mqtt.MqttClient };
const conectarOriginal = proto.conectar;
proto.conectar = function (this: object, url: string, idx: number) {
  const c = conectarOriginal.call(this, url, idx);
  c.on("message", (t: string, carga: Uint8Array) => {
    let r = recebido.get(this);
    if (!r) recebido.set(this, (r = { msgs: 0, bytes: 0, pres: 0 }));
    r.msgs++;
    r.bytes += carga.length;
    if (t.endsWith("/pres")) r.pres++;
  });
  return c;
};
const relayDe = (m: Motor) => (m as unknown as { relay: object | null }).relay;
const recebidoPor = (m: Motor) => recebido.get(relayDe(m) ?? {}) ?? { msgs: 0, bytes: 0, pres: 0 };
const brutosKB = (m: Motor) => {
  const b = (m as unknown as { brutos: Map<string, unknown> }).brutos;
  return JSON.stringify(Object.fromEntries(b)).length / 1024;
};
const erros: string[] = [];
const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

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
const pontosDe = (m: Motor, pid: string, temas = temasDe(m)) => {
  const vivos = new Map(temas.map((t) => [t.id, vivoDe(m, t.id)]));
  return pontuacao(pid, temas, vivos, m.doc(m.t.aprov), m.docsDoMembro(pid), new Map(), z(m)).pts;
};
/** Foto de mentira do tamanho de uma foto real reduzida pelo site (até 24 mil caracteres). */
const fotoFalsa = (i: number) => "data:image/jpeg;base64," + Buffer.alloc(16_500, i % 251).toString("base64");
const tamanhoDoc = (m: Motor, topico: string) => {
  const b = (m as unknown as { brutos: Map<string, { env: unknown }> }).brutos.get(topico);
  return b ? JSON.stringify(b.env).length : 0;
};

const g = await criarGenese("Carga", ["Lider Da Carga 1"]);
log(`sala de carga ${g.celula.id}, ${N} pessoas, ${URLS.length} relays`);
const motores: Motor[] = [];
const resumo: Array<[string, string]> = [];
const cpu0 = process.cpuUsage();
try {
  const lider = await Motor.abrir(g.celula, URLS);
  motores.push(lider);
  lider.aoEvento((e) => e.tipo === "erro" && erros.push(`líder: ${e.mensagem}`));
  await lider.assumirLideranca(g.segredos, g.docs);
  lider.conectar();
  await esperar("líder conectado", () => lider.conexao.conectados === URLS.length);
  const temas = temasDe(lider);
  assert.equal(temas.length, 4);

  // 1) 200 pessoas chegam em lotes de 20; metade põe foto; todas se inscrevem nos 4 temas
  const membros: Motor[] = [];
  const entrada: number[] = [];
  const tChegada = Date.now();
  for (let l = 0; l < N; l += LOTE) {
    await Promise.all(
      Array.from({ length: Math.min(LOTE, N - l) }, async (_, k) => {
        const i = l + k;
        const t0 = Date.now();
        const m = await Motor.abrir(g.celula, URLS);
        motores.push(m);
        membros[i] = m;
        m.aoEvento((e) => e.tipo === "erro" && erros.push(`membro ${i}: ${e.mensagem}`));
        m.conectar();
        while (temasDe(m).length < 4) await dormir(100);
        await m.criarJogador(`Pessoa ${String(i + 1).padStart(3, "0")}`, ["#00E067", "#FFFFFF", "#FFB648"][i % 3]);
        if (i % 2 === 0) Acoes.definirFoto(m, fotoFalsa(i));
        for (const t of temas) Acoes.inscrever(m, t.id, true);
        entrada.push(Date.now() - t0);
      }),
    );
    await dormir(1_500);
  }
  entrada.sort((a, b) => a - b);
  log(`chegada: ${N} aparelhos entraram em ${((Date.now() - tChegada) / 1000).toFixed(1)} s`);
  resumo.push(["Entrar na sala (do link até se inscrever)", `mediana ${(entrada[N >> 1] / 1000).toFixed(1)} s · pior ${(entrada[N - 1] / 1000).toFixed(1)} s`]);
  const pids = membros.map((m) => m.eu!.pid);
  const tema = temas[0];

  // 2) o líder vê as 200 inscrições nos 4 temas
  let dt = await esperar(`líder vê as ${N * 4} inscrições`, () =>
    temas.every((t) => pids.every((p) => membroDe(lider, p).inscritos.has(t.id))),
  );
  resumo.push([`Líder vê as ${N * 4} inscrições`, `${(dt / 1000).toFixed(1)} s depois do último entrar`]);

  // 3) grupos: sorteia em 8 grupos; todo mundo vê o seu
  Acoes.ativarGrupos(lider, true);
  Acoes.definirGrupos(lider, Acoes.gruposPadrao(8));
  Acoes.sortearGrupos(lider, pids);
  dt = await esperar(`as ${N} pessoas veem o grupo delas`, () => membros.every((m, i) => membroDe(m, pids[i]).grupo !== null));
  resumo.push([`Grupos sorteados chegam às ${N} pessoas`, `${(dt / 1000).toFixed(1)} s`]);

  // 4) aprova todo mundo nos 4 temas (o pior caso do documento de aprovações)
  for (const t of temas) Acoes.aprovar(lider, t.id, pids);
  dt = await esperar(`as ${N} pessoas liberadas no 1º tema`, () =>
    membros.every((m, i) => statusNoTema(membroDe(m, pids[i]), tema.id, m.doc(m.t.aprov), vivoDe(m, tema.id), z(m)) === "liberado"),
  );
  const maiorAprov = Math.max(tamanhoDoc(lider, lider.t.aprov), ...temas.map((t) => tamanhoDoc(lider, lider.t.aprovt(t.id))));
  resumo.push([`Aprovação de ${N} pessoas nos 4 temas`, `${(dt / 1000).toFixed(1)} s · maior documento ${kb(maiorAprov)} (um por tema)`]);

  // 5) ao vivo: pergunta de alternativas; as 200 respondem
  const alt = tema.passos.find((p) => p.tipo === "alternativas")!;
  const nOpcoes = (alt as unknown as { opcoes: string[] }).opcoes.length;
  const certa = lider.doc(lider.t.gab(tema.id))?.[`c:${alt.id}`]?.[2] as number;
  Acoes.comecar(lider, tema.id, tema.passos[0].id);
  Acoes.irParaPasso(lider, tema.id, alt.id);
  dt = await esperar(`as ${N} pessoas veem a pergunta ao vivo`, () => membros.every((m) => vivoDe(m, tema.id).passo === alt.id));
  resumo.push([`Pergunta ao vivo chega às ${N} pessoas`, `${(dt / 1000).toFixed(1)} s`]);
  const tResp = Date.now();
  for (const [i, m] of membros.entries()) Acoes.responder(m, tema.id, alt.id, { o: i % nOpcoes });
  await esperar(`líder recebe as ${N} respostas`, () => pids.every((p) => lider.doc(lider.t.priv(p))?.[`r:${tema.id}:${alt.id}`] !== undefined));
  resumo.push([`Líder recebe as ${N} respostas`, `${((Date.now() - tResp) / 1000).toFixed(1)} s`]);

  // 6) revela: quem acertou ganha 10 pontos no próprio celular
  const tRev = Date.now();
  Acoes.revelar(lider, tema.id, alt.id, { c: certa, r: "Explicação" });
  await esperar(`as ${N} pessoas veem os próprios pontos`, () =>
    membros.every((m, i) => pontosDe(m, pids[i], temas) === (i % nOpcoes === certa ? 10 : 0)),
  );
  resumo.push([`Revelação e pontos nos ${N} celulares`, `${((Date.now() - tRev) / 1000).toFixed(1)} s`]);

  // 7) placar: o líder calcula e publica; chega a todo mundo
  const t7 = performance.now();
  const valores = new Map(pids.map((p) => [p, { pts: pontosDe(lider, p, temas), ac: 0 }]));
  const calc = performance.now() - t7;
  Acoes.publicarPlacar(lider, valores);
  dt = await esperar(`as ${N} pessoas veem o placar`, () => membros.every((m) => lerPlacar(m.doc(m.t.placar), z(m)).size === N));
  resumo.push([`Placar de ${N} pessoas`, `líder calcula em ${calc.toFixed(0)} ms aqui · chega a todos em ${(dt / 1000).toFixed(1)} s · ${kb(tamanhoDoc(lider, lider.t.placar))}`]);

  // 8) presença
  await esperar(`líder vê as ${N} pessoas online`, () => pids.every((p) => lider.estaOnline(p)), 60_000);
  const amostra = membros[1];
  const pres0 = recebidoPor(amostra).pres;
  const presL0 = recebidoPor(lider).pres;
  await dormir(30_000);
  resumo.push(["Avisos de presença por segundo", `celular de membro ${((recebidoPor(amostra).pres - pres0) / 30).toFixed(1)} · celular do líder ${((recebidoPor(lider).pres - presL0) / 30).toFixed(1)}`]);

  // 9) celular que chega depois
  const r0 = Date.now();
  const novo = await Motor.abrir(g.celula, URLS);
  motores.push(novo);
  novo.conectar();
  await esperar(`celular novo vê as ${N} pessoas`, () => novo.perfis().length === N && temasDe(novo).length === 4);
  const tNovo = Date.now() - r0;
  await dormir(3_000);
  resumo.push(["Celular que chega depois (vê todo mundo, com fotos)", `${(tNovo / 1000).toFixed(1)} s · baixa ${mb(recebidoPor(novo).bytes)} (2 relays)`]);

  // 10) tamanhos
  resumo.push(["Maior mensagem publicada", `${kb(pub.maior)} (${pub.maiorTopico.slice(lider.t.base.length + 1)}) · limite ${kb(LIMITE_ENVELOPE)}`]);
  resumo.push(["Guardado no celular do líder", `${brutosKB(lider).toFixed(0)} KB (limite do navegador ~5 MB)`]);
  resumo.push(["Guardado no celular de um membro", `${brutosKB(amostra).toFixed(0)} KB`]);
  const cpu = process.cpuUsage(cpu0);
  resumo.push([`CPU deste computador simulando os ${N + 2} aparelhos`, `${((cpu.user + cpu.system) / 1e6).toFixed(0)} s`]);
  assert.ok(pub.maior <= LIMITE_ENVELOPE, "nenhuma mensagem passou do limite");
  assert.deepEqual(erros, [], "nenhum aparelho deu erro");
  log("TUDO CERTO ✔");
} finally {
  console.log("\nResumo (" + N + " pessoas):");
  for (const [k, v] of resumo) console.log(`  - ${k}: ${v}`);
  if (erros.length) console.log("  - Erros:", erros.slice(0, 5));
  const topicos = new Set<string>();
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
          }, 30_000);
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
