import NextAuth from "next-auth";
import { JWT as DefaultJWT } from "next-auth/jwt";

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    accessToken?: string;
    accessTokenExpires?: number;
    error?: string;
    id?: string;
    organization_name?: string;
    first_name?: string;
    last_name?: string;
    phone_number?: string;
    country?: any;
    profile_picture?: string;
    role?: string;
  }
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      organization_name: string;
      first_name: string | null;
      last_name: string | null;
      email: string | null;
      phone_number: string;
      country?: {
        id: number;
        name: string;
        dial: string;
      };
      accessToken?: string;
      accessTokenExpires?: number;
      profile_picture?: string;
      role?: string;
    };
  }
  interface User extends AppUser {
    id: string;
    organization_name: string;
    first_name: string;
    last_name: string;
    email: string;
    phone_number: string;
    country?: {
      id: number;
      name: string;
      dial: string;
    };
    token?: string;
    profile_picture?: string;
    role?: string;
  }
}
