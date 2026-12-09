// Conduzir: o líder escolhe um tema e conduz ao vivo. Aprova a turma, começa, passa as partes,
// vê quantos responderam, revela a resposta e marca quem acertou. Vários líderes podem conduzir
// temas diferentes ao mesmo tempo (cada tema tem a sua própria sessão).
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  EyeOff,
  Flag,
  Hourglass,
  Mic,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import * as A from "../lib/armazenamento";
import * as Acoes from "../lib/acoes";
import { ROTULOS_PASSO, type GabTema, type Passo, type Tema } from "../lib/conteudo";
import {
  escondida,
  marca,
  resposta,
  revelado,
  sessaoDoMembro,
  statusNoTema,
  type Grupos,
  type VisaoMembro,
  type Vivo,
} from "../lib/visao";
import { Cabecalho, Confirmar, estilo, Personagem, primeiroNome, useAvisar, Vazio } from "../ui/comum";
import { useGabs, useGrupos, useMembros, useMotor, useTemas, useVersao, useVivos, useZerado, vivoDe } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { ImagemRef } from "../ui/imagem";
import type { Aba } from "./Painel";

const LETRAS = ["A", "B", "C", "D", "E", "F"];

function turma(m: ReturnType<typeof useMotor>, tema: Tema, membros: VisaoMembro[], vivo: Vivo, z: number) {
  const aprov = m.doc(m.t.aprov);
  const naTurma = vivo.sessao ? membros.filter((x) => sessaoDoMembro(aprov, tema.id, x.pid, z) === vivo.sessao) : [];
  const aguardando = membros.filter((x) => statusNoTema(x, tema.id, aprov, vivo, z) === "pendente");
  return { naTurma, aguardando };
}

