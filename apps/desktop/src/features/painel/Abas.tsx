import type { KeyboardEvent, ReactNode } from "react";

export type Aba = "roupinhas" | "sobre" | "ia";
const ABAS: [Aba, string][] = [
  ["roupinhas", "Roupinhas"],
  ["sobre", "Sobre você"],
  ["ia", "IA"],
];

type Props = { aba: Aba; aoMudar: (aba: Aba) => void; children: Record<Aba, ReactNode> };

/** As partes da engrenagem. As fechadas só se escondem: o que foi digitado nelas fica. */
export function Abas({ aba, aoMudar, children }: Props) {
  function andar(evento: KeyboardEvent) {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
    if (!passo) return;
    evento.preventDefault();
    const [nova] = ABAS[(ABAS.findIndex(([id]) => id === aba) + passo + ABAS.length) % ABAS.length];
    aoMudar(nova);
    document.getElementById(`aba-${nova}`)?.focus();
  }

  return (
    <>
      <div role="tablist" aria-label="Configurações" onKeyDown={andar} className="mb-3 flex gap-1.5">
        {ABAS.map(([id, nome]) => (
          <button
            key={id}
            id={`aba-${id}`}
            type="button"
            role="tab"
            aria-selected={id === aba}
            aria-controls={`parte-${id}`}
            tabIndex={id === aba ? 0 : -1}
            onClick={() => aoMudar(id)}
            className={`flex-1 rounded-lg border px-1 py-1.5 ${id === aba ? "border-white bg-white font-semibold text-neutral-900" : "border-white/40 hover:bg-white/20"}`}
          >
            {nome}
          </button>
        ))}
      </div>
      {ABAS.map(([id]) => (
        <div key={id} id={`parte-${id}`} role="tabpanel" aria-labelledby={`aba-${id}`} hidden={id !== aba}>
          {children[id]}
        </div>
      ))}
    </>
  );
}
