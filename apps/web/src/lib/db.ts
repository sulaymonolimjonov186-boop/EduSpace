import { PrismaClient } from "@prisma/client";
import Redis from "ioredis";
const g = globalThis as typeof globalThis & {
  db?: PrismaClient;
  cache?: Redis;
};
export const db = (g.db ??= new PrismaClient());
export const cache = process.env.REDIS_URL
  ? (g.cache ??= new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1 }))
  : null;
export const refresh = async () => {
  await cache?.publish("edu", "change").catch(() => {});
};
