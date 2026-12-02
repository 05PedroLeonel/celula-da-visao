// Programação (página do membro): os temas como num workshop, com palestrante, horário e vagas.
// A pessoa se inscreve e espera o líder liberar. Quando libera, aparece o botão para entrar.
import { CalendarClock, Check, ChevronRight, Clock, Hourglass, Lock, Mic, Radio, Trophy, Users, X } from "lucide-react";
import { useState } from "react";
import * as Acoes from "../lib/acoes";
import { pontosDoTema, type Programacao as Prog, type Tema } from "../lib/conteudo";
import { ocupadas, podeEscolherMais, statusNoTema, type Grupos, type StatusTema, type VisaoMembro, type Vivo } from "../lib/visao";
import { Folha, useAvisar, Versiculos } from "../ui/comum";
import { useMotor, useSala, vivoDe } from "../ui/contexto";
import { tocar, vibrar } from "../ui/efeitos";
import { ImagemRef } from "../ui/imagem";

export interface DadosProgramacao {
  eu: VisaoMembro;
  membros: VisaoMembro[];
  temas: Tema[];
  vivos: Map<string, Vivo>;
  prog: Prog;
  grupos: Grupos;
  z: number;
  pontosPorTema: Map<string, number>;
}

const ROTULO_STATUS: Record<StatusTema, string> = {
  livre: "",
  pendente: "Aguardando liberação",
  liberado: "Liberado",
  concluido: "Concluído",
  recusado: "Não foi desta vez",
};

