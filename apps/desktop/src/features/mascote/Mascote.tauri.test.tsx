import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Mascote } from "./Mascote";

// Arquivo à parte: aqui o Tauri é simulado, e o Mascote.test.tsx roda sem ele.
const tauri = vi.hoisted(() => ({ invoke: vi.fn(), arrastar: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({ isTauri: () => true, invoke: tauri.invoke }));
vi.mock("@tauri-apps/api/window", () => ({
  getCurrentWindow: () => ({
    startDragging: tauri.arrastar,
    onMoved: () => Promise.resolve(() => {}),
  }),
}));
vi.mock("@tauri-apps/api/event", () => ({
  listen: () => Promise.resolve(() => {}),
  emit: () => Promise.resolve(),
}));

describe("Mascote no aplicativo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    tauri.invoke.mockResolvedValue(false);
    tauri.arrastar.mockResolvedValue(undefined);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  const montar = () => {
    render(<Mascote />);
    return screen.getByRole("img").parentElement!;
  };
  /** O jsdom não repassa `buttons` nem as coordenadas nos eventos de ponteiro. */
  const ponteiro = (alvo: Element, tipo: string, dados: MouseEventInit) =>
    act(() => {
      alvo.dispatchEvent(new MouseEvent(tipo, { bubbles: true, ...dados }));
    });

  it("o clique abre o painel sem arrastar", () => {
    const area = montar();
    ponteiro(area, "pointerdown", { button: 0, clientX: 10, clientY: 10 });
    ponteiro(area, "pointerup", { button: 0, clientX: 10, clientY: 10 });
    expect(tauri.invoke).toHaveBeenCalledWith("alternar_painel");
    expect(tauri.arrastar).not.toHaveBeenCalled();
  });

  it("o arraste move a janela e não abre o painel", () => {
    const area = montar();
    ponteiro(area, "pointerdown", { button: 0, clientX: 10, clientY: 10 });
    ponteiro(area, "pointermove", { buttons: 1, clientX: 40, clientY: 10 });
    ponteiro(area, "pointerup", { button: 0, clientX: 40, clientY: 10 });
    expect(tauri.arrastar).toHaveBeenCalledOnce();
    expect(tauri.invoke).not.toHaveBeenCalledWith("alternar_painel");
  });

  it("a roda muda o tamanho", () => {
    const area = montar();
    fireEvent.wheel(area, { deltaY: -100 });
    expect(tauri.invoke).toHaveBeenLastCalledWith("ajustar_tamanho", { passos: 1 });
    fireEvent.wheel(area, { deltaY: 100 });
    expect(tauri.invoke).toHaveBeenLastCalledWith("ajustar_tamanho", { passos: -1 });
  });
});
