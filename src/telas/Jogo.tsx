// Casca do membro (igual à Gestão da Célula): topo azul-marinho, abas embaixo (Temas, Placar, Perfil) e o tema ao vivo.
// "Sou líder" (no perfil): quem tem a senha de líder abre o painel daqui mesmo.
import { Layers, LoaderCircle, Trophy, UserRound, UserX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as Acoes from "../lib/acoes";
import { placarPorGrupo, statusNoTema } from "../lib/visao";
import { Personagem, useAvisar } from "../ui/comum";
import {
  useEu,
  useGrupos,
  useMembros,
  useMotor,
  usePlacar,
  usePontuacao,
  useProgramacao,
  useSala,
  useTemas,
  useVersao,
  useVivos,
  useZerado,
  vivoDe,
} from "../ui/contexto";
import { tocar, vibrar } from "../ui/efeitos";
import { BarraAbas, Topo, TituloTela } from "../ui/casca";
import { StatusConexao } from "../ui/marca";
import { useNav } from "../ui/nav";
import { ListaPlacar, PlacarGrupos } from "../ui/placar";
import { Duvidas } from "./Duvidas";
import { LoginLider } from "./Entrada";
import { TelaPerfil } from "./MeuPerfil";
import { Programacao } from "./Programacao";
import { Sobre } from "./Sobre";
import { TemaAoVivo } from "./TemaAoVivo";

type Tela = { t: "programacao" } | { t: "tema"; id: string } | { t: "placar" } | { t: "perfil" };
type AbaMembro = "programacao" | "placar" | "perfil";

export function Jogo() {
  const m = useMotor();
  useVersao();
  const eu = useEu();
  const membros = useMembros();
  const temas = useTemas();
  const vivos = useVivos();
  const prog = useProgramacao();
  const grupos = useGrupos();
  const z = useZerado();
  const pont = usePontuacao(eu?.pid);
  const placar = usePlacar();
  const nav = useNav<Tela>({ t: "programacao" });
  const { nome: nomeSala } = useSala();
  const avisar = useAvisar();
  const [sobre, setSobre] = useState(false);
  const [duvidas, setDuvidas] = useState(false);
  const [lider, setLider] = useState(false);
  const [removido, setRemovido] = useState(false);

  useEffect(() => {
    Acoes.registrarVisita(m);
  }, [m]);

  // Ao entrar, começa do topo (a tela anterior podia estar rolada).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(
    () =>
      m.aoEvento((e) => {
        if (e.tipo === "removido") setRemovido(true);
        if (e.tipo === "erro") avisar({ texto: e.mensagem, tipo: "erro", duracao: 7000 });
      }),
    [m, avisar],
  );

  // Avisa quando o líder libera a pessoa num tema ou começa ao vivo.
  const antes = useRef(new Map<string, string>());
  useEffect(() => {
    if (!eu) return;
    const aprov = m.doc(m.t.aprov);
    for (const t of temas) {
      const v = vivoDe(vivos, t.id, z);
      const st = statusNoTema(eu, t.id, aprov, v, z);
      const chave = st === "liberado" ? `liberado:${v.estado}` : st;
      const anterior = antes.current.get(t.id);
      antes.current.set(t.id, chave);
      if (anterior === undefined || anterior === chave) continue;
      if (chave === "liberado:espera") {
        tocar("ok");
        vibrar([40, 30, 40]);
        avisar({ texto: `Você foi liberado em “${t.titulo}”.`, tipo: "ok", duracao: 6000 });
      } else if (chave === "liberado:aovivo" && !(nav.atual.t === "tema" && nav.atual.id === t.id)) {
        tocar("nivel");
        vibrar([60, 40, 60]);
        avisar({ texto: `Começou: “${t.titulo}”. Toque no aviso “Ao vivo agora” para entrar.`, tipo: "ok", duracao: 7000 });
      }
    }
  }, [eu, temas, vivos, z, m, avisar, nav.atual]);

  if (removido)
    return (
      <div className="tela-centro">
        <div className="cartao centro">
          <UserX size={40} />
          <h2>Você foi removido desta célula</h2>
          <p className="dica">Se foi engano, fale com o seu líder. Você pode entrar de novo com outro nome.</p>
          <button className="botao primario" onClick={() => void m.esquecerJogador()}>
            Entrar de novo
          </button>
        </div>
      </div>
    );

  if (!eu || !m.temConfiguracao())
    return (
      <div className="carregando-tela">
        <LoaderCircle className="girar" size={36} />
        <p>Carregando a célula…</p>
      </div>
    );

  const pontos = pont?.pts ?? 0;
  const atual = nav.atual;
  const aba: AbaMembro = atual.t === "placar" ? "placar" : atual.t === "perfil" ? "perfil" : "programacao";
  const irAba = (t: AbaMembro) => {
    tocar("toque");
    if (t === atual.t) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (t === "programacao") nav.inicio();
    else if (nav.profundidade > 1) nav.trocar({ t });
    else nav.ir({ t });
  };
  const temaAberto = atual.t === "tema" ? temas.find((t) => t.id === atual.id) : undefined;
  let corpo;
  if (atual.t === "tema" && temaAberto)
    corpo = <TemaAoVivo tema={temaAberto} eu={eu} membros={membros} vivo={vivoDe(vivos, temaAberto.id, z)} z={z} voltar={nav.voltar} />;
  else if (atual.t === "placar")
    corpo = (
      <div className="tela-placar">
        <TituloTela titulo="Placar" subtitulo="Pontos de todo mundo" />
        {prog.placarVisivel ? (
          <>
            {grupos.ativo && grupos.lista.length > 0 && (
              <>
                <h3 className="mini-titulo">Por grupo</h3>
                <PlacarGrupos porGrupo={placarPorGrupo(placar.linhas, grupos)} eu={eu.pid} />
              </>
            )}
            <h3 className="mini-titulo">Geral</h3>
            <ListaPlacar linhas={placar.linhas} grupos={grupos} eu={eu.pid} />
          </>
        ) : (
          <div className="cartao centro">
            <Trophy size={36} />
            <p className="dica">O líder ainda não abriu o placar.</p>
          </div>
        )}
      </div>
    );
  else if (atual.t === "perfil")
    corpo = (
      <TelaPerfil
        eu={eu}
        pontos={pontos}
        grupos={grupos}
        abrirSobre={() => setSobre(true)}
        abrirDuvidas={() => setDuvidas(true)}
        abrirLider={() => setLider(true)}
      />
    );
  else
    corpo = (
      <Programacao
        dados={{ eu, membros, temas, vivos, prog, grupos, z, pontosPorTema: pont?.porTema ?? new Map() }}
        abrirTema={(id) => nav.ir({ t: "tema", id })}
        abrirPlacar={() => irAba("placar")}
      />
    );

  return (
    <div className="casca">
      <Topo nome={nomeSala} aoNome={() => irAba("programacao")}>
        <StatusConexao compacto />
        <span className="pontos-pilula" title="Seus pontos">
          <b>{pontos}</b> pts
        </span>
        <button type="button" className="topo-perfil" onClick={() => irAba("perfil")} aria-label="Meu perfil" title="Meu perfil">
          <Personagem nome={eu.nome} cor={eu.cor} foto={eu.foto} tamanho={30} />
        </button>
      </Topo>
      <main className="jogo-corpo">{corpo}</main>
      <BarraAbas<AbaMembro>
        abas={[
          { id: "programacao", nome: "Temas", icone: Layers },
          { id: "placar", nome: "Placar", icone: Trophy, aviso: prog.placarVisivel },
          { id: "perfil", nome: "Perfil", icone: UserRound },
        ]}
        ativa={atual.t === "tema" ? null : aba}
        aoTrocar={irAba}
      />
      <Duvidas aberto={duvidas} aoFechar={() => setDuvidas(false)} />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
      <LoginLider aberto={lider} aoFechar={() => setLider(false)} />
    </div>
  );
}
