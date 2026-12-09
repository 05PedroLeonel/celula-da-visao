// Painel do líder: conduzir, inscrições, temas, grupos, placar e ajustes.
import { ClipboardList, HelpCircle, Layers, LogOut, Radio, Settings, Trophy, Users } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import * as A from "../lib/armazenamento";
import * as Acoes from "../lib/acoes";
import { pontuacao, type ValorPlacar } from "../lib/visao";
import { Duvidas } from "../telas/Duvidas";
import { Confirmar, useAvisar } from "../ui/comum";
import { useGabs, useMembros, useMotor, useSala, useTemas, useVersao, useVersaoDocs, useVivos, useZerado } from "../ui/contexto";
import { tocar, vibrar } from "../ui/efeitos";
import { Marca, StatusConexao } from "../ui/marca";
import { Ajustes } from "./Ajustes";
import { Conduzir } from "./Conduzir";
import { GruposLider } from "./Grupos";
import { Inscricoes } from "./Inscricoes";
import { MembroFolha } from "./MembroFolha";
import { PlacarLider } from "./PlacarLider";
import { Temas } from "./Temas";

export type Aba = "conduzir" | "inscricoes" | "temas" | "grupos" | "placar" | "ajustes";

const ABAS: Array<{ id: Aba; rotulo: string; icone: ReactNode }> = [
  { id: "conduzir", rotulo: "Conduzir", icone: <Radio size={18} /> },
  { id: "inscricoes", rotulo: "Inscrições", icone: <ClipboardList size={18} /> },
  { id: "temas", rotulo: "Temas", icone: <Layers size={18} /> },
  { id: "grupos", rotulo: "Grupos", icone: <Users size={18} /> },
  { id: "placar", rotulo: "Placar", icone: <Trophy size={18} /> },
  { id: "ajustes", rotulo: "Ajustes", icone: <Settings size={18} /> },
];

/** Recalcula os pontos de todos neste aparelho e publica o placar (só o que mudou). */
function usePublicarPlacar() {
  const m = useMotor();
  const v = useVersaoDocs();
  const temas = useTemas();
  const vivos = useVivos();
  const gabs = useGabs();
  const z = useZerado();
  const membros = useMembros();
  useEffect(() => {
    const t = setTimeout(() => {
      if (m.papel !== "lider" || !m.lider) return;
      const aprov = m.doc(m.t.aprov);
      const valores = new Map<string, ValorPlacar>();
      for (const x of membros) {
        const p = pontuacao(x.pid, temas, vivos, aprov, m.docsDoMembro(x.pid), gabs, z);
        valores.set(x.pid, { pts: p.pts, ac: p.acertos });
      }
      Acoes.publicarPlacar(m, valores);
    }, 1200);
    return () => clearTimeout(t);
  }, [m, v, temas, vivos, gabs, z, membros]);
}

export function Painel() {
  const m = useMotor();
  useVersao();
  const membros = useMembros();
  const temas = useTemas();
  const { nome: nomeCelula, detalhe } = useSala();
  const avisar = useAvisar();
  const salva = A.ler<Aba>("abaLider");
  const [aba, setAba] = useState<Aba>(ABAS.some((a) => a.id === salva) ? (salva as Aba) : "conduzir");
  const [membro, setMembro] = useState<string | null>(null);
  // Tocar de novo em "Conduzir" volta para a lista dos temas.
  const [reinicioConduzir, setReinicioConduzir] = useState(0);
  const [sair, setSair] = useState(false);
  const [duvidas, setDuvidas] = useState(false);
  const online = membros.filter((x) => m.estaOnline(x.pid)).length;
  usePublicarPlacar();

  // Ao entrar, começa do topo (a tela anterior podia estar rolada).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  // Avisa quando alguém se inscreve num tema.
  useEffect(
    () =>
      m.aoEvento((e) => {
        if (e.tipo === "erro") avisar({ texto: e.mensagem, tipo: "erro" });
        if (e.tipo !== "doc" || !e.remoto || !e.c.pid || e.c.tipo !== "perfil") return;
        // Só inscrições recentes (ao abrir o painel chegam também as antigas, que não precisam de aviso).
        const doc = m.doc(e.topico);
        const chave = e.novas.find((k) => k.startsWith("insc:") && doc?.[k]?.[2] === true && doc[k][0] > Date.now() - 90_000);
        if (!chave) return;
        const nome = m.perfilBase(e.c.pid)?.nome ?? "Alguém";
        const tema = temas.find((t) => t.id === chave.slice(5));
        tocar("toque");
        vibrar(30);
        avisar({ texto: `${nome} se inscreveu${tema ? ` em “${tema.titulo}”` : ""}.`, tipo: "ok" });
      }),
    [m, avisar, temas],
  );

  const trocarAba = (a: Aba) => {
    tocar("toque");
    if (a === "conduzir" && aba === "conduzir") {
      A.apagar("conduzindo");
      setReinicioConduzir((n) => n + 1);
    }
    A.gravar("abaLider", a);
    setAba(a);
    window.scrollTo({ top: 0 });
  };

  let corpo: ReactNode;
  if (aba === "conduzir") corpo = <Conduzir key={reinicioConduzir} abrirMembro={setMembro} irPara={trocarAba} />;
  else if (aba === "inscricoes") corpo = <Inscricoes abrirMembro={setMembro} />;
  else if (aba === "temas") corpo = <Temas />;
  else if (aba === "grupos") corpo = <GruposLider abrirMembro={setMembro} />;
  else if (aba === "placar") corpo = <PlacarLider abrirMembro={setMembro} />;
  else corpo = <Ajustes pedirSaida={() => setSair(true)} abrirDuvidas={() => setDuvidas(true)} />;

  return (
    <div className="painel">
      <header className="painel-topo">
        <Marca pequena />
        <div className="painel-marca">
          <strong>Painel do líder</strong>
          <span>
            {nomeCelula}
            {detalhe ? ` · ${detalhe}` : ""} · {membros.length} {membros.length === 1 ? "membro" : "membros"} · {online} online
          </span>
        </div>
        <StatusConexao />
        <button className="botao-icone" onClick={() => setDuvidas(true)} aria-label="Dúvidas">
          <HelpCircle size={20} />
        </button>
        <button className="botao fantasma pequeno" onClick={() => setSair(true)} aria-label="Sair do modo líder">
          <LogOut size={16} /> <span className="some-celular">Sair</span>
        </button>
      </header>
      <nav className="abas" role="tablist" aria-label="Abas do painel">
        {ABAS.map((a) => (
          <button key={a.id} role="tab" aria-selected={aba === a.id} className={aba === a.id ? "ativa" : ""} onClick={() => trocarAba(a.id)}>
            {a.icone}
            <span>{a.rotulo}</span>
          </button>
        ))}
      </nav>
      <main className="painel-corpo">{corpo}</main>
      <MembroFolha pid={membro} aoFechar={() => setMembro(null)} />
      <Duvidas aberto={duvidas} aoFechar={() => setDuvidas(false)} lider />
      <Confirmar
        aberto={sair}
        titulo="Sair do modo líder?"
        texto={
          <p>
            Este aparelho deixa de ter acesso ao painel
            {m.eu ? " e volta para a tela de membro" : ""}. Para entrar de novo, toque em <strong>Sou líder</strong> e digite
            uma senha de líder.
          </p>
        }
        confirmar="Sair"
        aoConfirmar={() => {
          setSair(false);
          A.apagar("abaLider");
          void m.sairDoModoLider();
        }}
        aoCancelar={() => setSair(false)}
      />
    </div>
  );
}
