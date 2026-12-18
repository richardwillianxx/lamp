import { z } from "zod";

// Lê e valida as variáveis de ambiente uma vez. Se faltar algo, o servidor nem sobe.
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string({ error: "não configurado" }).min(1, "não configurado"),
  JWT_SECRET: z.string({ error: "não configurado" }).min(16, "muito curto (mínimo 16)"),
  PORT: z.coerce.number().int().default(3001),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(5),
  BCRYPT_COST: z.coerce.number().int().min(4).max(15).default(12),
  AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(10),
}).superRefine((env, ctx) => {
  if (env.NODE_ENV === "production" && env.JWT_SECRET.length < 32) {
    ctx.addIssue({ code: "custom", path: ["JWT_SECRET"], message: "Em produção o JWT_SECRET precisa ter 32+ caracteres" });
  }
});

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const r = schema.safeParse(env);
  if (!r.success) throw new Error("Configuração inválida: " + r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  return r.data;
}
