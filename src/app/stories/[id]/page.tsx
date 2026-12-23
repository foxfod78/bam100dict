import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { STORY_VISITOR_COOKIE } from "@/lib/story";
import { StoryDetailClient } from "@/components/StoryDetailClient";
import { logAnalyticsEvent } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await prisma.storyPost.findUnique({
    where: { id },
    select: { title: true, content: true, isVisible: true },
  });
  if (!post || !post.isVisible) {
    return { title: "밤의 이야기" };
  }
  const desc = post.content.replace(/\s+/g, " ").trim().slice(0, 140);
  return {
    title: `${post.title} | 밤의 이야기`,
    description: desc,
    alternates: { canonical: `/stories/${id}` },
    openGraph: {
      title: `${post.title} | 밤의 이야기 - 밤의 백과`,
      description: desc,
      url: `/stories/${id}`,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: `${post.title} | 밤의 이야기`,
      description: desc,
    },
  };
}

export default async function StoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const visitorKey = cookieStore.get(STORY_VISITOR_COOKIE)?.value || null;

  const post = await prisma.storyPost.findUnique({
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

  await prisma.storyPost.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });
  await logAnalyticsEvent("STORY_VIEW", id);

  const allCommentIds = post.comments.flatMap((c) => [c.id, ...c.replies.map((r) => r.id)]);

  let initialLiked = false;
  let initialLikedCommentIds: string[] = [];

  if (user) {
    const [postLike, commentLikes] = await Promise.all([
      prisma.storyPostLike.findUnique({
        where: { postId_userId: { postId: id, userId: user.id } },
      }),
      allCommentIds.length
        ? prisma.storyCommentLike.findMany({
            where: { userId: user.id, commentId: { in: allCommentIds } },
            select: { commentId: true },
          })
        : Promise.resolve([]),
    ]);
    initialLiked = Boolean(postLike);
    initialLikedCommentIds = commentLikes.map((l) => l.commentId);
  } else if (visitorKey) {
    const [postLike, commentLikes] = await Promise.all([
      prisma.storyPostLike.findUnique({
        where: { postId_visitorKey: { postId: id, visitorKey } },
      }),
      allCommentIds.length
        ? prisma.storyCommentLike.findMany({
            where: { visitorKey, commentId: { in: allCommentIds } },
            select: { commentId: true },
          })
        : Promise.resolve([]),
    ]);
    initialLiked = Boolean(postLike);
    initialLikedCommentIds = commentLikes.map((l) => l.commentId);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <StoryDetailClient
        initialPost={{
          id: post.id,
          seqNo: post.seqNo,
          title: post.title,
          content: post.content,
          imageUrl: post.imageUrl,
          isPinned: post.isPinned,
          isVisible: post.isVisible,
          likeCount: post.likeCount,
          viewCount: post.viewCount + 1,
          createdAt: post.createdAt.toISOString(),
          updatedAt: post.updatedAt.toISOString(),
          isAnonymous: !post.authorId,
          author: post.author,
          comments: post.comments.map((c) => ({
            id: c.id,
            content: c.content,
            likeCount: c.likeCount,
            createdAt: c.createdAt.toISOString(),
            updatedAt: c.updatedAt.toISOString(),
            isAnonymous: !c.authorId,
            author: c.author,
            replies: c.replies.map((r) => ({
              id: r.id,
              content: r.content,
              likeCount: r.likeCount,
              createdAt: r.createdAt.toISOString(),
              updatedAt: r.updatedAt.toISOString(),
              isAnonymous: !r.authorId,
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
