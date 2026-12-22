import { zodResolver } from "@hookform/resolvers/zod";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Configuracao } from "./Configuracao";
import { esquema, LIMITE_OBJETIVO, LIMITE_PROMPT, OPCOES, type Pedido } from "./formulario";
import {
  acharModelo,
  acharProvedor,
  avisarMascote,
  melhorar,
  temChave,
  type Resposta,
} from "./ia";
import { Resultado } from "./Resultado";

const CAMPO =
  "w-full resize-none rounded-md border border-neutral-700 bg-neutral-900 p-2 focus:border-neutral-300 focus:outline-none";

/** Painel de prompts: envia o pedido à IA e mostra o resultado. */
export function Painel() {
  const [situacao, setSituacao] = useState<string | null>(null);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [ajuste, setAjuste] = useState("");
  const [chaveSalva, setChaveSalva] = useState(false);
  const [provedor, setProvedor] = useState(() => acharProvedor(localStorage.getItem("provedor")));
  const [modelo, setModelo] = useState(() => acharModelo(provedor, localStorage.getItem("modelo")));
  const {
    register,
    handleSubmit,
    setValue,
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

  useEffect(() => {
    if (isTauri()) temChave(provedor.id).then(setChaveSalva).catch(console.error);
  }, [provedor]);

  function mudarProvedor(id: string) {
    const novo = acharProvedor(id);
    setChaveSalva(false);
    setProvedor(novo);
    localStorage.setItem("provedor", novo.id);
    mudarModelo(acharModelo(novo, null));
  }

  function mudarModelo(novo: string) {
    setModelo(novo);
    localStorage.setItem("modelo", novo); // só a preferência; a chave nunca fica aqui
  }

  async function pedir(pedido: Pedido, extra: { anterior?: string; ajuste?: string } = {}) {
    setOcupado(true);
    setSituacao("Melhorando o seu prompt. Isso pode levar um minuto.");
    avisarMascote("processando");
    try {
      const nova = await melhorar({ ...pedido, ...extra, provedor: provedor.id, modelo });
      setResposta(nova);
      setAjuste("");
      setSituacao("Pronto.");
      avisarMascote("concluido");
    } catch (falha) {
      setSituacao(String(falha));
      avisarMascote("erro");
    } finally {
      setOcupado(false);
    }
  }

  const refazer = (textoDoAjuste?: string) =>
    handleSubmit((pedido) =>
      pedir(pedido, { anterior: resposta?.prompt_melhorado, ajuste: textoDoAjuste }),
    )();

  return (
    <main className="h-screen overflow-y-auto bg-neutral-950 p-4 text-sm text-neutral-100">
      <form onSubmit={handleSubmit((pedido) => pedir(pedido))} onChange={() => setSituacao(null)} noValidate className="space-y-3">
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

        <button
          type="submit"
          disabled={ocupado}
          className="w-full rounded-md bg-neutral-100 py-2 font-semibold text-neutral-950 disabled:opacity-50"
        >
          {ocupado ? "Melhorando..." : "Melhorar prompt"}
        </button>
      </form>
      <p role="status" className="mt-3 text-neutral-400">
        {situacao}
      </p>

      {resposta && (
        <div className="mt-3 space-y-3">
          <Resultado key={resposta.prompt_melhorado} texto={resposta.prompt_melhorado} />
          {resposta.perguntas.length > 0 && (
            <section>
              <h2 className="font-semibold">Para melhorar ainda mais, responda no ajuste:</h2>
              <ul className="list-disc pl-5">
                {resposta.perguntas.map((pergunta) => (
                  <li key={pergunta}>{pergunta}</li>
                ))}
              </ul>
            </section>
          )}
          <label className="block space-y-1">
            <span>Ajustar resultado</span>
            <textarea rows={2} maxLength={1000} value={ajuste} onChange={(e) => setAjuste(e.target.value)} className={CAMPO} />
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={ocupado || !ajuste.trim()} onClick={() => refazer(ajuste)} className="underline disabled:opacity-50">
              Ajustar
            </button>
            <button type="button" disabled={ocupado} onClick={() => refazer()} className="underline disabled:opacity-50">
              Melhorar novamente
            </button>
            <button type="button" onClick={() => setValue("prompt", resposta.prompt_melhorado)} className="underline">
              Substituir o original
            </button>
          </div>
        </div>
      )}

      <div className="mt-4">
        <Configuracao temChave={chaveSalva} provedor={provedor} modelo={modelo} aoMudarProvedor={mudarProvedor} aoMudarModelo={mudarModelo} aoMudarChave={setChaveSalva} />
      </div>
    </main>
  );
}