export function Programacao({
  dados,
  abrirTema,
  abrirPlacar,
}: {
  dados: DadosProgramacao;
  abrirTema: (id: string) => void;
  abrirPlacar: () => void;
}) {
  const m = useMotor();
  const { nome: nomeSala, detalhe, expiraEm } = useSala();
  const { eu, membros, temas, vivos, prog, grupos, z } = dados;
  const [detalheTema, setDetalheTema] = useState<string | null>(null);
  const aprov = m.doc(m.t.aprov);
  const status = (t: Tema) => statusNoTema(eu, t.id, aprov, vivoDe(vivos, t.id, z), z);
  const liberados = temas.filter((t) => status(t) === "liberado");
  const meuGrupo = eu.grupo ? grupos.lista.find((g) => g.id === eu.grupo) : undefined;
  const escolhidos = temas.filter((t) => eu.inscritos.has(t.id)).length;
  const aberto = temas.find((t) => t.id === detalheTema);

  return (
    <div className="programacao">
      <section className="hero-programacao surgir">
        <p className="sobretitulo">{nomeSala}{detalhe ? ` · ${detalhe}` : ""}</p>
        <h1>{prog.titulo || "Célula da Visão"}</h1>
        <p className="dica">Escolha os temas, faça a inscrição e espere o líder liberar. Aí é só acompanhar pelo celular.</p>
        <div className="chips">
          {meuGrupo && (
            <span className="chip chip-grupo" style={{ ["--cor" as string]: meuGrupo.cor }}>
              <Users size={14} /> {meuGrupo.nome}
            </span>
          )}
          {prog.maxTemas > 0 && (
            <span className="chip">
              <Check size={14} /> {escolhidos} de {prog.maxTemas} {prog.maxTemas === 1 ? "tema escolhido" : "temas escolhidos"}
            </span>
          )}
          {expiraEm && (
            <span className="chip">
              <Hourglass size={14} /> Sala temporária até {new Date(expiraEm).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </div>
      </section>

      {liberados.map((t) => {
        const v = vivoDe(vivos, t.id, z);
        const aoVivo = v.estado === "aovivo";
        return (
          <button key={t.id} className={`banner-vivo ${aoVivo ? "ao-vivo" : ""}`} onClick={() => abrirTema(t.id)}>
            <span className="banner-vivo-icone">{aoVivo ? <Radio size={22} /> : <Hourglass size={22} />}</span>
            <span className="banner-vivo-textos">
              <small>{aoVivo ? "Ao vivo agora" : "Você foi liberado"}</small>
              <strong>{t.titulo}</strong>
              <span>{aoVivo ? "Toque para acompanhar" : "Entre e espere o líder começar"}</span>
            </span>
            <ChevronRight size={22} />
          </button>
        );
      })}

      {prog.placarVisivel && (
        <button className="botao contorno largo" onClick={abrirPlacar}>
          <Trophy size={18} /> Ver o placar
        </button>
      )}

      <h2 className="mini-titulo">Temas</h2>
      {temas.length === 0 && <p className="dica">O líder ainda não montou os temas.</p>}
      <ul className="lista-temas">
        {temas.map((t, i) => (
          <li key={t.id} className="surgir" style={{ animationDelay: `${i * 40}ms` }}>
            <CartaoTema
              tema={t}
              status={status(t)}
              vivo={vivoDe(vivos, t.id, z)}
              vagasOcupadas={ocupadas(membros, t.id, aprov, z)}
              podeMais={podeEscolherMais(eu, prog, new Set(temas.map((x) => x.id)))}
              maxTemas={prog.maxTemas}
              pontos={dados.pontosPorTema.get(t.id) ?? 0}
              abrir={() => setDetalheTema(t.id)}
              entrar={() => abrirTema(t.id)}
            />
          </li>
        ))}
      </ul>

      <Folha aberta={!!aberto} aoFechar={() => setDetalheTema(null)} titulo={aberto?.titulo ?? "Tema"}>
        {aberto && (
          <DetalheTema
            tema={aberto}
            status={status(aberto)}
            vivo={vivoDe(vivos, aberto.id, z)}
            vagasOcupadas={ocupadas(membros, aberto.id, aprov, z)}
            podeMais={podeEscolherMais(eu, prog, new Set(temas.map((x) => x.id)))}
            maxTemas={prog.maxTemas}
            pontos={dados.pontosPorTema.get(aberto.id) ?? 0}
            entrar={() => {
              setDetalheTema(null);
              abrirTema(aberto.id);
            }}
          />
        )}
      </Folha>
    </div>
  );
}

interface PropsAcao {
  tema: Tema;
  status: StatusTema;
  vivo: Vivo;
  vagasOcupadas: number;
  podeMais: boolean;
  maxTemas: number;
  pontos: number;
}

function InfoTema({ tema, vagasOcupadas }: { tema: Tema; vagasOcupadas: number }) {
  return (
    <div className="info-tema">
      {tema.palestrante && (
        <span>
          <Mic size={14} /> {tema.palestrante}
        </span>
      )}
      {tema.horario && (
        <span>
          <Clock size={14} /> {tema.horario}
        </span>
      )}
      <span>
        <Users size={14} /> {tema.vagas ? `${Math.min(vagasOcupadas, tema.vagas)}/${tema.vagas} vagas` : `${vagasOcupadas} ${vagasOcupadas === 1 ? "inscrito" : "inscritos"}`}
      </span>
    </div>
  );
}

function AcaoTema({ tema, status, vivo, vagasOcupadas, podeMais, maxTemas, pontos, entrar }: PropsAcao & { entrar: () => void }) {
  const m = useMotor();
  const avisar = useAvisar();
  const cheio = tema.vagas > 0 && vagasOcupadas >= tema.vagas;
  const inscrever = () => {
    Acoes.inscrever(m, tema.id, true);
    tocar("ok");
    vibrar(30);
    avisar({ texto: "Inscrição feita! Agora é esperar o líder liberar.", tipo: "ok" });
  };
  const cancelar = () => {
    Acoes.inscrever(m, tema.id, false);
    tocar("toque");
  };
  if (status === "liberado")
    return (
      <button className="botao primario largo" onClick={entrar}>
        {vivo.estado === "aovivo" ? <Radio size={18} /> : <Hourglass size={18} />} {vivo.estado === "aovivo" ? "Entrar: está ao vivo" : "Entrar na sala de espera"}
      </button>
    );
  if (status === "concluido")
    return (
      <button className="botao contorno largo" onClick={entrar}>
        <Check size={18} /> Concluído{pontos ? ` · +${pontos} pts` : ""} · ver respostas
      </button>
    );
  if (status === "pendente")
    return (
      <div className="acao-pendente">
        <span className="selo-aguardando">
          <Hourglass size={16} /> Aguardando o líder liberar
        </span>
        <button className="botao fantasma pequeno" onClick={cancelar}>
          <X size={16} /> Cancelar inscrição
        </button>
      </div>
    );
  if (status === "recusado")
    return (
      <span className="selo-recusado">
        <X size={16} /> O líder não liberou desta vez
      </span>
    );
  if (!tema.abertas)
    return (
      <button className="botao contorno largo" disabled>
        <Lock size={18} /> Inscrições fechadas
      </button>
    );
  if (cheio)
    return (
      <button className="botao contorno largo" disabled>
        <Users size={18} /> Vagas esgotadas
      </button>
    );
  if (!podeMais)
    return (
      <button className="botao contorno largo" disabled>
        <Check size={18} /> Você já escolheu {maxTemas} {maxTemas === 1 ? "tema" : "temas"}
      </button>
    );
  return (
    <button className="botao primario largo" onClick={inscrever}>
      <CalendarClock size={18} /> Quero participar
    </button>
  );
}

function CartaoTema(props: PropsAcao & { abrir: () => void; entrar: () => void }) {
  const { tema, status, vivo, vagasOcupadas, abrir } = props;
  return (
    <article className={`cartao-tema st-${status}`}>
      <button className="cartao-tema-capa" onClick={abrir} aria-label={`Ver detalhes de ${tema.titulo}`}>
        <ImagemRef valor={tema.img} alt="" />
        {vivo.estado === "aovivo" && (
          <span className="selo-ao-vivo">
            <span className="pulso" /> Ao vivo
          </span>
        )}
        {status !== "livre" && <span className={`selo-status st-${status}`}>{ROTULO_STATUS[status]}</span>}
      </button>
      <div className="cartao-tema-corpo">
        <button className="cartao-tema-titulo" onClick={abrir}>
          <h3>{tema.titulo}</h3>
          <ChevronRight size={18} />
        </button>
        <InfoTema tema={tema} vagasOcupadas={vagasOcupadas} />
        {tema.descricao && <p className="cartao-tema-descricao">{tema.descricao}</p>}
        <AcaoTema {...props} />
      </div>
    </article>
  );
}

function DetalheTema(props: PropsAcao & { entrar: () => void }) {
  const { tema, vagasOcupadas } = props;
  const perguntas = tema.passos.filter((p) => p.tipo !== "texto").length;
  const total = pontosDoTema(tema);
  return (
    <div className="detalhe-tema">
      <div className="detalhe-tema-capa">
        <ImagemRef valor={tema.img} />
      </div>
      <h2>{tema.titulo}</h2>
      <InfoTema tema={tema} vagasOcupadas={vagasOcupadas} />
      {tema.descricao && <p>{tema.descricao}</p>}
      <p className="dica">
        {tema.passos.length} {tema.passos.length === 1 ? "parte" : "partes"} · {perguntas} {perguntas === 1 ? "pergunta" : "perguntas"}
        {total ? ` · vale até ${total} pontos` : ""}
      </p>
      {tema.versiculos.length > 0 && (
        <>
          <h3 className="mini-titulo">Versículos base</h3>
          <Versiculos lista={tema.versiculos} />
        </>
      )}
      <AcaoTema {...props} />
    </div>
  );
}
