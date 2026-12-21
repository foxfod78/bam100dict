import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  DEFAULT_MODEL_BY_PROVIDER,
  ensureAiConfigTable,
  getAiConfigPublic,
  getAiConfigRaw,
  type AiProvider,
} from "@/lib/ai-client";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const config = await getAiConfigPublic();
  return NextResponse.json({ config });
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const existing = await getAiConfigRaw();

    const provider: AiProvider = body.provider === "gemini" ? "gemini" : "openai";
    const model =
      typeof body.model === "string" && body.model.trim()
        ? body.model.trim()
        : DEFAULT_MODEL_BY_PROVIDER[provider];
    const systemTone =
      typeof body.systemTone === "string" ? body.systemTone.trim().slice(0, 1000) : "";
    const isEnabled = Boolean(body.isEnabled);

    let nextApiKey = existing?.apiKey ?? null;
    if (body.clearApiKey === true) {
      nextApiKey = null;
    } else if (typeof body.apiKey === "string" && body.apiKey.trim()) {
      nextApiKey = body.apiKey.trim();
    }

    if (isEnabled && (!nextApiKey || !nextApiKey.trim())) {
      return NextResponse.json(
        { error: "AI 연동을 활성화하려면 API 키를 입력해야 합니다." },
        { status: 400 }
      );
    }

    await ensureAiConfigTable();
    await prisma.aiIntegrationConfig.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        provider,
        apiKey: nextApiKey,
        model,
        systemTone: systemTone || null,
        isEnabled,
      },
      update: {
        provider,
        apiKey: nextApiKey,
        model,
        systemTone: systemTone || null,
        isEnabled,
      },
    });

    const config = await getAiConfigPublic();
    return NextResponse.json({ config });
  } catch (error) {
    console.error("Update AI config error:", error);
    return NextResponse.json({ error: "AI 설정 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
