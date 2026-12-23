import "server-only";
import { createClient } from "./db-client";
import type { PrismaClient } from "@/generated/prisma/client";

const store = globalThis as unknown as { prisma?: Promise<PrismaClient> };

/** Shared client. Async because demo mode has to migrate and seed before first use. */
export function db(): Promise<PrismaClient> {
  store.prisma ??= createClient().catch((error) => {
    store.prisma = undefined;
    throw error;
  });
  return store.prisma;
}
