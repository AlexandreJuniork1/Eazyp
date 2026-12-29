import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState, type PointerEvent } from "react";

type Ponto = { x: number; y: number };
/** Pedaço marcado, em frações da janela: o Rust converte para pixels da tela. */
export type Area = Ponto & { largura: number; altura: number };

const concluir = (area: Area | null) =>
  void invoke<void>("concluir_recorte", { area })?.catch(console.error);
const lugar = (evento: PointerEvent): Ponto => ({ x: evento.clientX, y: evento.clientY });

/** Escurece a tela e deixa marcar um retângulo. Esc ou o botão direito desistem. */
export function Recorte() {
  const [inicio, setInicio] = useState<Ponto | null>(null);
  const [fim, setFim] = useState<Ponto | null>(null);

  useEffect(() => {
    function desistir(evento: KeyboardEvent) {
      if (evento.key === "Escape") concluir(null);
    }
    window.addEventListener("keydown", desistir);
    return () => window.removeEventListener("keydown", desistir);
  }, []);

  function marcado(ate: Ponto) {
    const de = inicio ?? ate;
    return {
      x: Math.min(de.x, ate.x),
      y: Math.min(de.y, ate.y),
      largura: Math.abs(ate.x - de.x),
      altura: Math.abs(ate.y - de.y),
    };
  }

  function soltar(evento: PointerEvent) {
    if (evento.button !== 0 || !inicio) return;
    const area = marcado(lugar(evento));
    concluir({
      x: area.x / window.innerWidth,
      y: area.y / window.innerHeight,
      largura: area.largura / window.innerWidth,
      altura: area.altura / window.innerHeight,
    });
  }

  const caixa = inicio && fim && marcado(fim);
  return (
    <main
      aria-label="Marcar um pedaço da tela"
      className={`fixed inset-0 cursor-crosshair touch-none select-none overflow-hidden ${caixa ? "" : "bg-black/45"}`}
      onPointerDown={(evento) => {
        if (evento.button !== 0) return;
        // Segue o mouse mesmo se ele sair para outro monitor.
        evento.currentTarget.setPointerCapture(evento.pointerId);
        setInicio(lugar(evento));
        setFim(lugar(evento));
      }}
      onPointerMove={(evento) => inicio && setFim(lugar(evento))}
      onPointerUp={soltar}
      onPointerCancel={() => concluir(null)}
      onContextMenu={(evento) => {
        evento.preventDefault();
        concluir(null);
      }}
    >
      {caixa ? (
        // A sombra enorme escurece tudo em volta e deixa o pedaço marcado limpo.
        <div
          data-testid="marcado"
          className="absolute outline-2 outline-white"
          style={{
            left: caixa.x,
            top: caixa.y,
            width: caixa.largura,
            height: caixa.altura,
            boxShadow: "0 0 0 100vmax rgb(0 0 0 / 0.45)",
          }}
        />
      ) : (
        <p role="status" className="vidro mx-auto mt-10 w-fit rounded-full px-4 py-2 text-sm text-white">
          Arraste para marcar um pedaço da tela. Esc cancela.
        </p>
      )}
    </main>
  );
}
