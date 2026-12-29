import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";

type Estado = { versao: string | null; aviso: string | null };

/** Cartão da versão nova. Quem procura, baixa e confere é o Rust. */
export function Atualizacao() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!isTauri()) return;
    const ouvindo = listen<Estado>("atualizacao:estado", ({ payload }) => {
      setErro("");
      setEstado(payload);
    });
    // O aviso pode ter saído antes de o painel carregar; um evento mais novo vale mais.
    invoke<Estado>("estado_da_atualizacao")
      ?.then((guardado) => setEstado((atual) => atual ?? guardado))
      .catch(console.error);
    return () => {
      ouvindo.then((parar) => parar()).catch(console.error);
    };
  }, []);

  async function atualizar() {
    setErro("");
    setOcupado(true);
    try {
      await invoke("atualizar_agora"); // dando certo, o app fecha
    } catch (falha) {
      setErro(String(falha));
      setOcupado(false);
    }
  }

  if (!estado?.versao && !estado?.aviso) return null;
  return (
    <section aria-label="Atualização" className="vidro-leitura entrar space-y-2 rounded-2xl p-3">
      <p role="status">
        {ocupado
          ? "Baixando e instalando. O Eazyp vai fechar e abrir sozinho."
          : (estado.aviso ?? `Nova versão ${estado.versao}`)}
      </p>
      {estado.versao && !ocupado && (
        <p className="text-xs text-white/80">O Eazyp vai fechar e abrir de novo. Copie antes o que estiver aberto aqui.</p>
      )}
      {erro && <p role="alert">{erro}</p>}
      <div className="flex gap-2">
        {estado.versao && (
          <button
            type="button"
            disabled={ocupado}
            onClick={atualizar}
            className="botao-vidro rounded-lg px-3 py-1 disabled:cursor-wait disabled:opacity-50"
          >
            {ocupado ? "Atualizando..." : "Atualizar agora"}
          </button>
        )}
        {!ocupado && (
          <button type="button" onClick={() => setEstado(null)} className="botao-vidro rounded-lg px-3 py-1">
            {estado.versao ? "Depois" : "Fechar"}
          </button>
        )}
      </div>
    </section>
  );
}
