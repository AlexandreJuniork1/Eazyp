import { useState } from "react";
import { CONQUISTAS, type Tipo } from "./conquistas";
import { usar, useEvolucao } from "./evolucao";

const GRUPOS: { tipo: Tipo; titulo: string; nenhum: string }[] = [
  { tipo: "acessorio", titulo: "Acessório", nenhum: "Nenhum" },
  { tipo: "flecha", titulo: "Flecha", nenhum: "Nenhuma (comum)" },
  { tipo: "reacao", titulo: "Ao copiar um prompt", nenhum: "Pulo (comum)" },
];

/** O que a raposa já ganhou, o que usa e quanto falta para o resto. */
export function GuardaRoupa() {
  const [evolucao, setEvolucao] = useEvolucao();
  // Fechado: aberto, empurraria a chave para fora da altura máxima do painel.
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={aberto}
        onClick={() => setAberto((antes) => !antes)}
        className="text-xs underline"
      >
        Guarda-roupa
      </button>
      {aberto && (
        <section aria-label="Guarda-roupa" className="w-full space-y-2 border-b border-white/20 pb-3">
          <p className="text-xs text-white/80">
            A raposa ganha itens conforme você usa. Prompts gerados: {evolucao.prompts}.
          </p>
          {GRUPOS.map(({ tipo, titulo, nenhum }) => (
            <fieldset key={tipo}>
              <legend className="mb-1">{titulo}</legend>
              <div className="flex flex-wrap gap-1.5">
                {[{ id: null, nome: nenhum, prompts: 0 }, ...CONQUISTAS.filter((c) => c.tipo === tipo)].map(
                  ({ id, nome, prompts }) => {
                    const faltam = prompts - evolucao.prompts;
                    return (
                      // `relative` prende o rádio invisível aqui: solto, o foco rolaria a tela.
                      <label key={nome} className={`relative ${faltam > 0 ? "cursor-not-allowed" : "cursor-pointer"}`}>
                        <input
                          type="radio"
                          name={tipo}
                          className="peer sr-only"
                          disabled={faltam > 0}
                          checked={evolucao[tipo] === id}
                          onChange={() => setEvolucao(usar(tipo, id))}
                        />
                        <span className="vidro block rounded-full px-2.5 py-1 text-xs peer-checked:!border-white peer-checked:!bg-neutral-900/80 peer-checked:font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-white peer-disabled:border-dashed peer-disabled:text-white/70">
                          {nome}
                          {faltam > 0 && ` (${faltam === 1 ? "falta 1 prompt" : `faltam ${faltam} prompts`})`}
                        </span>
                      </label>
                    );
                  },
                )}
              </div>
            </fieldset>
          ))}
        </section>
      )}
    </>
  );
}
