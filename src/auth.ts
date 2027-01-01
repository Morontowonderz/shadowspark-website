import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";
import { assignReferralCode } from "@/lib/referral";
import { authorizeCredentials } from "@/lib/auth/credentials";
import { isAppRole } from "@/lib/auth/authorization";

const githubId = process.env.GITHUB_CLIENT_ID;
const githubSecret = process.env.GITHUB_CLIENT_SECRET;
const googleId = process.env.GOOGLE_CLIENT_ID;
const googleSecret = process.env.GOOGLE_CLIENT_SECRET;

export const { auth, signIn, signOut, handlers } = NextAuth({
  ...authConfig,
  providers: [
    ...(process.env.OAUTH_ENABLED === "true" &&
      githubId?.trim() &&
      githubSecret?.trim()
      ? [GitHub({ clientId: githubId, clientSecret: githubSecret })]
      : []),
    ...(process.env.OAUTH_ENABLED === "true" &&
      googleId?.trim() &&
      googleSecret?.trim()
      ? [Google({ clientId: googleId, clientSecret: googleSecret })]
      : []),
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        handoff: { label: "Passkey handoff", type: "text" },
      },
      authorize: authorizeCredentials,
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account }) {
      // Only handle OAuth sign-ins here (Credentials handled by authorize above)
      if (!account || account.type !== "oauth") return true;

      const email = user.email;
      if (!email) return false;

      const providerAccountId = String(account.providerAccountId);
      const provider = account.provider; // "github" | "google"

      // Find or create the user, then link the OAuth account
      let dbUser = await prisma.user.findUnique({ where: { email } });

      if (!dbUser) {
        dbUser = await prisma.user.create({
          data: {
            email,
            name: user.name ?? null,
            // OAuth users have no password — empty string is a sentinel value
            // that will never match any bcrypt hash.
            password: "",
            role: "user",
          },
        });
        await assignReferralCode(dbUser.id);
      }

      // Link provider if not already linked
      const existing = await prisma.oAuthAccount.findUnique({
        where: { provider_providerAccountId: { provider, providerAccountId } },
      });
      if (!existing) {
        await prisma.oAuthAccount.create({
          data: { userId: dbUser.id, provider, providerAccountId },
        });
      }

      // Mutate the user object so the jwt callback gets the correct DB id
      user.id = dbUser.id;
      user.role = isAppRole(dbUser.role) ? dbUser.role : "user";

      return true;
    },
  },
});
