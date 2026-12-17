// Dúvidas: perguntas frequentes sobre o site, com "onde fica cada coisa". Uma parte para membros e outra para líderes.
import { ChevronDown, HelpCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Folha } from "../ui/comum";

interface Item {
  p: string;
  r: ReactNode;
}

const MEMBRO: Item[] = [
  {
    p: "O que é a Célula da Visão?",
    r: "É o encontro em que a célula para para falar de quem somos, por que fazemos o que fazemos e como vamos nos organizar. O site deixa esse momento mais interativo: cada tema tem textos e perguntas que aparecem no seu celular enquanto o líder conduz.",
  },
  {
    p: "Onde fica cada coisa?",
    r: (
      <ul>
        <li>
          <strong>Abas embaixo:</strong> <em>Temas</em> (a programação, com palestrante, horário e vagas), <em>Placar</em>{" "}
          (aparece quando o líder libera) e <em>Perfil</em>.
        </li>
        <li>
          <strong>Seta ‹ no topo:</strong> volta para a página inicial do site. Tocar no nome da sala volta para os temas.
        </li>
        <li>
          <strong>Seu personagem (canto de cima, à direita) ou a aba Perfil:</strong> nome, cor, foto, pontos, estas
          dúvidas, o código para trocar de celular e a opção de trocar de sala.
        </li>
        <li>
          <strong>Pontos (ao lado do personagem):</strong> quantos pontos você já fez.
        </li>
        <li>
          <strong>Sou líder (no seu perfil):</strong> para os líderes da sala abrirem o painel do líder com a senha de
          líder.
        </li>
        <li>
          <strong>Ao vivo agora:</strong> quando o líder te libera num tema, aparece o aviso “Ao vivo agora” no topo da programação.
        </li>
      </ul>
    ),
  },
  {
    p: "Como eu me inscrevo num tema?",
    r: "Na programação, toque em “Quero participar” no tema que você quer. A inscrição fica “Aguardando liberação” até o líder aprovar. Se mudar de ideia antes disso, toque em “Cancelar inscrição”.",
  },
  {
    p: "Por que preciso esperar a liberação?",
    r: "Porque o líder organiza quem participa de cada tema e em que momento (por exemplo, um grupo de cada vez). Quando ele aprovar, aparece o botão para entrar, e o tema começa no seu celular quando ele iniciar.",
  },
  {
    p: "Posso escolher todos os temas?",
    r: "Depende do líder. Às vezes vale se inscrever em todos; às vezes só em alguns (aparece “X de N temas escolhidos” no topo). Também pode ter limite de vagas por tema.",
  },
  {
    p: "Como funcionam as perguntas e os pontos?",
    r: "Algumas perguntas são só para conversar. Outras valem pontos: nas de alternativas, você escolhe no celular e vê se acertou quando o líder revelar; nas de resposta livre, você escreve e o líder marca quem acertou. No fim, o líder pode mostrar o placar geral e o destaque de cada grupo.",
  },
  {
    p: "O que são os grupos?",
    r: "O líder pode dividir a célula em grupos, que vão passando pelos temas um de cada vez. Se você estiver num grupo, o nome dele aparece no topo da programação. Também dá para fazer tudo com todo mundo junto.",
  },
  {
    p: "Como coloco uma foto no meu personagem?",
    r: "Toque no seu personagem, no canto de cima, e use “Colocar foto”. A foto é diminuída no próprio celular antes de ir para a célula. Para tirar, use “Tirar foto”.",
  },
  {
    p: "Troquei de celular. E agora?",
    r: "No celular antigo, abra o seu perfil e copie o “Código para outro celular”. No novo, entre na sala e toque em “Já entrei em outro celular”. Assim os seus pontos e respostas continuam.",
  },
  {
    p: "Fechei o site sem querer. Perdi tudo?",
    r: "Não. Se você marcou “Lembrar neste celular”, é só abrir o site de novo. Se entrou sem lembrar, entre na sala de novo com o nome e a senha.",
  },
  {
    p: "Quem vê as minhas respostas?",
    r: "Só você e os líderes. Os outros membros veem o seu nome, a cor, a foto, em quais temas você se inscreveu e os pontos (quando o líder mostra o placar).",
  },
  {
    p: "Sou líder e entrei como membro. Como abro o painel?",
    r: "Abra o seu perfil (aba Perfil ou o seu personagem no canto de cima), toque em “Sou líder: abrir o painel” e digite a sua senha pessoal de líder da célula ou a senha de líder desta sala. O painel abre na hora e o seu personagem de membro continua guardado neste celular. Vários líderes podem usar o painel ao mesmo tempo.",
  },
];

