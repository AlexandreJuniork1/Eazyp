import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Mascote } from "./features/mascote/Mascote";
import { Painel } from "./features/painel/Painel";

/** As duas janelas usam a mesma página; o rótulo da janela decide o que mostrar. */
function App() {
  return isTauri() && getCurrentWindow().label === "painel" ? <Painel /> : <Mascote />;
}

export default App;
