import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AccountPostsClient } from "@/components/AccountPostsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "내가 등록한 게시글 / 댓글 | 계정 관리",
};

export default async function AccountPostsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [storyPosts, storyComments, guidePosts, guideComments, termComments] =
    await Promise.all([
      prisma.storyPost.findMany({
        where: { authorId: user.id },
        orderBy: { seqNo: "desc" },
        include: { _count: { select: { comments: true } } },
      }),
      prisma.storyComment.findMany({
        where: { authorId: user.id },
        orderBy: { createdAt: "desc" },
        include: { post: { select: { id: true, seqNo: true, title: true } } },
      }),
      prisma.guidePost.findMany({
        where: { authorId: user.id },
        orderBy: { seqNo: "desc" },
        include: { _count: { select: { comments: true } } },
      }),
      prisma.guideComment.findMany({
        where: { authorId: user.id },
        orderBy: { createdAt: "desc" },
        include: { post: { select: { id: true, seqNo: true, title: true } } },
      }),
      prisma.comment.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        include: { term: { select: { id: true, word: true } } },
      }),
    ]);

  return (
    <AccountPostsClient
      storyPosts={storyPosts.map((p) => ({
        id: p.id,
        seqNo: p.seqNo,
        title: p.title,
        likeCount: p.likeCount,
        viewCount: p.viewCount,
        commentCount: p._count.comments,
        createdAt: p.createdAt.toISOString(),
      }))}
      storyComments={storyComments.map((c) => ({
        id: c.id,
        content: c.content,
        likeCount: c.likeCount,
        createdAt: c.createdAt.toISOString(),
        postId: c.post.id,
        postTitle: c.post.title,
        postSeqNo: c.post.seqNo,
      }))}
      guidePosts={guidePosts.map((p) => ({
        id: p.id,
        seqNo: p.seqNo,
        title: p.title,
        likeCount: p.likeCount,
        viewCount: p.viewCount,
        commentCount: p._count.comments,
        createdAt: p.createdAt.toISOString(),
      }))}
      guideComments={guideComments.map((c) => ({
        id: c.id,
        content: c.content,
        likeCount: c.likeCount,
        createdAt: c.createdAt.toISOString(),
        postId: c.post.id,
        postTitle: c.post.title,
        postSeqNo: c.post.seqNo,
      }))}
      termComments={termComments.map((c) => ({
        id: c.id,
        content: c.content,
        likeCount: c.likeCount,
        createdAt: c.createdAt.toISOString(),
        termId: c.term.id,
        termWord: c.term.word,
      }))}
    />
  );
}
