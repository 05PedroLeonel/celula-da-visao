// Identidade visual (no jeito da Gestão da Célula): o ícone da estrela-guia, a marca com o nome e o
// sinal de conexão com os relays.
import { Wifi, WifiOff } from "lucide-react";
import { useMotor, useVersao } from "./contexto";

/** Ícone do site: a estrela-guia sobre o horizonte, no quadrado azul-marinho. */
export function IconeMarca({ tamanho = 40 }: { tamanho?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={tamanho} height={tamanho} aria-hidden className="icone-marca">
      <rect width="64" height="64" rx="16" fill="#0b1f4a" />
      <path d="M32 9 L35 26 L52 29 L35 32 L32 49 L29 32 L12 29 L29 26 Z" fill="#5fe0d3" />
      <circle cx="32" cy="29" r="3.2" fill="#fff" />
      <path d="M12 53 Q32 45 52 53" fill="none" stroke="#ffb648" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function Marca({ pequena }: { pequena?: boolean }) {
  return (
    <span className={`marca ${pequena ? "pequena" : ""}`} aria-label="Célula da Visão">
      <IconeMarca tamanho={pequena ? 30 : 40} />
      <span>Célula da Visão</span>
    </span>
  );
}

export function StatusConexao({ compacto }: { compacto?: boolean }) {
  const m = useMotor();
  useVersao();
  const { conectados, total } = m.conexao;
  const ok = conectados > 0;
  if (compacto)
    return (
      <span
        className={`status-conexao compacto ${ok ? "ok" : "off"}`}
        role="img"
        aria-label={ok ? "Ao vivo" : "Conectando"}
        title={ok ? `Ao vivo (${conectados} de ${total} relays)` : "Sem conexão: o que você fizer é enviado quando voltar"}
      />
    );
  return (
    <span className={`status-conexao ${ok ? "ok" : "off"}`} title={`${conectados} de ${total} relays conectados`}>
      {ok ? <Wifi size={14} /> : <WifiOff size={14} />}
      {ok ? "Ao vivo" : "Conectando…"}
    </span>
  );
}
