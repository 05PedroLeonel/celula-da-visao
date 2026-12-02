// Conteúdo da Célula da Visão: os temas (capa, palestrante, horário, vagas) e os passos de cada tema.
//
// Cada tema fica no seu próprio documento (tema/<id>), para dois líderes poderem editar temas diferentes
// ao mesmo tempo. As respostas certas e as respostas preparadas ficam num documento só dos líderes
// (gab/<id>): os membros só veem quando o líder revela. A programação (ordem dos temas, regras de
// inscrição e se o placar aparece para os membros) fica no documento "cont".
import { valor, type Doc } from "./doc.ts";

export type TipoPasso = "texto" | "reflexao" | "alternativas" | "livre";
export const TIPOS_PASSO: TipoPasso[] = ["texto", "reflexao", "alternativas", "livre"];

export const ROTULOS_PASSO: Record<TipoPasso, string> = {
  texto: "Texto",
  reflexao: "Pergunta de reflexão",
  alternativas: "Pergunta com alternativas",
  livre: "Pergunta de resposta livre",
};

export const DICAS_PASSO: Record<TipoPasso, string> = {
  texto: "Um texto curto para explicar ou abrir a conversa. Não tem resposta.",
  reflexao: "Todo mundo responde em voz alta. Você pode enviar uma resposta para aparecer nos celulares.",
  alternativas: "Cada um escolhe uma alternativa no celular. O site corrige quando você revelar a resposta.",
  livre: "Cada um escreve a resposta no celular. Se valer pontos, você marca quem acertou.",
};

export const LIMITES = {
  titulo: 80,
  descricao: 280,
  texto: 1200,
  opcao: 120,
  opcoes: 6,
  passos: 30,
  palestrante: 60,
  horario: 30,
  preparada: 1200,
  versiculos: 8,
  temas: 20,
};

export interface Passo {
  id: string;
  tipo: TipoPasso;
  /** título (só nos passos de texto) */
  titulo: string;
  /** corpo do texto ou enunciado da pergunta */
  texto: string;
  /** imagem do passo: "" | "g:<ilustração>" | "u:<id enviado>" */
  img: string;
  /** alternativas (só nas perguntas com alternativas) */
  opcoes: string[];
  /** pontos da pergunta (0 = não vale pontos) */
  pontos: number;
}

export interface MetaTema {
  titulo: string;
  descricao: string;
  img: string;
  palestrante: string;
  horario: string;
  /** 0 = sem limite */
  vagas: number;
  /** inscrições abertas */
  abertas: boolean;
  versiculos: string[];
}

export interface Tema extends MetaTema {
  id: string;
  passos: Passo[];
}

/** O que só os líderes veem de um tema. */
export interface GabTema {
  /** passoId -> índice da alternativa certa */
  certa: Record<string, number>;
  /** passoId -> resposta preparada (reflexão e livre) ou explicação (alternativas) */
  preparada: Record<string, string>;
}

export interface Programacao {
  ordem: string[];
  /** quantos temas cada pessoa pode escolher (0 = todos) */
  maxTemas: number;
  placarVisivel: boolean;
  /** título do encontro (opcional), ex.: "Célula da Visão de dezembro" */
  titulo: string;
}

// ---------------------------------------------------------------------------
// Leitura (tudo o que vem dos documentos passa por aqui antes de ir para a tela)

const texto = (x: unknown, max: number): string => (typeof x === "string" ? x.slice(0, max) : "");
const inteiro = (x: unknown, min: number, max: number, padrao: number): number =>
  typeof x === "number" && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : padrao;
const ID = /^[A-Za-z0-9_-]{1,40}$/;
export const idValido = (x: unknown): x is string => typeof x === "string" && ID.test(x);

export function imagemValida(x: unknown): string {
  return typeof x === "string" && /^(g:[a-z0-9-]{1,30}|u:[A-Za-z0-9_-]{1,40})$/.test(x) ? x : "";
}

export function lerPasso(id: string, x: unknown): Passo | null {
  if (!x || typeof x !== "object") return null;
  const p = x as Record<string, unknown>;
  const tipo = TIPOS_PASSO.includes(p.tipo as TipoPasso) ? (p.tipo as TipoPasso) : null;
  if (!tipo) return null;
  const opcoes = Array.isArray(p.opcoes)
    ? p.opcoes.map((o) => texto(o, LIMITES.opcao)).slice(0, LIMITES.opcoes)
    : [];
  return {
    id,
    tipo,
    titulo: texto(p.titulo, LIMITES.titulo),
    texto: texto(p.texto, LIMITES.texto),
    img: imagemValida(p.img),
    opcoes: tipo === "alternativas" ? opcoes : [],
    pontos: tipo === "alternativas" || tipo === "livre" ? inteiro(p.pontos, 0, 1000, 0) : 0,
  };
}

