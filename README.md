# Célula da Visão

**Quem somos, por que fazemos e para onde vamos.** A Célula da Visão é o encontro em que a célula para para falar
de identidade, propósito e organização (funções, alvos, próximos passos). Este site deixa esse momento mais
interativo, como um workshop, com cada pessoa no próprio celular.

Site: https://05pedroleonel.github.io/celula-da-visao/

## Cabeçalho e menu

Na página inicial, o cabeçalho é igual em todos os sites: **menu (três linhas)** e o **nome do site** de um lado,
**Sou líder** no outro canto. O menu tem **Sou líder**, **Área interativa** (uma pasta com todos os sites, para
navegar entre eles: `src/lib/sites.ts`), **Como funciona para o membro**, **Dúvidas** e **Sobre e privacidade**.
Site novo: um item a mais em `src/lib/sites.ts`, em cada um dos sites.

## Navegação

A navegação é a mesma da **Gestão da Célula**. O visual continua no estilo da Central, em cinza-escuro com verde suave.

- **Página inicial**: geral, para qualquer célula. Explica o encontro e traz **Testar como membro** (a sala de teste),
  **Entrar em sala**, **Criar sala** e, no alto, **Sou líder** (painel da sala de teste). Não há atalho para sala
  nenhuma: cada sala só se acessa pelo QR Code dela ou pelo Entrar em sala.
- **Topo**: a seta **‹** volta para a página inicial do site; o **nome da sala** volta para o início
  da sala; no canto ficam a conexão, os pontos e o **perfil** (no painel, **?** abre as Dúvidas, o selo "Líder" e
  a coroa para Ajustes).
- **Abas embaixo**: o membro tem **Temas**, **Placar** e **Perfil**; o líder tem **Conduzir**, **Inscrições**,
  **Temas**, **Grupos**, **Placar** e **Ajustes**.
- O botão voltar do celular também funciona dentro da sala.

## Como funciona

**Temas (como num workshop)**

- Cada tema tem **capa** (ilustração da galeria ou foto), **palestrante**, **horário**, **vagas** e versículos base.
- Vêm quatro temas básicos, já com textos e perguntas: *Seja cheio do Espírito Santo*, *Célula Excelente*,
  *Uma Célula que vive comunhão* e *Quem nós somos?*. O líder pode editar e criar quantos quiser.
- Cada tema tem partes: **texto**, **pergunta de reflexão** (o líder pode mandar uma resposta), **pergunta com
  alternativas** (o site corrige) e **resposta livre** (o líder marca quem acertou). Cada pergunta vale pontos ou não.

**Membro**

1. Entra na sala, coloca o nome, escolhe a cor do personagem e, se quiser, uma **foto**.
2. Na **programação**, vê os temas e toca em **Quero participar**. A inscrição fica aguardando o líder.
3. Quando o líder aprova e começa, aparece o aviso **Ao vivo agora** no topo da programação; o tema abre no celular
   e acompanha o que o líder está mostrando.
4. Nas perguntas com alternativas, escolhe no celular e vê se acertou quando o líder revela. Na resposta livre,
   escreve e o líder marca.
