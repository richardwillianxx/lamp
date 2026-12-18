// Contratos que a aplicação usa. As implementações ficam em infra/ (Postgres, bcrypt...),
// e podem ser trocadas sem mexer nas regras (inversão de dependência).
import type { Activity, ActivityDraft, Status } from "../domain/activity.js";
import type { Category, CategoryDraft } from "../domain/category.js";
import type { Day, Weekday } from "../domain/time.js";
import type { Theme, User, UserCredentials } from "../domain/user.js";

export interface UserRepository {
  findById(id: number): Promise<User | null>;
  findCredentialsByEmail(email: string): Promise<(UserCredentials & { email: string }) | null>;
  findCredentialsById(id: number): Promise<UserCredentials | null>;
  emailExists(email: string): Promise<boolean>;
  create(data: { name: string; email: string; passwordHash: string }): Promise<User>;
  updateProfile(id: number, patch: { name?: string; theme?: Theme }): Promise<User>;
  updatePassword(id: number, passwordHash: string): Promise<void>;
  bumpSessionVersion(id: number): Promise<number>;
  /** Conta um PIN errado; bloqueia até lockUntil quando chegar no limite. */
  registerFailedLogin(id: number, maxAttempts: number, lockUntil: Date): Promise<void>;
  resetFailedLogins(id: number): Promise<void>;
}

export interface CategoryRepository {
  list(userId: number): Promise<Category[]>;
  exists(userId: number, id: number): Promise<boolean>;
  create(userId: number, data: CategoryDraft): Promise<Category>;
  createMany(userId: number, data: CategoryDraft[]): Promise<void>;
  update(userId: number, id: number, patch: Partial<CategoryDraft>): Promise<Category | null>;
  remove(userId: number, id: number): Promise<boolean>;
}

export interface ActivityRepository {
  list(userId: number): Promise<Activity[]>;
  count(userId: number): Promise<number>;
  /** Rotinas e os eventos com data no período. */
  listForRange(userId: number, from: Day, to: Day): Promise<Activity[]>;
  listRoutinesOn(userId: number, weekday: Weekday): Promise<Activity[]>;
  findById(userId: number, id: number): Promise<Activity | null>;
  create(userId: number, draft: ActivityDraft): Promise<Activity>;
  update(userId: number, id: number, draft: ActivityDraft): Promise<Activity>;
  remove(userId: number, id: number): Promise<boolean>;
  /** Tira esses dias da semana de todas as rotinas e apaga as que ficarem sem dia. */
  removeWeekdays(userId: number, weekdays: Weekday[]): Promise<void>;
}

export interface StatusEntry { activityId: number; day: Day; status: Status }
export interface LateEntry { id: number; title: string; startTime: string; categoryId: number | null; day: Day }

export interface ActivityLogRepository {
  listForRange(userId: number, from: Day, to: Day): Promise<StatusEntry[]>;
  set(activityId: number, day: Day, status: Status): Promise<void>;
  clear(activityId: number, day: Day): Promise<void>;
  listLate(userId: number): Promise<LateEntry[]>;
  /** Leva o status de um dia de uma atividade para outra (usado ao separar uma rotina). */
  reassign(fromActivityId: number, toActivityId: number, day: Day): Promise<void>;
}

export interface Repositories {
  users: UserRepository;
  categories: CategoryRepository;
  activities: ActivityRepository;
  logs: ActivityLogRepository;
}

/** Acesso aos repositórios, com transação (tudo ou nada). */
export interface UnitOfWork {
  readonly repos: Repositories;
  transaction<T>(work: (repos: Repositories) => Promise<T>): Promise<T>;
}

/** Relógio injetável (testes controlam o tempo). */
export type Clock = () => Date;

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  /** Com hash null, faz uma comparação falsa de mesmo custo (login sem revelar se o e-mail existe). */
  verify(plain: string, hash: string | null): Promise<boolean>;
}
