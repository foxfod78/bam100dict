import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PolicyType } from "@prisma/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawType = (searchParams.get("type") ?? "TERMS").toUpperCase();
  const type: PolicyType = rawType === "PRIVACY" ? "PRIVACY" : "TERMS";

  const policies = await prisma.policyDocument.findMany({
    where: {
      type,
      status: "PUBLISHED",
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      type: true,
      version: true,
      title: true,
      content: true,
      publishedAt: true,
    },
  });

  return NextResponse.json({
    policies,
    latest: policies[0] ?? null,
  });
}
