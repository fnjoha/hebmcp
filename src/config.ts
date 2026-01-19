import { z } from "zod";

const configSchema = z.object({
  HEB_STORE_ID: z.string().min(1),
  HEB_SHOPPING_CONTEXT: z.string().min(1),
  HEB_COOKIE_TSV: z.string().min(1)
});

export type HebConfig = {
  storeId: number;
  shoppingContext: string;
  cookieTsv: string;
};

export function loadConfig(env: NodeJS.ProcessEnv): HebConfig {
  const parsed = configSchema.parse(env);
  return {
    storeId: Number(parsed.HEB_STORE_ID),
    shoppingContext: parsed.HEB_SHOPPING_CONTEXT,
    cookieTsv: parsed.HEB_COOKIE_TSV
  };
}
