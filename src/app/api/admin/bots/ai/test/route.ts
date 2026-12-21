import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DEFAULT_MODEL_BY_PROVIDER,
  generateAiText,
  getAiConfigRaw,
  type AiProvider,
} from "@/lib/ai-client";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const existing = await getAiConfigRaw();

    const provider: AiProvider =
      body.provider === "gemini" || body.provider === "openai"
        ? body.provider
        : existing?.provider === "gemini"
          ? "gemini"
          : "openai";
    const model =
      typeof body.model === "string" && body.model.trim()
        ? body.model.trim()
        : existing?.model || DEFAULT_MODEL_BY_PROVIDER[provider];
    const apiKey =
      typeof body.apiKey === "string" && body.apiKey.trim()
        ? body.apiKey.trim()
        : existing?.apiKey?.trim() || "";

    if (!apiKey) {
      return NextResponse.json(
        { error: "테스트할 API 키를 입력하거나 먼저 저장해 주세요." },
        { status: 400 }
      );
    }

    const reply = await generateAiText({
      prompt: "연결 테스트입니다. '연결 정상'을 포함해 짧은 한국어 인사 1문장만 답해 주세요.",
      overrideConfig: { provider, apiKey, model },
      maxTokens: 60,
      temperature: 0.3,
    });

    return NextResponse.json({ ok: true, provider, model, reply });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "AI 연결 테스트 중 오류가 발생했습니다.";
    console.error("AI test error:", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
