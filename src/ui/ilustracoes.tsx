// Ilustrações próprias para as capas dos temas e dos passos (estilo da Central: cinza-escuro, verde, cinza e branco).
// São desenhos simples em SVG, feitos aqui: não dependem de internet nem de imagens de terceiros.
import { useId, type ReactNode } from "react";

const V = "#3DB876";
const V2 = "#94DBB5";
const B = "#FFFFFF";
const B2 = "#DADADA";
const C = "#9E9E9E";
const E = "#212225";

export const ILUSTRACOES: Array<{ nome: string; rotulo: string }> = [
  { nome: "espirito", rotulo: "Espírito Santo" },
  { nome: "chama", rotulo: "Chama" },
  { nome: "excelente", rotulo: "Excelência" },
  { nome: "comunhao", rotulo: "Comunhão" },
  { nome: "identidade", rotulo: "Identidade" },
  { nome: "visao", rotulo: "Visão" },
  { nome: "oracao", rotulo: "Oração" },
  { nome: "maos", rotulo: "Serviço" },
  { nome: "coracao", rotulo: "Cuidado" },
  { nome: "biblia", rotulo: "Palavra" },
  { nome: "semente", rotulo: "Crescimento" },
  { nome: "bussola", rotulo: "Direção" },
  { nome: "megafone", rotulo: "Alcance" },
  { nome: "casa", rotulo: "Família" },
  { nome: "alvo", rotulo: "Alvos" },
  { nome: "musica", rotulo: "Louvor" },
];

export const rotuloIlustracao = (nome: string): string => ILUSTRACOES.find((i) => i.nome === nome)?.rotulo ?? "Ilustração";

const coracao = (cx: number, cy: number, s: number) =>
  `M${cx} ${cy + s * 0.9}C${cx - s * 1.25} ${cy + s * 0.05} ${cx - s * 0.85} ${cy - s * 0.95} ${cx} ${cy - s * 0.32}C${cx + s * 0.85} ${cy - s * 0.95} ${cx + s * 1.25} ${cy + s * 0.05} ${cx} ${cy + s * 0.9}Z`;

