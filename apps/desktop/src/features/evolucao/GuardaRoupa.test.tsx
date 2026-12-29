import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { lerEvolucao } from "./evolucao";
import { GuardaRoupa } from "./GuardaRoupa";

describe("GuardaRoupa", () => {
  beforeEach(() => {
    localStorage.setItem("evolucao", '{"prompts":29,"acessorio":"oculos","flecha":"fogo"}');
    render(<GuardaRoupa />);
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  const item = (nome: RegExp) => screen.getByRole("button", { name: nome }) as HTMLButtonElement;

  it("separa os grupos e diz quanto falta para os bloqueados", () => {
    expect(within(screen.getByRole("group", { name: "Roupa" })).getAllByRole("button")).toHaveLength(4);
    expect(within(screen.getByRole("group", { name: "Flecha" })).getAllByRole("button")).toHaveLength(3);
    expect(item(/Chapéu falta 1$/).disabled).toBe(true);
    expect(item(/Coroa faltam 31$/).disabled).toBe(true);
    expect(screen.getByText("Próximo: Chapéu")).toBeDefined();
  });

  it("troca um item e tira ao clicar de novo, sem mexer no outro", () => {
    expect(item(/Óculos/).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(item(/Cachecol/));
    expect(lerEvolucao()).toEqual({ prompts: 29, acessorio: "cachecol", flecha: "fogo", reacao: null });
    fireEvent.click(item(/Cachecol em uso/));
    expect(lerEvolucao()).toEqual({ prompts: 29, acessorio: null, flecha: "fogo", reacao: null });
    fireEvent.click(item(/Comum/));
    expect(lerEvolucao().flecha).toBeNull();
  });
});