export function lerMeta(x: unknown): MetaTema {
  const m = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  return {
    titulo: texto(m.titulo, LIMITES.titulo) || "Tema sem nome",
    descricao: texto(m.descricao, LIMITES.descricao),
    img: imagemValida(m.img),
    palestrante: texto(m.palestrante, LIMITES.palestrante),
    horario: texto(m.horario, LIMITES.horario),
    vagas: inteiro(m.vagas, 0, 999, 0),
    abertas: m.abertas !== false,
    versiculos: Array.isArray(m.versiculos)
      ? m.versiculos.map((v) => texto(v, 30).trim()).filter(Boolean).slice(0, LIMITES.versiculos)
      : [],
  };
}

/** Monta um tema a partir do documento tema/<id>. null = apagado ou estragado. */
export function montarTema(id: string, doc: Doc | undefined): Tema | null {
  if (!doc || !idValido(id) || valor(doc, "apagado")) return null;
  const meta = valor<unknown>(doc, "meta");
  if (!meta) return null;
  const ordem = valor<unknown>(doc, "passos");
  const ids = Array.isArray(ordem) ? ordem.filter(idValido).slice(0, LIMITES.passos) : [];
  const passos: Passo[] = [];
  const vistos = new Set<string>();
  for (const pid of ids) {
    if (vistos.has(pid)) continue;
    vistos.add(pid);
    const p = lerPasso(pid, valor(doc, `p:${pid}`));
    if (p) passos.push(p);
  }
  return { id, ...lerMeta(meta), passos };
}

export function montarGab(doc: Doc | undefined): GabTema {
  const g: GabTema = { certa: {}, preparada: {} };
  if (!doc) return g;
  for (const k of Object.keys(doc)) {
    const v = doc[k][2];
    if (k.startsWith("c:") && typeof v === "number" && v >= 0 && v < LIMITES.opcoes) g.certa[k.slice(2)] = v;
    else if (k.startsWith("r:") && typeof v === "string" && v.trim()) g.preparada[k.slice(2)] = v.slice(0, LIMITES.preparada);
  }
  return g;
}

export function montarProgramacao(doc: Doc | undefined): Programacao {
  const ordem = valor<unknown>(doc, "ordem");
  const regras = valor<Record<string, unknown>>(doc, "regras") ?? {};
  const placar = valor<Record<string, unknown>>(doc, "placar") ?? {};
  return {
    ordem: Array.isArray(ordem) ? ordem.filter(idValido) : [],
    maxTemas: inteiro(regras.maxTemas, 0, LIMITES.temas, 0),
    placarVisivel: placar.visivel === true,
    titulo: texto(valor(doc, "titulo"), LIMITES.titulo),
  };
}

/** Temas na ordem da programação (os que ainda não estão na ordem vão para o fim, por nome). */
export function temasEmOrdem(prog: Programacao, temas: Map<string, Tema>): Tema[] {
  const out: Tema[] = [];
  const usados = new Set<string>();
  for (const id of prog.ordem) {
    const t = temas.get(id);
    if (t && !usados.has(id)) {
      out.push(t);
      usados.add(id);
    }
  }
  const resto = [...temas.values()].filter((t) => !usados.has(t.id)).sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
  return [...out, ...resto];
}

export const perguntaComResposta = (p: Passo): boolean => p.tipo === "alternativas" || p.tipo === "livre";
export const ehPergunta = (p: Passo): boolean => p.tipo !== "texto";
export const pontosDoTema = (t: Tema): number => t.passos.reduce((s, p) => s + (perguntaComResposta(p) ? p.pontos : 0), 0);

// ---------------------------------------------------------------------------
// Conteúdo inicial: os quatro temas básicos

interface PassoInicial {
  tipo: TipoPasso;
  titulo?: string;
  texto: string;
  opcoes?: string[];
  certa?: number;
  pontos?: number;
  preparada?: string;
  img?: string;
}

interface TemaInicial {
  id: string;
  meta: MetaTema;
  passos: PassoInicial[];
}