function estrela(cx: number, cy: number, R: number, r: number, pontas = 5): string {
  const pts: string[] = [];
  for (let i = 0; i < pontas * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / pontas;
    const raio = i % 2 === 0 ? R : r;
    pts.push(`${(cx + raio * Math.cos(a)).toFixed(1)},${(cy + raio * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function Brilho({ x, y, s = 8, cor = B }: { x: number; y: number; s?: number; cor?: string }) {
  return <polygon points={estrela(x, y, s, s * 0.28, 4)} fill={cor} />;
}

function Raios({ x, y, cor = V2, n = 7, de = 18, ate = 34, abertura = 150 }: { x: number; y: number; cor?: string; n?: number; de?: number; ate?: number; abertura?: number }) {
  const linhas: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((-90 - abertura / 2 + (abertura * i) / (n - 1)) * Math.PI) / 180;
    linhas.push(
      <line
        key={i}
        x1={x + de * Math.cos(a)}
        y1={y + de * Math.sin(a)}
        x2={x + ate * Math.cos(a)}
        y2={y + ate * Math.sin(a)}
        stroke={cor}
        strokeWidth={4}
        strokeLinecap="round"
      />,
    );
  }
  return <>{linhas}</>;
}

const DESENHOS: Record<string, () => ReactNode> = {
  espirito: () => (
    <g>
      <Raios x={240} y={52} n={5} de={26} ate={38} abertura={120} />
      <path d="M240 18c9 13 15 22 12 33-2 9-11 13-19 9-7-4-8-11-5-18 2 5 6 7 8 5-3-8 0-18 4-29z" fill={V} />
      <polygon points="116,114 160,98 146,132" fill={C} />
      <polygon points="150,106 212,30 226,94" fill={B} />
      <polygon points="168,104 206,54 214,96" fill={B2} />
      <polygon points="150,106 226,94 196,126" fill={B2} />
      <polygon points="196,126 226,94 256,100" fill={B} />
      <polygon points="226,94 246,72 264,86 256,100" fill={B} />
      <polygon points="263,85 278,90 261,95" fill={V} />
      <circle cx="252" cy="84" r="2.4" fill={E} />
    </g>
  ),
  chama: () => (
    <g>
      <path d="M190 16c22 30 38 52 34 82-3 26-22 44-44 44s-40-16-40-40c0-22 14-34 22-50 3 14 9 22 16 24-6-22 0-40 12-60z" fill={V} />
      <path d="M188 70c10 14 16 24 14 38-2 12-10 20-22 20s-20-8-20-19c0-10 7-16 11-24 2 6 5 9 8 10-2-9 2-17 9-25z" fill={V2} />
      <path d="M186 102c5 7 8 12 7 19-1 6-5 10-11 10s-10-4-10-9c0-5 3-8 5-12 1 3 3 5 4 5 0-5 2-9 5-13z" fill={B} />
      <Brilho x={250} y={44} />
      <Brilho x={128} y={58} s={6} cor={V2} />
    </g>
  ),
  excelente: () => {
    const folhas: ReactNode[] = [];
    for (let i = 0; i < 6; i++) {
      for (const lado of [-1, 1]) {
        const graus = lado < 0 ? 112 + i * 19 : 68 - i * 19;
        const a = (graus * Math.PI) / 180;
        const x = 190 + 72 * Math.cos(a);
        const y = 92 + 72 * Math.sin(a);
        folhas.push(
          <ellipse key={`${lado}${i}`} cx={x} cy={y} rx={11} ry={5} transform={`rotate(${graus + 90 + lado * 25} ${x} ${y})`} fill={i % 2 ? V2 : V} />,
        );
      }
    }
    return (
      <g>
        {folhas}
        <circle cx="190" cy="88" r="46" fill="#292A2D" stroke={V} strokeWidth="3" />
        <polygon points={estrela(190, 88, 38, 16)} fill={B} />
        <Brilho x={118} y={36} />
        <Brilho x={266} y={34} s={10} cor={V2} />
        <Brilho x={272} y={140} s={6} />
      </g>
    );
  },
  comunhao: () => {
    const cores = [V, B, C, V2, B, V, C];
    const pessoas: ReactNode[] = [];
    const pratos: ReactNode[] = [];
    for (let i = 0; i < 7; i++) {
      const a = (-90 + (i * 360) / 7) * (Math.PI / 180);
      pessoas.push(<circle key={`p${i}`} cx={190 + 66 * Math.cos(a)} cy={92 + 62 * Math.sin(a)} r={12} fill={cores[i]} />);
      pratos.push(<circle key={`q${i}`} cx={190 + 32 * Math.cos(a)} cy={92 + 30 * Math.sin(a)} r={7} fill={B} stroke={C} strokeWidth="2" />);
    }
    return (
      <g>
        {pessoas}
        <ellipse cx="190" cy="92" rx="48" ry="45" fill="#2f3033" stroke={V} strokeWidth="3" />
        {pratos}
        <ellipse cx="184" cy="92" rx="13" ry="8" fill={B2} />
        <path d="M176 89h16M178 95h12" stroke={C} strokeWidth="1.5" />
        <path d="M198 84h12l-3 14h-6z" fill={V} />
      </g>
    );
  },
  identidade: () => (
    <g>
      <circle cx="132" cy="80" r="17" fill={C} />
      <path d="M100 150c0-26 14-42 32-42s32 16 32 42z" fill={C} />
      <circle cx="248" cy="80" r="17" fill={B} />
      <path d="M216 150c0-26 14-42 32-42s32 16 32 42z" fill={B} />
      <circle cx="190" cy="64" r="24" fill={V} />
      <path d="M144 160c0-34 20-56 46-56s46 22 46 56z" fill={V} />
      <path d={coracao(190, 132, 11)} fill={E} />
      <Brilho x={252} y={30} cor={V2} />
    </g>
  ),
  visao: () => (
    <g>
      <circle cx="214" cy="80" r="24" fill={V} />
      <Raios x={214} y={80} cor={V} n={7} de={32} ate={44} abertura={180} />
      <polygon points="104,150 168,64 232,150" fill={C} />
      <polygon points="168,64 156,80 172,78 182,86" fill={B} />
      <polygon points="178,150 244,84 310,150" fill={B} />
      <polygon points="244,84 232,98 248,96 256,104" fill={B2} />
      <rect x="0" y="148" width="320" height="32" fill="#28292C" />
      <path d="M190 180c-10-10 30-14 18-24s-22-6-12-12" stroke={V2} strokeWidth="4" strokeDasharray="6 6" fill="none" strokeLinecap="round" />
    </g>
  ),
  oracao: () => (
    <g>
      <Raios x={190} y={44} n={7} de={14} ate={30} abertura={160} />
      <path d="M186 42c-8 0-12 8-14 18l-14 62c-2 10 2 18 10 22l18 8z" fill={B} />
      <path d="M194 42c8 0 12 8 14 18l14 62c2 10-2 18-10 22l-18 8z" fill={B2} />
      <polygon points="156,138 186,152 186,176 148,170" fill={V} />
      <polygon points="224,138 194,152 194,176 232,170" fill={V2} />
    </g>
  ),
  maos: () => (
    <g>
      <path d={coracao(190, 74, 28)} fill={V} />
      <path d="M112 112c22 22 52 32 76 32v22c-32 0-64-12-86-38z" fill={B} />
      <path d="M268 112c-22 22-52 32-76 32v22c32 0 64-12 86-38z" fill={B2} />
      <path d="M112 112l-8-10M120 120l-10-8M268 112l8-10M260 120l10-8" stroke={C} strokeWidth="5" strokeLinecap="round" />
      <Brilho x={136} y={52} cor={V2} />
      <Brilho x={248} y={40} />
    </g>
  ),
  coracao: () => (
    <g>
      <path d={coracao(206, 96, 50)} fill="none" stroke={B} strokeWidth="4" />
      <path d={coracao(186, 90, 50)} fill={V} />
      <path d="M186 70v34M169 87h34" stroke={E} strokeWidth="8" strokeLinecap="round" />
      <Brilho x={262} y={40} cor={V2} />
    </g>
  ),
  biblia: () => (
    <g>
      <Raios x={190} y={70} n={7} de={22} ate={40} abertura={150} />
      <polygon points="108,78 190,92 272,78 272,142 190,156 108,142" fill={V} />
      <polygon points="116,72 188,84 188,148 116,134" fill={B} />
      <polygon points="192,84 264,72 264,134 192,148" fill={B2} />
      <path d="M128 92l48 8M128 104l48 8M128 116l48 8M204 100l48-8M204 112l48-8M204 124l48-8" stroke={C} strokeWidth="2.5" />
    </g>
  ),
  semente: () => (
    <g>
      <ellipse cx="190" cy="152" rx="92" ry="16" fill="#303134" />
      <path d="M140 152c10-14 30-20 50-20s40 6 50 20z" fill="#3a3b3e" />
      <path d="M190 140c0-26-4-44 2-64" stroke={V} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M190 106c-20-4-40-20-42-38 20 0 38 14 42 38z" fill={V} />
      <path d="M192 84c18-6 38-24 42-42-22 0-38 16-42 42z" fill={V2} />
      <Brilho x={256} y={60} />
      <Brilho x={124} y={44} s={6} cor={V2} />
    </g>
  ),
  bussola: () => (
    <g>
      <circle cx="190" cy="94" r="58" fill="#28292C" stroke={B} strokeWidth="4" />
      <circle cx="190" cy="94" r="46" fill="none" stroke={C} strokeWidth="1.5" strokeDasharray="3 6" />
      <path d="M190 40v10M190 138v10M136 94h10M234 94h10" stroke={B} strokeWidth="4" strokeLinecap="round" />
      <polygon points="190,52 202,94 178,94" fill={V} />
      <polygon points="178,94 202,94 190,136" fill={B} />
      <circle cx="190" cy="94" r="6" fill={E} stroke={B} strokeWidth="2" />
      <text x="190" y="30" textAnchor="middle" fontSize="16" fontWeight="800" fill={V} fontFamily="Outfit Variable, sans-serif">
        N
      </text>
    </g>
  ),
  megafone: () => (
    <g>
      <rect x="128" y="78" width="24" height="28" rx="6" fill={V} />
      <polygon points="150,80 228,46 228,138 150,104" fill={B} />
      <ellipse cx="228" cy="92" rx="10" ry="46" fill={B2} />
      <path d="M160 104l8 30h14l-6-27z" fill={C} />
      <path d="M252 66q16 26 0 52M266 54q24 38 0 76M280 42q32 50 0 100" stroke={V} strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  ),
  casa: () => (
    <g>
      <rect x="222" y="44" width="13" height="30" fill={C} />
      <polygon points="116,94 190,34 264,94" fill={V} />
      <rect x="134" y="88" width="112" height="64" fill={B} />
      <path d="M178 152v-28a12 12 0 0 1 24 0v28z" fill="#2e2f32" />
      <rect x="148" y="102" width="20" height="18" rx="2" fill={V2} />
      <rect x="212" y="102" width="20" height="18" rx="2" fill="#2e2f32" />
      <path d={coracao(222, 111, 6)} fill={V} />
    </g>
  ),
  alvo: () => (
    <g>
      <circle cx="186" cy="96" r="56" fill={B} />
      <circle cx="186" cy="96" r="44" fill={E} />
      <circle cx="186" cy="96" r="32" fill={V} />
      <circle cx="186" cy="96" r="20" fill={B} />
      <circle cx="186" cy="96" r="9" fill={E} />
      <path d="M286 30l-96 62" stroke={V2} strokeWidth="5" strokeLinecap="round" />
      <polygon points="286,30 300,22 296,38" fill={B} />
      <polygon points="278,36 290,26 292,42" fill={B2} />
    </g>
  ),
  musica: () => (
    <g>
      <path d="M108 62h184M108 74h184M108 86h184M108 98h184M108 110h184" stroke="#3b3c3f" strokeWidth="2" />
      <polygon points="181,52 248,40 248,52 181,64" fill={V} />
      <rect x="179" y="52" width="5" height="70" fill={V} />
      <rect x="243" y="40" width="5" height="70" fill={B} />
      <ellipse cx="168" cy="122" rx="14" ry="9.5" transform="rotate(-20 168 122)" fill={V} />
      <ellipse cx="232" cy="110" rx="14" ry="9.5" transform="rotate(-20 232 110)" fill={B} />
      <Brilho x={130} y={40} cor={V2} />
      <Brilho x={276} y={136} s={6} />
    </g>
  ),
};

/** Ilustração da galeria (fundo cinza-escuro com faixas verdes e o desenho do tema). */
export function Ilustracao({ nome, className = "" }: { nome: string; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const desenho = DESENHOS[nome] ?? DESENHOS.visao;
  return (
    <svg viewBox="0 0 320 180" className={`ilustracao ${className}`} role="img" aria-label={rotuloIlustracao(nome)}>
      <defs>
        <pattern id={`p${id}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1" fill="#313235" />
        </pattern>
        <radialGradient id={`g${id}`} cx="60%" cy="48%" r="58%">
          <stop offset="0" stopColor={V} stopOpacity=".2" />
          <stop offset="1" stopColor={V} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill={E} />
      <rect width="320" height="180" fill={`url(#p${id})`} />
      <polygon points="-30,180 30,0 62,0 2,180" fill={V} />
      <polygon points="40,180 100,0 110,0 50,180" fill={V} opacity=".5" />
      <rect width="320" height="180" fill={`url(#g${id})`} />
      {desenho()}
    </svg>
  );
}
