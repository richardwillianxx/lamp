// Implementação em memória das portas: prova que os serviços não dependem do Postgres
// e deixa os testes de regra rápidos.
import type { Repositories, UnitOfWork, PasswordHasher, StatusEntry } from "../../src/application/ports.js";
import type { Activity } from "../../src/domain/activity.js";
import type { Category } from "../../src/domain/category.js";

export function memoryUow(): UnitOfWork {
  let seq = 1;
  const users: any[] = [];
  const cats: (Category & { userId: number })[] = [];
  const acts: (Activity & { userId: number })[] = [];
  let logs: StatusEntry[] = [];
  const strip = <T extends { userId: number }>({ userId: _u, ...r }: T) => r;

  const repos: Repositories = {
    users: {
      findById: async (id) => { const u = users.find((x) => x.id === id); return u ? { id: u.id, name: u.name, email: u.email, theme: u.theme, createdAt: "2027-01-01" } : null; },
      findCredentialsByEmail: async (e) => users.find((x) => x.email === e) ?? null,
      findCredentialsById: async (id) => users.find((x) => x.id === id) ?? null,
      emailExists: async (e) => users.some((x) => x.email === e),
      create: async (d) => { const u = { id: seq++, ...d, theme: "system", sessionVersion: 0, failedAttempts: 0, lockedUntil: null as Date | null }; users.push(u); return { id: u.id, name: u.name, email: u.email, theme: "system" as const, createdAt: "2027-01-01" }; },
      updateProfile: async (id, p) => { const u = users.find((x) => x.id === id); Object.assign(u, Object.fromEntries(Object.entries(p).filter(([, v]) => v))); return { id, name: u.name, email: u.email, theme: u.theme, createdAt: "2027-01-01" }; },
      updatePassword: async (id, h) => { users.find((x) => x.id === id).passwordHash = h; },
      bumpSessionVersion: async (id) => ++users.find((x) => x.id === id).sessionVersion,
      registerFailedLogin: async (id, max, until) => {
        const u = users.find((x) => x.id === id);
        u.failedAttempts++;
        if (u.failedAttempts >= max) { u.failedAttempts = 0; u.lockedUntil = until; }
      },
      resetFailedLogins: async (id) => { const u = users.find((x) => x.id === id); u.failedAttempts = 0; u.lockedUntil = null; },
    },
    categories: {
      list: async (u) => cats.filter((c) => c.userId === u).map(strip),
      exists: async (u, id) => cats.some((c) => c.userId === u && c.id === id),
      create: async (u, d) => { const c = { ...d, id: seq++, position: 0, userId: u }; cats.push(c); return strip(c); },
      createMany: async (u, list) => { list.forEach((d, i) => cats.push({ ...d, id: seq++, position: i, userId: u })); },
      update: async () => null,
      remove: async () => false,
    },
    activities: {
      list: async (u) => acts.filter((a) => a.userId === u).map(strip),
      count: async (u) => acts.filter((a) => a.userId === u).length,
      listForRange: async (u, f, t) => acts.filter((a) => a.userId === u && (a.kind === "routine" || (a.eventDate! >= f && a.eventDate! <= t))).map(strip),
      listRoutinesOn: async (u, w) => acts.filter((a) => a.userId === u && a.kind === "routine" && a.weekdays.includes(w)).map(strip),
      findById: async (u, id) => { const a = acts.find((x) => x.userId === u && x.id === id); return a ? strip(a) : null; },
      create: async (u, d) => { const a = { ...d, id: seq++, userId: u }; acts.push(a); return strip(a); },
      update: async (u, id, d) => { const i = acts.findIndex((x) => x.userId === u && x.id === id); acts[i] = { ...d, id, userId: u }; return strip(acts[i]); },
      remove: async (u, id) => { const i = acts.findIndex((x) => x.userId === u && x.id === id); if (i < 0) return false; acts.splice(i, 1); return true; },
      removeWeekdays: async (u, w) => {
        acts.forEach((a) => { if (a.userId === u && a.kind === "routine") a.weekdays = a.weekdays.filter((x) => !w.includes(x)); });
        for (let i = acts.length - 1; i >= 0; i--) if (acts[i].kind === "routine" && !acts[i].weekdays.length) acts.splice(i, 1);
      },
    },
    logs: {
      listForRange: async (_u, f, t) => logs.filter((l) => l.day >= f && l.day <= t),
      set: async (activityId, day, status) => { logs = logs.filter((l) => !(l.activityId === activityId && l.day === day)); logs.push({ activityId, day, status }); },
      clear: async (activityId, day) => { logs = logs.filter((l) => !(l.activityId === activityId && l.day === day)); },
      listLate: async () => [],
      reassign: async (from, to, day) => { logs.forEach((l) => { if (l.activityId === from && l.day === day) l.activityId = to; }); },
    },
  };
  return { repos, transaction: (work) => work(repos) };
}

export const plainHasher: PasswordHasher = {
  hash: async (p) => "h:" + p,
  verify: async (p, h) => h === "h:" + p,
};