const BASICOS: TemaInicial[] = [
  {
    id: "espirito",
    meta: {
      titulo: "Seja cheio do Espírito Santo",
      descricao:
        "Ser cheio do Espírito não é um momento, é um jeito de viver: dependência, ousadia e fruto no dia a dia da célula.",
      img: "g:espirito",
      palestrante: "",
      horario: "",
      vagas: 0,
      abertas: true,
      versiculos: ["At 1:8", "Ef 5:18", "Gl 5:22-23", "Jo 14:26"],
    },
    passos: [
      {
        tipo: "texto",
        titulo: "Mais que um momento, um estilo de vida",
        texto:
          "Ser cheio do Espírito Santo é viver guiado por Ele todos os dias: na oração, nas decisões e no jeito de tratar as pessoas. Uma célula cheia do Espírito tem ousadia para alcançar, amor para cuidar e fruto que todo mundo vê.",
        img: "g:chama",
      },
      {
        tipo: "reflexao",
        texto: "Quando foi a última vez que você sentiu o Espírito Santo te guiando numa decisão do dia a dia?",
        preparada:
          "Não existe resposta certa. A ideia é perceber que Ele fala no cotidiano: um impulso para orar por alguém, mandar uma mensagem, pedir perdão ou dizer não para algo.",
      },
      {
        tipo: "alternativas",
        texto: "Em Efésios 5:18, ser cheio do Espírito aparece em contraste com o quê?",
        opcoes: ["Embriagar-se com vinho", "Jejuar", "Cantar louvores", "Ler a Bíblia"],
        certa: 0,
        pontos: 10,
        preparada:
          "O vinho controla quem bebe. Ser cheio do Espírito é deixar que Ele, e não outra coisa, conduza a nossa vida.",
      },
      {
        tipo: "alternativas",
        texto: "Qual destes NÃO está na lista do fruto do Espírito, em Gálatas 5:22-23?",
        opcoes: ["Amor", "Domínio próprio", "Fama", "Paciência"],
        certa: 2,
        pontos: 10,
        preparada:
          "O fruto do Espírito inclui amor, alegria, paz, paciência, bondade, fidelidade, mansidão e domínio próprio. Fama não está na lista!",
      },
      {
        tipo: "livre",
        texto: "Cite uma atitude prática para a nossa célula ser mais cheia do Espírito Santo.",
        pontos: 10,
        preparada:
          "Exemplos: orar antes de cada encontro, fazer um jejum da célula, abrir espaço para os dons, interceder pelos convidados. Vale ponto quem trouxer uma atitude concreta.",
      },
      {
        tipo: "reflexao",
        texto: "O que mais tem te impedido de depender do Espírito Santo hoje?",
        preparada:
          "Correria, pecado não confessado, autossuficiência, distrações… Que tal orar uns pelos outros agora, em duplas?",
      },
      {
        tipo: "texto",
        titulo: "Desafio da semana",
        texto:
          "Comece cada dia com uma oração simples: “Espírito Santo, me guia hoje.” No próximo encontro, conte o que mudou.",
        img: "g:oracao",
      },
    ],
  },
  {
    id: "excelente",
    meta: {
      titulo: "Célula Excelente",
      descricao:
        "Excelência não é perfeição: é fazer o melhor com o que temos, para Deus. Vamos olhar cada detalhe da célula e organizar as funções.",
      img: "g:excelente",
      palestrante: "",
      horario: "",
      vagas: 0,
      abertas: true,
      versiculos: ["Dn 6:3", "Cl 3:23", "Pv 22:29", "1Co 14:40"],
    },
    passos: [
      {
        tipo: "texto",
        titulo: "Excelência não é perfeição",
        texto:
          "É fazer o melhor com o que temos, para Deus e para as pessoas. Na célula, a excelência aparece nos detalhes: começar na hora, receber bem quem chega, louvor e palavra preparados, lanche, lugar arrumado e cuidado durante a semana.",
      },
      {
        tipo: "alternativas",
        texto: "A Bíblia diz que Daniel se destacava porque nele havia…",
        opcoes: ["Um espírito excelente", "Muito dinheiro", "Amigos influentes", "Sorte"],
        certa: 0,
        pontos: 10,
        preparada:
          "Daniel 6:3. A excelência de Daniel vinha do caráter e da fidelidade a Deus, não de vantagens.",
      },
      {
        tipo: "alternativas",
        texto: "Segundo Colossenses 3:23, para quem devemos fazer tudo de coração?",
        opcoes: ["Para o Senhor", "Para o líder", "Para ser visto", "Para ganhar pontos"],
        certa: 0,
        pontos: 10,
        preparada: "Quando servimos para o Senhor, o pequeno ganha valor: arrumar as cadeiras também é adoração.",
      },
      {
        tipo: "reflexao",
        texto: "De 0 a 10, que nota você daria para a pontualidade da nossa célula? O que faria essa nota subir?",
        preparada: "Sugestão: combinar juntos o horário de começar e de terminar, e honrar o tempo de todos.",
      },
      {
        tipo: "livre",
        texto:
          "Qual área da nossa célula mais precisa de excelência agora? (recepção, louvor, palavra, lanche, oração, organização)",
        pontos: 0,
        preparada:
          "Use as respostas para montar o plano de ação: escolham uma ou duas áreas para melhorar já no próximo encontro.",
      },
      {
        tipo: "texto",
        titulo: "As funções da célula",
        texto:
          "Toda célula funciona melhor quando cada um serve com o que tem: anfitrião, recepção, louvor, palavra, intercessão, lanche, comunicação e cuidado com os novos. Nenhuma função é pequena.",
        img: "g:maos",
      },
      {
        tipo: "livre",
        texto: "Em qual função você gostaria de servir na célula?",
        pontos: 0,
        preparada:
          "Anote os nomes para montar as escalas. Quem ainda não sabe pode servir junto com alguém durante um mês.",
      },
    ],
  },
  {
    id: "comunhao",
    meta: {
      titulo: "Uma Célula que vive comunhão",
      descricao:
        "Comunhão é mais que estar no mesmo lugar: é dividir a vida, a mesa e a oração. Como fazer a nossa célula ser uma família de verdade?",
      img: "g:comunhao",
      palestrante: "",
      horario: "",
      vagas: 0,
      abertas: true,
      versiculos: ["At 2:42-47", "Hb 10:24-25", "1Jo 1:7", "Rm 12:10"],
    },
    passos: [
      {
        tipo: "texto",
        titulo: "Comunhão é dividir a vida",
        texto:
          "A igreja de Atos não só se reunia: eles comiam juntos, oravam juntos e cuidavam uns dos outros. Comunhão é quando a célula vira família: a gente sabe o nome, a história e o pedido de oração de cada um.",
      },
      {
        tipo: "alternativas",
        texto: "Em Atos 2:42, os primeiros cristãos perseveravam em quatro coisas. Qual destas está na lista?",
        opcoes: ["No partir do pão", "Nas viagens", "Nos esportes", "Nas festas"],
        certa: 0,
        pontos: 10,
        preparada: "Eles perseveravam no ensino dos apóstolos, na comunhão, no partir do pão e nas orações.",
      },
      {
        tipo: "alternativas",
        texto: "Hebreus 10:25 nos orienta a não deixar de…",
        opcoes: ["Nos reunir", "Trabalhar", "Estudar", "Viajar"],
        certa: 0,
        pontos: 10,
        preparada: "Estar junto fortalece a fé: um anima o outro, principalmente nos dias difíceis.",
      },
      {
        tipo: "reflexao",
        texto: "Quem da célula você ainda conhece pouco? O que você poderia fazer para mudar isso?",
        preparada:
          "Desafio: cada um marca um lanche, uma caminhada ou uma ligação com alguém da célula nesta semana.",
      },
      {
        tipo: "livre",
        texto: "Dê uma ideia de encontro fora da célula para fortalecer a comunhão.",
        pontos: 0,
        preparada: "Ideias: piquenique, noite de jogos, culto em casa com lanche, servir juntos num projeto social.",
      },
      {
        tipo: "reflexao",
        texto: "O que faz uma pessoa nova se sentir parte da nossa célula?",
        preparada:
          "Ser chamada pelo nome, ter alguém sentado do lado, receber mensagem durante a semana e ser convidada de novo.",
      },
      {
        tipo: "texto",
        titulo: "Desafio: duplas de oração",
        texto:
          "Formem duplas (o líder pode sortear). Durante a semana, ore todos os dias pela sua dupla e mande pelo menos uma mensagem de cuidado.",
        img: "g:coracao",
      },
    ],
  },
  {
    id: "identidade",
    meta: {
      titulo: "Quem nós somos?",
      descricao:
        "Antes de fazer, precisamos saber quem somos e por que existimos. Vamos alinhar identidade, missão e alvos da célula.",
      img: "g:identidade",
      palestrante: "",
      horario: "",
      vagas: 0,
      abertas: true,
      versiculos: ["1Pe 2:9", "Mt 5:13-16", "2Co 5:17", "Mt 28:19-20"],
    },
    passos: [
      {
        tipo: "texto",
        titulo: "Identidade antes de atividade",
        texto:
          "Antes de qualquer tarefa, somos filhos amados de Deus. A célula é uma família com missão: amar a Deus, cuidar uns dos outros e alcançar quem ainda não conhece Jesus.",
      },
      {
        tipo: "alternativas",
        texto: "Segundo 1 Pedro 2:9, nós somos…",
        opcoes: ["Geração eleita, sacerdócio real, nação santa", "Pessoas perfeitas", "Um clube de amigos", "Uma reunião semanal"],
        certa: 0,
        pontos: 10,
        preparada: "Nossa identidade vem de Deus: fomos escolhidos para anunciar as virtudes daquele que nos chamou.",
      },
      {
        tipo: "alternativas",
        texto: "Em Mateus 5, Jesus diz que somos o sal da terra e…",
        opcoes: ["A luz do mundo", "A água da vida", "O pão do céu", "A porta das ovelhas"],
        certa: 0,
        pontos: 10,
        preparada: "Sal dá sabor e preserva; luz mostra o caminho. A célula existe para fazer diferença onde está.",
      },
      {
        tipo: "livre",
        texto: "Em uma frase: por que a nossa célula existe?",
        pontos: 0,
        preparada:
          "Juntem as frases e escolham juntos a frase de missão da célula. Ela pode ir para o grupo e ser lembrada em todo encontro.",
      },
      {
        tipo: "livre",
        texto: "Se a nossa célula fosse conhecida por uma palavra, qual seria?",
        pontos: 0,
        preparada: "Repare nas palavras que se repetem: elas mostram a identidade que a célula já tem (ou quer ter).",
      },
      {
        tipo: "reflexao",
        texto: "Onde a nossa célula quer chegar até o fim do ano?",
        preparada:
          "Definam alvos claros: quantas pessoas alcançar, quem vai ser treinado para liderar e quando multiplicar.",
      },
      {
        tipo: "texto",
        titulo: "Nossa missão",
        texto:
          "Uma célula saudável cuida, cresce e multiplica: alcança pessoas, cuida de quem chegou, forma discípulos e levanta novos líderes. Isso é quem nós somos.",
        img: "g:visao",
      },
    ],
  },
];

