import { describe, expect, it } from "vitest";
import { detachWeekday, normalizeActivity, occursOn, planMove, planReorder, type Activity } from "../../src/domain/activity.js";
import { addDays, fromMinutes, isValidDay, weekdayOf } from "../../src/domain/time.js";

const base: Activity = { id: 1, title: "X", categoryId: null, startTime: "08:00", endTime: null, kind: "routine", weekdays: [0], eventDate: null, position: 0 };
const act = (p: Partial<Activity>): Activity => ({ ...base, ...p });

describe("tempo", () => {
  it("dia da semana começa na segunda", () => {
    expect(weekdayOf("2027-01-04")).toBe(0);
    expect(weekdayOf("2027-01-10")).toBe(6);
  });
  it("valida datas de verdade", () => {
    expect(isValidDay("2027-02-29")).toBe(false);
    expect(isValidDay("2028-02-29")).toBe(true);
    expect(addDays("2027-12-31", 1)).toBe("2028-01-01");
  });
  it("horário não passa de 23:59", () => expect(fromMinutes(24 * 60 + 30)).toBe("23:59"));
});

describe("regras da atividade", () => {
  it("normaliza dias e limpa campos do outro tipo", () => {
    const n = normalizeActivity({ ...base, weekdays: [3, 1, 3], eventDate: "2027-01-01" });
    expect(n.weekdays).toEqual([1, 3]);
    expect(n.eventDate).toBeNull();
  });
  it("fim antes do início é erro", () => {
    expect(() => normalizeActivity({ ...base, endTime: "07:00" })).toThrow(/depois do início/);
  });
  it("evento acontece só na data", () => {
    const e = act({ kind: "event", weekdays: [], eventDate: "2027-01-04" });
    expect(occursOn(e, "2027-01-04")).toBe(true);
    expect(occursOn(e, "2027-01-11")).toBe(false);
  });
});

describe("mover", () => {
  it("rotina troca o dia da semana", () => {
    expect(planMove(act({ weekdays: [0, 2] }), "2027-01-04", "2027-01-05")).toEqual({ weekdays: [1, 2] });
  });
  it("se já acontece no destino, só sai da origem", () => {
    expect(planMove(act({ weekdays: [0, 1] }), "2027-01-04", "2027-01-05")).toEqual({ weekdays: [1] });
  });
  it("evento troca a data", () => {
    expect(planMove(act({ kind: "event", weekdays: [], eventDate: "2027-01-04" }), "2027-01-04", "2027-03-01")).toEqual({ eventDate: "2027-03-01" });
  });
  it("separar um dia da rotina", () => {
    const { remaining, copy } = detachWeekday(act({ weekdays: [0, 1, 2] }), 1);
    expect(remaining).toEqual([0, 2]);
    expect(copy.weekdays).toEqual([1]);
  });
});

describe("reordenar", () => {
  const items = [
    act({ id: 1, startTime: "06:00", endTime: "06:30" }),
    act({ id: 2, startTime: "07:00", endTime: "08:00" }),
    act({ id: 3, startTime: "09:00" }),
  ];
  it("troca os horários entre as posições e mantém a duração", () => {
    const ch = planReorder(items, [2, 1, 3]);
    expect(ch).toContainEqual({ id: 2, startTime: "06:00", endTime: "07:00", position: 0 });
    expect(ch).toContainEqual({ id: 1, startTime: "07:00", endTime: "07:30", position: 1 });
  });
  it("mesma ordem não muda horário", () => {
    expect(planReorder(items, [1, 2, 3]).every((c) => items.find((i) => i.id === c.id)!.startTime === c.startTime)).toBe(true);
  });
  it("ordem com id faltando ou repetido é erro", () => {
    expect(() => planReorder(items, [1, 2])).toThrow();
    expect(() => planReorder(items, [1, 1, 2])).toThrow();
  });
});
