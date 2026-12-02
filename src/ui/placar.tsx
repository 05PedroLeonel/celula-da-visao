// Placar: lista geral, vencedor de cada grupo e pódio. Usado pelo membro (quando o líder libera) e pelo líder.
import { Crown, Medal, Trophy, Users } from "lucide-react";
import type { Grupos, LinhaPlacar, PlacarGrupo } from "../lib/visao";
import { estilo, Personagem, primeiroNome } from "./comum";

export function ListaPlacar({
  linhas,
  grupos,
  eu,
  aoTocar,
  extra,
}: {
  linhas: LinhaPlacar[];
  grupos: Grupos;
  eu?: string;
  aoTocar?: (pid: string) => void;
  /** algo a mais no fim da linha (ex.: botões de bônus do líder) */
  extra?: (l: LinhaPlacar) => React.ReactNode;
}) {
  if (!linhas.length) return <p className="dica">Ainda ninguém por aqui.</p>;
  return (
    <ol className="lista-placar">
      {linhas.map((l) => {
        const g = l.grupo ? grupos.lista.find((x) => x.id === l.grupo) : undefined;
        const conteudo = (
          <>
            <span className={`posicao p${l.posicao}`}>{l.posicao <= 3 && l.pts > 0 ? <Medal size={18} /> : null}{l.posicao}º</span>
            <Personagem nome={l.nome} cor={l.cor} foto={l.foto} tamanho={34} voce={l.pid === eu} />
            <span className="placar-nome">
              <strong>{l.nome}</strong>
              {g && (
                <small className="tag-grupo" style={estilo({ "--cor": g.cor })}>
                  {g.nome}
                </small>
              )}
            </span>
            <span className="placar-pts">
              <b>{l.pts}</b> pts
            </span>
          </>
        );
        return (
          <li key={l.pid} className={l.pid === eu ? "eu" : ""}>
            {aoTocar ? (
              <button className="linha-placar" onClick={() => aoTocar(l.pid)}>
                {conteudo}
              </button>
            ) : (
              <div className="linha-placar">{conteudo}</div>
            )}
            {extra?.(l)}
          </li>
        );
      })}
    </ol>
  );
}

export function PlacarGrupos({ porGrupo, eu }: { porGrupo: PlacarGrupo[]; eu?: string }) {
  if (!porGrupo.length) return null;
  return (
    <div className="placar-grupos">
      {porGrupo.map((pg, i) => (
        <section key={pg.grupo.id} className="cartao placar-grupo" style={estilo({ "--cor": pg.grupo.cor })}>
          <header>
            <span className="placar-grupo-nome">
              {i === 0 && pg.total > 0 ? <Crown size={18} /> : <Users size={18} />} {pg.grupo.nome}
            </span>
            <span className="placar-pts">
              <b>{pg.total}</b> pts
            </span>
          </header>
          {pg.vencedores.length > 0 ? (
            <p className="vencedor-grupo">
              <Trophy size={15} /> {pg.vencedores.length > 1 ? "Empate: " : "Destaque: "}
              {pg.vencedores.map((v) => primeiroNome(v.nome)).join(" e ")} ({pg.vencedores[0].pts} pts)
            </p>
          ) : (
            <p className="dica pequena">Ninguém pontuou ainda.</p>
          )}
          <div className="gente-lista">
            {pg.linhas.map((l) => (
              <Personagem key={l.pid} nome={l.nome} cor={l.cor} foto={l.foto} tamanho={32} voce={l.pid === eu} rotulo={`${l.pts}`} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Pódio com os três primeiros (para mostrar no telão ou no fim da Célula da Visão). */
export function Podio({ linhas, titulo }: { linhas: LinhaPlacar[]; titulo?: string }) {
  const top = linhas.filter((l) => l.pts > 0).slice(0, 3);
  const ordem = [top[1], top[0], top[2]];
  return (
    <div className="podio">
      {titulo && <h2 className="podio-titulo">{titulo}</h2>}
      {top.length === 0 ? (
        <p className="dica centro">Ainda ninguém pontuou.</p>
      ) : (
        <div className="podio-degraus">
          {ordem.map((l, i) =>
            l ? (
              <div key={l.pid} className={`degrau d${[2, 1, 3][i]}`}>
                <Personagem nome={l.nome} cor={l.cor} foto={l.foto} tamanho={[64, 84, 56][i]} />
                <strong>{primeiroNome(l.nome)}</strong>
                <span>{l.pts} pts</span>
                <div className="degrau-bloco">{[2, 1, 3][i]}º</div>
              </div>
            ) : (
              <div key={i} className="degrau vazio" />
            ),
          )}
        </div>
      )}
    </div>
  );
}
