import { describe, expect, it } from "vitest";
import { ActivityService } from "../../src/application/services/ActivityService.js";
import { AgendaService } from "../../src/application/services/AgendaService.js";
import { AuthService } from "../../src/application/services/AuthService.js";
import { memoryUow, plainHasher } from "./memory.js";

describe("serviços (sem banco, com repositórios em memória)", () => {
  it("cadastro cria categorias padrão e login confere o PIN", async () => {
    const uow = memoryUow();
    const auth = new AuthService(uow, plainHasher);
    const { user } = await auth.register({ name: "A", email: "A@x.com", pin: "123456" });
    expect(user.email).toBe("a@x.com");
    expect((await uow.repos.categories.list(user.id)).length).toBe(8);
    await expect(auth.login("a@x.com", "000000")).rejects.toThrow(/incorretos/);
    expect((await auth.login("a@x.com", "123456")).user.id).toBe(user.id);
  });

  it("bloqueio expira com o tempo (relógio injetado)", async () => {
    let now = new Date("2027-01-01T10:00:00Z");
    const auth = new AuthService(memoryUow(), plainHasher, () => now);
    await auth.register({ name: "A", email: "a@x.com", pin: "123456" });
    for (let i = 0; i < 5; i++) await expect(auth.login("a@x.com", "000000")).rejects.toThrow();
    await expect(auth.login("a@x.com", "123456")).rejects.toThrow(/15 min/);
    now = new Date("2027-01-01T10:16:00Z");
    expect((await auth.login("a@x.com", "123456")).user.email).toBe("a@x.com");
  });

  it("reordenar uma rotina compartilhada leva o status junto para a cópia", async () => {
    const uow = memoryUow();
    const acts = new ActivityService(uow);
    const agenda = new AgendaService(uow);
    const a = await acts.create(1, { title: "A", categoryId: null, startTime: "06:00", endTime: null, kind: "routine", weekdays: [0, 1], eventDate: null });
    const b = await acts.create(1, { title: "B", categoryId: null, startTime: "07:00", endTime: null, kind: "routine", weekdays: [0], eventDate: null });
    await agenda.setStatus(1, a.id, "2027-01-04", "done");
    await acts.reorder(1, "2027-01-04", [b.id, a.id]);
    const [seg] = await agenda.range(1, "2027-01-04", "2027-01-04");
    expect(seg.items.map((i) => `${i.startTime} ${i.title} ${i.status}`)).toEqual(["06:00 B null", "07:00 A done"]);
    const [ter] = await agenda.range(1, "2027-01-05", "2027-01-05");
    expect(ter.items.map((i) => `${i.startTime} ${i.title}`)).toEqual(["06:00 A"]);
  });
});
