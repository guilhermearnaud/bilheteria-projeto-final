import type { EventoInfo } from "./tipos.ts";

// --- Hierarquia de Erros de Negócio ---

export abstract class ErroDeNegocio extends Error {
  readonly status: number;

  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.name = new.target.name;
    this.status = status;
  }
}

export class DadosInvalidosErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 400);
  }
}

export class NaoEncontradoErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 404);
  }
}

export class PoltronaOcupadaErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 409);
  }
}

export class PagamentoErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 502);
  }
}

// --- Entidade Evento ---

export class Evento {
  readonly id: number;
  readonly nome: string;
  readonly preco: number;
  readonly capacidade: number;
  #vendidas: number[] = [];

  constructor(id: number, nome: string, preco: number, capacidade: number) {
    this.id = id;
    this.nome = nome;
    this.preco = preco;
    this.capacidade = capacidade;
  }

  get disponivel(): number {
    return this.capacidade - this.#vendidas.length;
  }

  reservar(poltronas: number[]): void {
    if (!Array.isArray(poltronas) || poltronas.length === 0) {
      throw new DadosInvalidosErro("Nenhuma poltrona informada.");
    }

    const vistas = new Set<number>();

    // Validação completa antes de qualquer mutação (garante tudo ou nada)
    for (const p of poltronas) {
      if (!Number.isInteger(p) || p < 1 || p > this.capacidade) {
        throw new DadosInvalidosErro(`Poltrona inválida: ${p}.`);
      }
      if (vistas.has(p)) {
        throw new DadosInvalidosErro(`Poltrona repetida no pedido: ${p}.`);
      }
      vistas.add(p);

      if (this.#vendidas.includes(p)) {
        throw new PoltronaOcupadaErro(`Poltrona ${p} já está ocupada.`);
      }
    }

    // Só marca como vendidas se todas forem válidas e estiverem livres
    this.#vendidas.push(...poltronas);
  }

  liberar(poltronas: number[]): void {
    for (const p of poltronas) {
      if (!this.#vendidas.includes(p)) {
        throw new DadosInvalidosErro(`Poltrona ${p} não estava vendida.`);
      }
    }

    this.#vendidas = this.#vendidas.filter((p) => !poltronas.includes(p));
  }

  info(): EventoInfo {
    return {
      id: this.id,
      nome: this.nome,
      preco: this.preco,
      capacidade: this.capacidade,
      disponivel: this.disponivel,
    };
  }
}