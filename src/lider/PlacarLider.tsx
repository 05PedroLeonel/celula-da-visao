// Placar do líder: pontos de todos (recalculados neste aparelho e enviados a todos), destaque de cada
// grupo, grupo com mais pontos, mostrar ou esconder para os membros e o pódio para o telão.
import { Eye, EyeOff, Maximize2, Trophy, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import * as Acoes from "../lib/acoes";
import { placarPorGrupo } from "../lib/visao";
import { useAvisar } from "../ui/comum";
import { useGrupos, useMotor, usePlacar, useProgramacao } from "../ui/contexto";
import { confete, tocar } from "../ui/efeitos";
import { ListaPlacar, PlacarGrupos, Podio } from "../ui/placar";
import { Faixas } from "../ui/marca";

export function PlacarLider({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const m = useMotor();
  const prog = useProgramacao();
  const grupos = useGrupos();
  const { linhas } = usePlacar();
  const avisar = useAvisar();
  const [podio, setPodio] = useState<"geral" | "grupos" | null>(null);
  const porGrupo = grupos.ativo ? placarPorGrupo(linhas, grupos) : [];

  return (
    <div className="placar-lider">
      <section className="cartao">
        <label className="caixa-marcar">
          <input
            type="checkbox"
            checked={prog.placarVisivel}
            onChange={(e) => {
              Acoes.mostrarPlacar(m, e.target.checked);
              tocar("toque");
              avisar({ texto: e.target.checked ? "Os membros já veem o placar." : "Placar escondido dos membros.", tipo: "ok" });
            }}
          />
          <span>
            <strong>
              {prog.placarVisivel ? <Eye size={15} /> : <EyeOff size={15} />} Mostrar o placar para os membros
            </strong>
            <small>Os pontos são calculados sozinhos: alternativas depois de reveladas, resposta livre quando você marca, mais os pontos extras.</small>
          </span>
        </label>
        <div className="linha-botoes quebra">
          <button
            className="botao primario"
            onClick={() => {
              setPodio("geral");
              tocar("conquista");
              confete({ quantidade: 120 });
            }}
          >
            <Trophy size={18} /> Pódio geral
          </button>
          {porGrupo.length > 0 && (
            <button
              className="botao contorno"
              onClick={() => {
                setPodio("grupos");
                tocar("conquista");
                confete({ quantidade: 120 });
              }}
            >
              <Maximize2 size={18} /> Resultado por grupo
            </button>
          )}
        </div>
      </section>

      {porGrupo.length > 0 && (
        <>
          <h3 className="mini-titulo">Por grupo</h3>
          <PlacarGrupos porGrupo={porGrupo} />
        </>
      )}
      <h3 className="mini-titulo">Geral</h3>
      <p className="dica pequena">Toque numa pessoa para ver os pontos dela e dar pontos extras.</p>
      <ListaPlacar linhas={linhas} grupos={grupos} aoTocar={abrirMembro} />

      {podio &&
        createPortal(
          <div className="tela-podio" role="dialog" aria-modal="true" aria-label="Pódio">
            <Faixas />
            <button className="modal-fechar" aria-label="Fechar" onClick={() => setPodio(null)}>
              <X size={22} />
            </button>
            <div className="tela-podio-conteudo">
              <p className="sobretitulo">{prog.titulo || "Célula da Visão"}</p>
              {podio === "geral" ? (
                <Podio linhas={linhas} titulo="Vencedores da célula" />
              ) : (
                <>
                  <h2 className="podio-titulo">Resultado por grupo</h2>
                  <PlacarGrupos porGrupo={porGrupo} />
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
