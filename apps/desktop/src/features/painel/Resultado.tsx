import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Mostra o prompt melhorado e permite copiá-lo. */
export function Resultado({ texto }: { texto: string }) {
  const [aviso, setAviso] = useState<"copiado" | "falhou" | null>(null);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("copiado");
    } catch {
      setAviso("falhou");
    }
  }

  return (
    <section aria-label="Prompt melhorado" className="space-y-2">
      <p className="whitespace-pre-wrap rounded-md border border-neutral-700 p-3">{texto}</p>
      <button type="button" onClick={copiar} className="flex items-center gap-2 underline">
        {aviso === "copiado" ? <Check size={16} /> : <Copy size={16} />}
        {aviso === "copiado" ? "Copiado" : "Copiar"}
      </button>
      {aviso === "falhou" && <p role="alert">Não foi possível copiar. Selecione o texto e use Ctrl+C.</p>}
    </section>
  );
}
