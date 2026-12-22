import { useState } from "react";
import { PROVEDORES, removerChave, salvarChave, type Provedor } from "./ia";

type Props = {
  temChave: boolean;
  provedor: Provedor;
  modelo: string;
  aoMudarProvedor: (id: string) => void;
  aoMudarModelo: (modelo: string) => void;
  aoMudarChave: (tem: boolean) => void;
};

/** Provedor, modelo e chave. A chave vai para o Windows e não volta para a tela. */
export function Configuracao(props: Props) {
  const { temChave, provedor, modelo, aoMudarProvedor, aoMudarModelo, aoMudarChave } = props;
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
          <span>Provedor</span>
          <select
            value={provedor.id}
            onChange={(evento) => {
              setChave(""); // a chave digitada não pode ir para o outro provedor
              setErro(null);
              aoMudarProvedor(evento.target.value);
            }}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-2"
          >
            {PROVEDORES.map(({ id, nome }) => (
              <option key={id} value={id}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span>Modelo</span>
          <select
            value={modelo}
            onChange={(evento) => aoMudarModelo(evento.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-2"
          >
            {provedor.modelos.map(({ id, nome }) => (
              <option key={id} value={id}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span>{`${temChave ? "Trocar a chave" : "Sua chave"} da ${provedor.nome}`}</span>
          <input
            type="password"
            autoComplete="off"
            value={chave}
            onChange={(evento) => setChave(evento.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 p-2"
          />
        </label>
        <p className="text-neutral-400">
          Crie a chave em {provedor.site}. O uso é cobrado de você pela {provedor.nome}.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={!chave.trim()}
            onClick={() => aplicar(() => salvarChave(provedor.id, chave), true)}
            className="underline disabled:opacity-50"
          >
            Salvar chave
          </button>
          {temChave && (
            <button type="button" onClick={() => aplicar(() => removerChave(provedor.id), false)} className="underline">
              Remover chave
            </button>
          )}
        </div>
        {erro && <p role="alert">{erro}</p>}
      </div>
    </details>
  );
}
