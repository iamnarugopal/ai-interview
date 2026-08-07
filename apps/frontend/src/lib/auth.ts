import CredentialsProvider from "next-auth/providers/credentials";
import { NextAuthOptions } from "next-auth";

type DecodedToken = {
  exp: number;
};

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: {},
        password: {},
        recaptcha_token: {},
        remember: {},
        role: {},
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Missing credentials");
        }
        const isCandidate = credentials.role === "candidate";

        const endpoint = isCandidate
          ? `${process.env.NEXT_PUBLIC_API_BASEPATH}/candidate/login`
          : `${process.env.NEXT_PUBLIC_API_BASEPATH}/auth/login`;

        const body = {
          email: credentials?.email,
          password: credentials.password,
          recaptcha_token: credentials?.recaptcha_token,
          remember: credentials?.remember,
        };
        const res = await fetch(endpoint, {
          method: "POST",
          body: JSON.stringify(body),
          headers: {
            "Content-Type": "application/json",
          },
        });
        const data = await res.json();
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || "Login failed");
        }
        return {
          ...data.data,
          id: String(data.data.id),
          role: credentials.role,
        };
      },
    }),
  ],

  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/company/login",
  },

  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
        token.organization_name = user.organization_name;
        token.first_name = user.first_name;
        token.last_name = user.last_name;
        token.email = user.email;
        token.phone_number = user.phone_number;
        token.country = user.country;
        token.accessToken = user.token;
        token.profile_picture = user.profile_picture;

        try {
          if (user.token) {
            const decoded: DecodedToken = JSON.parse(
              Buffer.from(user.token.split(".")[1], "base64").toString(),
            );
            token.accessTokenExpires = decoded.exp * 1000;
          }
        } catch (e) {
          // Set expiry to 24 hours from now if decoding fails
          console.error("Failed to decode token:", e);
          token.accessTokenExpires = Date.now() + 24 * 60 * 60 * 1000;
        }
        // Return early on fresh login - don't check expiry yet
        return token;
      }
      if (trigger === "update" && session?.user) {
        token.first_name = session.user.first_name;
        token.last_name = session.user.last_name;
        token.organization_name = session.user.organization_name;
        token.phone_number = session.user.phone_number;
        token.profile_picture = session.user.profile_picture;
        token.country = session.user.country;
      }
      // Expiry checking is handled by middleware/proxy, not here
      return token;
    },

    async session({ session, token }) {
      // Ensure session.user exists and is populated with token data
      if (token) {
        session.user = {
          id: token.id as string,
          organization_name: token.organization_name as string,
          first_name: token.first_name as string,
          last_name: token.last_name as string,
          email: token.email as string,
          phone_number: token.phone_number as string,
          country: token.country as {
            id: number;
            name: string;
            dial: string;
          },
          accessToken: token.accessToken as string,
          profile_picture: token.profile_picture as string,
          accessTokenExpires: token.accessTokenExpires as number,
          role: token.role as "company" | "candidate",
        };
      }
      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
};
