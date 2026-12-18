import bcrypt from "bcryptjs";
import type { PasswordHasher } from "../../application/ports.js";

export class BcryptHasher implements PasswordHasher {
  private dummy: Promise<string>;

  constructor(private readonly cost: number) {
    this.dummy = bcrypt.hash("lampada-dummy-password", cost);
  }

  hash(plain: string) {
    return bcrypt.hash(plain, this.cost);
  }

  async verify(plain: string, hash: string | null) {
    if (hash) return bcrypt.compare(plain, hash);
    await bcrypt.compare(plain, await this.dummy);
    return false;
  }
}
