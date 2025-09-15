import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).optional(),
  MONGO_URL: z.string().url().optional(),
  MONGODB_URI: z.string().url().optional(),
  DB_NAME: z.string().optional(),
  JWT_SECRET: z.string().min(1).optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().optional(),
  CORS_ORIGINS: z.string().optional(),
  AI_TUTOR_MOCK: z.enum(['0', '1']).optional(),
});

export const env = EnvSchema.parse(process.env);
export type Env = z.infer<typeof EnvSchema>;


