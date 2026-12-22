import { zodResolver } from "@hookform/resolvers/zod";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Settings } from "lucide-react";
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
  const [segundos, setSegundos] = useState(0);
  const [ajuste, setAjuste] = useState("");
  const [configurando, setConfigurando] = useState(false);
  const [chaveSalva, setChaveSalva] = useState(false);
  const [provedor, setProvedor] = useState(() => acharProvedor(localStorage.getItem("provedor")));
  const [modelo, setModelo] = useState(() => acharModelo(provedor, localStorage.getItem("modelo")));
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

  useEffect(() => {
    if (!isTauri()) return;
    temChave(provedor.id)
      .then((tem) => {
        setChaveSalva(tem);
        if (!tem) setConfigurando(true); // sem chave não há o que fazer: já mostra onde pôr
      })
      .catch(console.error);
  }, [provedor]);

  useEffect(() => {
    if (!ocupado) return;
    setSegundos(0);
    const relogio = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(relogio);
  }, [ocupado]);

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
    setSituacao("Melhorando o seu prompt.");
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
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          aria-label="Configuração da IA"
          aria-expanded={configurando}
          title="Configuração da IA"
          onClick={() => setConfigurando((aberta) => !aberta)}
          className="text-neutral-400 hover:text-neutral-100"
        >
          <Settings size={18} />
        </button>
      </div>

      {configurando && (
        <Configuracao
          temChave={chaveSalva}
          provedor={provedor}
          modelo={modelo}
          aoMudarProvedor={mudarProvedor}
          aoMudarModelo={mudarModelo}
          aoMudarChave={(tem) => {
            setChaveSalva(tem);
            if (tem) setConfigurando(false);
          }}
        />
      )}

      <div hidden={configurando}>
      <form onSubmit={handleSubmit((pedido) => pedir(pedido))} onChange={() => setSituacao(null)} noValidate className="space-y-2">
        <textarea
          rows={2}
          maxLength={LIMITE_OBJETIVO}
          autoFocus
          aria-label="O que você quer?"
          placeholder="O que você quer?"
          className={CAMPO}
          {...register("objetivo")}
        />
        {errors.objetivo && <p role="alert">{errors.objetivo.message}</p>}

        <textarea
          rows={5}
          maxLength={LIMITE_PROMPT}
          aria-label="Seu rascunho"
          placeholder="Seu rascunho de prompt"
          className={CAMPO}
          {...register("prompt")}
        />
        {errors.prompt && <p role="alert">{errors.prompt.message}</p>}

        <div role="group" aria-label="Estilo" className="flex flex-wrap gap-2">
          {OPCOES.map((opcao) => (
            <label key={opcao} className="cursor-pointer">
              <input type="checkbox" value={opcao} className="peer sr-only" {...register("opcoes")} />
              <span className="block rounded-full border border-neutral-700 px-3 py-1 text-neutral-400 peer-checked:bg-neutral-100 peer-checked:text-neutral-950 peer-focus-visible:outline-2">
                {opcao}
              </span>
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={ocupado}
          className="w-full rounded-md bg-neutral-100 py-2 font-semibold text-neutral-950 disabled:opacity-50"
        >
          {ocupado ? `Melhorando... ${segundos}s` : "Melhorar prompt"}
        </button>
      </form>
      <p role="status" className="mt-2 text-neutral-400">
        {situacao}
      </p>

      {resposta && (
        <div className="mt-2 space-y-3">
          <Resultado key={resposta.prompt_melhorado} texto={resposta.prompt_melhorado} />
          {resposta.perguntas.length > 0 && (
            <ul aria-label="Perguntas" className="list-disc pl-5 text-neutral-400">
              {resposta.perguntas.map((pergunta) => (
                <li key={pergunta}>{pergunta}</li>
              ))}
            </ul>
          )}
          {/* Um campo e um botão: vazio pede outra versão, preenchido aplica o ajuste. */}
          <div className="flex gap-2">
            <input
              aria-label="Ajuste"
              placeholder="Quer mudar algo?"
              maxLength={1000}
              value={ajuste}
              onChange={(e) => setAjuste(e.target.value)}
              className={CAMPO}
            />
            <button
              type="button"
              disabled={ocupado}
              onClick={() => refazer(ajuste)}
              className="rounded-md border border-neutral-700 px-3 disabled:opacity-50"
            >
              {ajuste.trim() ? "Ajustar" : "Refazer"}
            </button>
          </div>
        </div>
      )}
      </div>
    </main>
  );
}
