// Erros de regra de negócio. O domínio não conhece HTTP: a camada http traduz o código em status.
export type DomainErrorCode = "validation" | "not_found" | "conflict" | "unauthorized" | "limit";

export class DomainError extends Error {
  constructor(readonly code: DomainErrorCode, message: string) {
    super(message);
    this.name = "DomainError";
  }
}

export const invalid = (msg: string) => new DomainError("validation", msg);
export const notFound = (msg: string) => new DomainError("not_found", msg);
export const conflict = (msg: string) => new DomainError("conflict", msg);
export const unauthorized = (msg = "Faça login") => new DomainError("unauthorized", msg);
export const limitReached = (msg: string) => new DomainError("limit", msg);
