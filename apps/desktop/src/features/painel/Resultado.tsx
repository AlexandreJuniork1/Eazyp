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
      <h2 className="font-semibold">Seu pedido melhorado</h2>
      {/* Altura limitada para o botão de copiar ficar sempre à vista. */}
      <p
        tabIndex={0}
        className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-blue-500/50 bg-neutral-900 p-3"
      >
        {texto}
      </p>
      <button
        type="button"
        onClick={copiar}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-500 py-2.5 font-semibold text-neutral-950 hover:bg-blue-400"
      >
        {aviso === "copiado" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
        {aviso === "copiado" ? "Copiado" : "Copiar"}
      </button>
      {aviso === "falhou" && (
        <p role="alert" className="text-red-400">
          Não foi possível copiar. Selecione o texto e use Ctrl+C.
        </p>
      )}
    </section>
  );
}
