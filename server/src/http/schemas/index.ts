import { z } from "zod";
import { TIME_RE, isValidDay } from "../../domain/time.js";

// Formato dos dados que chegam pela API. As regras de negócio ficam no domínio.
export const id = z.coerce.number().int().positive("Id inválido");
export const day = z.string().refine(isValidDay, "Data inválida (use AAAA-MM-DD)");
export const time = z.string().regex(TIME_RE, "Horário inválido (use HH:MM)");
export const weekday = z.number().int().min(0).max(6);
export const weekdays = z.array(weekday).max(7);

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Informe seu nome").max(80),
  email: z.string().trim().toLowerCase().email("E-mail inválido").max(200),
  pin: z.string().max(20),
});
export const loginSchema = z.object({ email: z.string().max(200), pin: z.string().max(200) });
export const profileSchema = z.object({ name: z.string().trim().min(1, "Informe seu nome").max(80).optional(), theme: z.enum(["light", "dark", "system"]).optional() });
export const pinSchema = z.object({ current: z.string().max(200), next: z.string().max(20) });

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida");
export const categorySchema = z.object({
  name: z.string().trim().min(1, "Dê um nome").max(40),
  color,
  icon: z.string().trim().min(1).max(32).default("tag"),
});
export const categoryPatchSchema = categorySchema.partial();

export const activitySchema = z.object({
  title: z.string().trim().min(1, "Dê um nome").max(120),
  categoryId: id.nullable().default(null),
  startTime: time,
  endTime: time.nullable().default(null),
  kind: z.enum(["routine", "event"]),
  weekdays: weekdays.default([]),
  eventDate: day.nullable().default(null),
  position: z.number().int().min(0).max(10_000).optional(),
});
export const activityPatchSchema = z.object({
  title: z.string().trim().min(1, "Dê um nome").max(120),
  categoryId: id.nullable(),
  startTime: time,
  endTime: time.nullable(),
  kind: z.enum(["routine", "event"]),
  weekdays,
  eventDate: day.nullable(),
  position: z.number().int().min(0).max(10_000),
}).partial();

export const copyDaySchema = z.object({ from: weekday, to: weekdays.min(1), mode: z.enum(["replace", "merge"]) });
export const moveSchema = z.object({ from: day, to: day });
export const reorderSchema = z.object({ day, ids: z.array(id).min(1).max(200) });
export const rangeSchema = z.object({ from: day, to: day });
export const statusSchema = z.object({ day, status: z.enum(["done", "late"]).nullable() });
