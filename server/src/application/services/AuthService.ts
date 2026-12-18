import { DEFAULT_CATEGORIES } from "../../domain/category.js";
import { conflict, invalid, limitReached, unauthorized } from "../../domain/errors.js";
import { LOCK_MINUTES, MAX_FAILED_ATTEMPTS, isValidPin, type Theme, type User } from "../../domain/user.js";
import type { Clock, PasswordHasher, UnitOfWork } from "../ports.js";

export interface Session { user: User; sessionVersion: number }

export class AuthService {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly hasher: PasswordHasher,
    private readonly now: Clock = () => new Date(),
  ) {}

  async register(input: { name: string; email: string; pin: string }): Promise<Session> {
    const email = input.email.trim().toLowerCase();
    this.checkPin(input.pin);
    if (await this.uow.repos.users.emailExists(email)) throw conflict("Já existe uma conta com esse e-mail");
    const passwordHash = await this.hasher.hash(input.pin);
    const user = await this.uow.transaction(async (r) => {
      const u = await r.users.create({ name: input.name.trim(), email, passwordHash });
      await r.categories.createMany(u.id, DEFAULT_CATEGORIES);
      return u;
    });
    return { user, sessionVersion: 0 };
  }

  async login(emailRaw: string, pin: string): Promise<Session> {
    const email = emailRaw.trim().toLowerCase();
    const users = this.uow.repos.users;
    const cred = await users.findCredentialsByEmail(email);
    const now = this.now();
    if (cred?.lockedUntil && cred.lockedUntil > now) {
      const min = Math.ceil((cred.lockedUntil.getTime() - now.getTime()) / 60_000);
      throw limitReached(`Muitas tentativas erradas. Tente de novo em ${min} min.`);
    }
    // Compara mesmo sem conta, para o tempo de resposta não revelar quais e-mails existem.
    const ok = await this.hasher.verify(pin, cred?.passwordHash ?? null);
    if (!cred || !ok) {
      if (cred) await users.registerFailedLogin(cred.id, MAX_FAILED_ATTEMPTS, new Date(now.getTime() + LOCK_MINUTES * 60_000));
      throw unauthorized("E-mail ou PIN incorretos");
    }
    if (cred.failedAttempts > 0) await users.resetFailedLogins(cred.id);
    const user = (await users.findById(cred.id))!;
    return { user, sessionVersion: cred.sessionVersion };
  }

  /** Confere se a sessão ainda vale (conta existe e não foi encerrada em todos os aparelhos). */
  async validateSession(userId: number, sessionVersion: number): Promise<boolean> {
    const cred = await this.uow.repos.users.findCredentialsById(userId);
    return !!cred && cred.sessionVersion === sessionVersion;
  }

  async me(userId: number): Promise<User> {
    const user = await this.uow.repos.users.findById(userId);
    if (!user) throw unauthorized();
    return user;
  }

  updateProfile(userId: number, patch: { name?: string; theme?: Theme }) {
    const name = patch.name?.trim();
    if (patch.name !== undefined && !name) throw invalid("Informe seu nome");
    return this.uow.repos.users.updateProfile(userId, { name, theme: patch.theme });
  }

  async changePin(userId: number, current: string, next: string): Promise<Session> {
    this.checkPin(next);
    const cred = await this.uow.repos.users.findCredentialsById(userId);
    if (!cred || !(await this.hasher.verify(current, cred.passwordHash))) throw invalid("PIN atual incorreto");
    await this.uow.repos.users.updatePassword(userId, await this.hasher.hash(next));
    const sessionVersion = await this.uow.repos.users.bumpSessionVersion(userId);
    return { user: await this.me(userId), sessionVersion };
  }

  /** Sai de todos os aparelhos. */
  logoutEverywhere(userId: number) {
    return this.uow.repos.users.bumpSessionVersion(userId);
  }

  private checkPin(p: string) {
    if (!isValidPin(p)) throw invalid("O PIN precisa ter exatamente 6 números");
  }
}

