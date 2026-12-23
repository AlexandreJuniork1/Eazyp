import { describe, expect, it } from "vitest";
import { dadoSensivel } from "./formulario";

// Descreve o comportamento atual das expressões: é um palpite para avisar, não uma garantia.
describe("dadoSensivel", () => {
  it.each([
    ["cartão 4111 1111 1111 1111", "número de cartão"],
    ["cartão 4111-1111-1111-1111", "número de cartão"],
    ["cartão de 15 dígitos 378282246310005", "número de cartão"],
    ["CPF 123.456.789-09", "CPF"],
    ["CPF 12345678909", "CPF"],
    ["ligue (11) 98765-4321", "telefone"],
    ["ligue 11 98765-4321", "telefone"],
    ["fixo (11) 3456-7890", "telefone"],
    // Celular sem separador tem 11 dígitos, como um CPF: o aviso sai com o nome trocado.
    ["ligue 11987654321", "CPF"],
  ])("%s: %s", (texto, dado) => {
    expect(dadoSensivel(texto)).toBe(dado);
  });

  it.each([
    "Crie um site bonito",
    "meta de 2026 é vender 15000 unidades",
    "o CEP é 01310-100",
    "pedido número 123456",
    "ligue 98765-4321",
  ])("não avisa em: %s", (texto) => {
    expect(dadoSensivel(texto)).toBeNull();
  });
});
