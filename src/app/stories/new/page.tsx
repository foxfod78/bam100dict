import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { StoryForm } from "@/components/StoryForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "밤의 이야기 글쓰기",
  description: "밤의 이야기 자유 게시판 새 글 작성",
};

export default async function NewStoryPage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <StoryForm
        user={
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
      />
    </div>
  );
}
