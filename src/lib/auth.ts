import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

const COOKIE_NAME = "adult_dict_session";
const ADULT_COOKIE_NAME = "adult_verified_gate";

function getSecretKey() {
  const secret = process.env.AUTH_SECRET || "dev-secret-change-this-in-production-32chars-min";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  role: "USER" | "ADMIN";
  nickname: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId === "string" &&
      (payload.role === "USER" || payload.role === "ADMIN") &&
      typeof payload.nickname === "string"
    ) {
      return {
        userId: payload.userId,
        role: payload.role,
        nickname: payload.nickname,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = await createSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      nickname: true,
      avatarUrl: true,
      role: true,
      status: true,
      xp: true,
      level: true,
      approvedTermCount: true,
      titleName: true,
      isAdultVerified: true,
    },
  });

  if (!user || user.status !== "ACTIVE") return null;
  return user;
}

export async function isAdultGatePassed(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(ADULT_COOKIE_NAME)?.value === "true";
}

export const ADULT_GATE_COOKIE = ADULT_COOKIE_NAME;
