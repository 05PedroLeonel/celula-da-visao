// Tela de entrada: o membro coloca o nome, escolhe a cor do personagem e, se quiser, uma foto.
// Líderes entram por "Sou líder", com a senha de líder pessoal.
import { Camera, KeyRound, LoaderCircle, LockKeyhole, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CORES_PERSONAGEM, estilo, Modal, Personagem, useAvisar } from "../ui/comum";
import { useMotor, useSala, useVersao } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { Faixas, Marca, StatusConexao } from "../ui/marca";
import { comprimirImagem } from "../ui/imagem";
import { irParaInicio } from "../ui/navegacao";
import { CamposSenhaLider, useSenhaLider } from "../ui/senhaLider";
import { Sobre } from "./Sobre";

export function Titulo() {
  return (
    <div className="titulo-hero">
      <h1>Célula da Visão</h1>
      <p>Quem somos, por que fazemos e para onde vamos.</p>
    </div>
  );
}

export function Entrada() {
  const [passo, setPasso] = useState<"criar" | "recuperar">("criar");
  const [senhaAberta, setSenhaAberta] = useState(false);
  const [sobre, setSobre] = useState(false);
  const { nome, detalhe } = useSala();
  return (
    <div className="entrada">
      <Faixas />
      <header className="entrada-topo">
        <Marca />
        <button className="botao contorno pequeno" onClick={() => setSenhaAberta(true)}>
          <KeyRound size={16} /> Sou líder
        </button>
      </header>
      <main className="entrada-conteudo">
        <Titulo />
        <div className="selo-sala">
          <small>SALA</small>
          <strong>{nome}</strong>
          {detalhe && <span>{detalhe}</span>}
        </div>
        {passo === "criar" ? (
          <CriarJogador recuperar={() => setPasso("recuperar")} />
        ) : (
          <Recuperar voltar={() => setPasso("criar")} />
        )}
      </main>
      <footer className="entrada-rodape">
        <StatusConexao />
        <button className="link" onClick={irParaInicio}>
          Não é a sua sala? Trocar de sala
        </button>
        <button className="link" onClick={() => setSobre(true)}>
          Sobre e privacidade
        </button>
      </footer>
      <LoginLider aberto={senhaAberta} aoFechar={() => setSenhaAberta(false)} />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

export function LoginLider({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const m = useMotor();
  useVersao();
  const pronta = m.temConfiguracao();
  const s = useSenhaLider({ conferir: (senha) => m.entrarComoLider(senha), aoAcertar: aoFechar });
  const { limpar } = s;

  useEffect(() => {
    if (!aberto) limpar();
  }, [aberto, limpar]);

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Entrar como líder" tremer={s.tremer}>
      <div className="login-lider">
        <div className="login-icone">
          <LockKeyhole size={28} />
        </div>
        <h2 className="modal-titulo">Área do líder</h2>
        <p className="modal-texto">Digite a sua senha de líder para abrir o painel.</p>
        <CamposSenhaLider
          s={s}
          bloqueado={!pronta}
          avisoBloqueado="Carregando a célula…"
          botao={
            <>
              <KeyRound size={18} /> Entrar no painel
            </>
          }
        />
        <p className="dica pequena">
          <ShieldCheck size={14} /> A senha não fica guardada no site: ela só abre as chaves dos líderes neste aparelho.
          Espaços e maiúsculas não fazem diferença.
        </p>
      </div>
    </Modal>
  );
}

/** Escolher (ou tirar) a foto do personagem. A foto é reduzida no celular antes de sair. */
export function EscolherFoto({ foto, aoMudar }: { foto: string | null; aoMudar: (f: string | null) => void }) {
  const avisar = useAvisar();
  const arquivo = useRef<HTMLInputElement>(null);
  const [lendo, setLendo] = useState(false);
  return (
    <div className="escolher-foto">
      <button type="button" className="botao contorno pequeno" disabled={lendo} onClick={() => arquivo.current?.click()}>
        {lendo ? <LoaderCircle className="girar" size={16} /> : <Camera size={16} />} {foto ? "Trocar foto" : "Colocar foto"}
      </button>
      {foto && (
        <button type="button" className="botao fantasma pequeno" onClick={() => aoMudar(null)}>
          <Trash2 size={16} /> Tirar foto
        </button>
      )}
      <input
        ref={arquivo}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setLendo(true);
          void comprimirImagem(f, { lado: 192, quadrado: true, maxChars: 24_000 })
            .then(aoMudar)
            .catch(() => avisar({ texto: "Não consegui usar essa foto. Tente outra.", tipo: "erro" }))
            .finally(() => setLendo(false));
        }}
      />
    </div>
  );
}

function CriarJogador({ recuperar }: { recuperar: () => void }) {
  const m = useMotor();
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState(CORES_PERSONAGEM[0]);
  const [foto, setFoto] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const limpo = nome.replace(/\s+/g, " ").trim();
  const pronto = limpo.length >= 2;
  return (
    <form
      className="cartao entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pronto || carregando) return;
        setCarregando(true);
        void m.criarJogador(limpo.slice(0, 24), cor, foto).then(() => tocar("ok"));
      }}
    >
      <div className="entrada-personagem">
        <Personagem nome={limpo || "?"} cor={cor} foto={foto} tamanho={84} />
      </div>
      <label className="campo">
        <span>Qual é o seu nome?</span>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={24}
          autoComplete="given-name"
          placeholder="Como te chamam na célula"
          required
        />
      </label>
      <fieldset className="cores">
        <legend>Cor do seu personagem</legend>
        <div className="cores-lista">
          {CORES_PERSONAGEM.map((c, i) => (
            <button
              type="button"
              key={c}
              className={`cor ${c === cor ? "ativa" : ""}`}
              style={estilo({ "--c": c })}
              aria-label={`Cor ${i + 1}`}
              aria-pressed={c === cor}
              onClick={() => {
                tocar("toque");
                setCor(c);
              }}
            />
          ))}
        </div>
      </fieldset>
      <fieldset className="cores">
        <legend>Foto (se quiser)</legend>
        <EscolherFoto foto={foto} aoMudar={setFoto} />
      </fieldset>
      <button className="botao primario largo" disabled={!pronto || carregando}>
        {carregando ? <LoaderCircle className="girar" size={20} /> : null} Entrar
      </button>
      <button type="button" className="link" onClick={recuperar}>
        Já entrei em outro celular
      </button>
    </form>
  );
}

function Recuperar({ voltar }: { voltar: () => void }) {
  const m = useMotor();
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  return (
    <form
      className="cartao entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        setCarregando(true);
        void m.recuperarJogador(codigo).then((ok) => {
          setCarregando(false);
          if (ok) tocar("ok");
          else {
            tocar("erro");
            setErro("Esse código não funcionou. Copie de novo o código inteiro, no outro celular.");
          }
        });
      }}
    >
      <h2>Continuar no novo celular</h2>
      <p className="dica">
        No celular antigo, toque no seu personagem (no alto da tela) e copie o <strong>código de recuperação</strong>.
        Depois cole aqui.
      </p>
      <label className="campo">
        <span>Código de recuperação</span>
        <textarea value={codigo} onChange={(e) => setCodigo(e.target.value)} rows={4} placeholder="VISAO1.…" />
      </label>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      <button className="botao primario largo" disabled={!codigo.trim() || carregando}>
        Continuar
      </button>
      <button type="button" className="link" onClick={voltar}>
        Voltar
      </button>
    </form>
  );
}
