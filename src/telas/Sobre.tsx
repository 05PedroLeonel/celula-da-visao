// Sobre e privacidade: como funciona e o que fica onde, sem promessas vagas.
import { Folha } from "../ui/comum";

export function Sobre({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  return (
    <Folha aberta={aberto} aoFechar={aoFechar} titulo="Sobre e privacidade" larga>
      <div className="texto-longo">
        <h2>Como funciona</h2>
        <p>
          A <strong>Célula da Visão</strong> é o encontro em que a célula para para falar de quem somos, por que fazemos
          o que fazemos e como vamos nos organizar. O site deixa esse momento mais interativo, com cada um no próprio
          celular.
        </p>
        <ol>
          <li>
            Você entra na <strong>sala da sua célula</strong>: pelo link que o líder mandou, ou digitando o nome da
            célula (e, se tiver, setor e unidade) e a senha da sala.
          </li>
          <li>Coloca o seu nome, escolhe a cor do personagem e, se quiser, uma foto.</li>
          <li>Na programação, se inscreve nos temas (como num workshop) e espera o líder liberar.</li>
          <li>O líder conduz: os textos e as perguntas aparecem no seu celular, um de cada vez.</li>
          <li>Algumas perguntas valem pontos. No fim, o líder pode mostrar o placar e o destaque de cada grupo.</li>
        </ol>
        <h2>Salas separadas</h2>
        <ul>
          <li>
            Cada célula tem a sua sala, fechada com senha. Salas diferentes não se misturam: cada uma tem a sua própria
            chave, e sem a senha certa não dá nem para encontrar a sala.
          </li>
          <li>
            Não existe atalho para nenhuma sala: para entrar, é pelo QR Code (link) da sala ou pelo{" "}
            <strong>Entrar em sala</strong>, com o nome e a senha que o líder passou. Para experimentar o site, use a{" "}
            <strong>sala de teste</strong> da página inicial.
          </li>
          <li>
            Ao entrar, você escolhe se o celular deve <strong>lembrar</strong> a sala. Se não lembrar, nada fica salvo
            depois que você fecha o site (bom para celular emprestado).
          </li>
          <li>
            Salas criadas com a senha geral de líder são <strong>temporárias</strong>: somem sozinhas depois de 3 dias, e
            ficam salvas só nos celulares de quem criou ou participou.
          </li>
        </ul>
        <h2>Quem vê o quê</h2>
        <ul>
          <li>
            Quem está na mesma sala vê o seu nome, a cor, a foto (se você colocar), em quais temas você se inscreveu e os
            pontos, quando o líder mostra o placar.
          </li>
          <li>
            As suas respostas são criptografadas de ponta a ponta: só <strong>você e os líderes</strong> conseguem ler.
          </li>
          <li>
            As senhas de líder não ficam no código do site: cada senha pessoal abre, no aparelho de quem digita, um cofre
            com as chaves dos líderes. A senha geral não abre cofre nenhum: só libera criar salas temporárias.
          </li>
          <li>O link e a senha da sala são a chave de entrada. Compartilhe só com quem faz parte.</li>
        </ul>
        <h2>Onde ficam os dados</h2>
        <p>Não há cadastro com e-mail, anúncios, analytics nem servidor ou banco de dados próprio.</p>
        <table className="tabela">
          <thead>
            <tr>
              <th>Onde</th>
              <th>O que acontece</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Seu celular</td>
              <td>
                Se você escolher lembrar, guarda a sala, o seu personagem e o que você já recebeu. Se não, apaga tudo ao
                fechar o site.
              </td>
            </tr>
            <tr>
              <td>Celulares dos líderes</td>
              <td>Guardam uma cópia do andamento de todos para conduzir e montar o placar.</td>
            </tr>
            <tr>
              <td>Relays EMQX e Mosquitto</td>
              <td>
                Levam as mensagens entre os celulares e guardam a última versão de cada uma, sempre criptografadas.
                Recebem dados técnicos de conexão (como o IP).
              </td>
            </tr>
            <tr>
              <td>GitHub Pages</td>
              <td>Entrega o site; o GitHub recebe as requisições de acesso.</td>
            </tr>
          </tbody>
        </table>
        <h2>Limites, com sinceridade</h2>
        <ul>
          <li>Os relays são serviços públicos e gratuitos, sem garantia de funcionamento. Se um falhar, o outro segue.</li>
          <li>
            Limpar os dados do navegador apaga o seu personagem deste celular. Guarde o <strong>código para outro
            celular</strong> (toque no seu personagem, no alto da tela).
          </li>
          <li>Fotos ficam pequenas de propósito: elas viajam junto com as mensagens da célula.</li>
        </ul>
        <p className="dica pequena">
          Forma de conectar os celulares inspirada no jogo Dizisso (github.com/viniciusrp64/dizisso).
        </p>
      </div>
    </Folha>
  );
}
