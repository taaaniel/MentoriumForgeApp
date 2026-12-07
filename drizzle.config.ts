import { defineConfig } from 'drizzle-kit';

/** Generates SQL migrations for expo-sqlite: `npm run db:generate`. */
export default defineConfig({
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/data/db/schema.ts',
  out: './src/data/db/migrations',
});
