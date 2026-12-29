import { ChevronsUp, Heart, Lock, Music } from "lucide-react";
import type { ReactNode } from "react";
import { DesenhoDaFlecha } from "../flecha/Flecha";
import { DesenhoDoAcessorio } from "../mascote/Acessorio";
import { CONQUISTAS, type Conquista, type Tipo } from "./conquistas";
import { usar, useEvolucao } from "./evolucao";

const GRUPOS: { tipo: Tipo; titulo: string; comum?: string }[] = [
  { tipo: "acessorio", titulo: "Roupa" },
  { tipo: "flecha", titulo: "Flecha", comum: "Comum" },
  { tipo: "reacao", titulo: "Ao copiar um prompt", comum: "Pulo" },
];

/** Recorte de cada acessório no desenho de 145 px da raposa. */
const RECORTES = { cachecol: "2 108 129 48", oculos: "20 94 82 44", chapeu: "25 8 76 57", coroa: "35 22 52 40" };

function desenho(tipo: Tipo, id: Conquista["id"] | null): ReactNode {
  switch (id) {
    case "cachecol":
    case "oculos":
    case "chapeu":
    case "coroa":
      return (
        <svg viewBox={RECORTES[id]} className="h-full w-full">
          <DesenhoDoAcessorio nome={id} />
        </svg>
      );
    case "danca":
      return <Music size={22} />;
    case "amor":
      return <Heart size={22} />;
    default:
      if (tipo === "reacao") return <ChevronsUp size={22} />;
      return (
        <svg viewBox="-2 -6 70 32" className="h-full w-full">
          <DesenhoDaFlecha nome={id} />
        </svg>
      );
  }
}

/** O que a raposa já ganhou, o que usa e quanto falta para o resto. */
export function GuardaRoupa() {
  const [evolucao, setEvolucao] = useEvolucao();
  const proximo = CONQUISTAS.find((c) => c.prompts > evolucao.prompts);
  return (
    <section aria-label="Roupinhas" className="space-y-2.5">
      {proximo ? (
        <div>
          <p className="flex justify-between gap-2">
            <span>Próximo: {proximo.nome}</span>
            <span className="text-xs text-white/80">
              {evolucao.prompts} de {proximo.prompts} prompts
            </span>
          </p>
          <div aria-hidden className="mt-1 h-1.5 rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white"
              style={{ width: `${(evolucao.prompts / proximo.prompts) * 100}%` }}
            />
          </div>
        </div>
      ) : (
        <p>A raposa já ganhou tudo!</p>
      )}
      {GRUPOS.map(({ tipo, titulo, comum }) => (
        <div key={tipo} role="group" aria-label={titulo}>
          <p className="mb-1">{titulo}</p>
          <div className="grid grid-cols-4 gap-1.5">
            {[...(comum ? [{ id: null, nome: comum, prompts: 0 }] : []), ...CONQUISTAS.filter((c) => c.tipo === tipo)].map(
              ({ id, nome, prompts }) => {
                const faltam = prompts - evolucao.prompts;
                const emUso = evolucao[tipo] === id;
                return (
                  <button
                    key={nome}
                    type="button"
                    disabled={faltam > 0}
                    aria-pressed={emUso}
                    // Clicar no que já está em uso tira.
                    onClick={() => setEvolucao(usar(tipo, emUso ? null : id))}
                    className={`flex flex-col items-center rounded-lg border px-0.5 py-1.5 text-[11px] leading-tight ${emUso ? "border-white bg-white/20 font-semibold" : "border-white/40 enabled:hover:bg-white/15"} disabled:cursor-not-allowed disabled:border-dashed`}
                  >
                    <span aria-hidden className={`mb-1 flex h-7 w-12 items-center justify-center ${faltam > 0 ? "opacity-45" : ""}`}>
                      {desenho(tipo, id)}
                    </span>
                    {nome.replace("Flecha de ", "").replace(/^./, (letra) => letra.toUpperCase())}{" "}
                    <span className="font-normal text-white/80">
                      {faltam > 0 ? (
                        <>
                          <Lock size={10} aria-hidden className="mr-0.5 inline align-[-1px]" />
                          {faltam === 1 ? "falta 1" : `faltam ${faltam}`}
                        </>
                      ) : (
                        emUso && "em uso"
                      )}
                    </span>
                  </button>
                );
              },
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
