import { prisma } from "./prisma";

export type AiProvider = "openai" | "gemini";

export const DEFAULT_MODEL_BY_PROVIDER: Record<AiProvider, string> = {
  openai: "gpt-4o-mini",
  gemini: "gemini-2.0-flash",
};

export interface AiConfigPublic {
  provider: AiProvider;
  model: string;
  systemTone: string;
  isEnabled: boolean;
  hasApiKey: boolean;
  maskedApiKey: string;
  updatedAt: string | null;
}

export function maskApiKey(key: string | null | undefined): string {
  if (!key) return "";
  const trimmed = key.trim();
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export async function ensureAiConfigTable() {
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "ai_integration_configs" (
        "id" TEXT NOT NULL,
        "provider" TEXT NOT NULL DEFAULT 'openai',
        "api_key" TEXT,
        "model" TEXT NOT NULL DEFAULT 'gpt-4o-mini',
        "system_tone" TEXT,
        "is_enabled" BOOLEAN NOT NULL DEFAULT false,
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "ai_integration_configs_pkey" PRIMARY KEY ("id")
      );
    `);
  } catch (err) {
    console.error("ensureAiConfigTable error:", err);
  }
}

export async function getAiConfigRaw() {
  try {
    return await prisma.aiIntegrationConfig.findUnique({ where: { id: "default" } });
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === "P2021") {
      await ensureAiConfigTable();
      try {
        return await prisma.aiIntegrationConfig.findUnique({ where: { id: "default" } });
      } catch {
        return null;
      }
    }
    console.error("getAiConfigRaw error:", err);
    return null;
  }
}

export async function getAiConfigPublic(): Promise<AiConfigPublic> {
  const row = await getAiConfigRaw();
  const provider: AiProvider = row?.provider === "gemini" ? "gemini" : "openai";
  return {
    provider,
    model: row?.model || DEFAULT_MODEL_BY_PROVIDER[provider],
    systemTone: row?.systemTone || "",
    isEnabled: Boolean(row?.isEnabled),
    hasApiKey: Boolean(row?.apiKey && row.apiKey.trim()),
    maskedApiKey: maskApiKey(row?.apiKey),
    updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
  };
}

export async function generateAiText({
  prompt,
  systemPrompt,
  overrideConfig,
  maxTokens = 700,
  temperature = 0.85,
}: {
  prompt: string;
  systemPrompt?: string;
  overrideConfig?: {
    provider: AiProvider;
    apiKey: string;
    model: string;
  };
  maxTokens?: number;
  temperature?: number;
}): Promise<string> {
  const row = overrideConfig ? null : await getAiConfigRaw();
  const provider: AiProvider =
    overrideConfig?.provider ?? (row?.provider === "gemini" ? "gemini" : "openai");
  const apiKey = (overrideConfig?.apiKey ?? row?.apiKey ?? "").trim();
  const model = (
    overrideConfig?.model ??
    row?.model ??
    DEFAULT_MODEL_BY_PROVIDER[provider]
  ).trim();

  if (!overrideConfig && !row?.isEnabled) {
    throw new Error("AI 연동이 비활성화되어 있습니다.");
  }
  if (!apiKey) {
    throw new Error("AI API 키가 설정되지 않았습니다.");
  }

  const baseTone = row?.systemTone?.trim();
  const finalSystem = [
    systemPrompt ||
      "당신은 성인 백과·커뮤니티 사이트 '밤의 백과'의 자연스럽고 센스 있는 한국어 작성자입니다. HTML 태그 없이 일반 텍스트만 작성하고, 선정적·불법적 묘사는 피하세요.",
    baseTone ? `추가 톤/지침: ${baseTone}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    if (provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const isGemma = model.toLowerCase().startsWith("gemma");
      const requestBody = isGemma
        ? {
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `[역할 및 작성 지침]\n${finalSystem}\n\n[요청]\n${prompt}`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature,
              maxOutputTokens: maxTokens,
            },
          }
        : {
            systemInstruction: {
              parts: [{ text: finalSystem }],
            },
            contents: [
              {
                role: "user",
                parts: [{ text: prompt }],
              },
            ],
            generationConfig: {
              temperature,
              maxOutputTokens: maxTokens,
            },
          };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(requestBody),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg = data?.error?.message || `Gemini API 오류 (HTTP ${res.status})`;
        throw new Error(errMsg);
      }

      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p?.text || "")
          .join("")
          .trim() || "";
      if (!text) {
        throw new Error("Gemini 응답이 비어 있습니다.");
      }
      return text;
    }

    // OpenAI compatible chat completions
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: finalSystem },
          { role: "user", content: prompt },
        ],
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = data?.error?.message || `OpenAI API 오류 (HTTP ${res.status})`;
      throw new Error(errMsg);
    }

    const text = String(data?.choices?.[0]?.message?.content ?? "").trim();
    if (!text) {
      throw new Error("OpenAI 응답이 비어 있습니다.");
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

export function stripHtmlTags(text: string): string {
  return text.replace(/<[^>]*>/g, "").trim();
}

export function parseJsonPost(raw: string): { title: string; content: string } | null {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    const title = stripHtmlTags(String(parsed.title ?? "")).slice(0, 100);
    const content = stripHtmlTags(String(parsed.content ?? "")).slice(0, 4000);
    if (!title || !content) return null;
    return { title, content };
  } catch {
    return null;
  }
}
