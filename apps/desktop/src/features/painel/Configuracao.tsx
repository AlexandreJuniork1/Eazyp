import { useState } from "react";
import { MODELOS, removerChave, salvarChave } from "./ia";

type Props = {
  temChave: boolean;
  modelo: string;
  aoMudarModelo: (modelo: string) => void;
  aoMudarChave: (tem: boolean) => void;
};

/** Modelo e chave da Anthropic. A chave vai para o Windows e não volta para a tela. */
export function Configuracao({ temChave, modelo, aoMudarModelo, aoMudarChave }: Props) {
  const [chave, setChave] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function aplicar(acao: () => Promise<void>, tem: boolean) {
    setErro(null);
    try {
      await acao();
      setChave("");
      aoMudarChave(tem);
    } catch (falha) {
      setErro(String(falha));
    }
  }

  return (
    <details open={!temChave} className="rounded-md border border-neutral-700 p-2">
      <summary className="cursor-pointer">Configuração da IA</summary>
      <div className="mt-2 space-y-2">
        <label className="block space-y-1">
          <span>Modelo</span>
          <select
            value={modelo}
            onChange={(evento) => aoMudarModelo(evento.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-2"
          >
            {MODELOS.map(({ id, nome }) => (
              <option key={id} value={id}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span>{temChave ? "Trocar a chave da Anthropic" : "Sua chave da Anthropic"}</span>
          <input
            type="password"
            autoComplete="off"
            value={chave}
            onChange={(evento) => setChave(evento.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-2"
          />
        </label>
        <p className="text-neutral-400">
          Crie a chave em platform.claude.com. O uso é cobrado de você pela Anthropic.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={!chave.trim()}
            onClick={() => aplicar(() => salvarChave(chave), true)}
            className="underline disabled:opacity-50"
          >
            Salvar chave
          </button>
          {temChave && (
            <button type="button" onClick={() => aplicar(removerChave, false)} className="underline">
              Remover chave
            </button>
          )}
        </div>
        {erro && <p role="alert">{erro}</p>}
      </div>
    </details>
  );
}
