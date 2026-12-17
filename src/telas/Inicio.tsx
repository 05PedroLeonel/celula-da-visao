// Início (sem sala aberta): entrar como membro (célula padrão), entrar numa sala fechada (nome + senha)
// ou criar a sala de uma célula. Só líderes criam salas: antes do formulário vem a senha de líder.
// Toda sala tem a sua senha de líder (separada). Senha pessoal: sala permanente, que já sai liberada
// para os líderes da célula (cada um abre o painel com a própria senha pessoal). Senha geral (líder
// central): sala temporária (3 dias), que só abre com a senha de líder da sala.
// "Sou líder", no alto, abre o painel da célula padrão (só com a senha pessoal).
import {
  ArrowRight,
  Check,
  ClipboardList,
  Hourglass,
  KeyRound,
  Layers,
  LoaderCircle,
  Lock,
  LockKeyhole,
  Plus,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as A from "../lib/armazenamento";
import { abrirToken, criarGenese, normalizarSenha, type LideresDe } from "../lib/celula";
import { Motor } from "../lib/motor";
import {
  buscarSala,
  chaveDaSala,
  detalheDaSala,
  esquecerSala,
  identidadeValida,
  lembrarSala,
  limparIdentidade,
  MIN_SENHA_SALA,
  salasSalvas,
  selarSala,
  senhaSalaValida,
  type IdentidadeSala,
  type SalaSalva,
} from "../lib/sala";
import { CamposSala } from "../ui/camposSala";
import { Confirmar, Modal } from "../ui/comum";
import { tocar, vibrar } from "../ui/efeitos";
import { Marca } from "../ui/marca";
import { celulaPadrao, conferirNaPadrao, irParaSala, relays } from "../ui/navegacao";
import { CamposSenhaLider, useSenhaLider } from "../ui/senhaLider";
import { Titulo } from "./Entrada";
import { Sobre } from "./Sobre";

const VAZIA: IdentidadeSala = { celula: "", setor: "", unidade: "" };
/** Salas criadas com a senha geral duram 3 dias. */
export const DURACAO_TEMPORARIA = 3 * 24 * 60 * 60 * 1000;
type TipoCriador = "pessoal" | "geral";

export function Inicio({ aoCriar }: { aoCriar: (m: Motor) => void }) {
  const padrao = celulaPadrao();
  const [tela, setTela] = useState<"menu" | "entrar" | "criar">("menu");
  const [ident, setIdent] = useState<IdentidadeSala>(VAZIA);
  const [lista, setLista] = useState<SalaSalva[]>(() => salasSalvas());
  const [esquecer, setEsquecer] = useState<SalaSalva | null>(null);
  const [sobre, setSobre] = useState(false);
  const [lider, setLider] = useState(false);

  return (
    <div className="entrada">
      <header className="entrada-topo">
        <Marca />
        {padrao && (
          <button className="botao contorno pequeno" onClick={() => setLider(true)}>
            <KeyRound size={16} /> Sou líder
          </button>
        )}
      </header>
      <main className="entrada-conteudo">
        {tela === "menu" && <Titulo />}
        {tela === "menu" && lista.length > 0 && (
          <section className="salas-salvas surgir" aria-label="Suas salas neste celular">
            <h2 className="mini-titulo">Suas salas neste celular</h2>
            <ul>
              {lista.map((s) => (
                <li key={s.id}>
                  <button
                    className="sala-salva destaque"
                    onClick={() => {
                      tocar("toque");
                      irParaSala(s.token, true);
                    }}
                  >
                    <span className="sala-salva-icone">
                      <Users size={20} />
                    </span>
                    <span className="sala-salva-textos">
                      <strong>{s.nome}</strong>
                      <small>{s.detalhe || "Toque para abrir"}</small>
                    </span>
                    <ArrowRight size={18} />
                  </button>
                  <button className="botao-icone mini" aria-label={`Esquecer a sala ${s.nome}`} onClick={() => setEsquecer(s)}>
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {tela === "menu" ? (
          <>
            <Opcoes irEntrar={() => setTela("entrar")} irCriar={() => setTela("criar")} />
            <Recursos />
          </>
        ) : tela === "entrar" ? (
          <EntrarNaSala
            ident={ident}
            setIdent={setIdent}
            voltar={() => setTela("menu")}
            irCriar={
              padrao
                ? () => {
                    tocar("toque");
                    setTela("criar");
                  }
                : undefined
            }
          />
        ) : (
          <CriarSala ident={ident} setIdent={setIdent} aoCriar={aoCriar} voltar={() => setTela("menu")} />
        )}
      </main>
      <footer className="entrada-rodape">
        <span>
          <ShieldCheck size={14} aria-hidden /> Sem custo e sem servidor: os dados viajam criptografados entre os celulares da célula.
        </span>
        <button className="link" onClick={() => setSobre(true)}>
          Sobre e privacidade
        </button>
      </footer>
      <Confirmar
        aberto={!!esquecer}
        titulo="Esquecer esta sala?"
        texto={
          <p>
            <strong>{esquecer?.nome}</strong> sai da lista e o seu personagem dela é apagado deste celular. Para voltar,
            entre de novo com o nome e a senha da sala.
          </p>
        }
        confirmar="Esquecer"
        perigo
        aoConfirmar={() => {
          if (esquecer) esquecerSala(esquecer.id);
          setLista(salasSalvas());
          setEsquecer(null);
        }}
        aoCancelar={() => setEsquecer(null)}
      />
      <LiderInicio aberto={lider} aoFechar={() => setLider(false)} />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

function Recursos() {
  const itens = [
    { icone: Layers, titulo: "Temas como num workshop", texto: "Capa, palestrante, horário, vagas, versículos, textos e perguntas." },
    { icone: ClipboardList, titulo: "Inscrição liberada pelo líder", texto: "Cada um escolhe os temas no celular e o líder aprova a turma." },
    { icone: Users, titulo: "Grupos e placar", texto: "Perguntas valendo pontos, grupos opcionais e pódio no fim." },
    { icone: Lock, titulo: "Sala fechada da célula", texto: "Cada célula tem a sua sala, com senha. Uma não vê a outra." },
  ];
  return (
    <section className="recursos" aria-label="O que tem no site">
      {itens.map(({ icone: I, titulo, texto }) => (
        <div key={titulo} className="recurso">
          <I size={20} aria-hidden />
          <div>
            <strong>{titulo}</strong>
            <p>{texto}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

function Opcoes({ irEntrar, irCriar }: { irEntrar: () => void; irCriar: () => void }) {
  const padrao = celulaPadrao();
  return (
    <section className="salas-salvas opcoes-inicio surgir" aria-label="Como você quer entrar">
      <ul>
        {padrao && (
          <li>
            <button
              className="sala-salva destaque"
              onClick={() => {
                tocar("toque");
                irParaSala(padrao.token, true);
              }}
            >
              <span className="sala-salva-icone">
                <User size={20} />
              </span>
              <span className="sala-salva-textos">
                <strong>Entrar como membro</strong>
                <small>{padrao.nome}</small>
              </span>
              <ArrowRight size={18} />
            </button>
          </li>
        )}
        <li>
          <button
            className="sala-salva"
            onClick={() => {
              tocar("toque");
              irEntrar();
            }}
          >
            <span className="sala-salva-icone">
              <Lock size={20} />
            </span>
            <span className="sala-salva-textos">
              <strong>Entrar em sala</strong>
              <small>Sala fechada de outra célula</small>
            </span>
            <ArrowRight size={18} />
          </button>
        </li>
        {padrao && (
          <li>
            <button
              className="sala-salva"
              onClick={() => {
                tocar("toque");
                irCriar();
              }}
            >
              <span className="sala-salva-icone">
                <Plus size={20} />
              </span>
              <span className="sala-salva-textos">
                <strong>Criar sala</strong>
                <small>Só para líderes</small>
              </span>
              <ArrowRight size={18} />
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}

/** "Sou líder" da página inicial: abre o painel da célula padrão, como o botão de dentro da sala. */
function LiderInicio({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const padrao = celulaPadrao();
  const s = useSenhaLider({
    conferir: async (senha) => {
      const { celula, r } = await conferirNaPadrao(senha);
      if (r.status !== "ok") return r.status;
      if (!celula) return "sem-config";
      lembrarSala({ id: celula.id, token: celula.token, nome: padrao?.nome ?? "Célula", detalhe: "" });
      A.usarSessao(false);
      Motor.guardarLideranca(celula.id, r.segredos, r.indice);
      irParaSala(celula.token, true);
      return "ok";
    },
    semConfig: "Não consegui carregar a célula agora. Confira a internet e tente de novo.",
    geral: "Essa é a senha geral de líder: ela não abre este painel. Ela serve para criar uma sala temporária em “Criar sala”.",
  });
  const { limpar } = s;

  useEffect(() => {
    if (!aberto) limpar();
  }, [aberto, limpar]);

  if (!padrao) return null;
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Entrar como líder" tremer={s.tremer}>
      <div className="login-lider">
        <div className="login-icone">
          <LockKeyhole size={28} />
        </div>
        <h2 className="modal-titulo">Área do líder</h2>
        <p className="modal-texto">Digite a sua senha de líder para abrir o painel da {padrao.nome}.</p>
        <CamposSenhaLider
          s={s}
          botao={
            <>
              <KeyRound size={18} /> Entrar no painel
            </>
          }
        />
        <p className="dica pequena">
          Líder de outra sala? Entre na sala da sua célula e toque em <strong>Sou líder</strong> lá dentro. Com a senha
          geral, use <strong>Criar sala</strong>.
        </p>
        <p className="dica pequena">
          <ShieldCheck size={14} /> A senha não fica guardada no site. Espaços e maiúsculas não fazem diferença.
        </p>
      </div>
    </Modal>
  );
}

function Lembrar({ lembrar, setLembrar }: { lembrar: boolean; setLembrar: (v: boolean) => void }) {
  return (
    <label className="caixa-marcar">
      <input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
      <span>
        <strong>Lembrar neste celular</strong>
        <small>
          {lembrar
            ? "A sala e o seu personagem ficam salvos aqui para a próxima vez."
            : "Nada fica salvo: ao fechar o site, este celular esquece a sala. Bom para celular emprestado."}
        </small>
      </span>
    </label>
  );
}

function EntrarNaSala({
  ident,
  setIdent,
  irCriar,
  voltar,
}: {
  ident: IdentidadeSala;
  setIdent: (i: IdentidadeSala) => void;
  irCriar?: () => void;
  voltar: () => void;
}) {
  const [senha, setSenha] = useState("");
  const [lembrar, setLembrar] = useState(true);
  const [estado, setEstado] = useState<"" | "buscando" | "nao-achou" | "sem-conexao" | "expirou">("");
  const pronto = identidadeValida(ident) && senhaSalaValida(senha);

  return (
    <form
      className="cartao entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pronto || estado === "buscando") return;
        setEstado("buscando");
        void (async () => {
          const id = limparIdentidade(ident);
          const { topico, chave } = await chaveDaSala(id, senha);
          const r = await buscarSala(topico, chave, relays());
          if (r.status === "achou") {
            tocar("ok");
            A.usarSessao(!lembrar);
            const cel = await abrirToken(r.dados.token);
            lembrarSala({
              id: cel.id,
              token: cel.token,
              nome: r.dados.celula || id.celula,
              detalhe: detalheDaSala(r.dados),
              ...(r.dados.expiraEm ? { expiraEm: r.dados.expiraEm } : {}),
            });
            irParaSala(r.dados.token, lembrar);
            return;
          }
          tocar("erro");
          vibrar([60, 40, 60]);
          setEstado(r.status);
        })();
      }}
    >
      <h2>
        <Lock size={20} /> Entrar na sala da sua célula
      </h2>
      <p className="dica">Use os dados que o seu líder passou. Cada célula tem a sua sala, fechada com senha.</p>
      <CamposSala ident={ident} setIdent={setIdent} />
      <label className="campo">
        <span>Senha da sala</span>
        <input
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="A senha que o líder passou"
        />
      </label>
      <Lembrar lembrar={lembrar} setLembrar={setLembrar} />
      {estado === "nao-achou" && (
        <p className="erro" role="alert">
          Não encontrei essa sala. Confira se o nome da célula, o setor, a unidade e a senha estão iguais aos que o
          líder passou (o que ele deixou em branco, deixe em branco também).
        </p>
      )}
      {estado === "sem-conexao" && (
        <p className="erro" role="alert">
          Não consegui me conectar agora. Confira a internet e tente de novo.
        </p>
      )}
      {estado === "expirou" && (
        <p className="erro" role="alert">
          Essa sala era temporária e já venceu. Peça ao líder para criar uma nova.
        </p>
      )}
      <button className="botao primario largo" disabled={!pronto || estado === "buscando"}>
        {estado === "buscando" ? (
          <>
            <LoaderCircle className="girar" size={20} /> Procurando a sala…
          </>
        ) : (
          <>
            Entrar <ArrowRight size={18} />
          </>
        )}
      </button>
      {irCriar && (
        <button type="button" className="link" onClick={irCriar}>
          <KeyRound size={15} /> Sou líder: criar a sala da minha célula
        </button>
      )}
      <button type="button" className="link" onClick={voltar}>
        Voltar
      </button>
      <p className="dica pequena centro">Recebeu um link do líder? É só abrir o link: ele já entra na sala certa.</p>
    </form>
  );
}

/** Criar sala: primeiro a senha de líder (só líderes criam salas), depois o nome da célula e a senha da sala. */
function CriarSala({
  ident,
  setIdent,
  aoCriar,
  voltar,
}: {
  ident: IdentidadeSala;
  setIdent: (i: IdentidadeSala) => void;
  aoCriar: (m: Motor) => void;
  voltar: () => void;
}) {
  const [liberado, setLiberado] = useState<{ senha: string; tipo: TipoCriador; mae: LideresDe | null } | null>(null);
  if (!liberado) return <PortaoLider aoLiberar={(senha, tipo, mae) => setLiberado({ senha, tipo, mae })} voltar={voltar} />;
  return (
    <FormCriarSala
      ident={ident}
      setIdent={setIdent}
      senhaLider={liberado.senha}
      tipo={liberado.tipo}
      mae={liberado.mae}
      aoCriar={aoCriar}
      voltar={voltar}
    />
  );
}

function PortaoLider({
  aoLiberar,
  voltar,
}: {
  aoLiberar: (senha: string, tipo: TipoCriador, mae: LideresDe | null) => void;
  voltar: () => void;
}) {
  const tipo = useRef<TipoCriador>("pessoal");
  // Com a senha pessoal, guarda (só na memória) as chaves dos líderes da célula, para a sala nova
  // já sair liberada para todos eles (cada um abre o painel com a própria senha pessoal).
  const mae = useRef<LideresDe | null>(null);
  const s = useSenhaLider({
    conferir: async (senha) => {
      const { celula, r } = await conferirNaPadrao(senha);
      if (r.status === "ok" || r.status === "geral") {
        tipo.current = r.status === "ok" ? "pessoal" : "geral";
        mae.current = r.status === "ok" && celula ? { celula, segredos: r.segredos } : null;
        return "ok";
      }
      return r.status;
    },
    aoAcertar: (senha) => aoLiberar(senha, tipo.current, mae.current),
    semConfig: "Não consegui conferir a senha agora. Confira a internet e tente de novo.",
  });
  return (
    <div key={s.tremer} className={`cartao entrada-cartao ${s.tremer ? "tremer" : "surgir"}`}>
      <h2>
        <LockKeyhole size={20} /> Criar sala: só para líderes
      </h2>
      <p className="dica">
        Só líderes podem criar sala. Digite a sua senha de líder (a mesma do botão <strong>Sou líder</strong>) ou a senha
        geral de líder.
      </p>
      <CamposSenhaLider
        s={s}
        rotulo="Senha de líder"
        textoConferindo="Conferindo…"
        botao={
          <>
            Continuar <ArrowRight size={18} />
          </>
        }
      />
      <button type="button" className="link" onClick={voltar}>
        Voltar
      </button>
    </div>
  );
}

function FormCriarSala({
  ident,
  setIdent,
  senhaLider,
  tipo,
  mae,
  aoCriar,
  voltar,
}: {
  ident: IdentidadeSala;
  setIdent: (i: IdentidadeSala) => void;
  senhaLider: string;
  tipo: TipoCriador;
  /** líderes da célula padrão (senha pessoal): a sala sai liberada para eles */
  mae: LideresDe | null;
  aoCriar: (m: Motor) => void;
  voltar: () => void;
}) {
  const [senhaSala, setSenhaSala] = useState("");
  const [senhaPropria, setSenhaPropria] = useState("");
  const [senhaPropria2, setSenhaPropria2] = useState("");
  const [lembrar, setLembrar] = useState(true);
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);
  const temporaria = tipo === "geral";
  // Toda sala tem a sua própria senha de líder, separada da senha (pessoal ou geral) de quem criou:
  // é ela que se passa para os outros líderes da sala. Vários líderes podem usar o painel ao mesmo tempo.
  const senhaDoPainel = senhaPropria;
  const igualAutorizacao = !!senhaPropria && normalizarSenha(senhaPropria) === normalizarSenha(senhaLider);
  const propriaOk = normalizarSenha(senhaPropria).length >= 8 && senhaPropria === senhaPropria2 && !igualAutorizacao;
  const diferentes = !senhaSala || !senhaDoPainel || normalizarSenha(senhaSala) !== normalizarSenha(senhaDoPainel);
  const pronto = identidadeValida(ident) && senhaSalaValida(senhaSala) && diferentes && propriaOk;

  return (
    <form
      className="cartao entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pronto || criando) return;
        setCriando(true);
        setErro("");
        void (async () => {
          try {
            const id = limparIdentidade(ident);
            const { topico, chave } = await chaveDaSala(id, senhaSala);
            const r = await buscarSala(topico, chave, relays());
            if (r.status === "achou") {
              setErro("Já existe uma sala com esse nome e essa senha. Entre nela, ou escolha outra senha para criar uma nova.");
              setCriando(false);
              return;
            }
            if (r.status === "sem-conexao") {
              setErro("Não consegui me conectar agora. Confira a internet e tente de novo.");
              setCriando(false);
              return;
            }
            const expiraEm = temporaria ? Date.now() + DURACAO_TEMPORARIA : undefined;
            const g = await criarGenese(id.celula, [senhaDoPainel], {
              autor: "lider",
              maes: mae ? [mae] : [],
              extras: async (celula) => ({
                sala: {
                  ...id,
                  topico,
                  env: await selarSala(chave, topico, { ...id, token: celula.token, criadoEm: Date.now(), ...(expiraEm ? { expiraEm } : {}) }),
                },
                ...(expiraEm ? { expiraEm, temporaria: true } : {}),
              }),
            });
            A.usarSessao(!lembrar);
            A.gravar("celula", g.celula.token);
            lembrarSala({ id: g.celula.id, token: g.celula.token, nome: id.celula, detalhe: detalheDaSala(id), ...(expiraEm ? { expiraEm } : {}) });
            history.replaceState(null, "", `${window.location.pathname}${window.location.search}#c=${g.celula.token}`);
            const motor = await Motor.abrir(g.celula, relays());
            await motor.assumirLideranca(g.segredos, g.docs);
            motor.definirSala(motor.sala(), senhaSala.trim());
            motor.conectar();
            tocar("conquista");
            aoCriar(motor);
          } catch {
            setErro("Não deu para criar a sala agora. Tente de novo.");
            setCriando(false);
          }
        })();
      }}
    >
      <h2>
        <Plus size={20} /> Criar a sala da célula
      </h2>
      <p className="ok-linha">
        <Check size={16} /> {temporaria ? "Senha geral conferida" : "Senha de líder conferida"}
      </p>
      {temporaria && (
        <p className="aviso-temporaria-texto">
          <Hourglass size={16} />
          <span>
            Com a senha geral, a sala é <strong>temporária</strong>: fica disponível por 3 dias e depois some sozinha.
          </span>
        </p>
      )}
      <p className="dica">
        Preencha o nome da célula e a senha da sala. Só entra quem souber esses dados, e cada célula fica separada das
        outras.
      </p>
      <CamposSala ident={ident} setIdent={setIdent} foco />
      <label className="campo">
        <span>Senha da sala (para os membros entrarem, mínimo {MIN_SENHA_SALA} caracteres)</span>
        <input
          value={senhaSala}
          onChange={(e) => setSenhaSala(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Você vai passar para os membros"
        />
      </label>
      <label className="campo">
        <span>
          {temporaria
            ? "Senha de líder desta sala (para você e os outros líderes abrirem o painel, mínimo 8 caracteres)"
            : "Senha de líder desta sala (para líderes sem senha pessoal abrirem o painel, mínimo 8 caracteres)"}
        </span>
        <input type="password" value={senhaPropria} onChange={(e) => setSenhaPropria(e.target.value)} autoComplete="new-password" />
      </label>
      <label className="campo">
        <span>Repita a senha de líder desta sala</span>
        <input type="password" value={senhaPropria2} onChange={(e) => setSenhaPropria2(e.target.value)} autoComplete="new-password" />
      </label>
      {senhaPropria2 && senhaPropria !== senhaPropria2 && <p className="erro">As senhas de líder não conferem.</p>}
      {igualAutorizacao && (
        <p className="erro">
          {temporaria
            ? "Use uma senha diferente da senha geral: muita gente sabe a geral."
            : "Use uma senha diferente da sua senha pessoal: esta você vai passar para os outros líderes da sala."}
        </p>
      )}
      {!diferentes && <p className="erro">A senha da sala (dos membros) precisa ser diferente da senha de líder da sala.</p>}
      <Lembrar lembrar={lembrar} setLembrar={setLembrar} />
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      <p className="dica pequena">
        <ShieldCheck size={14} />{" "}
        {temporaria
          ? "Três senhas separadas: a senha geral só serviu para liberar a criação; a senha de líder da sala abre o painel desta sala (passe para os outros líderes, que podem usar o painel ao mesmo tempo); a senha da sala é a dos membros."
          : "Os líderes da célula abrem o painel desta sala com a própria senha pessoal, pelo Sou líder, todos ao mesmo tempo se quiserem. A senha de líder da sala é para outros líderes que não têm senha pessoal; a senha da sala é a dos membros."}{" "}
        Em Ajustes dá para cadastrar mais senhas de líder.
      </p>
      <button className="botao primario largo" disabled={!pronto || criando}>
        {criando ? (
          <>
            <LoaderCircle className="girar" size={20} /> Criando a sala…
          </>
        ) : (
          "Criar sala"
        )}
      </button>
      <button type="button" className="link" onClick={voltar}>
        Voltar
      </button>
    </form>
  );
}
