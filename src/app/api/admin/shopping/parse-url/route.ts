import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createCoupangDeeplink, fetchCoupangProductMeta } from "@/lib/coupang";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const url = String(body.url ?? "").trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json({ error: "올바른 쿠팡 상품 URL을 입력해주세요." }, { status: 400 });
    }

    const [deeplinkResult, metaResult] = await Promise.allSettled([
      createCoupangDeeplink(url),
      fetchCoupangProductMeta(url),
    ]);

    const meta =
      metaResult.status === "fulfilled"
        ? metaResult.value
        : {
            productId: null,
            title: "",
            imageUrl: "",
            price: 0,
            fetchWarning: "상품 메타 정보를 불러오지 못했습니다. 직접 입력해주세요.",
          };

    if (deeplinkResult.status === "rejected") {
      const errMsg =
        deeplinkResult.reason instanceof Error
          ? deeplinkResult.reason.message
          : "딥링크 생성에 실패했습니다.";
      return NextResponse.json(
        {
          error: errMsg,
          meta,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      affiliateUrl: deeplinkResult.value.shortenUrl,
      originUrl: deeplinkResult.value.landingUrl || url,
      quota: deeplinkResult.value.quota,
      meta,
    });
  } catch (error) {
    console.error("Parse Coupang URL error:", error);
    return NextResponse.json({ error: "URL 분석 중 오류가 발생했습니다." }, { status: 500 });
  }
}
