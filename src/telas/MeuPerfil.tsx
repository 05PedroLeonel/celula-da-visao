// Meu perfil: nome, cor e foto do personagem, pontos, grupo, "Sou líder", dúvidas, código para outro celular e trocar de sala.
import { Copy, DoorOpen, HelpCircle, Info, KeyRound, LogOut, Users, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import * as Acoes from "../lib/acoes";
import type { Grupos, VisaoMembro } from "../lib/visao";
import { Confirmar, CORES_PERSONAGEM, estilo, Folha, Personagem, useAvisar } from "../ui/comum";
import { useMotor } from "../ui/contexto";
import { prefs, salvarPrefs, tocar } from "../ui/efeitos";
import { TituloTela } from "../ui/casca";
import { irParaInicio } from "../ui/navegacao";
import { EscolherFoto } from "./Entrada";

/** Perfil como tela (aba "Perfil" do membro). */
export function TelaPerfil(props: {
  eu: VisaoMembro;
  pontos: number;
  grupos: Grupos;
  abrirSobre: () => void;
  abrirDuvidas: () => void;
  abrirLider: () => void;
}) {
  return (
    <div className="tela-perfil">
      <TituloTela titulo="Meu perfil" subtitulo="Seu personagem, seus pontos e este celular" />
      <MeuPerfil aberto comoTela aoFechar={() => undefined} {...props} />
    </div>
  );
}

export function MeuPerfil({
  aberto,
  aoFechar,
  eu,
  pontos,
  grupos,
  abrirSobre,
  abrirDuvidas,
  abrirLider,
  comoTela,
}: {
  aberto: boolean;
  aoFechar: () => void;
  eu: VisaoMembro;
  pontos: number;
  grupos: Grupos;
  abrirSobre: () => void;
  abrirDuvidas: () => void;
  abrirLider: () => void;
  /** sem a folha: o conteúdo vai direto na tela */
  comoTela?: boolean;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  const [nome, setNome] = useState(eu.nome);
  const [cor, setCor] = useState(eu.cor);
  const [som, setSom] = useState(prefs().som);
  const [mostrarCodigo, setMostrarCodigo] = useState(false);
  const [trocar, setTrocar] = useState(false);
  useEffect(() => {
    if (aberto) {
      setNome(eu.nome);
      setCor(eu.cor);
      setMostrarCodigo(false);
    }
  }, [aberto, eu.nome, eu.cor]);
  const limpo = nome.replace(/\s+/g, " ").trim();
  const mudou = (limpo !== eu.nome && limpo.length >= 2) || cor !== eu.cor;
  const codigo = m.codigoRecuperacao() ?? "";
  const grupo = eu.grupo ? grupos.lista.find((g) => g.id === eu.grupo) : undefined;

  const corpo = (
    <>
      <div className={`perfil${comoTela ? " perfil-tela" : ""}`}>
        <div className="perfil-topo">
          <Personagem nome={limpo || eu.nome} cor={cor} foto={eu.foto} tamanho={72} />
          <div>
            <h2>{eu.nome}</h2>
            <p className="perfil-pontos">
              <b>{pontos}</b> pontos
            </p>
            {grupo && (
              <span className="tag-grupo" style={estilo({ "--cor": grupo.cor })}>
                <Users size={13} /> {grupo.nome}
              </span>
            )}
          </div>
        </div>

        <form
          className="perfil-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!mudou) return;
            Acoes.atualizarPerfil(m, limpo.slice(0, 24), cor);
            tocar("ok");
            avisar({ texto: "Perfil atualizado.", tipo: "ok" });
          }}
        >
          <label className="campo">
            <span>Nome</span>
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={24} />
          </label>
          <fieldset className="cores">
            <legend>Cor do personagem</legend>
            <div className="cores-lista">
              {CORES_PERSONAGEM.map((c, i) => (
                <button
                  type="button"
                  key={c}
                  className={`cor ${c === cor ? "ativa" : ""}`}
                  style={estilo({ "--c": c })}
                  aria-label={`Cor ${i + 1}`}
                  aria-pressed={c === cor}
                  onClick={() => setCor(c)}
                />
              ))}
            </div>
          </fieldset>
          <button className="botao primario pequeno" disabled={!mudou}>
            Salvar
          </button>
        </form>

        <fieldset className="cores">
          <legend>Foto</legend>
          <EscolherFoto
            foto={eu.foto}
            aoMudar={(f) => {
              Acoes.definirFoto(m, f);
              tocar("ok");
              avisar({ texto: f ? "Foto colocada." : "Foto retirada.", tipo: "ok" });
            }}
          />
        </fieldset>

        <div className="perfil-acoes">
          <button
            className="botao contorno"
            onClick={() => {
              aoFechar();
              abrirLider();
            }}
          >
            <KeyRound size={18} /> Sou líder: abrir o painel
          </button>
          <button
            className="botao fantasma"
            onClick={() => {
              aoFechar();
              abrirDuvidas();
            }}
          >
            <HelpCircle size={18} /> Dúvidas sobre o site
          </button>
          <button
            className="botao fantasma"
            onClick={() => {
              const novo = !som;
              setSom(novo);
              salvarPrefs({ som: novo });
              if (novo) tocar("ok");
            }}
          >
            {som ? <Volume2 size={18} /> : <VolumeX size={18} />} Sons {som ? "ligados" : "desligados"}
          </button>
          <button className="botao fantasma" onClick={() => setMostrarCodigo((x) => !x)}>
            <Copy size={18} /> Código para outro celular
          </button>
          {mostrarCodigo && (
            <div className="codigo-recuperacao">
              <p className="dica pequena">
                Use este código para continuar com o mesmo personagem (e os mesmos pontos) em outro celular. Não compartilhe com ninguém.
              </p>
              <textarea readOnly value={codigo} rows={3} onFocus={(e) => e.currentTarget.select()} />
              <button
                className="botao contorno pequeno"
                onClick={() =>
                  void navigator.clipboard?.writeText(codigo).then(() => avisar({ texto: "Código copiado.", tipo: "ok" }))
                }
              >
                <Copy size={16} /> Copiar
              </button>
            </div>
          )}
          <button
            className="botao fantasma"
            onClick={() => {
              aoFechar();
              abrirSobre();
            }}
          >
            <Info size={18} /> Sobre e privacidade
          </button>
          <button className="botao fantasma" onClick={irParaInicio}>
            <DoorOpen size={18} /> Trocar de sala
          </button>
          <button className="botao fantasma perigo-texto" onClick={() => setTrocar(true)}>
            <LogOut size={18} /> Não sou eu: trocar de pessoa
          </button>
        </div>
      </div>
      <Confirmar
        aberto={trocar}
        titulo="Trocar de pessoa?"
        texto={
          <p>
            Este celular deixa de ser o de <strong>{eu.nome}</strong>. Para voltar depois, use o código para outro celular.
          </p>
        }
        confirmar="Trocar"
        perigo
        aoConfirmar={() => {
          setTrocar(false);
          aoFechar();
          void m.esquecerJogador();
        }}
        aoCancelar={() => setTrocar(false)}
      />
    </>
  );
  if (comoTela) return corpo;
  return (
    <Folha aberta={aberto} aoFechar={aoFechar} titulo="Meu perfil">
      {corpo}
    </Folha>
  );
}
