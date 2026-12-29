import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { abrirIa, reagirMascote } from "./ia";

const DESTINOS = [
  ["chatgpt", "ChatGPT"],
  ["gemini", "Gemini"],
  ["claude", "Claude"],
] as const;

/** Mostra o resultado e permite copiá-lo. `prompt` falso: é o texto da pessoa, não vai para uma IA. */
export function Resultado({ texto, prompt }: { texto: string; prompt: boolean }) {
  const [aviso, setAviso] = useState<"copiado" | "falhou" | null>(null);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("copiado");
      reagirMascote("copiado");
    } catch {
      setAviso("falhou");
    }
  }

  return (
    <section aria-label={prompt ? "Prompt melhorado" : "Texto pronto"} data-tauri-drag-region className="space-y-2">
      {/* Sempre montado: o leitor de tela só anuncia mudanças numa região que já existia. */}
      <p aria-live="polite" className="sr-only">
        {aviso === "copiado" ? `Copiado. ${prompt ? "Agora abra a sua IA e aperte Ctrl+V." : ""}` : ""}
      </p>
      <h2 data-tauri-drag-region className="font-semibold">{prompt ? "Seu prompt" : "Seu texto"}</h2>
      {/* Altura limitada para o botão de copiar ficar sempre à vista. */}
      <p
        tabIndex={0}
        className="campo-vidro max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-lg p-3"
      >
        {texto}
      </p>
      <button
        type="button"
        onClick={copiar}
        className="botao-vidro flex w-full items-center justify-center gap-2 rounded-lg py-2.5 font-semibold"
      >
        {aviso === "copiado" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
        {aviso === "copiado" ? "Copiado" : "Copiar"}
      </button>
      {/* Quem nunca usou não sabe onde colar: o próximo passo aparece depois de copiar. */}
      {prompt && aviso === "copiado" && (
        <div className="space-y-1.5 text-center text-xs">
          <p>Agora abra a sua IA e aperte Ctrl+V.</p>
          <div className="flex justify-center gap-1.5">
            {DESTINOS.map(([id, nome]) => (
              <button
                key={id}
                type="button"
                onClick={() => abrirIa(id)?.catch(console.error)}
                className="botao-vidro rounded-full px-3 py-1"
              >
                {nome}
              </button>
            ))}
          </div>
        </div>
      )}
      {aviso === "falhou" && (
        <p role="alert" className="font-semibold">
          Não foi possível copiar. Selecione o texto e use Ctrl+C.
        </p>
      )}
    </section>
  );
}
