import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateLevel, getTitleByXp } from "@/lib/gamification";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: Request, { params }: RouteParams) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const kind = body.kind === "REVISION" ? "REVISION" : "TERM";
    const action = body.action === "REJECT" ? "REJECT" : "APPROVE";
    const rejectReason = String(body.rejectReason ?? "").trim() || null;

    if (kind === "TERM") {
      const term = await prisma.term.findUnique({
        where: { id },
        include: { author: true },
      });
      if (!term || term.status !== "PENDING") {
        return NextResponse.json({ error: "대기 중인 단어를 찾을 수 없습니다." }, { status: 404 });
      }

      if (action === "REJECT") {
        await prisma.term.update({
          where: { id },
          data: { status: "REJECTED", rejectReason, reviewerId: admin.id },
        });
        return NextResponse.json({ ok: true, status: "REJECTED" });
      }

      const nextXp = term.author.xp + 50;
      const nextApprovedCount = term.author.approvedTermCount + 1;
      const nextLevel = calculateLevel(nextXp, nextApprovedCount);
      const nextTitle = getTitleByXp(nextXp).name;

      await prisma.$transaction([
        prisma.term.update({
          where: { id },
          data: {
            status: "APPROVED",
            reviewerId: admin.id,
            approvedAt: new Date(),
            rejectReason: null,
          },
        }),
        prisma.user.update({
          where: { id: term.authorId },
          data: {
            xp: nextXp,
            approvedTermCount: nextApprovedCount,
            level: nextLevel,
            titleName: nextTitle,
          },
        }),
        prisma.xpLog.create({
          data: {
            userId: term.authorId,
            actionType: "TERM_APPROVED",
            amount: 50,
            refId: term.id,
          },
        }),
      ]);

      return NextResponse.json({ ok: true, status: "APPROVED" });
    } else {
      const rev = await prisma.termRevision.findUnique({
        where: { id },
        include: { proposer: true },
      });
      if (!rev || rev.status !== "PENDING") {
        return NextResponse.json({ error: "대기 중인 수정 제안을 찾을 수 없습니다." }, { status: 404 });
      }

      if (action === "REJECT") {
        await prisma.termRevision.update({
          where: { id },
          data: { status: "REJECTED", rejectReason, reviewerId: admin.id, reviewedAt: new Date() },
        });
        return NextResponse.json({ ok: true, status: "REJECTED" });
      }

      const nextXp = rev.proposer.xp + 30;
      const nextLevel = calculateLevel(nextXp, rev.proposer.approvedTermCount);
      const nextTitle = getTitleByXp(nextXp).name;

      await prisma.$transaction([
        prisma.termRevision.update({
          where: { id },
          data: { status: "APPROVED", reviewerId: admin.id, reviewedAt: new Date(), rejectReason: null },
        }),
        prisma.term.update({
          where: { id: rev.termId },
          data: {
            summary: rev.proposedSummary,
            description: rev.proposedDescription,
          },
        }),
        prisma.user.update({
          where: { id: rev.proposerId },
          data: {
            xp: nextXp,
            level: nextLevel,
            titleName: nextTitle,
          },
        }),
        prisma.xpLog.create({
          data: {
            userId: rev.proposerId,
            actionType: "REVISION_APPROVED",
            amount: 30,
            refId: rev.id,
          },
        }),
      ]);

      return NextResponse.json({ ok: true, status: "APPROVED" });
    }
  } catch (error) {
    console.error("Approval action error:", error);
    return NextResponse.json({ error: "승인/반려 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
