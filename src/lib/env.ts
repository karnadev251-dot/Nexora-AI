import { z } from "zod";

const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());
const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.preprocess((v) => (v === "" ? undefined : v), z.string().url().optional()),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optional,
  SUPABASE_SERVICE_ROLE_KEY: optional,
  NEXT_PUBLIC_SITE_URL: optional,
  NEXT_PUBLIC_GOOGLE_AUTH: optional,
  OPENAI_API_KEY: optional,
  OPENAI_MODEL: optional,
});

export const env = schema.parse(process.env);
export const services = {
  database: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  ai: Boolean(env.OPENAI_API_KEY && env.OPENAI_MODEL),
};
