import { cookies } from "next/headers"
import { after } from "next/server"
import { cache } from "react"
import NextAuth from "next-auth"
import type { Account, Profile } from "next-auth"
import type { Provider } from "next-auth/providers"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/prisma"
import type { PrismaClient as PrismaClientModule } from "@/prisma/client/client"
import { sendAccountConnectedNotice, sendEmailChangedNotice } from "@/lib/email-notice"
import { EMAIL_SYNC_COOKIE, updateEmailFromGoogle } from "@/lib/email-sync"
import { toSessionUser } from "@/lib/session-user"
import { SOCIAL_PROVIDERS, callbackProvider, signInStatusPath, withSessionProvider } from "@/lib/sign-in-methods"
import {
  OTP_MAX_AGE_SECONDS,
  generateOtp,
  sendOtpVerificationRequest,
  withOtpGuard,
} from "@/lib/email-otp"
// import { saltAndHashPassword } from "@/utils/password"
// import { getUserFromDb } from "@/utils/db"
// import Credentials from "next-auth/providers/credentials"
import Nodemailer from "next-auth/providers/nodemailer"
import Google from "next-auth/providers/google"
import GitHub from "next-auth/providers/github"
// import Naver from "next-auth/providers/naver"
// import Kakao from "next-auth/providers/kakao"

declare module "next-auth" {
  interface User {
    id?: string;
    name?: string | null;
    email?: string | null;
    emailVerified?: Date | null;
    image?: string | null;
    createdAt?: Date | null;
    updatedAt?: Date | null;
    role?: string | null;
    nick?: string | null;
    photo?: string | null;
    bio?: string | null;
    url?: string | null;
    username?: string | null;
  }
  interface Session {
    provider?: string | null;
    user?: {
      id?: string;
      name?: string | null;
      email?: string | null;
      emailVerified?: Date | null;
      image?: string | null;
      createdAt?: Date | null;
      updatedAt?: Date | null;
      role?: string | null;
      nick?: string | null;
      photo?: string | null;
      bio?: string | null;
      url?: string | null;
      username?: string | null;
    }
  }
}

const providers: Provider[] = [
  // Credentials({
  //   credentials: {
  //     email: {},
  //     password: {},
  //   },
  //   authorize: async (credentials) => {
  //     let user = null
  //     const pwHash = saltAndHashPassword(credentials.password)
  //     user = await getUserFromDb(credentials.email, pwHash)
  //     if (!user) {
  //       throw new Error("Invalid credentials.")
  //     }
  //     return user
  //   },
  // }),
  Google,
  GitHub,
  // Naver,
  // Kakao,
  Nodemailer({
    server: process.env.EMAIL_SERVER,
    from: process.env.EMAIL_FROM,
    maxAge: OTP_MAX_AGE_SECONDS,
    generateVerificationToken: generateOtp,
    sendVerificationRequest: sendOtpVerificationRequest,
  }),
]

export const providerMap = providers
  .map((provider) => {
    if (typeof provider === "function") {
      const providerData = provider()
      return {
        ...providerData, 
        type: 'oauth', 
        id: providerData.id, 
        name: providerData.name, 
      }
    } else {
      return {
        ...provider, 
        type: provider.type, 
        id: provider.id, 
        name: provider.name, 
      }
    }
  })

// Finishes an email update started in the settings. Returns where to go next, or
// null when this is an ordinary sign-in.
async function finishEmailSync(account?: Account | null, profile?: Profile) {
  if (account?.provider !== "google") return null
  const cookieStore = await cookies()
  if (!cookieStore.has(EMAIL_SYNC_COOKIE)) return null
  cookieStore.delete(EMAIL_SYNC_COOKIE)

  const userId = (await nextAuth.auth())?.user?.id
  if (!userId) return null
  const { status, changed } = await updateEmailFromGoogle({
    userId,
    providerAccountId: account.providerAccountId,
    profile,
  })
  if (changed) after(() => sendEmailChangedNotice(changed).catch(console.error))
  return signInStatusPath(status)
}

const nextAuth = NextAuth((request) => {
  // This function runs once per request, so this describes the current sign-in.
  let isSigningUp = false

  return {
    debug: false,
    adapter: withSessionProvider(
      withOtpGuard(PrismaAdapter(prisma as PrismaClientModule), prisma.verificationToken),
      callbackProvider(request?.nextUrl.pathname),
    ),
    session: { strategy: "database" },
    providers,
    events: {
      // The profile starts out with what the provider knows about the user.
      async createUser({ user }) {
        isSigningUp = true
        await prisma.user.update({
          where: { id: user.id },
          data: { nick: user.name ?? null, photo: user.image ?? null },
        })
      },
      linkAccount({ user, account }) {
        // Signing up with a provider also links it, which is no news to anyone.
        const email = user.email
        if (isSigningUp || !email) return
        const provider = SOCIAL_PROVIDERS.find(({ id }) => id === account.provider)?.name ?? account.provider
        after(() => sendAccountConnectedNotice({ to: email, provider }).catch(console.error))
      },
    },
    callbacks: {
      async signIn({ account, profile }) {
        return (await finishEmailSync(account, profile)) ?? true
      },
      // `session` and `user` are whole database rows, including the session token.
      // Build the result from scratch so that only approved fields reach a client.
      session({ session, user }) {
        const { provider } = session as { provider?: string | null }
        return { user: toSessionUser(user), expires: session.expires, provider }
      },
    },
    theme: {
      colorScheme: 'dark',
      logo: 'https://authjs.dev/img/logo-sm.png',
    },
    pages: {
      signIn: '/auth/signin',
      // signOut: '/auth/signout',
      error: '/auth/error',
      verifyRequest: '/auth/verify-request',
      // newUser: '/auth/signup',
    },
  }
})

export const { handlers, signIn, signOut } = nextAuth

// Every call reads the session from the database, and one page calls this from
// its layout, header and content, so share the result within a request.
export const auth = cache(() => nextAuth.auth())
