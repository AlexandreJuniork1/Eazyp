import { zodResolver } from "@hookform/resolvers/zod";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { esquema, LIMITE_OBJETIVO, LIMITE_PROMPT, OPCOES, type Pedido } from "./formulario";

const CAMPO =
  "w-full resize-none rounded-md border border-neutral-700 bg-neutral-900 p-2 focus:border-neutral-300 focus:outline-none";

/** Painel de prompts. O envio para a IA será ligado na Fase 4. */
export function Painel() {
  const [situacao, setSituacao] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Pedido>({
    resolver: zodResolver(esquema),
    defaultValues: { objetivo: "", prompt: "", opcoes: [] },
  });

  // Esc esconde o painel; o que foi digitado continua ali na próxima abertura.
  useEffect(() => {
    function fechar(evento: KeyboardEvent) {
      if (evento.key === "Escape" && isTauri()) getCurrentWindow().hide().catch(console.error);
    }
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, []);

  function enviar() {
    setSituacao("Pedido conferido. A inteligência artificial ainda não está conectada.");
  }

  return (
    <main className="h-screen overflow-y-auto bg-neutral-950 p-4 text-sm text-neutral-100">
      <form onSubmit={handleSubmit(enviar)} onChange={() => setSituacao(null)} noValidate className="space-y-3">
        <label className="block space-y-1">
          <span>O que você deseja alcançar?</span>
          <textarea rows={3} maxLength={LIMITE_OBJETIVO} autoFocus className={CAMPO} {...register("objetivo")} />
        </label>
        {errors.objetivo && <p role="alert">{errors.objetivo.message}</p>}

        <label className="block space-y-1">
          <span>Cole ou escreva seu prompt.</span>
          <textarea rows={6} maxLength={LIMITE_PROMPT} className={CAMPO} {...register("prompt")} />
        </label>
        {errors.prompt && <p role="alert">{errors.prompt.message}</p>}

        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1">Personalização</legend>
          {OPCOES.map((opcao) => (
            <label key={opcao} className="cursor-pointer">
              <input type="checkbox" value={opcao} className="peer sr-only" {...register("opcoes")} />
              <span className="block rounded-full border border-neutral-700 px-3 py-1 peer-checked:bg-neutral-100 peer-checked:text-neutral-950 peer-focus-visible:outline-2">
                {opcao}
              </span>
            </label>
          ))}
        </fieldset>

        <button type="submit" className="w-full rounded-md bg-neutral-100 py-2 font-semibold text-neutral-950">
          Melhorar prompt
        </button>
      </form>
      <p role="status" className="mt-3 text-neutral-400">
        {situacao}
      </p>
    </main>
  );
}
