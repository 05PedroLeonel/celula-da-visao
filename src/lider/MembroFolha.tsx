// Ficha de um membro (para o líder): grupo, inscrições, pontos por tema, pontos extras e remover.
import { Minus, Plus, Trophy, UserMinus } from "lucide-react";
import { useEffect, useState } from "react";
import * as Acoes from "../lib/acoes";
import { bonus, statusNoTema } from "../lib/visao";
import { Confirmar, dataHora, estilo, Folha, Personagem, useAvisar } from "../ui/comum";
import { useGrupos, useMembros, useMotor, usePontuacao, useTemas, useVivos, useZerado, vivoDe } from "../ui/contexto";
import { tocar } from "../ui/efeitos";

const ROTULOS: Record<string, string> = {
  livre: "Não se inscreveu",
  pendente: "Aguardando",
  liberado: "Na turma atual",
  concluido: "Participou",
  recusado: "Recusado",
};

export function MembroFolha({ pid, aoFechar }: { pid: string | null; aoFechar: () => void }) {
  const m = useMotor();
  const avisar = useAvisar();
  const membros = useMembros();
  const temas = useTemas();
  const vivos = useVivos();
  const grupos = useGrupos();
  const z = useZerado();
  const x = membros.find((y) => y.pid === pid);
  const pont = usePontuacao(pid);
  const extraAtual = pid ? bonus(m.doc(m.t.lider(pid)), z) : 0;
  const [extra, setExtra] = useState(extraAtual);
  const [remover, setRemover] = useState(false);
  useEffect(() => setExtra(extraAtual), [extraAtual, pid]);
  const aprov = m.doc(m.t.aprov);
  const g = x?.grupo ? grupos.lista.find((gg) => gg.id === x.grupo) : undefined;

  return (
    <Folha aberta={!!x} aoFechar={aoFechar} titulo="Membro">
      {x && (
        <div className="membro-folha">
          <div className="perfil-topo">
            <Personagem nome={x.nome} cor={x.cor} foto={x.foto} tamanho={64} online={m.estaOnline(x.pid)} />
            <div>
              <h2>{x.nome}</h2>
              <p className="perfil-pontos">
                <b>{pont?.pts ?? 0}</b> pontos · {pont?.acertos ?? 0} {pont?.acertos === 1 ? "acerto" : "acertos"}
              </p>
              {g && (
                <span className="tag-grupo" style={estilo({ "--cor": g.cor })}>
                  {g.nome}
                </span>
              )}
            </div>
          </div>

          <section>
            <h3 className="mini-titulo">
              <Trophy size={14} /> Pontos extras
            </h3>
            <div className="bonus">
              <button className="botao-icone" aria-label="Menos 5" onClick={() => setExtra((v) => v - 5)}>
                <Minus size={18} />
              </button>
              <input type="number" value={extra} onChange={(e) => setExtra(Math.round(Number(e.target.value) || 0))} aria-label="Pontos extras" />
              <button className="botao-icone" aria-label="Mais 5" onClick={() => setExtra((v) => v + 5)}>
                <Plus size={18} />
              </button>
              <button
                className="botao primario pequeno"
                disabled={extra === extraAtual}
                onClick={() => {
                  Acoes.definirBonus(m, x.pid, extra);
                  tocar("ok");
                  avisar({ texto: "Pontos extras salvos.", tipo: "ok" });
                }}
              >
                Salvar
              </button>
            </div>
            <p className="dica pequena">Ex.: participação, ajudou na organização, trouxe um convidado. Pode ser negativo.</p>
          </section>

          <section>
            <h3 className="mini-titulo">Temas</h3>
            <ul className="lista-temas-membro">
              {temas.map((t) => {
                const st = statusNoTema(x, t.id, aprov, vivoDe(vivos, t.id, z), z);
                const pts = pont?.porTema.get(t.id) ?? 0;
                return (
                  <li key={t.id}>
                    <span>{t.titulo}</span>
                    <small className={`status status-${st}`}>{ROTULOS[st]}</small>
                    {pts > 0 && <b>+{pts}</b>}
                  </li>
                );
              })}
            </ul>
          </section>

          <dl className="membro-dados">
            <dt>Entrou em</dt>
            <dd>{dataHora(x.criadoEm) || "—"}</dd>
            <dt>Última visita</dt>
            <dd>{dataHora(x.visto) || "—"}</dd>
          </dl>

          <button className="botao fantasma perigo-texto" onClick={() => setRemover(true)}>
            <UserMinus size={18} /> Remover da célula
          </button>
          <Confirmar
            aberto={remover}
            titulo="Remover da célula?"
            texto={
              <p>
                <strong>{x.nome}</strong> sai da programação, das turmas e do placar. Não dá para desfazer.
              </p>
            }
            confirmar="Remover"
            perigo
            aoConfirmar={() => {
              m.removerJogador(x.pid);
              setRemover(false);
              aoFechar();
              avisar({ texto: "Membro removido.", tipo: "ok" });
            }}
            aoCancelar={() => setRemover(false)}
          />
        </div>
      )}
    </Folha>
  );
}