5. O **perfil** (aba Perfil ou o personagem no canto do topo) tem nome, cor, foto, pontos, **Dúvidas** (com "onde
   fica cada coisa"), o código para trocar de celular e a opção de trocar de sala.

**Líder (painel)**

- **Conduzir**: escolhe o tema, aprova a turma, começa, passa as partes, vê quantos responderam e a distribuição das
  alternativas, revela a resposta e marca acertos. Cada vez que o tema é apresentado é uma **turma** (dá para fazer
  rodízio: um grupo de cada vez). Vários líderes conduzem temas diferentes ao mesmo tempo, cada um no seu celular.
- **Inscrições**: quantos temas cada pessoa pode escolher (todos ou até N) e, por tema, quem aguarda; aprova um por
  um, todos ou um grupo inteiro; abre e fecha inscrições.
- **Temas**: editor completo, com galeria de ilustrações e foto do celular (a foto é reduzida antes de enviar).
- **Grupos** (opcional): quantos grupos, sorteio com tamanhos parecidos e troca de pessoas. Também dá para fazer
  todos juntos.
- **Placar**: pontos calculados sozinhos (alternativas depois de reveladas, livres quando marcadas, mais pontos
  extras), destaque de cada grupo, grupo com mais pontos, mostrar ou esconder para os membros e **pódio**.
- **Ajustes**: link e QR, sala fechada, nome, senhas, senha geral, **Nova Célula da Visão** (zera inscrições,
  turmas, respostas e pontos, mantendo temas, grupos e membros), remover membro e backup.

## Salas, senhas e salas temporárias

- Cada célula tem a sua **sala fechada** (nome da célula, setor e unidade + senha). Salas não se misturam.
- A página inicial tem **Testar como membro** (a **sala de teste**, em `src/lib/padrao.ts`, aberta para quem quiser
  experimentar), **Entrar em sala**, **Criar sala** e **Sou líder**. O nome de cada célula aparece só dentro da sala dela.
- **Senhas de líder da sala de teste** (cofres com as chaves dela): abrem o painel da sala de teste e liberam criar
  salas permanentes. Passe só para líderes de confiança.
- **Senha geral** (líder central): o cofre dela não tem chave nenhuma. Ela **não abre o painel**; só libera criar
  **salas temporárias**, que duram **3 dias**. Depois de vencer, a sala não é mais encontrada e some dos celulares e
  dos relays.
- Os cofres usam o mesmo sal: a conferência deriva a senha uma vez só, mesmo com muitas senhas de líder.
- Toda sala criada tem a sua **senha de líder da sala**, separada da senha que liberou a criação: só ela abre o
  painel da sala (a senha de uma sala não abre a de outra) e é ela que se passa para os outros líderes. Vários líderes usam o painel ao mesmo tempo, e em
  Ajustes dá para cadastrar uma senha para cada um. A **senha da sala** (dos membros) é outra, também separada.
- Não existe lista de salas salvas: para voltar a uma sala, é pelo QR Code dela ou pelo Entrar em sala. "Lembrar
  neste celular" guarda só o personagem.
- Sem servidor, as travas ficam no site: barram o uso normal, não alguém que monte as mensagens à mão.

## Sem servidor (no estilo do Dizisso)

Inspirado na forma como o [Dizisso](https://github.com/viniciusrp64/dizisso) conecta os celulares: o site é
estático (GitHub Pages) e as mensagens passam por dois relays MQTT públicos, **EMQX** e **Mosquitto**, sempre
criptografadas (AES-GCM) e assinadas (ECDSA). Cada documento fica **retido** nos relays, como caixa postal
criptografada; se um relay perder as mensagens, qualquer aparelho com uma cópia reenvia sozinho.

| Documento | Quem escreve | Quem lê |
| --- | --- | --- |
| configuração, programação, temas, turmas ao vivo, imagens, grupos, placar | líderes | toda a sala |
| respostas certas e preparadas, senha da sala | líderes | só líderes |
| perfil (nome, cor, foto, inscrições) | o membro | toda a sala |
| respostas do membro | o membro | ele e os líderes |
| acertos marcados e pontos extras | líderes | o membro e os líderes |

## Desenvolvimento

```bash
npm install
npm run dev          # http://127.0.0.1:4321
npm test             # testes do núcleo (Node 22.18+)
npm run build
```

- Teste ponta a ponta pelos relays: `node tests/rede.integracao.ts` (com brokers locais:
  `RELAYS=ws://127.0.0.1:18831/mqtt,ws://127.0.0.1:18832/mqtt node tests/rede.integracao.ts`).
- Teste de carga com 200 pessoas (só brokers locais): `RELAYS=... node tests/carga.integracao.ts`. As aprovações
  ficam num documento por tema (`aprovt/<tema>`), e em sala com mais de 40 pessoas só os líderes recebem quem
  está online.
- Em localhost dá para usar relays locais (`?relay=ws://127.0.0.1:18831/mqtt`), simular vários aparelhos
  (`?perfil=2`) e testar com outra sala de teste (`?padrao=<token>`).
- Criar uma célula: `node scripts/criar-celula.ts "Nome"`, com as senhas na entrada padrão (uma por linha; as que
  começam com `geral:` são senhas gerais). Grava a gênese em `public/celulas/<id>.json` e mostra o token.
- Publicação: a cada push na `main`, o GitHub Actions roda os testes, compila e publica no GitHub Pages.
