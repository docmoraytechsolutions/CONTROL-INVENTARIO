import "dotenv/config";
import { defineConfig } from "prisma/config";

const databaseUrl = new URL(
  `mysql://${encodeURIComponent(process.env.DB_USER ?? "")}:${encodeURIComponent(process.env.DB_PASSWORD ?? "")}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`
);

databaseUrl.searchParams.set("sslaccept", "strict");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl.toString(),
  },
});