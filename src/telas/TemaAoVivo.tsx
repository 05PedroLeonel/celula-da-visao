// Tema ao vivo (celular do membro): sala de espera, depois o passo que o líder está mostrando.
// Perguntas com alternativas: escolhe no celular e vê se acertou quando o líder revelar.
// Resposta livre: escreve no celular; o líder marca quem acertou.
import { Check, CheckCircle2, Hourglass, LoaderCircle, MessageCircle, Mic, PartyPopper, Send, Sparkles, Trophy, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as Acoes from "../lib/acoes";
import type { Passo, Tema } from "../lib/conteudo";
import {
  revelado,
  reveladoVisivel,
  resultadoPasso,
  sessaoDoMembro,
  statusNoTema,
  type DocsDoMembro,
  type VisaoMembro,
  type Vivo,
} from "../lib/visao";
import { Cabecalho, Personagem, primeiroNome, useAvisar } from "../ui/comum";
import { useMotor, useVersaoDocs } from "../ui/contexto";
import { confete, tocar, vibrar } from "../ui/efeitos";
import { ImagemRef } from "../ui/imagem";

const LETRAS = ["A", "B", "C", "D", "E", "F"];

export function TemaAoVivo({
  tema,
  eu,
  membros,
  vivo,
  z,
  voltar,
}: {
  tema: Tema;
  eu: VisaoMembro;
  membros: VisaoMembro[];
  vivo: Vivo;
  z: number;
  voltar: () => void;
}) {
  const m = useMotor();
  useVersaoDocs();
  const aprov = m.doc(m.t.aprov);
  const status = statusNoTema(eu, tema.id, aprov, vivo, z);
  const sessao = sessaoDoMembro(aprov, tema.id, eu.pid, z);
  const docs: DocsDoMembro = m.docsDoMembro(eu.pid);
  const naSessaoAtual = !!sessao && sessao === vivo.sessao;
  const indice = vivo.passo ? tema.passos.findIndex((p) => p.id === vivo.passo) : -1;
  const passo = indice >= 0 ? tema.passos[indice] : undefined;
  const participantes = naSessaoAtual
    ? membros.filter((x) => sessaoDoMembro(aprov, tema.id, x.pid, z) === vivo.sessao)
    : [];
  const aoVivo = naSessaoAtual && vivo.estado === "aovivo";

  // Avisa quando o líder começa ou muda de passo.
  const ultimo = useRef<string | null>(null);
  useEffect(() => {
    const chave = aoVivo ? `${vivo.sessao}:${vivo.passo}` : null;
    if (chave && ultimo.current && chave !== ultimo.current) {
      tocar("passo");
      vibrar(25);
    }
    ultimo.current = chave;
  }, [aoVivo, vivo.sessao, vivo.passo]);

  let corpo;
  if (status === "pendente" || status === "livre" || status === "recusado")
    corpo = (
      <div className="cartao centro">
        <Hourglass size={36} />
        <h2>{status === "recusado" ? "O líder não liberou desta vez" : "Aguardando o líder liberar"}</h2>
        <p className="dica">
          {status === "recusado"
            ? "Fale com o seu líder se achar que foi engano."
            : "Assim que o líder aprovar a sua inscrição, este tema abre aqui."}
        </p>
      </div>
    );
  else if (!naSessaoAtual || vivo.estado === "fim")
    corpo = <ResumoTema tema={tema} sessao={sessao} vivo={vivo} docs={docs} z={z} />;
  else if (vivo.estado === "espera" || !passo)
    corpo = (
      <div className="sala-espera surgir">
        <div className="sala-espera-capa">
          <ImagemRef valor={tema.img} />
        </div>
        <h2>
          <LoaderCircle className="girar" size={22} /> Aguardando o líder começar
        </h2>
        <p className="dica">Fique com o celular por perto: quando começar, a primeira parte aparece aqui sozinha.</p>
        {tema.palestrante && (
          <p className="palestrante">
            <Mic size={16} /> Com {tema.palestrante}
          </p>
        )}
        {participantes.length > 0 && (
          <>
            <h3 className="mini-titulo">Nesta turma ({participantes.length})</h3>
            <div className="gente-lista">
              {participantes.map((x) => (
                <Personagem
                  key={x.pid}
                  nome={x.nome}
                  cor={x.cor}
                  foto={x.foto}
                  tamanho={44}
                  online={m.vePresenca() ? m.estaOnline(x.pid) : undefined}
                  voce={x.pid === eu.pid}
                  rotulo={primeiroNome(x.nome)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    );
  else
    corpo = (
      <PassoMembro key={`${vivo.sessao}:${passo.id}`} tema={tema} passo={passo} sessao={sessao} vivo={vivo} docs={docs} z={z} />
    );

  return (
    <div className="tela-tema">
      <Cabecalho
        titulo={tema.titulo}
        sub={aoVivo && indice >= 0 ? `Parte ${indice + 1} de ${tema.passos.length}` : tema.palestrante ? `Com ${tema.palestrante}` : undefined}
        voltar={voltar}
        direita={
          aoVivo ? (
            <span className="selo-ao-vivo pequeno">
              <span className="pulso" /> Ao vivo
            </span>
          ) : undefined
        }
      />
      {aoVivo && (
        <div className="progresso-passos" aria-hidden="true">
          {tema.passos.map((p, i) => (
            <span key={p.id} className={i < indice ? "feito" : i === indice ? "atual" : ""} />
          ))}
        </div>
      )}
      {corpo}
    </div>
  );
}

function SeloPontos({ passo }: { passo: Passo }) {
  if (passo.tipo !== "alternativas" && passo.tipo !== "livre") return null;
  return passo.pontos > 0 ? (
    <span className="selo-pontos">
      <Trophy size={14} /> Vale {passo.pontos} {passo.pontos === 1 ? "ponto" : "pontos"}
    </span>
  ) : (
    <span className="selo-pontos neutro">Não vale pontos</span>
  );
}

function PassoMembro({
  tema,
  passo,
  sessao,
  vivo,
  docs,
  z,
}: {
  tema: Tema;
  passo: Passo;
  sessao: string | null;
  vivo: Vivo;
  docs: DocsDoMembro;
  z: number;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  // O que aparece no celular: a resposta revelada, a não ser que o líder tenha escondido (os pontos continuam).
  const rev = reveladoVisivel(vivo, sessao, passo.id);
  // Revelada (mesmo escondida depois): a resposta do membro fica travada.
  const travada = !!revelado(vivo, sessao, passo.id);
  const res = resultadoPasso(passo, tema.id, sessao, vivo, docs, undefined, z);
  const acertouVisivel = passo.tipo === "alternativas" && !rev ? null : res.acertou;
  const [texto, setTexto] = useState(res.resposta?.t ?? "");
  const comemorou = useRef(false);

  // Comemora uma vez quando aparece o acerto.
  useEffect(() => {
    if (acertouVisivel && res.pontos > 0 && !comemorou.current) {
      comemorou.current = true;
      tocar("conquista");
      vibrar([40, 30, 80]);
      confete({ quantidade: 70 });
    }
  }, [acertouVisivel, res.pontos]);

  const enviarTexto = () => {
    const t = texto.trim();
    if (!t) return;
    Acoes.responder(m, tema.id, passo.id, { t });
    tocar("ok");
    avisar({ texto: "Resposta enviada para o líder.", tipo: "ok" });
  };

  return (
    <article className={`cartao-passo tipo-${passo.tipo} surgir`}>
      {passo.tipo === "texto" ? (
        <>
          {passo.img && (
            <div className="passo-imagem">
              <ImagemRef valor={passo.img} padrao="" />
            </div>
          )}
          {passo.titulo && <h2 className="passo-titulo">{passo.titulo}</h2>}
          <p className="passo-texto">{passo.texto}</p>
        </>
      ) : (
        <>
          <div className="passo-meta">
            <span className="passo-tipo">
              <MessageCircle size={14} /> {passo.tipo === "reflexao" ? "Para conversar" : passo.tipo === "alternativas" ? "Escolha uma alternativa" : "Responda aqui"}
            </span>
            <SeloPontos passo={passo} />
          </div>
          {passo.img && (
            <div className="passo-imagem">
              <ImagemRef valor={passo.img} padrao="" />
            </div>
          )}
          <h2 className="passo-pergunta">{passo.texto}</h2>

          {passo.tipo === "reflexao" && !rev?.r && (
            <p className="dica">
              <Sparkles size={14} /> Pense, converse e responda em voz alta. O líder pode mandar uma resposta para aparecer aqui.
            </p>
          )}

          {passo.tipo === "alternativas" && (
            <div className="alternativas" role="radiogroup" aria-label="Alternativas">
              {passo.opcoes.map((o, i) => {
                const escolhida = res.resposta?.o === i;
                const certa = rev?.c === i;
                const classe = rev ? (certa ? "certa" : escolhida ? "errada" : "apagada") : escolhida ? "escolhida" : "";
                return (
                  <button
                    key={i}
                    role="radio"
                    aria-checked={escolhida}
                    className={`alternativa ${classe}`}
                    disabled={travada}
                    onClick={() => {
                      Acoes.responder(m, tema.id, passo.id, { o: i });
                      tocar("toque");
                      vibrar(15);
                    }}
                  >
                    <span className="alternativa-letra">{LETRAS[i]}</span>
                    <span className="alternativa-texto">{o}</span>
                    {rev && certa && <CheckCircle2 size={20} />}
                    {rev && escolhida && !certa && <XCircle size={20} />}
                  </button>
                );
              })}
              {!travada && (
                <p className="dica centro">
                  {res.resposta?.o !== undefined ? (
                    <>
                      <Check size={14} /> Resposta guardada. Dá para trocar até o líder revelar.
                    </>
                  ) : (
                    "Toque na alternativa que você acha certa."
                  )}
                </p>
              )}
            </div>
          )}

          {passo.tipo === "livre" && (
            <form
              className="resposta-livre"
              onSubmit={(e) => {
                e.preventDefault();
                enviarTexto();
              }}
            >
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={Acoes.MAX_RESPOSTA}
                rows={3}
                placeholder="Escreva a sua resposta"
                disabled={travada}
                aria-label="Sua resposta"
              />
              {!travada && (
                <button className="botao primario" disabled={!texto.trim() || texto.trim() === res.resposta?.t}>
                  <Send size={16} /> {res.resposta?.t ? "Atualizar resposta" : "Enviar resposta"}
                </button>
              )}
              {res.resposta?.t && !travada && <p className="dica">Enviada. Você pode mudar até o líder revelar.</p>}
            </form>
          )}

          {rev?.r && (
            <div className="resposta-lider surgir">
              <small>Resposta do líder</small>
              <p>{rev.r}</p>
            </div>
          )}

          {(passo.tipo === "alternativas" || passo.tipo === "livre") && passo.pontos > 0 && (
            <ResultadoPergunta acertou={acertouVisivel} pontos={passo.pontos} revelado={!!rev} tipo={passo.tipo} respondeu={!!res.resposta} />
          )}
        </>
      )}
    </article>
  );
}

function ResultadoPergunta({
  acertou,
  pontos,
  revelado: rev,
  tipo,
  respondeu,
}: {
  acertou: boolean | null;
  pontos: number;
  revelado: boolean;
  tipo: "alternativas" | "livre";
  respondeu: boolean;
}) {
  if (acertou)
    return (
      <div className="resultado-pergunta acertou surgir">
        <PartyPopper size={22} /> <strong>Acertou! +{pontos} pontos</strong>
      </div>
    );
  if (tipo === "alternativas" && rev)
    return <div className="resultado-pergunta errou surgir">{respondeu ? "Não foi dessa vez. Bora para a próxima!" : "Você não respondeu esta."}</div>;
  if (tipo === "livre" && acertou === false) return <div className="resultado-pergunta errou surgir">Não valeu ponto desta vez.</div>;
  if (tipo === "livre" && respondeu) return <p className="dica centro">O líder vai ver a sua resposta e marcar se acertou.</p>;
  return null;
}

/** Depois que a sessão acaba: as perguntas, o que respondeu e os pontos. */
function ResumoTema({ tema, sessao, vivo, docs, z }: { tema: Tema; sessao: string | null; vivo: Vivo; docs: DocsDoMembro; z: number }) {
  const resultados = tema.passos
    .filter((p) => p.tipo !== "texto")
    .map((p) => ({ p, r: resultadoPasso(p, tema.id, sessao, vivo, docs, undefined, z), rev: reveladoVisivel(vivo, sessao, p.id) }));
  const total = resultados.reduce((s, x) => s + (x.r.acertou ? x.r.pontos : 0), 0);
  return (
    <div className="resumo-tema surgir">
      <div className="cartao centro">
        <Trophy size={36} />
        <h2>Tema concluído</h2>
        <p className="pontos-ganhos">{total ? `+${total} pontos neste tema` : "Obrigado por participar!"}</p>
      </div>
      <h3 className="mini-titulo">Suas respostas</h3>
      <ul className="lista-resumo">
        {resultados.map(({ p, r, rev }) => (
          <li key={p.id}>
            <p className="resumo-pergunta">{p.texto}</p>
            {p.tipo === "alternativas" && (
              <p className="dica">
                Você: {r.resposta?.o !== undefined ? `${LETRAS[r.resposta.o]}) ${p.opcoes[r.resposta.o] ?? ""}` : "não respondeu"}
                {rev?.c !== undefined ? ` · Certa: ${LETRAS[rev.c]}) ${p.opcoes[rev.c] ?? ""}` : ""}
              </p>
            )}
            {p.tipo === "livre" && <p className="dica">Você: {r.resposta?.t ?? "não respondeu"}</p>}
            {rev?.r && <p className="resumo-lider">{rev.r}</p>}
            {r.acertou && r.pontos > 0 && <span className="selo-pontos">+{r.pontos}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
