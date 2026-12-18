import { beforeAll, afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { pool } from "../src/db.js";
import { migrate } from "../src/migrate.js";

beforeAll(async () => {
  await migrate();
  await pool.query("TRUNCATE users RESTART IDENTITY CASCADE");
});
afterAll(() => pool.end());

const agent = request.agent(app);

describe("conta", () => {
  it("cria conta, já logado, com categorias padrão", async () => {
    const r = await agent.post("/api/auth/register").send({ name: "Teste", email: "Teste@Email.com", password: "senha1234" });
    expect(r.status).toBe(201);
    expect(r.body.user.email).toBe("teste@email.com");
    const c = await agent.get("/api/categories");
    expect(c.body.categories.map((x: any) => x.name)).toContain("Espiritual");
  });

  it("não deixa repetir e-mail", async () => {
    const r = await request(app).post("/api/auth/register").send({ name: "X", email: "teste@email.com", password: "senha1234" });
    expect(r.status).toBe(409);
  });

  it("valida senha curta", async () => {
    const r = await request(app).post("/api/auth/register").send({ name: "X", email: "x@x.com", password: "123" });
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/8 caracteres/);
  });

  it("login errado e certo", async () => {
    expect((await request(app).post("/api/auth/login").send({ email: "teste@email.com", password: "errada123" })).status).toBe(401);
    expect((await request(app).post("/api/auth/login").send({ email: "teste@email.com", password: "senha1234" })).status).toBe(200);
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
    await other.post("/api/auth/register").send({ name: "Outro", email: "outro@email.com", password: "senha1234" });
    expect((await other.get("/api/activities")).body.activities).toHaveLength(0);
    expect((await other.patch(`/api/activities/${violino}`).send({ title: "hack" })).status).toBe(404);
    expect((await other.delete(`/api/activities/${violino}`)).status).toBe(404);
  });
});
