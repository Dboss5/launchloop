import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import type { Adapter, AdapterUser } from "next-auth/adapters";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { PrismaClient } from "@/generated/prisma/client";
import { authProviders, isDemo } from "./config";
import { db } from "./db";
import { DEMO_USER_ID } from "./demo/constants";
import { uniqueSlug } from "./slug";

function adapterFor(prisma: PrismaClient): Adapter {
  // The adapter only touches models this schema shares with Auth.js.
  const base = PrismaAdapter(prisma as unknown as Parameters<typeof PrismaAdapter>[0]);
  return {
    ...base,
    async createUser(user) {
      const handle = await uniqueSlug(
        user.name || "maker",
        async (slug) => Boolean(await prisma.user.findUnique({ where: { handle: slug } })),
        "maker",
      );
      const { name, email, emailVerified, image } = user;
      return (await prisma.user.create({ data: { name, email, emailVerified, image, handle } })) as AdapterUser;
    },
  };
}

function providers(): Provider[] {
  const list: Provider[] = [];
  if (authProviders.github) list.push(GitHub);
  if (authProviders.google) list.push(Google);
  // Signs everyone in as one fictional maker. Only exists while there is no real database.
  if (isDemo) {
    list.push(Credentials({ id: "demo", name: "Demo", credentials: {}, authorize: () => ({ id: DEMO_USER_ID }) }));
  }
  return list;
}

export const { handlers, auth, signIn, signOut } = NextAuth(async () => ({
  adapter: adapterFor(await db()),
  session: { strategy: "jwt" },
  trustHost: true,
  pages: { signIn: "/signin" },
  providers: providers(),
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
}));

export const getViewer = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return null;
  const prisma = await db();
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, handle: true, image: true, email: true, peerPoints: true },
  });
  if (!user) return null;
  const admins = (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  const { email, ...rest } = user;
  return { ...rest, isAdmin: Boolean(email && admins.includes(email.toLowerCase())) };
});

export type Viewer = NonNullable<Awaited<ReturnType<typeof getViewer>>>;

export async function requireViewer(next: string) {
  return (await getViewer()) ?? redirect(`/signin?next=${encodeURIComponent(next)}`);
}
