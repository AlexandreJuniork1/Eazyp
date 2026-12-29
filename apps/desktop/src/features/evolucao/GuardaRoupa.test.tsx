import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { lerEvolucao } from "./evolucao";
import { GuardaRoupa } from "./GuardaRoupa";

describe("GuardaRoupa", () => {
  beforeEach(() => {
    localStorage.setItem("evolucao", '{"prompts":29,"acessorio":"oculos","flecha":"fogo"}');
    render(<GuardaRoupa />);
    fireEvent.click(screen.getByRole("button", { name: "Guarda-roupa" }));
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  const radio = (nome: string) => screen.getByRole("radio", { name: nome }) as HTMLInputElement;

  it("separa os grupos e diz quanto falta para os bloqueados", () => {
    expect(within(screen.getByRole("group", { name: "Acessório" })).getAllByRole("radio")).toHaveLength(5);
    expect(within(screen.getByRole("group", { name: "Flecha" })).getAllByRole("radio")).toHaveLength(3);
    expect(radio("Chapéu (falta 1 prompt)").disabled).toBe(true);
    expect(radio("Coroa (faltam 31 prompts)").disabled).toBe(true);
  });

  it("troca e tira um item sem mexer no outro", () => {
    expect(radio("Óculos").checked).toBe(true);
    fireEvent.click(radio("Cachecol"));
    expect(radio("Cachecol").checked).toBe(true);
    expect(lerEvolucao()).toEqual({ prompts: 29, acessorio: "cachecol", flecha: "fogo", reacao: null });
    fireEvent.click(radio("Nenhum"));
    expect(lerEvolucao()).toEqual({ prompts: 29, acessorio: null, flecha: "fogo", reacao: null });
  });
});
