import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Balao, duracao } from "./Balao";

const ouvintes = vi.hoisted(() => new Map<string, (evento: { payload: unknown }) => void>());
vi.mock("@tauri-apps/api/event", () => ({
  listen: (nome: string, ouvinte: (evento: { payload: unknown }) => void) => {
    ouvintes.set(nome, ouvinte);
    return Promise.resolve(() => {});
  },
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Balao", () => {
  const dizer = () => act(() => ouvintes.get("balao:fala")!({ payload: { texto: "Voltei.", x: 120, acima: true } }));

  it("mostra a frase e some sozinho", () => {
    vi.useFakeTimers();
    render(<Balao />);
    expect(screen.queryByRole("status")).toBeNull();
    dizer();
    expect(screen.getByRole("status").textContent).toBe("Voltei.");
    act(() => vi.advanceTimersByTime(duracao("Voltei.")));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("cala na hora quando mandam", () => {
    render(<Balao />);
    dizer();
    act(() => ouvintes.get("balao:calar")!({ payload: null }));
    expect(screen.queryByRole("status")).toBeNull();
  });
});
