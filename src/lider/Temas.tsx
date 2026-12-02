// Temas: criar, editar, ordenar e apagar. Cada tema tem capa (ilustração ou foto), palestrante,
// horário, vagas, versículos e as partes: texto, pergunta de reflexão, alternativas ou resposta livre.
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  CircleDot,
  Image as ImageIcon,
  ListChecks,
  MessageCircle,
  PenLine,
  Plus,
  Save,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import * as Acoes from "../lib/acoes";
import {
  DICAS_PASSO,
  LIMITES,
  pontosDoTema,
  ROTULOS_PASSO,
  TIPOS_PASSO,
  type GabTema,
  type Passo,
  type Tema,
  type TipoPasso,
} from "../lib/conteudo";
import { Cabecalho, Confirmar, useAvisar, Vazio } from "../ui/comum";
import { useGabs, useMotor, useProgramacao, useTemas, useVersaoDocs } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { EscolherImagem, ImagemRef } from "../ui/imagem";

const ICONES: Record<TipoPasso, ReactNode> = {
  texto: <AlignLeft size={16} />,
  reflexao: <MessageCircle size={16} />,
  alternativas: <ListChecks size={16} />,
  livre: <PenLine size={16} />,
};

const LETRAS = ["A", "B", "C", "D", "E", "F"];

function novoTema(): Tema {
  return {
    id: Acoes.novoIdTema(),
    titulo: "",
    descricao: "",
    img: "g:visao",
    palestrante: "",
    horario: "",
    vagas: 0,
    abertas: true,
    versiculos: [],
    passos: [],
  };
}

function novoPasso(tipo: TipoPasso): Passo {
  return {
    id: Acoes.novoIdPasso(),
    tipo,
    titulo: "",
    texto: "",
    img: "",
    opcoes: tipo === "alternativas" ? ["", ""] : [],
    pontos: tipo === "alternativas" || tipo === "livre" ? 10 : 0,
  };
}

