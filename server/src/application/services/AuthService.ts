import { DEFAULT_CATEGORIES } from "../../domain/category.js";
import { conflict, invalid, unauthorized } from "../../domain/errors.js";
import { MIN_PASSWORD, type Theme, type User } from "../../domain/user.js";
import type { PasswordHasher, UnitOfWork } from "../ports.js";

export interface Session { user: User; sessionVersion: number }

export class AuthService {
  constructor(private readonly uow: UnitOfWork, private readonly hasher: PasswordHasher) {}

  async register(input: { name: string; email: string; password: string }): Promise<Session> {
    const email = input.email.trim().toLowerCase();
    this.checkPassword(input.password);
    if (await this.uow.repos.users.emailExists(email)) throw conflict("Já existe uma conta com esse e-mail");
    const passwordHash = await this.hasher.hash(input.password);
    const user = await this.uow.transaction(async (r) => {
      const u = await r.users.create({ name: input.name.trim(), email, passwordHash });
      await r.categories.createMany(u.id, DEFAULT_CATEGORIES);
      return u;
    });
    return { user, sessionVersion: 0 };
  }

  async login(emailRaw: string, password: string): Promise<Session> {
    const email = emailRaw.trim().toLowerCase();
    const cred = await this.uow.repos.users.findCredentialsByEmail(email);
    // Compara mesmo sem conta, para o tempo de resposta não revelar quais e-mails existem.
    const ok = await this.hasher.verify(password, cred?.passwordHash ?? null);
    if (!cred || !ok) throw unauthorized("E-mail ou senha incorretos");
    const user = (await this.uow.repos.users.findById(cred.id))!;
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

  setTheme(userId: number, theme: Theme) {
    return this.uow.repos.users.updateTheme(userId, theme);
  }

  async changePassword(userId: number, current: string, next: string): Promise<Session> {
    this.checkPassword(next);
    const cred = await this.uow.repos.users.findCredentialsById(userId);
    if (!cred || !(await this.hasher.verify(current, cred.passwordHash))) throw invalid("Senha atual incorreta");
    await this.uow.repos.users.updatePassword(userId, await this.hasher.hash(next));
    const sessionVersion = await this.uow.repos.users.bumpSessionVersion(userId);
    return { user: await this.me(userId), sessionVersion };
  }

  /** Sai de todos os aparelhos. */
  logoutEverywhere(userId: number) {
    return this.uow.repos.users.bumpSessionVersion(userId);
  }

  private checkPassword(p: string) {
    if (p.length < MIN_PASSWORD) throw invalid(`A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres`);
  }
}

