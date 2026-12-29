import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Flecha, IMPACTO_MS, type Voo } from "./Flecha";

const ouvintes = vi.hoisted(() => new Map<string, (evento: { payload: unknown }) => void>());
vi.mock("@tauri-apps/api/event", () => ({
  listen: (nome: string, ouvinte: (evento: { payload: unknown }) => void) => {
    ouvintes.set(nome, ouvinte);
    return Promise.resolve(() => {});
  },
}));

const VOO: Voo = { de: [0.1, 0.9], ate: [0.75, 0.25], angulo: -30, ms: 300 };

describe("Flecha", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    localStorage.clear();
  });

  const voar = () => act(() => ouvintes.get("flecha:voar")!({ payload: VOO }));
  const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it("voa até o alvo, bate e some", () => {
    const { container } = render(<Flecha />);
    expect(container.childElementCount).toBe(0);
    voar();
    const { style } = screen.getByTestId("flecha");
    expect([style.left, style.top, style.transform]).toEqual(["75%", "25%", "rotate(-30deg)"]);
    expect(style.getPropertyValue("--de-x")).toBe("10%");
    passar(VOO.ms + IMPACTO_MS - 1);
    expect(container.childElementCount).toBe(1);
    passar(1);
    expect(container.childElementCount).toBe(0);
  });

  it("usa a flecha escolhida, ou a comum", () => {
    const { unmount } = render(<Flecha />);
    voar();
    expect(screen.getByTestId("flecha").dataset.ponta).toBe("comum");
    unmount();
    localStorage.setItem("evolucao", '{"prompts":10,"flecha":"fogo"}');
    render(<Flecha />);
    voar();
    expect(screen.getByTestId("flecha").dataset.ponta).toBe("fogo");
  });

  it("recomeça com um novo tiro igual ao anterior", () => {
    render(<Flecha />);
    voar();
    const primeira = screen.getByTestId("flecha");
    passar(VOO.ms);
    voar();
    expect(screen.getByTestId("flecha")).not.toBe(primeira);
    // O relógio do primeiro tiro não pode apagar o segundo.
    passar(IMPACTO_MS);
    expect(screen.queryByTestId("flecha")).not.toBeNull();
  });
});
