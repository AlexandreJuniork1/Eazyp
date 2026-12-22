import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Balao } from "./features/balao/Balao";
import { Mascote } from "./features/mascote/Mascote";
import { Painel } from "./features/painel/Painel";

/** As três janelas usam a mesma página; o rótulo da janela decide o que mostrar. */
function App() {
  const janela = isTauri() ? getCurrentWindow().label : "mascote";
  if (janela === "balao") return <Balao />;
  return janela === "painel" ? <Painel /> : <Mascote />;
}

export default App;
