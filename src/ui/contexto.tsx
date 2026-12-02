// Liga o Motor ao React: ganchos com tudo o que as telas precisam, já montado e validado.
import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import {
  montarGab,
  montarProgramacao,
  montarTema,
  temasEmOrdem,
  type GabTema,
  type Programacao,
  type Tema,
} from "../lib/conteudo";
import { valor } from "../lib/doc";
import type { Motor } from "../lib/motor";
import { detalheDaSala, type SalaCfg } from "../lib/sala";
import {
  lerPlacar,
  montarGrupos,
  montarMembro,
  montarVivo,
  pontuacao,
  ranking,
  zerado,
  type Grupos,
  type LinhaPlacar,
  type Pontuacao,
  type ValorPlacar,
  type VisaoMembro,
  type Vivo,
} from "../lib/visao";

const CtxMotor = createContext<Motor | null>(null);
export const ProvedorMotor = CtxMotor.Provider;

export function useMotor(): Motor {
  const m = useContext(CtxMotor);
  if (!m) throw new Error("Motor ausente");
  return m;
}

/** Re-renderiza a cada atualização (inclui presença online). */
export function useVersao(): number {
  const m = useMotor();
  return useSyncExternalStore(m.assinar, () => m.versao);
}

/** Re-renderiza só quando algum documento muda. */
export function useVersaoDocs(): number {
  const m = useMotor();
  return useSyncExternalStore(m.assinar, () => m.versaoDocs);
}

export function useZerado(): number {
  const m = useMotor();
  useVersaoDocs();
  return zerado(m.doc(m.t.cfg));
}

export function useProgramacao(): Programacao {
  const m = useMotor();
  useVersaoDocs();
  const cont = m.doc(m.t.cont);
  return useMemo(() => montarProgramacao(cont), [cont]);
}

/** Temas na ordem da programação. */
export function useTemas(): Tema[] {
  const m = useMotor();
  const v = useVersaoDocs();
  const prog = useProgramacao();
  return useMemo(() => {
    const mapa = new Map<string, Tema>();
    for (const [id, d] of m.docsDo("tema")) {
      const t = montarTema(id, d);
      if (t) mapa.set(id, t);
    }
    return temasEmOrdem(prog, mapa);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, prog]);
}

/** Respostas certas e preparadas (só chegam ao aparelho de líder). */
export function useGabs(): Map<string, GabTema> {
  const m = useMotor();
  const v = useVersaoDocs();
  return useMemo(() => {
    const out = new Map<string, GabTema>();
    for (const [id, d] of m.docsDo("gab")) if (id !== "sala") out.set(id, montarGab(d));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);
}

export function useVivos(): Map<string, Vivo> {
  const m = useMotor();
  const v = useVersaoDocs();
  const z = useZerado();
  return useMemo(() => {
    const out = new Map<string, Vivo>();
    for (const [id, d] of m.docsDo("vivo")) out.set(id, montarVivo(d, z));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, z]);
}

export function vivoDe(vivos: Map<string, Vivo>, temaId: string, z: number): Vivo {
  return vivos.get(temaId) ?? montarVivo(undefined, z);
}

export function useGrupos(): Grupos {
  const m = useMotor();
  useVersaoDocs();
  const d = m.doc(m.t.grupos);
  return useMemo(() => montarGrupos(d), [d]);
}

/** Todos os membros da célula (de cada um, só o que é público). */
export function useMembros(): VisaoMembro[] {
  const m = useMotor();
  const v = useVersaoDocs();
  const z = useZerado();
  const grupos = useGrupos();
  return useMemo(
    () =>
      m
        .perfis()
        .map((p) => montarMembro(p.pid, p.doc, z, grupos))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [v, z, grupos],
  );
}

export function useEu(): VisaoMembro | null {
  const m = useMotor();
  const membros = useMembros();
  const pid = m.eu?.pid;
  return useMemo(() => membros.find((x) => x.pid === pid) ?? null, [membros, pid]);
}

/** Pontos calculados aqui mesmo (o membro calcula os dele; o líder, os de todos). */
export function usePontuacao(pid: string | null | undefined): Pontuacao | null {
  const m = useMotor();
  const v = useVersaoDocs();
  const temas = useTemas();
  const vivos = useVivos();
  const gabs = useGabs();
  const z = useZerado();
  return useMemo(
    () => (pid ? pontuacao(pid, temas, vivos, m.doc(m.t.aprov), m.docsDoMembro(pid), gabs, z) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pid, v, temas, vivos, gabs, z],
  );
}

/** Placar publicado pelos líderes. */
export function usePlacar(): { linhas: LinhaPlacar[]; valores: Map<string, ValorPlacar> } {
  const m = useMotor();
  useVersaoDocs();
  const z = useZerado();
  const membros = useMembros();
  const d = m.doc(m.t.placar);
  return useMemo(() => {
    const valores = lerPlacar(d, z);
    return { linhas: ranking(membros, valores), valores };
  }, [d, z, membros]);
}

export function useNomeCelula(): string {
  const m = useMotor();
  useVersaoDocs();
  return valor<string>(m.doc(m.t.cfg), "nome") ?? "Célula";
}

/** Nome da célula e o detalhe da sala ("Setor 2 · Unidade Boulevard"), para mostrar nas telas. */
export function useSala(): { nome: string; detalhe: string; sala: SalaCfg | null; expiraEm: number | null } {
  const m = useMotor();
  useVersaoDocs();
  const nome = valor<string>(m.doc(m.t.cfg), "nome") ?? "Célula";
  const sala = m.sala();
  return { nome, detalhe: detalheDaSala(sala ?? {}), sala, expiraEm: m.expiraEm() };
}

/** Imagem enviada pelos líderes (data URL) ou null enquanto não chega. */
export function useImagemEnviada(id: string | null): string | null {
  const m = useMotor();
  useVersaoDocs();
  return id ? m.imagem(id) : null;
}
