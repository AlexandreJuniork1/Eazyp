import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useRef, type PointerEvent } from "react";
import { ESTADOS } from "./estados";
import { useEstadoMascote } from "./useEstadoMascote";

/** Movimento mínimo para virar arraste; abaixo disso fica livre para o clique (Fase 3). */
const LIMIAR_ARRASTE_PX = 4;

/** Raposa flutuante, que pode ser arrastada pela área de trabalho. */
export function Mascote() {
  const { estado, acordar } = useEstadoMascote();
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const { imagem, descricao } = ESTADOS[estado];

  function mover(evento: PointerEvent) {
    const origem = inicio.current;
    if (!origem || evento.buttons !== 1) return;
    if (Math.hypot(evento.clientX - origem.x, evento.clientY - origem.y) < LIMIAR_ARRASTE_PX) return;
    inicio.current = null;
    if (isTauri()) getCurrentWindow().startDragging().catch(console.error);
  }

  return (
    <div
      className="h-screen w-screen cursor-grab select-none"
      onPointerEnter={acordar}
      onPointerDown={(e) => {
        acordar();
        inicio.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={mover}
      onPointerUp={() => (inicio.current = null)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <img
        key={estado}
        src={imagem}
        alt={`Raposa do Eazyp: ${descricao}`}
        draggable={false}
        className="surgir h-full w-full object-contain"
      />
    </div>
  );
}
