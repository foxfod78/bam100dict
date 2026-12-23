import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { searchCoupangProducts } from "@/lib/coupang";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const keyword = String(body.keyword ?? "").trim();
    const limit = Number(body.limit ?? 10);

    if (!keyword) {
      return NextResponse.json({ error: "검색 키워드를 입력해주세요." }, { status: 400 });
    }

    const result = await searchCoupangProducts(keyword, Number.isFinite(limit) ? limit : 10);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "쿠팡 상품 검색에 실패했습니다.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
