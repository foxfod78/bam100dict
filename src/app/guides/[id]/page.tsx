import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { GuideDetailClient } from "@/components/GuideDetailClient";
import { isHtmlContent, sanitizeGuideHtml, stripHtmlToText } from "@/lib/html";
import { logAnalyticsEvent } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await prisma.guidePost.findUnique({
    where: { id },
    select: { title: true, content: true, isVisible: true },
  });
  if (!post || !post.isVisible) {
    return { title: "밤의 칼럼" };
  }
  const desc = stripHtmlToText(post.content).slice(0, 140);
  return {
    title: `${post.title} | 밤의 칼럼`,
    description: desc,
    alternates: { canonical: `/guides/${id}` },
    openGraph: {
      title: `${post.title} | 밤의 칼럼 - 밤의 백과`,
      description: desc,
      url: `/guides/${id}`,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: `${post.title} | 밤의 칼럼`,
      description: desc,
    },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const post = await prisma.guidePost.findUnique({
    where: { id },
    include: {
      author: {
        select: { id: true, nickname: true, level: true, titleName: true },
      },
      comments: {
        where: { isVisible: true, parentId: null },
        orderBy: { createdAt: "asc" },
        include: {
          author: {
            select: { id: true, nickname: true, level: true, titleName: true },
          },
          replies: {
            where: { isVisible: true },
            orderBy: { createdAt: "asc" },
            include: {
              author: {
                select: { id: true, nickname: true, level: true, titleName: true },
              },
            },
          },
        },
      },
    },
  });

  if (!post || (!post.isVisible && user?.role !== "ADMIN")) {
    notFound();
  }

  await prisma.guidePost.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });
  await logAnalyticsEvent("GUIDE_VIEW", id);

  const allCommentIds = post.comments.flatMap((c) => [c.id, ...c.replies.map((r) => r.id)]);

  let initialLiked = false;
  let initialLikedCommentIds: string[] = [];

  if (user) {
    const [postLike, commentLikes] = await Promise.all([
      prisma.guidePostLike.findUnique({
        where: { postId_userId: { postId: id, userId: user.id } },
      }),
      allCommentIds.length
        ? prisma.guideCommentLike.findMany({
            where: { userId: user.id, commentId: { in: allCommentIds } },
            select: { commentId: true },
          })
        : Promise.resolve([]),
    ]);
    initialLiked = Boolean(postLike);
    initialLikedCommentIds = commentLikes.map((l) => l.commentId);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <GuideDetailClient
        initialPost={{
          id: post.id,
          seqNo: post.seqNo,
          title: post.title,
          content: isHtmlContent(post.content) ? sanitizeGuideHtml(post.content) : post.content,
          imageUrl: post.imageUrl,
          isPinned: post.isPinned,
          isVisible: post.isVisible,
          likeCount: post.likeCount,
          viewCount: post.viewCount + 1,
          createdAt: post.createdAt.toISOString(),
          updatedAt: post.updatedAt.toISOString(),
          author: post.author,
          comments: post.comments.map((c) => ({
            id: c.id,
            content: c.content,
            likeCount: c.likeCount,
            createdAt: c.createdAt.toISOString(),
            updatedAt: c.updatedAt.toISOString(),
            author: c.author,
            replies: c.replies.map((r) => ({
              id: r.id,
              content: r.content,
              likeCount: r.likeCount,
              createdAt: r.createdAt.toISOString(),
              updatedAt: r.updatedAt.toISOString(),
              author: r.author,
            })),
          })),
        }}
        currentUser={
          user
            ? {
                id: user.id,
                nickname: user.nickname,
                role: user.role,
                level: user.level,
                titleName: user.titleName,
              }
            : null
        }
        initialLiked={initialLiked}
        initialLikedCommentIds={initialLikedCommentIds}
      />
    </div>
  );
}
