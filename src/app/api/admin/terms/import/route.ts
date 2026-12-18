import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CategoryTargetType, ContentStatus } from "@prisma/client";

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field.trim());
        field = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (ch === "\n") {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  return rows;
}

function normalizeWord(word: string): string {
  return word
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .trim();
}

const CATEGORY_MAP: Record<string, { slug: string; name: string; description: string; sortOrder: number }> = {
  "성관계·체위": { slug: "intimacy", name: "성관계 / 체위", description: "관계와 관련된 기본 용어와 표현", sortOrder: 1 },
  "성관계 / 체위": { slug: "intimacy", name: "성관계 / 체위", description: "관계와 관련된 기본 용어와 표현", sortOrder: 1 },
  "성인용품": { slug: "toys", name: "성인용품", description: "용품 명칭, 소재, 사용 관련 용어", sortOrder: 2 },
  "성인업소·문화": { slug: "culture", name: "성인업소 / 문화", description: "업소 형태 및 관련 은어 개념 풀이", sortOrder: 3 },
  "성인업소 / 문화": { slug: "culture", name: "성인업소 / 문화", description: "업소 형태 및 관련 은어 개념 풀이", sortOrder: 3 },
  "은어·신조어": { slug: "slang", name: "은어 / 신조어", description: "커뮤니티와 일상에서 쓰이는 성인 은어", sortOrder: 4 },
  "은어 / 신조어": { slug: "slang", name: "은어 / 신조어", description: "커뮤니티와 일상에서 쓰이는 성인 은어", sortOrder: 4 },
  "법·윤리": { slug: "legal-ethics", name: "법 · 윤리", description: "성인 인증, 동의, 디지털 성범죄 예방 등 법·윤리 용어", sortOrder: 5 },
  "건강·안전": { slug: "health-safety", name: "건강 · 안전", description: "피임, 성 건강, 위생 및 예방 의학 상식", sortOrder: 6 },
  "신체·해부": { slug: "body-anatomy", name: "신체 · 해부", description: "신체 구조와 생리적 반응에 대한 정확한 이해", sortOrder: 7 },
};

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "CSV 파일을 선택해 주세요." }, { status: 400 });
    }

    const raw = (await file.text()).replace(/^\uFEFF/, "");
    const rows = parseCsv(raw);
    if (rows.length < 2) {
      return NextResponse.json({ error: "등록할 데이터 행이 없습니다." }, { status: 400 });
    }

    const dataRows = rows.slice(1);
    const existingCategories = await prisma.category.findMany({
      where: { targetType: CategoryTargetType.TERM },
    });
    const catBySlug = new Map(existingCategories.map((c) => [c.slug, c.id]));

    const existingTerms = await prisma.term.findMany({ select: { word: true } });
    const existingNormSet = new Set(existingTerms.map((t) => normalizeWord(t.word)));
    const existingExactSet = new Set(existingTerms.map((t) => t.word.trim().toLowerCase()));

    let inserted = 0;
    let skipped = 0;

    for (let i = 0; i < dataRows.length; i++) {
      const [wordRaw, catRaw, summaryRaw, descRaw, exampleRaw] = dataRows[i];
      const word = (wordRaw ?? "").trim();
      const catName = (catRaw ?? "").trim();
      const summary = (summaryRaw ?? "").trim();
      const description = (descRaw ?? "").trim();
      const example = (exampleRaw ?? "").trim() || null;

      if (!word || !summary || !description) {
        skipped++;
        continue;
      }

      const norm = normalizeWord(word);
      if (existingExactSet.has(word.toLowerCase()) || existingNormSet.has(norm)) {
        skipped++;
        continue;
      }

      const mapped = CATEGORY_MAP[catName] ?? {
        slug: `cat-${Buffer.from(catName || "etc").toString("hex").slice(0, 8)}`,
        name: catName || "기타",
        description: `${catName || "기타"} 관련 용어`,
        sortOrder: 99,
      };

      let categoryId = catBySlug.get(mapped.slug);
      if (!categoryId) {
        const createdCat = await prisma.category.upsert({
          where: { targetType_slug: { targetType: CategoryTargetType.TERM, slug: mapped.slug } },
          update: {},
          create: {
            targetType: CategoryTargetType.TERM,
            slug: mapped.slug,
            name: mapped.name,
            description: mapped.description,
            sortOrder: mapped.sortOrder,
            isActive: true,
          },
        });
        categoryId = createdCat.id;
        catBySlug.set(mapped.slug, categoryId);
      }

      await prisma.term.create({
        data: {
          word,
          categoryId,
          summary,
          description,
          example,
          status: ContentStatus.APPROVED,
          authorId: user.id,
          reviewerId: user.id,
          approvedAt: new Date(),
        },
      });

      existingNormSet.add(norm);
      existingExactSet.add(word.toLowerCase());
      inserted++;
    }

    const totalApproved = await prisma.term.count({ where: { status: ContentStatus.APPROVED } });
    return NextResponse.json({
      totalRows: dataRows.length,
      inserted,
      skipped,
      totalApproved,
    });
  } catch (error) {
    console.error("Admin CSV import error:", error);
    return NextResponse.json({ error: "CSV 등록 중 오류가 발생했습니다." }, { status: 500 });
  }
}
