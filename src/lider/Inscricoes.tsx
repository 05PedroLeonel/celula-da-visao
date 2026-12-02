// Inscrições: regra de quantos temas cada um escolhe e, por tema, quem aguarda, quem está na turma,
// quem já participou e quem foi recusado. Aprova um por um, todos ou um grupo inteiro.
import { Check, ChevronDown, Hourglass, Lock, LockOpen, RotateCcw, UserCheck, X } from "lucide-react";
import { useState } from "react";
import * as Acoes from "../lib/acoes";
import type { Tema } from "../lib/conteudo";
import { aprovacao, ocupadas, statusNoTema, type Grupos, type VisaoMembro, type Vivo } from "../lib/visao";
import { estilo, Personagem, useAvisar } from "../ui/comum";
import { useGrupos, useMembros, useMotor, useProgramacao, useTemas, useVersaoDocs, useVivos, useZerado, vivoDe } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { ImagemRef } from "../ui/imagem";

export function Inscricoes({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const m = useMotor();
  useVersaoDocs();
  const prog = useProgramacao();
  const temas = useTemas();
  const vivos = useVivos();
  const membros = useMembros();
  const grupos = useGrupos();
  const z = useZerado();
  const avisar = useAvisar();

  return (
    <div className="inscricoes">
      <section className="cartao">
        <h3 className="secao-titulo">Quantos temas cada pessoa pode escolher?</h3>
        <div className="seletor quebra" role="radiogroup">
          {[0, ...Array.from({ length: Math.max(0, temas.length - 1) }, (_, i) => i + 1)].map((n) => (
            <button
              key={n}
              role="radio"
              aria-checked={prog.maxTemas === n}
              className={prog.maxTemas === n ? "ativa" : ""}
              onClick={() => {
                Acoes.salvarRegras(m, n);
                tocar("toque");
                avisar({ texto: n ? `Cada pessoa escolhe até ${n} ${n === 1 ? "tema" : "temas"}.` : "Cada pessoa pode escolher todos os temas.", tipo: "ok" });
              }}
            >
              {n === 0 ? "Todos" : `Até ${n}`}
            </button>
          ))}
        </div>
        <p className="dica pequena">Vagas de cada tema: na aba Temas. Quem já se inscreveu continua inscrito se você diminuir o limite.</p>
      </section>

      {temas.map((t) => (
        <InscricoesDoTema key={t.id} tema={t} vivo={vivoDe(vivos, t.id, z)} membros={membros} grupos={grupos} z={z} abrirMembro={abrirMembro} />
      ))}
    </div>
  );
}

function InscricoesDoTema({
  tema,
  vivo,
  membros,
  grupos,
  z,
  abrirMembro,
}: {
  tema: Tema;
  vivo: Vivo;
  membros: VisaoMembro[];
  grupos: Grupos;
  z: number;
  abrirMembro: (pid: string) => void;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  const [aberto, setAberto] = useState(false);
  const aprov = m.doc(m.t.aprov);
  const por = (st: string) => membros.filter((x) => statusNoTema(x, tema.id, aprov, vivo, z) === st);
  const aguardando = por("pendente");
  const naTurma = por("liberado");
  const concluidos = por("concluido");
  const recusados = por("recusado");
  const usadas = ocupadas(membros, tema.id, aprov, z);

  const aprovar = (pids: string[], texto: string) => {
    Acoes.aprovar(m, tema.id, pids);
    tocar("ok");
    avisar({ texto, tipo: "ok" });
  };

  const Linha = ({ x, acoes }: { x: VisaoMembro; acoes: React.ReactNode }) => {
    const g = x.grupo ? grupos.lista.find((gg) => gg.id === x.grupo) : undefined;
    const a = aprovacao(aprov, tema.id, x.pid, z);
    return (
      <li className="linha-membro">
        <button className="linha-membro-info" onClick={() => abrirMembro(x.pid)}>
          <Personagem nome={x.nome} cor={x.cor} foto={x.foto} tamanho={32} online={m.estaOnline(x.pid)} />
          <span>
            <strong>{x.nome}</strong>
            {g && (
              <small className="tag-grupo" style={estilo({ "--cor": g.cor })}>
                {g.nome}
              </small>
            )}
            {a && "s" in a && a.s !== vivo.sessao && <small className="dica pequena"> turma anterior</small>}
          </span>
        </button>
        <span className="linha-membro-fim">{acoes}</span>
      </li>
    );
  };

  return (
    <section className="cartao inscricoes-tema">
      <button className="inscricoes-tema-topo" aria-expanded={aberto} onClick={() => setAberto((x) => !x)}>
        <span className="mini-capa">
          <ImagemRef valor={tema.img} />
        </span>
        <span className="inscricoes-tema-textos">
          <strong>{tema.titulo}</strong>
          <small>
            {tema.vagas ? `${usadas}/${tema.vagas} vagas` : `${usadas} ${usadas === 1 ? "inscrito" : "inscritos"}`}
            {!tema.abertas && " · inscrições fechadas"}
          </small>
        </span>
        {aguardando.length > 0 && <span className="contador">{aguardando.length}</span>}
        <ChevronDown size={20} className={aberto ? "virado" : ""} />
      </button>
      {aberto && (
        <div className="inscricoes-tema-corpo">
          <div className="linha-botoes quebra">
            <button
              className="botao contorno pequeno"
              onClick={() => {
                Acoes.abrirInscricoes(m, tema.id, !tema.abertas);
                tocar("toque");
              }}
            >
              {tema.abertas ? <Lock size={16} /> : <LockOpen size={16} />} {tema.abertas ? "Fechar inscrições" : "Abrir inscrições"}
            </button>
          </div>

          <h4 className="mini-titulo">
            <Hourglass size={14} /> Aguardando ({aguardando.length})
          </h4>
          {aguardando.length > 0 ? (
            <>
              <div className="linha-botoes quebra">
                <button className="botao primario pequeno" onClick={() => aprovar(aguardando.map((x) => x.pid), "Todos aprovados.")}>
                  <UserCheck size={16} /> Aprovar todos
                </button>
                {grupos.ativo &&
                  grupos.lista.map((g) => {
                    const doGrupo = aguardando.filter((x) => x.grupo === g.id);
                    return doGrupo.length ? (
                      <button
                        key={g.id}
                        className="botao contorno pequeno botao-grupo"
                        style={estilo({ "--cor": g.cor })}
                        onClick={() => aprovar(doGrupo.map((x) => x.pid), `${g.nome} aprovado.`)}
                      >
                        {g.nome} ({doGrupo.length})
                      </button>
                    ) : null;
                  })}
              </div>
              <ul className="lista-membros">
                {aguardando.map((x) => (
                  <Linha
                    key={x.pid}
                    x={x}
                    acoes={
                      <>
                        <button className="botao primario pequeno" onClick={() => aprovar([x.pid], `${x.nome} aprovado.`)}>
                          <Check size={15} /> Aprovar
                        </button>
                        <button className="botao-icone" aria-label={`Recusar ${x.nome}`} onClick={() => Acoes.recusar(m, tema.id, x.pid)}>
                          <X size={18} />
                        </button>
                      </>
                    }
                  />
                ))}
              </ul>
            </>
          ) : (
            <p className="dica pequena">Ninguém aguardando.</p>
          )}

          <h4 className="mini-titulo">Na turma atual ({naTurma.length})</h4>
          {naTurma.length ? (
            <ul className="lista-membros">
              {naTurma.map((x) => (
                <Linha
                  key={x.pid}
                  x={x}
                  acoes={
                    <button className="botao fantasma pequeno" onClick={() => Acoes.desfazerAprovacao(m, tema.id, x.pid)}>
                      <RotateCcw size={15} /> Desfazer
                    </button>
                  }
                />
              ))}
            </ul>
          ) : (
            <p className="dica pequena">Ninguém na turma atual.</p>
          )}

          {concluidos.length > 0 && (
            <>
              <h4 className="mini-titulo">Já participaram ({concluidos.length})</h4>
              <ul className="lista-membros">
                {concluidos.map((x) => (
                  <Linha
                    key={x.pid}
                    x={x}
                    acoes={
                      <button className="botao fantasma pequeno" onClick={() => aprovar([x.pid], `${x.nome} entrou na turma atual.`)}>
                        Pôr na turma atual
                      </button>
                    }
                  />
                ))}
              </ul>
            </>
          )}

          {recusados.length > 0 && (
            <>
              <h4 className="mini-titulo">Recusados ({recusados.length})</h4>
              <ul className="lista-membros">
                {recusados.map((x) => (
                  <Linha
                    key={x.pid}
                    x={x}
                    acoes={
                      <button className="botao fantasma pequeno" onClick={() => Acoes.desfazerAprovacao(m, tema.id, x.pid)}>
                        <RotateCcw size={15} /> Desfazer
                      </button>
                    }
                  />
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}
