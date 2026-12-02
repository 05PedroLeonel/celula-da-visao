// Imagens: ilustrações da galeria ("g:nome") ou fotos enviadas pelos líderes ("u:id").
// Fotos são reduzidas no próprio celular antes de sair (as mensagens têm limite de tamanho).
import { Check, ImageOff, ImagePlus, LoaderCircle } from "lucide-react";
import { useRef, useState } from "react";
import * as Acoes from "../lib/acoes";
import { useAvisar } from "./comum";
import { useImagemEnviada, useMotor } from "./contexto";
import { ILUSTRACOES, Ilustracao } from "./ilustracoes";

/** Reduz uma foto até caber no limite (data URL JPEG). */
export async function comprimirImagem(
  arquivo: File,
  { lado, quadrado = false, maxChars }: { lado: number; quadrado?: boolean; maxChars: number },
): Promise<string> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => erro(new Error("Não consegui abrir essa imagem"));
      i.src = url;
    });
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (!sw || !sh) throw new Error("Imagem vazia");
    if (quadrado) {
      const m = Math.min(sw, sh);
      sx = (sw - m) / 2;
      sy = (sh - m) / 2;
      sw = sh = m;
    }
    let escala = Math.min(1, lado / Math.max(sw, sh));
    let qualidade = 0.82;
    for (let tentativa = 0; tentativa < 12; tentativa++) {
      const w = Math.max(16, Math.round(sw * escala));
      const h = Math.max(16, Math.round(sh * escala));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) throw new Error("Sem canvas");
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
      const dados = c.toDataURL("image/jpeg", qualidade);
      if (dados.length <= maxChars) return dados;
      if (qualidade > 0.5) qualidade -= 0.1;
      else escala *= 0.8;
    }
    throw new Error("A imagem ficou grande demais");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Mostra a imagem de uma referência ("g:…" ou "u:…"). Sem referência: ilustração padrão (ou nada). */
export function ImagemRef({
  valor,
  className = "",
  padrao = "visao",
  alt = "",
}: {
  valor: string;
  className?: string;
  /** ilustração quando não há imagem ("" = não mostra nada) */
  padrao?: string;
  alt?: string;
}) {
  const enviada = useImagemEnviada(valor.startsWith("u:") ? valor.slice(2) : null);
  if (valor.startsWith("g:")) return <Ilustracao nome={valor.slice(2)} className={className} />;
  if (valor.startsWith("u:"))
    return enviada ? (
      <img src={enviada} alt={alt} className={`imagem-enviada ${className}`} />
    ) : (
      <div className={`imagem-carregando ${className}`} aria-label="Carregando imagem">
        <LoaderCircle className="girar" size={22} />
      </div>
    );
  return padrao ? <Ilustracao nome={padrao} className={className} /> : null;
}

/** Escolher a imagem de um tema ou passo: galeria de ilustrações ou foto do celular. */
export function EscolherImagem({
  valor,
  aoEscolher,
  semImagem,
}: {
  valor: string;
  aoEscolher: (v: string) => void;
  /** mostra a opção "Sem imagem" */
  semImagem?: boolean;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  const arquivo = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);

  return (
    <div className="escolher-imagem">
      <div className="galeria" role="radiogroup" aria-label="Imagens">
        {semImagem && (
          <button
            type="button"
            role="radio"
            aria-checked={!valor}
            className={`galeria-item sem ${!valor ? "ativa" : ""}`}
            onClick={() => aoEscolher("")}
          >
            <ImageOff size={22} />
            <span>Sem imagem</span>
          </button>
        )}
        {valor.startsWith("u:") && (
          <button type="button" role="radio" aria-checked className="galeria-item ativa" onClick={() => aoEscolher(valor)}>
            <ImagemRef valor={valor} />
            <span className="galeria-marca">
              <Check size={14} />
            </span>
          </button>
        )}
        {ILUSTRACOES.map((i) => {
          const v = `g:${i.nome}`;
          return (
            <button
              type="button"
              key={i.nome}
              role="radio"
              aria-checked={valor === v}
              aria-label={i.rotulo}
              title={i.rotulo}
              className={`galeria-item ${valor === v ? "ativa" : ""}`}
              onClick={() => aoEscolher(v)}
            >
              <Ilustracao nome={i.nome} />
              {valor === v && (
                <span className="galeria-marca">
                  <Check size={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <button type="button" className="botao contorno pequeno" disabled={enviando} onClick={() => arquivo.current?.click()}>
        {enviando ? <LoaderCircle className="girar" size={16} /> : <ImagePlus size={16} />} Usar foto do celular
      </button>
      <input
        ref={arquivo}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setEnviando(true);
          void comprimirImagem(f, { lado: 960, maxChars: 56_000 })
            .then((d) => {
              aoEscolher(Acoes.salvarImagem(m, d));
              avisar({ texto: "Foto pronta. Lembre de salvar o tema.", tipo: "ok" });
            })
            .catch(() => avisar({ texto: "Não consegui usar essa foto. Tente outra.", tipo: "erro" }))
            .finally(() => setEnviando(false));
        }}
      />
    </div>
  );
}