export function Temas() {
  const m = useMotor();
  useVersaoDocs();
  const temas = useTemas();
  const gabs = useGabs();
  const prog = useProgramacao();
  const avisar = useAvisar();
  const [editando, setEditando] = useState<{ tema: Tema; gab: GabTema; novo: boolean } | null>(null);
  const [apagar, setApagar] = useState<Tema | null>(null);
  const [titulo, setTitulo] = useState(prog.titulo);
  useEffect(() => setTitulo(prog.titulo), [prog.titulo]);

  if (editando)
    return (
      <EditorTema
        inicial={editando}
        aoSair={(salvo) => {
          setEditando(null);
          window.scrollTo({ top: 0 });
          if (salvo) avisar({ texto: "Tema salvo.", tipo: "ok" });
        }}
      />
    );

  const mover = (i: number, d: -1 | 1) => {
    const ids = temas.map((t) => t.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    Acoes.ordenarTemas(m, ids);
    tocar("toque");
  };

  return (
    <div className="temas-lider">
      <section className="cartao">
        <h3 className="secao-titulo">Título do encontro</h3>
        <form
          className="linha-form"
          onSubmit={(e) => {
            e.preventDefault();
            Acoes.tituloDoEncontro(m, titulo);
            tocar("ok");
            avisar({ texto: "Título salvo.", tipo: "ok" });
          }}
        >
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={LIMITES.titulo} placeholder="Ex.: Célula da Visão de dezembro" aria-label="Título do encontro" />
          <button className="botao primario pequeno" disabled={titulo === prog.titulo}>
            Salvar
          </button>
        </form>
        <p className="dica pequena">Aparece no topo da programação dos membros. Em branco, fica “Célula da Visão”.</p>
      </section>

      <div className="linha-botoes">
        <button
          className="botao primario"
          disabled={temas.length >= LIMITES.temas}
          onClick={() => {
            tocar("toque");
            setEditando({ tema: novoTema(), gab: { certa: {}, preparada: {} }, novo: true });
          }}
        >
          <Plus size={18} /> Novo tema
        </button>
      </div>

      {temas.length === 0 && <Vazio titulo="Nenhum tema" texto="Crie o primeiro tema da Célula da Visão." />}
      <ul className="lista-temas-lider">
        {temas.map((t, i) => (
          <li key={t.id} className="cartao tema-lider">
            <button className="tema-lider-capa" onClick={() => setEditando({ tema: structuredClone(t), gab: structuredClone(gabs.get(t.id) ?? { certa: {}, preparada: {} }), novo: false })}>
              <ImagemRef valor={t.img} />
            </button>
            <div className="tema-lider-textos">
              <strong>{t.titulo}</strong>
              <small>
                {t.passos.length} {t.passos.length === 1 ? "parte" : "partes"}
                {pontosDoTema(t) ? ` · até ${pontosDoTema(t)} pts` : ""}
                {t.palestrante ? ` · ${t.palestrante}` : ""}
                {t.horario ? ` · ${t.horario}` : ""}
                {t.vagas ? ` · ${t.vagas} vagas` : ""}
              </small>
            </div>
            <div className="tema-lider-acoes">
              <button className="botao-icone" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, -1)}>
                <ArrowUp size={18} />
              </button>
              <button className="botao-icone" aria-label="Descer" disabled={i === temas.length - 1} onClick={() => mover(i, 1)}>
                <ArrowDown size={18} />
              </button>
              <button
                className="botao contorno pequeno"
                onClick={() => setEditando({ tema: structuredClone(t), gab: structuredClone(gabs.get(t.id) ?? { certa: {}, preparada: {} }), novo: false })}
              >
                <PenLine size={15} /> Editar
              </button>
              <button className="botao-icone perigo-texto" aria-label={`Apagar ${t.titulo}`} onClick={() => setApagar(t)}>
                <Trash2 size={18} />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Confirmar
        aberto={!!apagar}
        titulo="Apagar este tema?"
        texto={
          <p>
            <strong>{apagar?.titulo}</strong> some da programação de todos. As respostas já dadas param de contar.
          </p>
        }
        confirmar="Apagar"
        perigo
        aoConfirmar={() => {
          if (apagar) Acoes.apagarTema(m, apagar.id);
          setApagar(null);
          avisar({ texto: "Tema apagado.", tipo: "ok" });
        }}
        aoCancelar={() => setApagar(null)}
      />
    </div>
  );
}

function problemas(t: Tema, g: GabTema): string[] {
  const out: string[] = [];
  if (!t.titulo.trim()) out.push("Dê um título ao tema.");
  t.passos.forEach((p, i) => {
    if (!p.texto.trim()) out.push(`Parte ${i + 1}: escreva ${p.tipo === "texto" ? "o texto" : "a pergunta"}.`);
    if (p.tipo === "alternativas") {
      if (p.opcoes.filter((o) => o.trim()).length < 2 || p.opcoes.some((o) => !o.trim())) out.push(`Parte ${i + 1}: preencha todas as alternativas (mínimo 2).`);
      if (g.certa[p.id] === undefined || g.certa[p.id] >= p.opcoes.length) out.push(`Parte ${i + 1}: marque a alternativa certa.`);
    }
  });
  return out;
}

function EditorTema({ inicial, aoSair }: { inicial: { tema: Tema; gab: GabTema; novo: boolean }; aoSair: (salvo: boolean) => void }) {
  const m = useMotor();
  const [tema, setTema] = useState<Tema>(inicial.tema);
  const [gab, setGab] = useState<GabTema>(inicial.gab);
  const [aberto, setAberto] = useState<string | null>(null);
  const [capa, setCapa] = useState(false);
  const [versiculos, setVersiculos] = useState(inicial.tema.versiculos.join(", "));
  const [tentou, setTentou] = useState(false);
  const [descartar, setDescartar] = useState(false);
  const erros = problemas(tema, gab);
  const mudar = (p: Partial<Tema>) => setTema((t) => ({ ...t, ...p }));
  const mudarPasso = (np: Passo) => setTema((t) => ({ ...t, passos: t.passos.map((p) => (p.id === np.id ? np : p)) }));
  const moverPasso = (i: number, d: -1 | 1) =>
    setTema((t) => {
      const ps = [...t.passos];
      const j = i + d;
      if (j < 0 || j >= ps.length) return t;
      [ps[i], ps[j]] = [ps[j], ps[i]];
      return { ...t, passos: ps };
    });

  const salvar = () => {
    setTentou(true);
    if (erros.length) return;
    const final: Tema = {
      ...tema,
      titulo: tema.titulo.trim(),
      versiculos: versiculos
        .split(/[,;\n]+/)
        .map((v) => v.trim())
        .filter(Boolean)
        .slice(0, LIMITES.versiculos),
      passos: tema.passos.map((p) => ({ ...p, opcoes: p.tipo === "alternativas" ? p.opcoes.map((o) => o.trim()) : [] })),
    };
    Acoes.salvarTema(m, final, gab);
    tocar("ok");
    aoSair(true);
  };

  return (
    <div className="editor-tema">
      <Cabecalho titulo={inicial.novo ? "Novo tema" : "Editar tema"} sub={tema.titulo || "Sem título"} voltar={() => setDescartar(true)} />

      <section className="cartao">
        <div className="editor-capa">
          <ImagemRef valor={tema.img} />
          <button type="button" className="botao contorno pequeno" onClick={() => setCapa((x) => !x)}>
            <ImageIcon size={16} /> {capa ? "Fechar imagens" : "Trocar capa"}
          </button>
        </div>
        {capa && <EscolherImagem valor={tema.img} aoEscolher={(v) => mudar({ img: v })} />}
        <label className="campo">
          <span>Título do tema</span>
          <input value={tema.titulo} onChange={(e) => mudar({ titulo: e.target.value })} maxLength={LIMITES.titulo} placeholder="Ex.: Seja cheio do Espírito Santo" />
        </label>
        <label className="campo">
          <span>Descrição curta</span>
          <textarea value={tema.descricao} onChange={(e) => mudar({ descricao: e.target.value })} maxLength={LIMITES.descricao} rows={2} />
        </label>
        <div className="linha-campos">
          <label className="campo">
            <span>Palestrante</span>
            <input value={tema.palestrante} onChange={(e) => mudar({ palestrante: e.target.value })} maxLength={LIMITES.palestrante} placeholder="Quem vai falar" />
          </label>
          <label className="campo">
            <span>Horário</span>
            <input value={tema.horario} onChange={(e) => mudar({ horario: e.target.value })} maxLength={LIMITES.horario} placeholder="Ex.: 19h30" />
          </label>
        </div>
        <div className="linha-campos">
          <label className="campo">
            <span>Vagas (0 = sem limite)</span>
            <input type="number" min={0} max={999} value={tema.vagas} onChange={(e) => mudar({ vagas: Math.max(0, Math.min(999, Number(e.target.value) || 0)) })} />
          </label>
          <label className="campo">
            <span>Versículos (separe por vírgula)</span>
            <input value={versiculos} onChange={(e) => setVersiculos(e.target.value)} placeholder="Ex.: At 1:8, Ef 5:18" />
          </label>
        </div>
        <label className="caixa-marcar">
          <input type="checkbox" checked={tema.abertas} onChange={(e) => mudar({ abertas: e.target.checked })} />
          <span>
            <strong>Inscrições abertas</strong>
            <small>Desmarque para ninguém mais conseguir se inscrever neste tema.</small>
          </span>
        </label>
      </section>

      <h3 className="mini-titulo">Partes do tema ({tema.passos.length})</h3>
      <ol className="lista-passos-editor">
        {tema.passos.map((p, i) => (
          <li key={p.id} className={`cartao passo-editor ${aberto === p.id ? "aberto" : ""}`}>
            <div className="passo-editor-topo">
              <button className="passo-editor-resumo" onClick={() => setAberto(aberto === p.id ? null : p.id)} aria-expanded={aberto === p.id}>
                <span className="numero-passo">{i + 1}</span>
                <span className="passo-editor-textos">
                  <small>
                    {ICONES[p.tipo]} {ROTULOS_PASSO[p.tipo]}
                    {(p.tipo === "alternativas" || p.tipo === "livre") && (p.pontos > 0 ? ` · ${p.pontos} pts` : " · sem pontos")}
                  </small>
                  <span>{(p.tipo === "texto" ? p.titulo || p.texto : p.texto) || <em>vazio</em>}</span>
                </span>
                <ChevronDown size={18} className={aberto === p.id ? "virado" : ""} />
              </button>
              <div className="passo-editor-acoes">
                <button className="botao-icone" aria-label="Subir parte" disabled={i === 0} onClick={() => moverPasso(i, -1)}>
                  <ArrowUp size={16} />
                </button>
                <button className="botao-icone" aria-label="Descer parte" disabled={i === tema.passos.length - 1} onClick={() => moverPasso(i, 1)}>
                  <ArrowDown size={16} />
                </button>
                <button
                  className="botao-icone perigo-texto"
                  aria-label="Apagar parte"
                  onClick={() => setTema((t) => ({ ...t, passos: t.passos.filter((x) => x.id !== p.id) }))}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            {aberto === p.id && <EditorPasso passo={p} gab={gab} aoMudar={mudarPasso} aoMudarGab={setGab} />}
          </li>
        ))}
      </ol>
      {tema.passos.length < LIMITES.passos && (
        <section className="cartao adicionar-passo">
          <h4>
            <Plus size={16} /> Adicionar parte
          </h4>
          <div className="grade-tipos">
            {TIPOS_PASSO.map((tipo) => (
              <button
                key={tipo}
                className="tipo-passo"
                onClick={() => {
                  const p = novoPasso(tipo);
                  setTema((t) => ({ ...t, passos: [...t.passos, p] }));
                  setAberto(p.id);
                  tocar("toque");
                }}
              >
                {ICONES[tipo]}
                <strong>{ROTULOS_PASSO[tipo]}</strong>
                <small>{DICAS_PASSO[tipo]}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {tentou && erros.length > 0 && (
        <div className="cartao erros-editor" role="alert">
          <strong>Falta pouco:</strong>
          <ul>
            {erros.slice(0, 6).map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="barra-salvar">
        <button className="botao fantasma" onClick={() => setDescartar(true)}>
          <X size={18} /> Cancelar
        </button>
        <button className="botao primario" onClick={salvar}>
          <Save size={18} /> Salvar tema
        </button>
      </div>

      <Confirmar
        aberto={descartar}
        titulo="Sair sem salvar?"
        texto={<p>As mudanças deste tema que ainda não foram salvas se perdem.</p>}
        confirmar="Sair sem salvar"
        perigo
        aoConfirmar={() => {
          setDescartar(false);
          aoSair(false);
        }}
        aoCancelar={() => setDescartar(false)}
      />
    </div>
  );
}

function EditorPasso({
  passo,
  gab,
  aoMudar,
  aoMudarGab,
}: {
  passo: Passo;
  gab: GabTema;
  aoMudar: (p: Passo) => void;
  aoMudarGab: (g: GabTema) => void;
}) {
  const [imagem, setImagem] = useState(false);
  const mudar = (x: Partial<Passo>) => aoMudar({ ...passo, ...x });
  const preparada = gab.preparada[passo.id] ?? "";
  const certa = gab.certa[passo.id];
  const setPreparada = (v: string) => aoMudarGab({ ...gab, preparada: { ...gab.preparada, [passo.id]: v } });
  const setCerta = (i: number | undefined) => {
    const c = { ...gab.certa };
    if (i === undefined) delete c[passo.id];
    else c[passo.id] = i;
    aoMudarGab({ ...gab, certa: c });
  };

  return (
    <div className="editor-passo">
      <label className="campo">
        <span>Tipo</span>
        <select
          value={passo.tipo}
          onChange={(e) => {
            const tipo = e.target.value as TipoPasso;
            mudar({
              tipo,
              opcoes: tipo === "alternativas" ? (passo.opcoes.length >= 2 ? passo.opcoes : ["", ""]) : [],
              pontos: tipo === "alternativas" || tipo === "livre" ? passo.pontos || 10 : 0,
            });
          }}
        >
          {TIPOS_PASSO.map((t) => (
            <option key={t} value={t}>
              {ROTULOS_PASSO[t]}
            </option>
          ))}
        </select>
      </label>
      <p className="dica pequena">{DICAS_PASSO[passo.tipo]}</p>

      {passo.tipo === "texto" && (
        <label className="campo">
          <span>Título (opcional)</span>
          <input value={passo.titulo} onChange={(e) => mudar({ titulo: e.target.value })} maxLength={LIMITES.titulo} />
        </label>
      )}
      <label className="campo">
        <span>{passo.tipo === "texto" ? "Texto" : "Pergunta"}</span>
        <textarea value={passo.texto} onChange={(e) => mudar({ texto: e.target.value })} maxLength={LIMITES.texto} rows={passo.tipo === "texto" ? 4 : 2} />
      </label>

      {passo.tipo === "alternativas" && (
        <fieldset className="editor-opcoes">
          <legend>Alternativas (marque a certa)</legend>
          {passo.opcoes.map((o, i) => (
            <div key={i} className={`linha-opcao ${certa === i ? "certa" : ""}`}>
              <button type="button" className="marcar-certa" aria-pressed={certa === i} aria-label={`Alternativa ${LETRAS[i]} é a certa`} onClick={() => setCerta(i)}>
                {certa === i ? <Check size={16} /> : <CircleDot size={16} />}
                {LETRAS[i]}
              </button>
              <input
                value={o}
                onChange={(e) => mudar({ opcoes: passo.opcoes.map((x, j) => (j === i ? e.target.value : x)) })}
                maxLength={LIMITES.opcao}
                placeholder={`Alternativa ${LETRAS[i]}`}
              />
              {passo.opcoes.length > 2 && (
                <button
                  type="button"
                  className="botao-icone"
                  aria-label={`Tirar alternativa ${LETRAS[i]}`}
                  onClick={() => {
                    mudar({ opcoes: passo.opcoes.filter((_, j) => j !== i) });
                    if (certa === i) setCerta(undefined);
                    else if (certa !== undefined && certa > i) setCerta(certa - 1);
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
          {passo.opcoes.length < LIMITES.opcoes && (
            <button type="button" className="botao fantasma pequeno" onClick={() => mudar({ opcoes: [...passo.opcoes, ""] })}>
              <Plus size={15} /> Mais uma alternativa
            </button>
          )}
        </fieldset>
      )}

      {(passo.tipo === "alternativas" || passo.tipo === "livre") && (
        <label className="campo campo-pontos">
          <span>
            <Trophy size={14} /> Pontos (0 = não vale pontos)
          </span>
          <input type="number" min={0} max={1000} value={passo.pontos} onChange={(e) => mudar({ pontos: Math.max(0, Math.min(1000, Number(e.target.value) || 0)) })} />
        </label>
      )}

      {passo.tipo !== "texto" && (
        <label className="campo">
          <span>
            {passo.tipo === "alternativas"
              ? "Explicação (só você vê; vai junto quando revelar)"
              : passo.tipo === "livre"
                ? "Resposta esperada (só você vê até mandar)"
                : "Resposta preparada (só você vê até mandar)"}
          </span>
          <textarea value={preparada} onChange={(e) => setPreparada(e.target.value)} maxLength={LIMITES.preparada} rows={2} />
        </label>
      )}

      <div className="editor-imagem-passo">
        <span className="mini-capa">{passo.img ? <ImagemRef valor={passo.img} /> : <ImageIcon size={18} />}</span>
        <span>{passo.img ? "Imagem escolhida" : "Sem imagem"}</span>
        <button type="button" className="botao fantasma pequeno" onClick={() => setImagem((x) => !x)}>
          {imagem ? "Fechar" : passo.img ? "Trocar" : "Colocar imagem"}
        </button>
      </div>
      {imagem && <EscolherImagem valor={passo.img} aoEscolher={(v) => mudar({ img: v })} semImagem />}
    </div>
  );
}
