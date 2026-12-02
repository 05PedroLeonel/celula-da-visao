// Grupos (opcional): dividir a célula em grupos que passam pelos temas um de cada vez,
// sortear com tamanhos parecidos e trocar pessoas de grupo. Ou fazer tudo com todos juntos.
import { Minus, Plus, Shuffle, Users } from "lucide-react";
import { useEffect, useState } from "react";
import * as Acoes from "../lib/acoes";
import { CORES_GRUPO, type Grupo, type VisaoMembro } from "../lib/visao";
import { Confirmar, estilo, Folha, Personagem, primeiroNome, useAvisar } from "../ui/comum";
import { useGrupos, useMembros, useMotor, useVersaoDocs } from "../ui/contexto";
import { tocar } from "../ui/efeitos";

export function GruposLider({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const m = useMotor();
  useVersaoDocs();
  const grupos = useGrupos();
  const membros = useMembros();
  const avisar = useAvisar();
  const [sortear, setSortear] = useState(false);
  const [mover, setMover] = useState<VisaoMembro | null>(null);
  const [nomes, setNomes] = useState<Record<string, string>>({});
  useEffect(() => setNomes(Object.fromEntries(grupos.lista.map((g) => [g.id, g.nome]))), [grupos.lista]);
  const semGrupo = membros.filter((x) => !grupos.de.get(x.pid) || !grupos.lista.some((g) => g.id === grupos.de.get(x.pid)));
  const jaTemGente = membros.some((x) => grupos.de.has(x.pid));

  const mudarQuantidade = (n: number) => {
    const lista: Grupo[] = Array.from({ length: n }, (_, i) => grupos.lista[i] ?? { id: `g${Date.now().toString(36)}${i}`, nome: `Grupo ${i + 1}`, cor: CORES_GRUPO[i % CORES_GRUPO.length] });
    Acoes.definirGrupos(m, lista);
    tocar("toque");
  };

  return (
    <div className="grupos-lider">
      <section className="cartao">
        <label className="caixa-marcar">
          <input
            type="checkbox"
            checked={grupos.ativo}
            onChange={(e) => {
              Acoes.ativarGrupos(m, e.target.checked);
              tocar("toque");
            }}
          />
          <span>
            <strong>Separar a célula em grupos</strong>
            <small>
              {grupos.ativo
                ? "Cada grupo pode passar pelos temas em turmas separadas, e o placar mostra o destaque de cada grupo."
                : "Desligado: todo mundo participa junto, sem grupos."}
            </small>
          </span>
        </label>
      </section>

      {grupos.ativo && (
        <>
          <section className="cartao">
            <div className="linha-quantidade">
              <span>Quantos grupos?</span>
              <div className="contador-passos">
                <button className="botao-icone" aria-label="Menos um grupo" disabled={grupos.lista.length <= 2} onClick={() => mudarQuantidade(grupos.lista.length - 1)}>
                  <Minus size={18} />
                </button>
                <strong>{grupos.lista.length}</strong>
                <button className="botao-icone" aria-label="Mais um grupo" disabled={grupos.lista.length >= 8} onClick={() => mudarQuantidade(grupos.lista.length + 1)}>
                  <Plus size={18} />
                </button>
              </div>
            </div>
            <button className="botao primario largo" disabled={!membros.length} onClick={() => (jaTemGente ? setSortear(true) : (Acoes.sortearGrupos(m, membros.map((x) => x.pid)), tocar("ok")))}>
              <Shuffle size={18} /> Sortear todo mundo
            </button>
            <p className="dica pequena">O sorteio deixa os grupos com tamanhos parecidos. Depois, toque numa pessoa para trocar de grupo.</p>
          </section>

          <div className="quadro-grupos">
            {grupos.lista.map((g) => {
              const doGrupo = membros.filter((x) => grupos.de.get(x.pid) === g.id);
              return (
                <section key={g.id} className="cartao coluna-grupo" style={estilo({ "--cor": g.cor })}>
                  <form
                    className="nome-grupo"
                    onSubmit={(e) => {
                      e.preventDefault();
                      Acoes.definirGrupos(
                        m,
                        grupos.lista.map((x) => (x.id === g.id ? { ...x, nome: (nomes[g.id] ?? "").trim().slice(0, 30) || x.nome } : x)),
                      );
                      tocar("ok");
                      avisar({ texto: "Nome do grupo salvo.", tipo: "ok" });
                    }}
                  >
                    <span className="bolinha-grupo" />
                    <input value={nomes[g.id] ?? g.nome} onChange={(e) => setNomes({ ...nomes, [g.id]: e.target.value })} maxLength={30} aria-label="Nome do grupo" />
                    {(nomes[g.id] ?? g.nome) !== g.nome && <button className="botao primario pequeno">Salvar</button>}
                  </form>
                  <small className="dica">
                    {doGrupo.length} {doGrupo.length === 1 ? "pessoa" : "pessoas"}
                  </small>
                  <div className="gente-lista">
                    {doGrupo.map((x) => (
                      <button key={x.pid} className="pessoa-botao" onClick={() => setMover(x)}>
                        <Personagem nome={x.nome} cor={x.cor} foto={x.foto} tamanho={36} online={m.estaOnline(x.pid)} rotulo={primeiroNome(x.nome)} />
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
            <section className="cartao coluna-grupo sem-grupo">
              <div className="nome-grupo">
                <Users size={16} /> <strong>Sem grupo</strong>
              </div>
              <small className="dica">
                {semGrupo.length} {semGrupo.length === 1 ? "pessoa" : "pessoas"}
              </small>
              <div className="gente-lista">
                {semGrupo.map((x) => (
                  <button key={x.pid} className="pessoa-botao" onClick={() => setMover(x)}>
                    <Personagem nome={x.nome} cor={x.cor} foto={x.foto} tamanho={36} online={m.estaOnline(x.pid)} rotulo={primeiroNome(x.nome)} />
                  </button>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      <Folha aberta={!!mover} aoFechar={() => setMover(null)} titulo="Trocar de grupo">
        {mover && (
          <div className="trocar-grupo">
            <div className="perfil-topo">
              <Personagem nome={mover.nome} cor={mover.cor} foto={mover.foto} tamanho={56} />
              <h2>{mover.nome}</h2>
            </div>
            <div className="lista-grupos-escolha">
              {grupos.lista.map((g) => (
                <button
                  key={g.id}
                  className={`botao contorno botao-grupo ${grupos.de.get(mover.pid) === g.id ? "ativo" : ""}`}
                  style={estilo({ "--cor": g.cor })}
                  onClick={() => {
                    Acoes.moverParaGrupo(m, mover.pid, g.id);
                    tocar("ok");
                    setMover(null);
                  }}
                >
                  {g.nome}
                </button>
              ))}
              <button
                className="botao fantasma"
                onClick={() => {
                  Acoes.moverParaGrupo(m, mover.pid, null);
                  setMover(null);
                }}
              >
                Sem grupo
              </button>
            </div>
            <button
              className="botao fantasma pequeno"
              onClick={() => {
                const pid = mover.pid;
                setMover(null);
                abrirMembro(pid);
              }}
            >
              Ver ficha completa
            </button>
          </div>
        )}
      </Folha>
      <Confirmar
        aberto={sortear}
        titulo="Sortear de novo?"
        texto={<p>Todo mundo vai ser redistribuído nos grupos. Quem já estava num grupo pode mudar.</p>}
        confirmar="Sortear"
        aoConfirmar={() => {
          Acoes.sortearGrupos(
            m,
            membros.map((x) => x.pid),
          );
          setSortear(false);
          tocar("ok");
          avisar({ texto: "Grupos sorteados.", tipo: "ok" });
        }}
        aoCancelar={() => setSortear(false)}
      />
    </div>
  );
}
