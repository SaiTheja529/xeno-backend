// prisma.config.ts (in project root)
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  // optional, but good to be explicit
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // read DATABASE_URL from .env
    url: env('DATABASE_URL'),
  },
});