const LIDER: Item[] = [
  {
    p: "Onde fica cada coisa no painel?",
    r: (
      <ul>
        <li>
          <strong>No topo:</strong> a seta ‹ volta para a página inicial do site, o <em>?</em> abre estas dúvidas e a
          coroa abre os Ajustes. As abas ficam embaixo:
        </li>
        <li>
          <strong>Conduzir:</strong> escolha um tema e conduza ao vivo: comece, passe as partes, revele respostas e marque acertos.
        </li>
        <li>
          <strong>Inscrições:</strong> quem se inscreveu em cada tema; aprove um por um, todos ou um grupo inteiro.
        </li>
        <li>
          <strong>Temas:</strong> crie e edite temas, capas, palestrante, horário, vagas e as perguntas.
        </li>
        <li>
          <strong>Grupos:</strong> divida a célula em grupos (ou faça todos juntos), sorteie e troque pessoas.
        </li>
        <li>
          <strong>Placar:</strong> pontos de todos, destaque de cada grupo, pontos extras e o pódio.
        </li>
        <li>
          <strong>Ajustes:</strong> link e QR da sala, sala fechada, senhas, nova Célula da Visão e backup.
        </li>
      </ul>
    ),
  },
  {
    p: "Como crio ou mudo um tema?",
    r: "Em Temas, toque em “Novo tema” ou num tema existente. Preencha título, descrição, palestrante, horário e vagas (0 = sem limite) e monte as partes: texto, pergunta de reflexão, pergunta com alternativas (marque a certa) ou resposta livre. Em cada pergunta você escolhe quantos pontos vale (0 = não vale).",
  },
  {
    p: "Como coloco imagem num tema?",
    r: "No editor do tema, escolha uma das ilustrações ou toque em “Usar foto do celular”. Cada parte também pode ter imagem própria. A foto é diminuída antes de ir para a célula.",
  },
  {
    p: "Como aprovo as inscrições?",
    r: "Em Inscrições (ou na tela de Conduzir), aprove uma pessoa, todas as que estão aguardando ou um grupo inteiro. Quem é aprovado entra na turma atual daquele tema e vê a sala de espera no celular.",
  },
  {
    p: "Como conduzo um tema ao vivo?",
    r: "Em Conduzir, abra o tema, aprove a turma e toque em “Começar”. Use “Próxima” e “Anterior” para passar as partes. Nas perguntas, você vê quantos já responderam; toque em “Revelar” para mostrar a resposta certa (alternativas) ou mandar a resposta preparada. Nas de resposta livre que valem pontos, marque quem acertou. No fim, “Encerrar”.",
  },
  {
    p: "E o rodízio de grupos (um tema de cada vez)?",
    r: "Quando terminar com um grupo, toque em “Nova turma” no mesmo tema e aprove o próximo grupo. Cada turma tem o seu próprio começo, revelações e resultado. Vários líderes podem conduzir temas diferentes ao mesmo tempo, cada um no seu celular.",
  },
  {
    p: "Como funcionam os pontos e o vencedor?",
    r: "Alternativas valem depois que você revela a resposta; resposta livre vale quando você marca que acertou. No Placar dá para dar pontos extras, ver o destaque de cada grupo e o grupo com mais pontos, mostrar o placar para os membros e abrir o pódio.",
  },
  {
    p: "Mais de um líder pode usar o painel?",
    r: "Pode. Vários líderes entram no painel ao mesmo tempo, cada um no seu celular, e cada um pode conduzir um tema diferente. Para chamar outro líder, mande o link da sala: ele abre o link, toca em “Sou líder” (no alto da tela de entrada da sala ou, se já entrou como membro, no perfil) e digita a senha pessoal dele, se for líder da célula, ou a senha de líder da sala. Salas criadas antes podem ser liberadas para os líderes da célula em Ajustes, em “Líderes da célula”.",
  },
  {
    p: "Quais são as senhas?",
    r: (
      <ul>
        <li>
          <strong>Senha pessoal de líder:</strong> abre o painel da Célula de jovens, libera criar salas e também abre o
          painel das salas criadas com senha pessoal (pelo Sou líder, dentro da sala). Cada líder da célula usa a sua.
        </li>
        <li>
          <strong>Senha de líder da sala:</strong> criada junto com cada sala, separada da senha pessoal. Serve para líderes
          que não têm senha pessoal. Nas salas temporárias, é a única que abre o painel.
        </li>
        <li>
          <strong>Senha da sala:</strong> a dos membros, para entrar na sala pelo nome e senha.
        </li>
        <li>
          <strong>Senha geral (líder central):</strong> só cria salas temporárias, que somem em 3 dias. Não abre painel nenhum.
        </li>
      </ul>
    ),
  },
  {
    p: "Como começo uma nova Célula da Visão?",
    r: "Em Ajustes, “Nova Célula da Visão” zera inscrições, aprovações, respostas, turmas e pontos. Os temas, os grupos e os membros continuam.",
  },
];

export function Duvidas({ aberto, aoFechar, lider }: { aberto: boolean; aoFechar: () => void; lider?: boolean }) {
  const [aba, setAba] = useState<"membro" | "lider">(lider ? "lider" : "membro");
  const lista = aba === "lider" ? LIDER : MEMBRO;
  return (
    <Folha aberta={aberto} aoFechar={aoFechar} titulo="Dúvidas">
      <div className="duvidas">
        <h2>
          <HelpCircle size={22} /> Dúvidas
        </h2>
        {lider && (
          <div className="seletor" role="tablist">
            <button role="tab" aria-selected={aba === "lider"} className={aba === "lider" ? "ativa" : ""} onClick={() => setAba("lider")}>
              Para líderes
            </button>
            <button role="tab" aria-selected={aba === "membro"} className={aba === "membro" ? "ativa" : ""} onClick={() => setAba("membro")}>
              Para membros
            </button>
          </div>
        )}
        <ul className="lista-duvidas">
          {lista.map((i) => (
            <li key={i.p}>
              <ItemDuvida item={i} />
            </li>
          ))}
        </ul>
      </div>
    </Folha>
  );
}

function ItemDuvida({ item }: { item: Item }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className={`duvida ${aberto ? "aberta" : ""}`}>
      <button className="duvida-pergunta" aria-expanded={aberto} onClick={() => setAberto((x) => !x)}>
        <span>{item.p}</span>
        <ChevronDown size={18} />
      </button>
      {aberto && <div className="duvida-resposta">{item.r}</div>}
    </div>
  );
}
