import { invoke } from "@tauri-apps/api/core";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Recorte } from "./Recorte";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

describe("Recorte", () => {
  beforeEach(() => {
    vi.stubGlobal("innerWidth", 1000);
    vi.stubGlobal("innerHeight", 500);
    // O jsdom recusa a captura sem um ponteiro de verdade.
    Element.prototype.setPointerCapture = vi.fn();
    render(<Recorte />);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  const mouse = (tipo: string, clientX: number, clientY: number, button = 0) =>
    fireEvent(screen.getByRole("main"), new MouseEvent(tipo, { bubbles: true, clientX, clientY, button }));

  it("devolve o pedaço em frações, mesmo arrastando de baixo para cima", () => {
    mouse("pointerdown", 600, 400);
    mouse("pointermove", 100, 150);
    const { style } = screen.getByTestId("marcado");
    expect([style.left, style.top, style.width, style.height]).toEqual(["100px", "150px", "500px", "250px"]);
    mouse("pointerup", 100, 150);
    expect(invoke).toHaveBeenCalledExactlyOnceWith("concluir_recorte", {
      area: { x: 0.1, y: 0.3, largura: 0.5, altura: 0.5 },
    });
  });

  it("Esc desiste", () => {
    fireEvent.keyDown(window, { key: "Escape" });
    expect(invoke).toHaveBeenCalledExactlyOnceWith("concluir_recorte", { area: null });
  });

  it("o botão direito desiste e não marca nada", () => {
    mouse("pointerdown", 10, 10, 2);
    mouse("pointerup", 90, 90, 2);
    expect(invoke).not.toHaveBeenCalled();
    fireEvent.contextMenu(screen.getByRole("main"));
    expect(invoke).toHaveBeenCalledExactlyOnceWith("concluir_recorte", { area: null });
  });
});
