import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Escolha } from "./Escolha";

const tauri = vi.hoisted(() => ({ ouvir: (() => {}) as (evento: { payload: unknown }) => void, invoke: vi.fn(async () => {}) }));
vi.mock("@tauri-apps/api/core", () => ({ invoke: tauri.invoke }));
vi.mock("@tauri-apps/api/event", () => ({
  listen: async (_: string, ouvir: typeof tauri.ouvir) => {
    tauri.ouvir = ouvir;
    return () => {};
  },
}));
afterEach(cleanup);

it("mostra as quatro escolhas, avisa o clique e some quando mandam", () => {
  render(<Escolha />);
  expect(screen.queryByRole("group")).toBeNull();
  act(() => tauri.ouvir({ payload: { x: 120, acima: true } }));
  expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
    "1Criar prompt", "2Corrigir", "3Resumir", "4Traduzir", "Esc desiste",
  ]);
  fireEvent.click(screen.getByRole("button", { name: /Corrigir/ }));
  expect(tauri.invoke).toHaveBeenLastCalledWith("escolher_acao", { acao: "corrigir" });
  fireEvent.click(screen.getByRole("button", { name: /Esc/ }));
  expect(tauri.invoke).toHaveBeenLastCalledWith("escolher_acao", { acao: null });
  act(() => tauri.ouvir({ payload: null }));
  expect(screen.queryByRole("group")).toBeNull();
});
