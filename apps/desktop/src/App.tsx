import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { lazy, Suspense } from "react";

// Cada janela é um navegador à parte: carregar só o que ela mostra poupa memória em todas.
const Mascote = lazy(() => import("./features/mascote/Mascote").then((m) => ({ default: m.Mascote })));
const Painel = lazy(() => import("./features/painel/Painel").then((m) => ({ default: m.Painel })));
const Balao = lazy(() => import("./features/balao/Balao").then((m) => ({ default: m.Balao })));
const Escolha = lazy(() => import("./features/balao/Escolha").then((m) => ({ default: m.Escolha })));
const Flecha = lazy(() => import("./features/flecha/Flecha").then((m) => ({ default: m.Flecha })));
const Recorte = lazy(() => import("./features/recorte/Recorte").then((m) => ({ default: m.Recorte })));

function conteudo(janela: string) {
  if (janela === "painel") return <Painel />;
  if (janela === "recorte") return <Recorte />;
  if (janela !== "balao") return <Mascote />;
  // O balão, o menu e a flecha dividem a janela que não pega foco.
  return (
    <>
      <Balao />
      <Escolha />
      <Flecha />
    </>
  );
}

/** Todas as janelas usam a mesma página; o rótulo da janela decide o que mostrar. */
function App() {
  return <Suspense>{conteudo(isTauri() ? getCurrentWindow().label : "mascote")}</Suspense>;
}

export default App;
