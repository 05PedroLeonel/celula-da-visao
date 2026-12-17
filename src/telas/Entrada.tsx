// Tela de entrada: o membro coloca o nome, escolhe a cor do personagem e, se quiser, uma foto.
// Líderes entram por "Sou líder" (aqui, na barra do membro ou no perfil): na célula padrão com a
// senha pessoal; nas salas criadas, com a senha pessoal de qualquer líder da célula (se a sala foi
// liberada para eles) ou com a senha de líder da sala. Qualquer pessoa da sala que tenha a senha
// abre o painel, mesmo quem já entrou como membro.
import { Camera, KeyRound, LoaderCircle, LockKeyhole, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CORES_PERSONAGEM, estilo, Modal, Personagem, useAvisar } from "../ui/comum";
import { useMotor, useSala, useVersao } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { Topo, TituloTela } from "../ui/casca";
import { Faixas, StatusConexao } from "../ui/marca";
import { comprimirImagem } from "../ui/imagem";
import { conferirNaPadrao, ehCelulaPadrao, irParaInicio } from "../ui/navegacao";
import { CamposSenhaLider, useSenhaLider, type ResultadoSenha } from "../ui/senhaLider";
import { Sobre } from "./Sobre";

export function Titulo() {
  return (
    <section className="hero-caminho entrada-heroi">
      <Faixas compacto />
      <div className="hero-caminho-conteudo">
        <small>QUEM SOMOS E PARA ONDE VAMOS</small>
        <h1>Célula da Visão</h1>
        <p>
          O encontro em que a célula para para falar de identidade, propósito e organização, como um workshop. Cada um
          participa pelo próprio celular.
        </p>
      </div>
    </section>
  );
}

export function Entrada() {
  const [passo, setPasso] = useState<"criar" | "recuperar">("criar");
  const [senhaAberta, setSenhaAberta] = useState(false);
  const [sobre, setSobre] = useState(false);
  const { nome, detalhe } = useSala();
  return (
    <div className="casca">
      <Topo nome={nome}>
        <StatusConexao compacto />
        <button type="button" className="topo-botao" onClick={() => setSenhaAberta(true)}>
          <KeyRound size={16} aria-hidden /> Sou líder
        </button>
      </Topo>
      <main className="jogo-corpo">
        <TituloTela
          titulo={passo === "criar" ? "Entrar na sala" : "Continuar no novo celular"}
          subtitulo={detalhe ? `${nome} · ${detalhe}` : nome}
        />
        {passo === "criar" ? (
          <CriarJogador recuperar={() => setPasso("recuperar")} souLider={() => setSenhaAberta(true)} />
        ) : (
          <Recuperar voltar={() => setPasso("criar")} />
        )}
        <div className="entrada-links">
          <button className="link" onClick={irParaInicio}>
            Não é a sua sala? Trocar de sala
          </button>
          <button className="link" onClick={() => setSobre(true)}>
            Sobre e privacidade
          </button>
        </div>
      </main>
      <LoginLider aberto={senhaAberta} aoFechar={() => setSenhaAberta(false)} />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

/**
 * "Sou líder" de dentro da sala: quem tem a senha abre o painel deste aparelho, seja quem for
 * (inclusive quem já entrou como membro: o personagem continua guardado).
 */
export function LoginLider({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const m = useMotor();
  useVersao();
  const pronta = m.temConfiguracao();
  const padrao = ehCelulaPadrao(m.celula.token);
  const liberada = !padrao && m.liberadaParaCelula();
  const s = useSenhaLider({
    conferir: async (senha): Promise<ResultadoSenha> => {
      const r = await m.entrarComoLider(senha);
      if (r !== "senha" || padrao) return r;
      // Numa sala criada, a senha pessoal de qualquer líder da célula também abre o painel
      // (pelo cofre da célula). A senha geral não abre: só cria salas temporárias.
      try {
        const { celula, r: naPadrao } = await conferirNaPadrao(senha);
        if (naPadrao.status === "ok" && celula)
          return (await m.entrarComoLiderDaCelula({ celula, segredos: naPadrao.segredos })) ? "ok" : "pessoal";
        if (naPadrao.status === "geral") return "geral";
      } catch {
        /* sem como conferir agora: fica "não confere" */
      }
      return "senha";
    },
    aoAcertar: aoFechar,
    ...(padrao
      ? {}
      : {
          geral:
            "Essa é a senha geral: ela só cria salas temporárias, na página inicial. Para abrir o painel desta sala, use a sua senha pessoal de líder ou a senha de líder da sala.",
          pessoal:
            "Essa é a sua senha pessoal, mas esta sala ainda não foi liberada para os líderes da célula. Peça para quem está no painel tocar em “Liberar para os líderes da célula”, em Ajustes, ou use a senha de líder da sala.",
        }),
  });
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
        <p className="modal-texto">
          {padrao
            ? "Digite a sua senha de líder para abrir o painel."
            : liberada
              ? "Digite a sua senha pessoal de líder ou a senha de líder desta sala para abrir o painel."
              : "Digite a senha de líder desta sala para abrir o painel. Quem criou a sala passa essa senha para os outros líderes."}
        </p>
        <CamposSenhaLider
          s={s}
          rotulo={padrao || liberada ? "Senha de líder" : "Senha de líder da sala"}
          bloqueado={!pronta}
          avisoBloqueado="Carregando a célula…"
          botao={
            <>
              <KeyRound size={18} /> Entrar no painel
            </>
          }
        />
        <p className="dica pequena">
          Vários líderes podem usar o painel ao mesmo tempo, cada um no seu celular.
          {m.eu ? " O seu personagem de membro continua guardado neste celular." : ""}
        </p>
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

function CriarJogador({ recuperar, souLider }: { recuperar: () => void; souLider: () => void }) {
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
      <button type="button" className="link" onClick={souLider}>
        <KeyRound size={15} /> Sou líder desta sala: abrir o painel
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
