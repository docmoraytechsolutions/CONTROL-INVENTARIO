
import "dotenv/config";
import fs from "node:fs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../generated/prisma/client";

const sslConfig = process.env.DB_CA_CERT
  ? {
      ca: fs.readFileSync(process.env.DB_CA_CERT, "utf8"),
      rejectUnauthorized: true,
    }
  : {
      rejectUnauthorized: true,
    };

const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 5,
  ssl: sslConfig,
});

export const prisma = new PrismaClient({ adapter });
