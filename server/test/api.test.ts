import { beforeAll, afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createContainer } from "../src/container.js";
import { createApp } from "../src/http/app.js";
import { migrate } from "../src/infra/db/migrate.js";

const container = createContainer();
const app = createApp(container);
const pool = container.pool;

beforeAll(async () => {
  await migrate(pool, () => {});
  await pool.query("TRUNCATE users RESTART IDENTITY CASCADE");
});
afterAll(() => pool.end());

const agent = request.agent(app);

describe("conta", () => {
  it("cria conta, já logado, com categorias padrão", async () => {
    const r = await agent.post("/api/auth/register").send({ name: "Teste", email: "Teste@Email.com", pin: "123456" });
    expect(r.status).toBe(201);
    expect(r.body.user.email).toBe("teste@email.com");
    const c = await agent.get("/api/categories");
    expect(c.body.categories.map((x: any) => x.name)).toContain("Espiritual");
  });

  it("não deixa repetir e-mail", async () => {
    const r = await request(app).post("/api/auth/register").send({ name: "X", email: "teste@email.com", pin: "123456" });
    expect(r.status).toBe(409);
  });

  it("PIN precisa ter 6 números", async () => {
    for (const pin of ["123", "1234567", "abcdef", "12345a"]) {
      const r = await request(app).post("/api/auth/register").send({ name: "X", email: "x@x.com", pin });
      expect(r.status).toBe(400);
      expect(r.body.error).toMatch(/6 números/);
    }
  });

  it("bloqueia a conta depois de 5 PINs errados", async () => {
    await request(app).post("/api/auth/register").send({ name: "B", email: "bloq@email.com", pin: "111111" });
    for (let i = 0; i < 5; i++) {
      expect((await request(app).post("/api/auth/login").send({ email: "bloq@email.com", pin: "999999" })).status).toBe(401);
    }
    const r = await request(app).post("/api/auth/login").send({ email: "bloq@email.com", pin: "111111" });
    expect(r.status).toBe(422);
    expect(r.body.error).toMatch(/Tente de novo/);
  });

  it("login errado e certo", async () => {
    expect((await request(app).post("/api/auth/login").send({ email: "teste@email.com", pin: "000000" })).status).toBe(401);
    expect((await request(app).post("/api/auth/login").send({ email: "teste@email.com", pin: "123456" })).status).toBe(200);
  });

  it("edita nome e tema do perfil", async () => {
    const r = await agent.patch("/api/auth/me").send({ name: "Richard", theme: "dark" });
    expect(r.body.user).toMatchObject({ name: "Richard", theme: "dark" });
    expect(r.body.user.createdAt).toBeTruthy();
    expect((await agent.patch("/api/auth/me").send({ name: "  " })).status).toBe(400);
  });

  it("bloqueia rotas sem login", async () => {
    expect((await request(app).get("/api/activities")).status).toBe(401);
  });
});

describe("agenda", () => {
  let catId: number;
  let violino: number;

  it("cria rotina e evento", async () => {
    catId = (await agent.get("/api/categories")).body.categories[0].id;
    const a = await agent.post("/api/activities").send({ title: "Violino", startTime: "12:30", endTime: "13:00", kind: "routine", weekdays: [0, 1, 2, 3, 4], categoryId: catId });
    expect(a.status).toBe(201);
    violino = a.body.activity.id;
    await agent.post("/api/activities").send({ title: "Bíblia", startTime: "07:30", kind: "routine", weekdays: [0] });
    const e = await agent.post("/api/activities").send({ title: "Culto de ano novo", startTime: "19:30", kind: "event", eventDate: "2027-01-04" });
    expect(e.status).toBe(201);
  });

  it("rotina sem dias e evento sem data dão erro", async () => {
    expect((await agent.post("/api/activities").send({ title: "X", startTime: "10:00", kind: "routine", weekdays: [] })).status).toBe(400);
    expect((await agent.post("/api/activities").send({ title: "X", startTime: "10:00", kind: "event" })).status).toBe(400);
    expect((await agent.post("/api/activities").send({ title: "X", startTime: "25:00", kind: "event", eventDate: "2027-01-01" })).status).toBe(400);
  });

  it("monta a semana certa (4/jan/2027 é segunda)", async () => {
    const r = await agent.get("/api/activities/agenda?from=2027-01-04&to=2027-01-10");
    expect(r.status).toBe(200);
    const [seg, ter, , , , sab] = r.body.days;
    expect(seg.weekday).toBe(0);
    expect(seg.items.map((i: any) => i.title)).toEqual(["Bíblia", "Violino", "Culto de ano novo"]);
    expect(ter.items.map((i: any) => i.title)).toEqual(["Violino"]);
    expect(sab.items).toEqual([]);
  });

  it("marca feito e atrasado", async () => {
    await agent.put(`/api/activities/${violino}/status`).send({ day: "2027-01-04", status: "done" });
    await agent.put(`/api/activities/${violino}/status`).send({ day: "2027-01-05", status: "late" });
    const r = await agent.get("/api/activities/agenda?from=2027-01-04&to=2027-01-05");
    expect(r.body.days[0].items.find((i: any) => i.id === violino).status).toBe("done");
    expect(r.body.days[1].items[0].status).toBe("late");
    const late = await agent.get("/api/activities/late");
    expect(late.body.late).toHaveLength(1);
    await agent.put(`/api/activities/${violino}/status`).send({ day: "2027-01-05", status: null });
    expect((await agent.get("/api/activities/late")).body.late).toHaveLength(0);
  });

  it("copia a segunda para o sábado", async () => {
    const r = await agent.post("/api/activities/copy-day").send({ from: 0, to: [5], mode: "replace" });
    expect(r.body.copied).toBe(2);
    const w = await agent.get("/api/activities/agenda?from=2027-01-09&to=2027-01-09");
    expect(w.body.days[0].items.map((i: any) => i.title)).toEqual(["Bíblia", "Violino"]);
  });

  it("outro usuário não vê nem mexe", async () => {
    const other = request.agent(app);
    await other.post("/api/auth/register").send({ name: "Outro", email: "outro@email.com", pin: "123456" });
    expect((await other.get("/api/activities")).body.activities).toHaveLength(0);
    expect((await other.patch(`/api/activities/${violino}`).send({ title: "hack" })).status).toBe(404);
    expect((await other.delete(`/api/activities/${violino}`).set("X-Requested-With", "lampada")).status).toBe(404);
    expect((await other.delete(`/api/activities/${violino}`)).status).toBe(415);
  });
});