export function Conduzir({ abrirMembro, irPara }: { abrirMembro: (pid: string) => void; irPara: (a: Aba) => void }) {
  const m = useMotor();
  useVersao();
  const temas = useTemas();
  const vivos = useVivos();
  const z = useZerado();
  const membros = useMembros();
  const [temaId, setTemaId] = useState<string | null>(() => A.ler<string>("conduzindo") ?? null);
  const tema = temas.find((t) => t.id === temaId);
  const escolher = (id: string | null) => {
    tocar("toque");
    if (id) A.gravar("conduzindo", id);
    else A.apagar("conduzindo");
    setTemaId(id);
    window.scrollTo({ top: 0 });
  };

  if (tema) return <ConduzirTema tema={tema} vivo={vivoDe(vivos, tema.id, z)} voltar={() => escolher(null)} abrirMembro={abrirMembro} irPara={irPara} />;

  return (
    <div className="conduzir">
      <p className="dica">Escolha o tema que você vai conduzir. Outros líderes podem conduzir outros temas ao mesmo tempo.</p>
      {temas.length === 0 && <Vazio titulo="Nenhum tema ainda" texto="Crie os temas na aba Temas." />}
      <ul className="lista-conduzir">
        {temas.map((t) => {
          const v = vivoDe(vivos, t.id, z);
          const { naTurma, aguardando } = turma(m, t, membros, v, z);
          const idx = v.passo ? t.passos.findIndex((p) => p.id === v.passo) : -1;
          const atual = idx >= 0 ? t.passos[idx] : undefined;
          let estado = "Nenhuma turma aberta";
          if (v.estado === "espera") estado = `Sala de espera · ${naTurma.length} na turma`;
          if (v.estado === "aovivo") estado = `Ao vivo · parte ${idx + 1} de ${t.passos.length}`;
          if (v.estado === "fim") estado = `Turma ${v.numero} encerrada`;
          const pergunta = atual && (atual.tipo === "alternativas" || atual.tipo === "livre");
          const responderam = pergunta
            ? naTurma.filter((x) => resposta(m.doc(m.t.priv(x.pid)), t.id, atual.id, z)).length
            : 0;
          return (
            <li key={t.id}>
              <button className={`cartao-conduzir est-${v.estado ?? "nada"}`} onClick={() => escolher(t.id)}>
                <span className="cartao-conduzir-capa">
                  <ImagemRef valor={t.img} />
                </span>
                <span className="cartao-conduzir-textos">
                  <strong>{t.titulo}</strong>
                  <small>
                    {v.estado === "aovivo" && <span className="pulso" />} {estado}
                  </small>
                  {v.estado === "aovivo" && atual && (
                    <small className="cartao-conduzir-agora">
                      {pergunta ? `${responderam} de ${naTurma.length} responderam · ` : `${naTurma.length} na turma · `}
                      {atual.titulo || atual.texto}
                    </small>
                  )}
                  {t.palestrante && (
                    <small>
                      <Mic size={12} /> {t.palestrante}
                    </small>
                  )}
                  {v.estado === "aovivo" && t.passos.length > 0 && (
                    <span className="progresso-partes" aria-hidden="true">
                      <span style={estilo({ "--p": (idx + 1) / t.passos.length })} />
                    </span>
                  )}
                </span>
                {aguardando.length > 0 && <span className="contador">{aguardando.length}</span>}
                <ChevronRight size={20} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ConduzirTema({
  tema,
  vivo,
  voltar,
  abrirMembro,
  irPara,
}: {
  tema: Tema;
  vivo: Vivo;
  voltar: () => void;
  abrirMembro: (pid: string) => void;
  irPara: (a: Aba) => void;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  const membros = useMembros();
  const grupos = useGrupos();
  const gabs = useGabs();
  const z = useZerado();
  const [grupoNova, setGrupoNova] = useState<string>("");
  const [encerrar, setEncerrar] = useState(false);
  const { naTurma, aguardando } = turma(m, tema, membros, vivo, z);
  const indice = vivo.passo ? tema.passos.findIndex((p) => p.id === vivo.passo) : -1;
  const passo = indice >= 0 ? tema.passos[indice] : undefined;
  const grupoAtual = vivo.grupo ? grupos.lista.find((g) => g.id === vivo.grupo) : undefined;
  const turmaAberta = !!vivo.sessao && vivo.estado !== "fim";

  const aprovar = (pids: string[], texto: string) => {
    Acoes.aprovar(m, tema.id, pids);
    tocar("ok");
    avisar({ texto, tipo: "ok" });
  };

  return (
    <div className="conduzir">
      <Cabecalho
        titulo={tema.titulo}
        sub={vivo.sessao ? `Turma ${vivo.numero}${grupoAtual ? ` · ${grupoAtual.nome}` : ""}` : "Nenhuma turma aberta"}
        voltar={voltar}
        direita={
          vivo.estado === "aovivo" ? (
            <span className="selo-ao-vivo pequeno">
              <span className="pulso" /> Ao vivo
            </span>
          ) : undefined
        }
      />

      <section className="cartao turma">
        <div className="turma-topo">
          <h3 className="secao-titulo">
            <Users size={18} /> Turma {turmaAberta ? `(${naTurma.length})` : ""}
            {turmaAberta && naTurma.length > 0 && (
              <small className="turma-online">{naTurma.filter((x) => m.estaOnline(x.pid)).length} online</small>
            )}
          </h3>
          {grupos.ativo && grupos.lista.length > 0 && turmaAberta && (
            <label className="seletor-grupo">
              <span>Grupo</span>
              <select value={vivo.grupo ?? ""} onChange={(e) => Acoes.definirGrupoDaSessao(m, tema.id, e.target.value || null)}>
                <option value="">Todos / misto</option>
                {grupos.lista.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {turmaAberta && naTurma.length > 0 ? (
          <TurmaGente pessoas={naTurma} abrirMembro={abrirMembro} />
        ) : (
          turmaAberta && <p className="dica">Ninguém aprovado nesta turma ainda.</p>
        )}
        {aguardando.length > 0 && (
          <div className="aguardando">
            <p>
              <Hourglass size={15} /> <strong>{aguardando.length}</strong> {aguardando.length === 1 ? "pessoa aguardando" : "pessoas aguardando"} liberação
            </p>
            <div className="linha-botoes quebra">
              <button className="botao primario pequeno" onClick={() => aprovar(aguardando.map((x) => x.pid), "Turma aprovada.")}>
                <UserCheck size={16} /> Aprovar todos ({aguardando.length})
              </button>
              {grupos.ativo &&
                grupos.lista.map((g) => {
                  const doGrupo = aguardando.filter((x) => x.grupo === g.id);
                  if (!doGrupo.length) return null;
                  return (
                    <button
                      key={g.id}
                      className="botao contorno pequeno botao-grupo"
                      style={estilo({ "--cor": g.cor })}
                      onClick={() => aprovar(doGrupo.map((x) => x.pid), `${g.nome} aprovado.`)}
                    >
                      Aprovar {g.nome} ({doGrupo.length})
                    </button>
                  );
                })}
              <button className="botao fantasma pequeno" onClick={() => irPara("inscricoes")}>
                <ClipboardList size={16} /> Ver lista
              </button>
            </div>
          </div>
        )}
      </section>

      {!turmaAberta ? (
        <section className="cartao controles">
          {vivo.estado === "fim" ? (
            <>
              <h3 className="secao-titulo">
                <Flag size={18} /> Turma {vivo.numero} encerrada
              </h3>
              <p className="dica">Para apresentar o tema de novo (por exemplo, para o próximo grupo), abra uma nova turma e aprove quem vai participar.</p>
            </>
          ) : (
            <p className="dica">Abra uma turma para aprovar as pessoas e começar. Cada vez que o tema é apresentado é uma turma.</p>
          )}
          {grupos.ativo && grupos.lista.length > 0 && (
            <label className="seletor-grupo">
              <span>Turma de qual grupo?</span>
              <select value={grupoNova} onChange={(e) => setGrupoNova(e.target.value)}>
                <option value="">Todos / misto</option>
                {grupos.lista.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="linha-botoes quebra">
            <button
              className="botao primario"
              onClick={() => {
                Acoes.abrirSessao(m, tema.id, grupoNova || null);
                tocar("ok");
              }}
            >
              <Plus size={18} /> {vivo.estado === "fim" ? "Nova turma" : "Abrir turma"}
            </button>
            {vivo.estado === "fim" && (
              <button className="botao fantasma" onClick={() => Acoes.reabrir(m, tema.id)}>
                <RotateCcw size={18} /> Reabrir a turma {vivo.numero}
              </button>
            )}
          </div>
        </section>
      ) : vivo.estado === "espera" || !passo ? (
        <section className="cartao controles">
          <h3 className="secao-titulo">
            <Hourglass size={18} /> Sala de espera
          </h3>
          <p className="dica">
            Quem foi aprovado já está vendo a sala de espera no celular. Quando todos estiverem prontos, comece.
          </p>
          <button
            className="botao primario largo"
            disabled={!tema.passos.length}
            onClick={() => {
              Acoes.comecar(m, tema.id, tema.passos[0]?.id ?? null);
              tocar("nivel");
            }}
          >
            <Play size={18} /> Começar
          </button>
          {!tema.passos.length && <p className="erro">Este tema ainda não tem partes. Monte na aba Temas.</p>}
        </section>
      ) : (
        <>
          <PassoLider
            key={`${vivo.sessao}:${passo.id}`}
            tema={tema}
            passo={passo}
            indice={indice}
            vivo={vivo}
            naTurma={naTurma}
            gab={gabs.get(tema.id)}
            z={z}
            grupos={grupos}
            abrirMembro={abrirMembro}
          />
          <div className="navegacao-conduzir">
            <button
              className="botao contorno"
              disabled={indice <= 0}
              onClick={() => {
                Acoes.irParaPasso(m, tema.id, tema.passos[indice - 1].id);
                tocar("passo");
              }}
            >
              <ChevronLeft size={18} /> Anterior
            </button>
            {indice < tema.passos.length - 1 ? (
              <button
                className="botao primario"
                onClick={() => {
                  Acoes.irParaPasso(m, tema.id, tema.passos[indice + 1].id);
                  tocar("passo");
                }}
              >
                Próxima <ChevronRight size={18} />
              </button>
            ) : (
              <button className="botao primario" onClick={() => setEncerrar(true)}>
                <Flag size={18} /> Encerrar tema
              </button>
            )}
          </div>
          {indice < tema.passos.length - 1 && (
            <button className="botao fantasma pequeno centro-bloco" onClick={() => setEncerrar(true)}>
              <Flag size={16} /> Encerrar agora
            </button>
          )}
        </>
      )}

      {!!vivo.sessao && tema.passos.length > 0 && (
        <RoteiroTema tema={tema} vivo={vivo} naTurma={naTurma} indice={indice} z={z} />
      )}

      <Confirmar
        aberto={encerrar}
        titulo="Encerrar o tema para esta turma?"
        texto={<p>Os celulares mostram o resumo com as respostas e os pontos. Dá para reabrir depois, se precisar.</p>}
        confirmar="Encerrar"
        aoConfirmar={() => {
          Acoes.encerrar(m, tema.id);
          setEncerrar(false);
          tocar("conquista");
        }}
        aoCancelar={() => setEncerrar(false)}
      />
    </div>
  );
}

function PassoLider({
  tema,
  passo,
  indice,
  vivo,
  naTurma,
  gab,
  z,
  grupos,
  abrirMembro,
}: {
  tema: Tema;
  passo: Passo;
  indice: number;
  vivo: Vivo;
  naTurma: VisaoMembro[];
  gab: GabTema | undefined;
  z: number;
  grupos: Grupos;
  abrirMembro: (pid: string) => void;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  const rev = revelado(vivo, vivo.sessao, passo.id);
  const oculta = escondida(vivo, vivo.sessao, rev);
  const [todasLivres, setTodasLivres] = useState(false);
  const preparada = gab?.preparada[passo.id] ?? "";
  const [texto, setTexto] = useState(rev?.r ?? preparada);
  useEffect(() => {
    if (rev?.r) setTexto(rev.r);
  }, [rev?.r]);
  const respostas = naTurma.map((x) => ({
    x,
    r: resposta(m.doc(m.t.priv(x.pid)), tema.id, passo.id, z),
    mk: marca(m.doc(m.t.lider(x.pid)), tema.id, passo.id, z),
  }));
  const responderam = respostas.filter((a) => a.r).length;
  const faltam = respostas.filter((a) => !a.r).map((a) => a.x);
  const LIMITE_LIVRES = 6;
  const livres = respostas.filter((a) => a.r);
  const livresVisiveis = todasLivres ? livres : livres.slice(0, LIMITE_LIVRES);
  const certa = gab?.certa[passo.id];
  const vale = (passo.tipo === "alternativas" || passo.tipo === "livre") && passo.pontos > 0;

  const revelar = () => {
    Acoes.revelar(m, tema.id, passo.id, passo.tipo === "alternativas" ? { c: certa, r: texto } : { r: texto });
    tocar("conquista");
    avisar({ texto: passo.tipo === "alternativas" ? "Resposta revelada nos celulares." : "Resposta enviada para os celulares.", tipo: "ok" });
  };

  return (
    <article className={`cartao cartao-passo-lider tipo-${passo.tipo}`}>
      <div className="passo-meta">
        <span className="passo-tipo">
          Parte {indice + 1} · {ROTULOS_PASSO[passo.tipo]}
        </span>
        {(passo.tipo === "alternativas" || passo.tipo === "livre") && (
          <span className={`selo-pontos ${vale ? "" : "neutro"}`}>
            {vale ? (
              <>
                <Trophy size={13} /> {passo.pontos} pts
              </>
            ) : (
              "Sem pontos"
            )}
          </span>
        )}
      </div>
      {passo.img && (
        <div className="passo-imagem">
          <ImagemRef valor={passo.img} padrao="" />
        </div>
      )}
      {passo.tipo === "texto" ? (
        <>
          {passo.titulo && <h2 className="passo-titulo">{passo.titulo}</h2>}
          <p className="passo-texto">{passo.texto}</p>
          <p className="dica">Este texto está aparecendo nos celulares da turma.</p>
        </>
      ) : (
        <>
          <h2 className="passo-pergunta">{passo.texto}</h2>
          {passo.tipo !== "reflexao" && (
            <p className="contagem-respostas">
              <strong>{responderam}</strong> de {naTurma.length} responderam
            </p>
          )}
        </>
      )}

      {passo.tipo === "alternativas" && (
        <div className="distribuicao">
          {passo.opcoes.map((o, i) => {
            const n = respostas.filter((a) => a.r?.o === i).length;
            const p = responderam ? n / responderam : 0;
            return (
              <div key={i} className={`barra-opcao ${i === certa ? "certa" : ""}`} style={estilo({ "--p": p })}>
                <span className="barra-opcao-letra">{LETRAS[i]}</span>
                <span className="barra-opcao-texto">
                  {o}
                  {i === certa && <CheckCircle2 size={15} />}
                </span>
                <span className="barra-opcao-n">{n}</span>
              </div>
            );
          })}
          {certa === undefined && <p className="erro">Marque a alternativa certa no editor do tema para poder revelar.</p>}
        </div>
      )}

      {passo.tipo === "livre" && livres.length > 0 && (
        <ul className="respostas-livres">
          {livresVisiveis.map(({ x, r, mk }) => {
            const g = x.grupo ? grupos.lista.find((gg) => gg.id === x.grupo) : undefined;
            return (
              <li key={x.pid} className={mk === true ? "certa" : mk === false ? "errada" : ""}>
                <Personagem nome={x.nome} cor={x.cor} foto={x.foto} tamanho={30} />
                <div className="resposta-livre-textos">
                  <strong>
                    {primeiroNome(x.nome)}
                    {g && (
                      <small className="tag-grupo" style={estilo({ "--cor": g.cor })}>
                        {g.nome}
                      </small>
                    )}
                  </strong>
                  <p>{r?.t}</p>
                </div>
                {vale && r && (
                  <div className="marcar-acerto">
                    <button
                      className={`botao-icone ${mk === true ? "ativo-ok" : ""}`}
                      aria-label={`${x.nome} acertou`}
                      onClick={() => Acoes.marcarAcerto(m, x.pid, tema.id, passo.id, mk === true ? null : true)}
                    >
                      <ThumbsUp size={18} />
                    </button>
                    <button
                      className={`botao-icone ${mk === false ? "ativo-erro" : ""}`}
                      aria-label={`${x.nome} não acertou`}
                      onClick={() => Acoes.marcarAcerto(m, x.pid, tema.id, passo.id, mk === false ? null : false)}
                    >
                      <ThumbsDown size={18} />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {passo.tipo === "livre" && livres.length > LIMITE_LIVRES && (
        <button className="ver-todas" onClick={() => setTodasLivres(!todasLivres)}>
          {todasLivres ? "Mostrar menos" : `Ver todas as ${livres.length} respostas`}
        </button>
      )}

      {(passo.tipo === "alternativas" || passo.tipo === "livre") && naTurma.length > 0 && faltam.length > 0 && (
        <details className="faltam" open={faltam.length <= 8}>
          <summary>
            <Hourglass size={15} /> Faltam responder ({faltam.length})
          </summary>
          <div className="gente-lista">
            {faltam.map((x) => (
              <button key={x.pid} className="pessoa-botao" onClick={() => abrirMembro(x.pid)}>
                <Personagem nome={x.nome} cor={x.cor} foto={x.foto} tamanho={30} online={m.estaOnline(x.pid)} rotulo={primeiroNome(x.nome)} />
              </button>
            ))}
          </div>
        </details>
      )}

      {passo.tipo !== "texto" && (
        <div className="revelar">
          <label className="campo">
            <span>
              {passo.tipo === "alternativas" ? "Explicação (aparece junto com a resposta certa)" : "Resposta para mandar aos celulares"}
            </span>
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={Acoes.MAX_RESPOSTA_LIDER} />
          </label>
          <div className="linha-botoes quebra">
            {rev && oculta ? (
              <>
                <span className="selo-escondida">
                  <EyeOff size={15} /> Escondida dos celulares
                </span>
                <button
                  className="botao contorno pequeno"
                  onClick={() => {
                    Acoes.revelar(m, tema.id, passo.id, { c: rev.c, r: rev.r });
                    tocar("ok");
                    avisar({ texto: "A resposta apareceu de novo nos celulares.", tipo: "ok" });
                  }}
                >
                  <Eye size={16} /> Mostrar de novo
                </button>
              </>
            ) : rev ? (
              <>
                <span className="selo-enviada">
                  <Eye size={15} /> {passo.tipo === "alternativas" ? "Revelada" : "Enviada"}
                </span>
                {texto.trim() !== (rev.r ?? "") && (
                  <button className="botao contorno pequeno" onClick={revelar}>
                    <Send size={16} /> Atualizar
                  </button>
                )}
                <button className="botao fantasma pequeno" onClick={() => Acoes.esconderRevelacao(m, tema.id, passo.id)}>
                  <EyeOff size={16} /> Esconder
                </button>
              </>
            ) : (
              <button
                className="botao primario"
                disabled={passo.tipo === "alternativas" ? certa === undefined : !texto.trim()}
                onClick={revelar}
              >
                {passo.tipo === "alternativas" ? <Radio size={18} /> : <Send size={18} />}{" "}
                {passo.tipo === "alternativas" ? "Revelar a resposta certa" : "Enviar resposta"}
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

/** Turma com muita gente: mostra as primeiras e o resto em "Ver todos", com busca pelo nome. */
function TurmaGente({ pessoas, abrirMembro }: { pessoas: VisaoMembro[]; abrirMembro: (pid: string) => void }) {
  const m = useMotor();
  const LIMITE = 14;
  const [todos, setTodos] = useState(false);
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const filtradas = termo ? pessoas.filter((x) => x.nome.toLocaleLowerCase("pt-BR").includes(termo)) : pessoas;
  const mostrar = todos ? filtradas : filtradas.slice(0, LIMITE);
  return (
    <>
      {todos && pessoas.length > LIMITE && (
        <label className="busca-pessoas">
          <Search size={16} aria-hidden="true" />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar pelo nome" aria-label="Procurar na turma" />
        </label>
      )}
      <div className="gente-lista">
        {mostrar.map((x) => (
          <button key={x.pid} className="pessoa-botao" onClick={() => abrirMembro(x.pid)}>
            <Personagem nome={x.nome} cor={x.cor} foto={x.foto} tamanho={40} online={m.estaOnline(x.pid)} rotulo={primeiroNome(x.nome)} />
          </button>
        ))}
        {!mostrar.length && <p className="dica">Ninguém com esse nome.</p>}
      </div>
      {pessoas.length > LIMITE && (
        <button
          className="botao fantasma pequeno alinhar-inicio"
          onClick={() => {
            setTodos(!todos);
            setBusca("");
          }}
        >
          {todos ? "Mostrar menos" : `Ver todos (${pessoas.length})`}
        </button>
      )}
    </>
  );
}

const ROTULO_CURTO: Record<Passo["tipo"], string> = {
  texto: "Texto",
  reflexao: "Para conversar",
  alternativas: "Alternativas",
  livre: "Resposta livre",
};

/**
 * O tema inteiro: as partes em ordem, onde a turma está, quantos responderam cada pergunta e o que já foi
 * revelado. O líder leva a turma para qualquer parte e pode esconder de uma vez as respostas reveladas.
 */
function RoteiroTema({ tema, vivo, naTurma, indice, z }: { tema: Tema; vivo: Vivo; naTurma: VisaoMembro[]; indice: number; z: number }) {
  const m = useMotor();
  const avisar = useAvisar();
  const [esconder, setEsconder] = useState(false);
  const aoVivo = vivo.estado === "aovivo";
  const naEspera = vivo.estado === "espera";
  const privs = naTurma.map((x) => m.doc(m.t.priv(x.pid)));
  const linhas = tema.passos.map((p, i) => {
    const rev = revelado(vivo, vivo.sessao, p.id);
    const pergunta = p.tipo === "alternativas" || p.tipo === "livre";
    const responderam = pergunta ? privs.filter((d) => resposta(d, tema.id, p.id, z)).length : 0;
    return { p, i, rev, oculta: escondida(vivo, vivo.sessao, rev), pergunta, responderam };
  });
  const visiveis = linhas.filter((l) => l.rev && !l.oculta).length;
  const ocultas = linhas.filter((l) => l.rev && l.oculta).length;
  const ir = (passoId: string) => {
    Acoes.irParaPasso(m, tema.id, passoId);
    tocar("passo");
  };

  return (
    <section className="cartao roteiro-tema">
      <div className="roteiro-tema-topo">
        <h3 className="secao-titulo">
          <ClipboardList size={18} /> Roteiro do tema
        </h3>
        <div className="linha-botoes quebra">
          {visiveis > 0 && (
            <button className="botao fantasma pequeno" onClick={() => setEsconder(true)}>
              <EyeOff size={16} /> Esconder todas as respostas ({visiveis})
            </button>
          )}
          {ocultas > 0 && (
            <button
              className="botao contorno pequeno"
              onClick={() => {
                Acoes.mostrarTodas(m, tema.id);
                tocar("ok");
                avisar({ texto: "As respostas apareceram de novo nos celulares.", tipo: "ok" });
              }}
            >
              <Eye size={16} /> Mostrar de novo ({ocultas})
            </button>
          )}
        </div>
      </div>
      <ol className="roteiro-partes">
        {linhas.map(({ p, i, rev, oculta, pergunta, responderam }) => {
          const agora = aoVivo && i === indice;
          const passou = aoVivo && indice >= 0 && i < indice;
          return (
            <li key={p.id} className={`roteiro-parte ${agora ? "agora" : ""} ${passou ? "passou" : ""}`}>
              <span className="roteiro-numero">{passou ? <CheckCircle2 size={16} /> : i + 1}</span>
              <span className="roteiro-textos">
                <small>
                  {ROTULO_CURTO[p.tipo]}
                  {agora && <b className="roteiro-agora">AGORA</b>}
                </small>
                <strong>{p.titulo || p.texto || "Sem texto"}</strong>
                <span className="roteiro-numeros">
                  {pergunta && (
                    <span className={responderam === naTurma.length && naTurma.length > 0 ? "ok" : ""}>
                      {responderam} de {naTurma.length} responderam
                    </span>
                  )}
                  {rev && !oculta && (
                    <span className="ok">
                      <Eye size={13} /> {p.tipo === "alternativas" ? "Revelada" : "Enviada"}
                    </span>
                  )}
                  {rev && oculta && (
                    <span>
                      <EyeOff size={13} /> Escondida
                    </span>
                  )}
                </span>
              </span>
              {(aoVivo || naEspera) && !agora && (
                <button className="botao fantasma pequeno" onClick={() => ir(p.id)}>
                  {naEspera ? "Começar aqui" : "Ir para cá"}
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <Confirmar
        aberto={esconder}
        titulo="Esconder todas as respostas?"
        texto={
          <p>
            {visiveis === 1 ? "A resposta revelada some" : `As ${visiveis} respostas reveladas somem`} dos celulares desta turma (na
            pergunta e no resumo do fim). Os pontos continuam valendo, e o que você revelar depois aparece normalmente. Dá para
            mostrar de novo quando quiser.
          </p>
        }
        confirmar="Esconder"
        aoConfirmar={() => {
          Acoes.esconderTodas(m, tema.id);
          setEsconder(false);
          tocar("toque");
          avisar({ texto: "Respostas escondidas dos celulares.", tipo: "info" });
        }}
        aoCancelar={() => setEsconder(false)}
      />
    </section>
  );
}