export interface TemaComGab {
  tema: Tema;
  gab: GabTema;
}

/** Os quatro temas básicos, com ids fixos (os passos ficam "espirito-1", "espirito-2"…). */
export function temasBasicos(): TemaComGab[] {
  return BASICOS.map((b) => {
    const gab: GabTema = { certa: {}, preparada: {} };
    const passos: Passo[] = b.passos.map((p, i) => {
      const id = `${b.id}-${i + 1}`;
      if (typeof p.certa === "number") gab.certa[id] = p.certa;
      if (p.preparada) gab.preparada[id] = p.preparada;
      return {
        id,
        tipo: p.tipo,
        titulo: p.titulo ?? "",
        texto: p.texto,
        img: p.img ?? "",
        opcoes: p.opcoes ?? [],
        pontos: p.pontos ?? 0,
      };
    });
    return { tema: { id: b.id, ...structuredClone(b.meta), passos }, gab };
  });
}

/** Valores do documento tema/<id> para um tema inteiro. */
export function valoresDoTema(t: Tema): Record<string, unknown> {
  const v: Record<string, unknown> = {
    meta: {
      titulo: t.titulo,
      descricao: t.descricao,
      img: t.img,
      palestrante: t.palestrante,
      horario: t.horario,
      vagas: t.vagas,
      abertas: t.abertas,
      versiculos: t.versiculos,
    } satisfies MetaTema,
    passos: t.passos.map((p) => p.id),
    apagado: null,
  };
  for (const p of t.passos) v[`p:${p.id}`] = { tipo: p.tipo, titulo: p.titulo, texto: p.texto, img: p.img, opcoes: p.opcoes, pontos: p.pontos };
  return v;
}

/** Valores do documento gab/<id> (respostas que só os líderes veem). */
export function valoresDoGab(g: GabTema): Record<string, unknown> {
  const v: Record<string, unknown> = {};
  for (const [k, c] of Object.entries(g.certa)) v[`c:${k}`] = c;
  for (const [k, r] of Object.entries(g.preparada)) v[`r:${k}`] = r;
  return v;
}

export function programacaoInicial(ordem: string[]): Record<string, unknown> {
  return { ordem, regras: { maxTemas: 0 }, placar: { visivel: false }, titulo: "" };
}
