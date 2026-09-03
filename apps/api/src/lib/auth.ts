import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { prisma } from './prisma'
import { webOrigins, authBaseURL, useCrossSiteCookies } from './config'

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  secret: process.env.BETTER_AUTH_SECRET ?? 'betterauth_secret_vistto_2026',
  baseURL: authBaseURL,
  trustedOrigins: webOrigins,
  // Cross-site so em deploy; em local o padrao (SameSite=Lax) e o correto.
  advanced: useCrossSiteCookies
    ? { defaultCookieAttributes: { sameSite: 'none' as const, secure: true } }
    : {},
})
