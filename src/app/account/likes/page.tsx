import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AccountLikesClient } from "@/components/AccountLikesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "좋아요 | 계정 관리",
};

export default async function AccountLikesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [termLikes, storyLikes, guideLikes] = await Promise.all([
    prisma.termLike.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        term: {
          include: { category: { select: { name: true } } },
        },
      },
    }),
    prisma.storyPostLike.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { post: true },
    }),
    prisma.guidePostLike.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { post: true },
    }),
  ]);

  return (
    <AccountLikesClient
      likedTerms={termLikes
        .filter((l) => l.term.status === "APPROVED")
        .map((l) => ({
          id: l.term.id,
          word: l.term.word,
          summary: l.term.summary,
          categoryName: l.term.category.name,
          likeCount: l.term.likeCount,
          viewCount: l.term.viewCount,
        }))}
      likedStories={storyLikes
        .filter((l) => l.post.isVisible)
        .map((l) => ({
          id: l.post.id,
          seqNo: l.post.seqNo,
          title: l.post.title,
          likeCount: l.post.likeCount,
          viewCount: l.post.viewCount,
          createdAt: l.post.createdAt.toISOString(),
        }))}
      likedGuides={guideLikes
        .filter((l) => l.post.isVisible)
        .map((l) => ({
          id: l.post.id,
          seqNo: l.post.seqNo,
          title: l.post.title,
          likeCount: l.post.likeCount,
          viewCount: l.post.viewCount,
          createdAt: l.post.createdAt.toISOString(),
        }))}
    />
  );
}
