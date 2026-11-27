import type { Ingresso, Pessoa, TipoIngresso } from "./tipos.ts";

// 1. Fábrica de funções (currying): recebe o preço base e devolve uma função
// que calcula o valor conforme o tipo ("inteira" ou "meia").
export function valorDoIngresso(precoBase: number) {
  return (tipo: TipoIngresso): number => {
    if (tipo === "meia") {
      return Math.round((precoBase / 2) * 100) / 100;
    }
    return precoBase;
  };
}

// 2. Segunda fábrica de funções: recebe o percentual (ex: 0.1) e devolve uma função
// que aplica a taxa sobre um valor, arredondando para 2 casas decimais.
export function aplicarTaxa(percentual: number) {
  return (valor: number): number => {
    return Math.round(valor * (1 + percentual) * 100) / 100;
  };
}

// 3. Transformação com map: converte cada Pessoa do pedido em um Ingresso,
// sem alterar a lista original.
export function montarIngressos(
  precoBase: number,
  pessoas: Pessoa[],
  temDireitoAMeia: (pessoa: Pessoa) => boolean
): Ingresso[] {
  const calcularValor = valorDoIngresso(precoBase);

  return pessoas.map((pessoa) => {
    const tipo: TipoIngresso = temDireitoAMeia(pessoa) ? "meia" : "inteira";
    return {
      nome: pessoa.nome,
      poltrona: pessoa.poltrona,
      tipo,
      valor: calcularValor(tipo),
    };
  });
}

// 4. Agregação com reduce + composição com aplicarTaxa(0.1):
// soma todos os ingressos e aplica os 10% de serviço.
export function calcularTotal(ingressos: Ingresso[]): number {
  const soma = ingressos.reduce((acumulador, ingresso) => acumulador + ingresso.valor, 0);
  return aplicarTaxa(0.1)(soma);
}