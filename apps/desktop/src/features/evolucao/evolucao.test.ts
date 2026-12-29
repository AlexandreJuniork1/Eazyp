import { afterEach, describe, expect, it, vi } from "vitest";
import { CONQUISTAS } from "./conquistas";
import { contarPrompt, lerEvolucao, usar } from "./evolucao";

const ZERO = { prompts: 0, acessorio: null, flecha: null, reacao: null };
const guardar = (valor: string) => localStorage.setItem("evolucao", valor);

describe("evolução", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it.each(["", "{", "null", "7", '"oi"', "[]", '{"prompts":"9"}', '{"prompts":-3}', '{"prompts":1.5}'])(
    "valor estragado vira zero: %s",
    (valor) => {
      guardar(valor);
      expect(lerEvolucao()).toEqual(ZERO);
    },
  );

  it("ignora item bloqueado, desconhecido ou do outro tipo", () => {
    guardar('{"prompts":12,"acessorio":"coroa","flecha":"cachecol"}');
    expect(lerEvolucao()).toEqual({ ...ZERO, prompts: 12 });
  });

  it("entrega cada prêmio uma vez, na conta certa, já em uso", () => {
    const ganhos: Record<number, string> = {};
    for (let i = 1; i <= 70; i++) {
      const ganha = contarPrompt();
      if (!ganha) continue;
      ganhos[i] = ganha.id;
      expect(lerEvolucao()[ganha.tipo]).toBe(ganha.id);
    }
    expect(ganhos).toEqual({ 5: "cachecol", 10: "fogo", 15: "oculos", 20: "danca", 30: "chapeu", 40: "estrela", 50: "amor", 60: "coroa" });
    expect(Object.keys(ganhos)).toHaveLength(CONQUISTAS.length);
  });

  it("respeita a escolha entre um prêmio e outro", () => {
    guardar('{"prompts":16,"acessorio":"oculos"}');
    usar("acessorio", null);
    contarPrompt();
    expect(lerEvolucao()).toEqual({ ...ZERO, prompts: 17 });
  });

  it("sem espaço para gravar, não derruba quem chamou", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("cheio");
    });
    expect(() => contarPrompt()).not.toThrow();
  });
});