describe("arrastar (mover e reordenar)", () => {
  const a = request.agent(app);
  const ids: Record<string, number> = {};
  const titles = async (d: string) =>
    (await a.get(`/api/activities/agenda?from=${d}&to=${d}`)).body.days[0].items.map((i: any) => `${i.startTime} ${i.title}`);

  it("prepara o dia", async () => {
    await a.post("/api/auth/register").send({ name: "Drag", email: "drag@email.com", pin: "123456" });
    for (const [t, s, e, wd] of [["Bíblia", "06:30", "07:00", [0]], ["Café", "07:00", "07:30", [0, 1, 2]], ["Treino", "08:00", "09:00", [0]]] as const) {
      ids[t] = (await a.post("/api/activities").send({ title: t, startTime: s, endTime: e, kind: "routine", weekdays: wd })).body.activity.id;
    }
    ids.Evento = (await a.post("/api/activities").send({ title: "Evento", startTime: "20:00", kind: "event", eventDate: "2027-01-04" })).body.activity.id;
  });

  it("reordena trocando os horários e mantendo a duração", async () => {
    const r = await a.post("/api/activities/reorder").send({ day: "2027-01-04", ids: [ids.Treino, ids.Bíblia, ids.Café, ids.Evento] });
    expect(r.status).toBe(200);
    expect(await titles("2027-01-04")).toEqual(["06:30 Treino", "07:00 Bíblia", "08:00 Café", "20:00 Evento"]);
    // Café era seg/ter/qua: só a segunda mudou, a terça continua 07:00
    expect(await titles("2027-01-05")).toEqual(["07:00 Café"]);
  });

  it("recusa ordem incompleta", async () => {
    expect((await a.post("/api/activities/reorder").send({ day: "2027-01-04", ids: [ids.Treino] })).status).toBe(400);
  });

  it("move rotina para outro dia da semana e evento para outra data", async () => {
    expect((await a.post(`/api/activities/${ids.Bíblia}/move`).send({ from: "2027-01-04", to: "2027-01-07" })).status).toBe(200);
    expect(await titles("2027-01-07")).toContain("07:00 Bíblia");
    expect(await titles("2027-01-04")).not.toContain("07:00 Bíblia");
    await a.post(`/api/activities/${ids.Evento}/move`).send({ from: "2027-01-04", to: "2027-02-10" });
    expect(await titles("2027-02-10")).toContain("20:00 Evento");
    expect(await titles("2027-01-04")).not.toContain("20:00 Evento");
  });

  it("não move de um dia em que a atividade não acontece", async () => {
    expect((await a.post(`/api/activities/${ids.Treino}/move`).send({ from: "2027-01-06", to: "2027-01-07" })).status).toBe(400);
  });
});

describe("segurança", () => {
  it("recusa POST que não é JSON (CSRF)", async () => {
    const r = await request(app).post("/api/auth/login").type("form").send("email=a&password=b");
    expect(r.status).toBe(415);
  });

  it("cookie de sessão é httpOnly e SameSite", async () => {
    const r = await request(app).post("/api/auth/login").send({ email: "teste@email.com", pin: "123456" });
    expect(r.headers["set-cookie"][0]).toMatch(/HttpOnly/);
    expect(r.headers["set-cookie"][0]).toMatch(/SameSite=Lax/);
  });

  it("não aceita token forjado", async () => {
    const r = await request(app).get("/api/auth/me").set("Cookie", "lampada_session=abc.def.ghi");
    expect(r.status).toBe(401);
  });

  it("sair de todos os aparelhos derruba as outras sessões", async () => {
    const pc = request.agent(app);
    const cel = request.agent(app);
    await pc.post("/api/auth/register").send({ name: "S", email: "s@email.com", pin: "123456" });
    await cel.post("/api/auth/login").send({ email: "s@email.com", pin: "123456" });
    expect((await cel.get("/api/auth/me")).status).toBe(200);
    await pc.post("/api/auth/logout-all").set("X-Requested-With", "lampada");
    expect((await cel.get("/api/auth/me")).status).toBe(401);
  });

  it("trocar PIN mantém este aparelho e exige o PIN atual", async () => {
    const u = request.agent(app);
    await u.post("/api/auth/register").send({ name: "P", email: "p@email.com", pin: "123456" });
    expect((await u.post("/api/auth/pin").send({ current: "000000", next: "654321" })).status).toBe(400);
    expect((await u.post("/api/auth/pin").send({ current: "123456", next: "654321" })).status).toBe(200);
    expect((await u.get("/api/auth/me")).status).toBe(200);
    expect((await request(app).post("/api/auth/login").send({ email: "p@email.com", pin: "654321" })).status).toBe(200);
  });

  it("resposta não tem cabeçalho que revela o servidor e tem os de segurança", async () => {
    const r = await request(app).get("/api/health");
    expect(r.headers["x-powered-by"]).toBeUndefined();
    expect(r.headers["x-content-type-options"]).toBe("nosniff");
  });
});
