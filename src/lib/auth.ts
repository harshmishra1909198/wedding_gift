import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { checkRateLimit } from "@/lib/rate-limit";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation";
import { getFeatureFlags } from "@/lib/feature-flags";

declare module "next-auth" {
  interface User {
    role: UserRole;
    businessName?: string | null;
  }
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: UserRole;
      businessName?: string | null;
      image?: string | null;
    };
  }
}

const flags = getFeatureFlags();

const providers: any[] = [
  Credentials({
    name: "Email & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" }
    },
    async authorize(credentials) {
      const parsed = loginSchema.safeParse(credentials);
      if (!parsed.success) return null;
      if (!checkRateLimit(`login:${parsed.data.email}`, 10, 60_000).allowed) return null;

      const user = await prisma.user.findUnique({
        where: { email: parsed.data.email }
      });
      if (!user || !user.passwordHash || !user.isActive) return null;

      const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!isValid) return null;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        role: user.role,
        businessName: user.businessName
      };
    }
  })
];

if (flags.googleOAuth) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60 // 7 days
  },
  pages: {
    signIn: "/login",
    error: "/login"
  },
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        const existing = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() }
        });
        if (!existing) {
          const created = await prisma.user.create({
            data: {
              email: user.email.toLowerCase(),
              name: user.name || "GiftSetu User",
              image: user.image,
              role: UserRole.COUPLE
            }
          });
          user.id = created.id;
          user.role = created.role;
        } else {
          if (!existing.isActive) return false;
          user.id = existing.id;
          user.role = existing.role;
          user.businessName = existing.businessName;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.businessName = user.businessName ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? token.sub ?? "");
        session.user.role = (token.role as UserRole) ?? UserRole.COUPLE;
        session.user.businessName = (token.businessName as string | null) ?? null;
      }
      return session;
    }
  }
});

export async function requireAuth() {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Unauthorized", status: 401 as const, session: null };
  }
  const currentUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true, role: true } });
  if (!currentUser?.isActive) return { error: "Account unavailable", status: 401 as const, session: null };
  session.user.role = currentUser.role;
  return { error: null, status: 200 as const, session };
}

export async function requireRole(allowedRoles: UserRole[]) {
  const res = await requireAuth();
  if (res.error || !res.session) return res;
  if (!allowedRoles.includes(res.session.user.role)) {
    return { error: "Forbidden: insufficient permissions", status: 403 as const, session: null };
  }
  return res;
}

export async function canManageEvent(userId: string, role: UserRole, eventId: string): Promise<boolean> {
  if (role === UserRole.SUPER_ADMIN) return true;
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: {
      ownerId: true,
      plannerId: true,
      members: {
        where: { userId },
        select: { role: true, canEditWishlist: true }
      }
    }
  });
  if (!event) return false;
  if (event.ownerId === userId || event.plannerId === userId) return true;
  return event.members.some((m) => m.role === "OWNER" || m.role === "CO_HOST" || m.role === "PLANNER");
}
