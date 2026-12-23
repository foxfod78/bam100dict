"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlainTextWithLinks } from "@/components/PlainTextWithLinks";
import { ShareButton } from "@/components/ShareButton";
import { requestPushPrompt } from "@/lib/web-push-client";
import {
  ArrowLeft,
  CornerDownRight,
  Edit3,
  Eye,
  Heart,
  Lock,
  MessageSquare,
  Pin,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ANONYMOUS_NICKNAME } from "@/lib/story";

interface AuthorInfo {
  id: string;
  nickname: string;
  level: number;
  titleName: string;
}

interface CommentNode {
  id: string;
  content: string;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
  isAnonymous: boolean;
  author: AuthorInfo | null;
  replies?: CommentNode[];
}

export interface StoryDetailData {
  id: string;
  seqNo: number;
  title: string;
  content: string;
  imageUrl: string | null;
  isPinned: boolean;
  isVisible: boolean;
  likeCount: number;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  isAnonymous: boolean;
  author: AuthorInfo | null;
  comments: CommentNode[];
}

interface CurrentUserInfo {
  id: string;
  nickname: string;
  role: "USER" | "ADMIN";
  level: number;
  titleName: string;
}

function AuthorBadge({
  author,
  isAnonymous,
}: {
  author: AuthorInfo | null;
  isAnonymous: boolean;
}) {
  if (isAnonymous || !author) {
    return <span className="font-medium text-zinc-300">{ANONYMOUS_NICKNAME}</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="font-semibold text-white">{author.nickname}</span>
      <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
        Lv.{author.level}
      </span>
      <span className="text-xs text-zinc-400">{author.titleName}</span>
    </span>
  );
}

export function StoryDetailClient({
  initialPost,
  currentUser,
  initialLiked,
  initialLikedCommentIds,
}: {
  initialPost: StoryDetailData;
  currentUser: CurrentUserInfo | null;
  initialLiked: boolean;
  initialLikedCommentIds: string[];
}) {
  const router = useRouter();
  const [post, setPost] = useState<StoryDetailData>(initialPost);
  const [postLiked, setPostLiked] = useState(initialLiked);
  const [likedCommentIds, setLikedCommentIds] = useState<Set<string>>(
    () => new Set(initialLikedCommentIds)
  );

  // Post Edit State
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title);
  const [editContent, setEditContent] = useState(post.content);
  const [editImageUrl, setEditImageUrl] = useState(post.imageUrl || "");
  const [verifiedPostPin, setVerifiedPostPin] = useState("");
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [postActionError, setPostActionError] = useState("");
  const [savingPost, setSavingPost] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // New Comment State
  const [commentText, setCommentText] = useState("");
  const [commentPin, setCommentPin] = useState("");
  const [commentError, setCommentError] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // Reply State
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyPin, setReplyPin] = useState("");
  const [replyError, setReplyError] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);

  // Comment Edit State
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [editingCommentPin, setEditingCommentPin] = useState("");
  const [commentEditError, setCommentEditError] = useState("");

  const isAdmin = currentUser?.role === "ADMIN";
  const canDirectEditPost =
    isAdmin || (Boolean(post.author) && currentUser?.id === post.author?.id);
  const showEditPostButton = canDirectEditPost || post.isAnonymous;

  async function refreshPost() {
    const res = await fetch(`/api/stories/${post.id}`);
    if (res.ok) {
      const data = await res.json();
      setPost(data.post);
    }
  }

  async function handleTogglePostLike() {
    const res = await fetch(`/api/stories/${post.id}/like`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setPostLiked(data.liked);
      setPost((prev) => ({ ...prev, likeCount: data.likeCount }));
    }
  }

  function handleStartEditPost() {
    setPostActionError("");
    if (canDirectEditPost) {
      setEditTitle(post.title);
      setEditContent(post.content);
      setEditImageUrl(post.imageUrl || "");
      setIsEditingPost(true);
    } else if (post.isAnonymous) {
      setPinInput("");
      setPinError("");
      setPinModalOpen(true);
    }
  }

  async function handleVerifyPostPin(e: React.FormEvent) {
    e.preventDefault();
    setPinError("");
    const res = await fetch(`/api/stories/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verifyOnly: true, guestPassword: pinInput.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPinError(data.error || "비밀번호가 일치하지 않습니다.");
      return;
    }
    setVerifiedPostPin(pinInput.trim());
    setPinModalOpen(false);
    setEditTitle(post.title);
    setEditContent(post.content);
    setEditImageUrl(post.imageUrl || "");
    setIsEditingPost(true);
  }

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "stories");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setEditImageUrl(data.url);
      } else {
        setPostActionError(data.error || "이미지 업로드 실패");
      }
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  async function handleSavePostEdit(e: React.FormEvent) {
    e.preventDefault();
    setPostActionError("");
    setSavingPost(true);
    try {
      const res = await fetch(`/api/stories/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          content: editContent,
          guestPassword: canDirectEditPost ? undefined : verifiedPostPin,
          imageUrl: isAdmin ? editImageUrl : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPostActionError(data.error || "수정에 실패했습니다.");
        setSavingPost(false);
        return;
      }
      setIsEditingPost(false);
      await refreshPost();
    } finally {
      setSavingPost(false);
    }
  }

  async function handleDeletePost() {
    if (!confirm("이 게시글을 삭제하시겠습니까?")) return;
    const res = await fetch(`/api/stories/${post.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestPassword: canDirectEditPost ? undefined : verifiedPostPin,
      }),
    });
    if (res.ok) {
      router.push("/stories");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setPostActionError(data.error || "삭제에 실패했습니다.");
    }
  }

  async function handleCreateComment(e: React.FormEvent) {
    e.preventDefault();
    setCommentError("");
    if (!currentUser && !/^\d{4}$/.test(commentPin.trim())) {
      setCommentError("비로그인 댓글 작성 시 숫자 4자리 비밀번호를 입력해주세요.");
      return;
    }
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/stories/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: commentText,
          guestPassword: currentUser ? undefined : commentPin.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCommentError(data.error || "댓글 등록에 실패했습니다.");
        return;
      }
      setCommentText("");
      setCommentPin("");
      await refreshPost();
      requestPushPrompt("comment");
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleCreateReply(e: React.FormEvent, parentId: string) {
    e.preventDefault();
    setReplyError("");
    if (!currentUser && !/^\d{4}$/.test(replyPin.trim())) {
      setReplyError("비로그인 답글 작성 시 숫자 4자리 비밀번호를 입력해주세요.");
      return;
    }
    setSubmittingReply(true);
    try {
      const res = await fetch(`/api/stories/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parentId,
          content: replyText,
          guestPassword: currentUser ? undefined : replyPin.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReplyError(data.error || "답글 등록에 실패했습니다.");
        return;
      }
      setReplyTargetId(null);
      setReplyText("");
      setReplyPin("");
      await refreshPost();
      requestPushPrompt("comment");
    } finally {
      setSubmittingReply(false);
    }
  }

  async function handleToggleCommentLike(commentId: string) {
    const res = await fetch(`/api/stories/comments/${commentId}/like`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setLikedCommentIds((prev) => {
        const next = new Set(prev);
        if (data.liked) next.add(commentId);
        else next.delete(commentId);
        return next;
      });
      await refreshPost();
    }
  }

  async function handleSaveCommentEdit(e: React.FormEvent, comment: CommentNode) {
    e.preventDefault();
    setCommentEditError("");
    const canDirect =
      isAdmin || (Boolean(comment.author) && currentUser?.id === comment.author?.id);
    const res = await fetch(`/api/stories/comments/${comment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: editingCommentText,
        guestPassword: canDirect ? undefined : editingCommentPin.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCommentEditError(data.error || "댓글 수정에 실패했습니다.");
      return;
    }
    setEditingCommentId(null);
    setEditingCommentText("");
    setEditingCommentPin("");
    await refreshPost();
  }

  async function handleDeleteComment(comment: CommentNode) {
    const canDirect =
      isAdmin || (Boolean(comment.author) && currentUser?.id === comment.author?.id);
    let pin = "";
    if (!canDirect) {
      pin = prompt("댓글 작성 시 입력한 4자리 비밀번호를 입력해주세요.") || "";
      if (!/^\d{4}$/.test(pin.trim())) {
        alert("숫자 4자리 비밀번호를 입력해주세요.");
        return;
      }
    } else if (!confirm("이 댓글을 삭제하시겠습니까?")) {
      return;
    }

    const res = await fetch(`/api/stories/comments/${comment.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestPassword: canDirect ? undefined : pin.trim() }),
    });
    if (res.ok) {
      await refreshPost();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "댓글 삭제에 실패했습니다.");
    }
  }

  const totalComments = post.comments.reduce(
    (acc, c) => acc + 1 + (c.replies?.length || 0),
    0
  );

  function renderCommentItem(c: CommentNode, isReply: boolean) {
    const canDirect = isAdmin || (Boolean(c.author) && currentUser?.id === c.author?.id);
    const canShowEdit = canDirect || c.isAnonymous;
    const isLiked = likedCommentIds.has(c.id);
    const isEditing = editingCommentId === c.id;

    return (
      <div
        key={c.id}
        className={`rounded-2xl border p-4 ${
          isReply
            ? "ml-6 border-zinc-800/70 bg-zinc-950/50 sm:ml-10"
            : "border-zinc-800 bg-zinc-900/40"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {isReply && <CornerDownRight className="h-3.5 w-3.5 text-zinc-500" />}
            <AuthorBadge author={c.author} isAnonymous={c.isAnonymous} />
            <span className="text-zinc-500">
              {new Date(c.createdAt).toLocaleString("ko-KR", {
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleCommentLike(c.id)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] transition ${
                isLiked
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                  : "border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              }`}
            >
              <Heart className={`h-3 w-3 ${isLiked ? "fill-rose-400" : ""}`} />
              {c.likeCount}
            </button>
            {!isReply && (
              <button
                type="button"
                onClick={() => {
                  setReplyTargetId(replyTargetId === c.id ? null : c.id);
                  setReplyText("");
                  setReplyPin("");
                  setReplyError("");
                }}
                className="rounded-lg border border-zinc-800 px-2 py-1 text-[11px] text-zinc-400 hover:border-zinc-700 hover:text-white"
              >
                답글
              </button>
            )}
            {canShowEdit && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCommentId(isEditing ? null : c.id);
                    setEditingCommentText(c.content);
                    setEditingCommentPin("");
                    setCommentEditError("");
                  }}
                  className="text-[11px] text-zinc-400 hover:text-white"
                >
                  수정
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteComment(c)}
                  className="text-[11px] text-zinc-500 hover:text-rose-400"
                >
                  삭제
                </button>
              </>
            )}
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={(e) => handleSaveCommentEdit(e, c)} className="mt-3 space-y-2">
            <textarea
              value={editingCommentText}
              onChange={(e) => setEditingCommentText(e.target.value)}
              rows={3}
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 p-2.5 text-xs text-white outline-none focus:border-rose-500"
            />
            {!canDirect && (
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={editingCommentPin}
                onChange={(e) => setEditingCommentPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="작성 시 입력한 4자리 비밀번호"
                required
                className="w-48 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white outline-none focus:border-rose-500"
              />
            )}
            {commentEditError && <p className="text-xs text-rose-400">{commentEditError}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                저장
              </button>
              <button
                type="button"
                onClick={() => setEditingCommentId(null)}
                className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300"
              >
                취소
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-200">
            {c.content}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/stories"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          밤의 이야기 목록
        </Link>
      </div>

      {/* Main Post Card */}
      <article className="rounded-3xl border border-zinc-800/80 bg-zinc-900/50 p-6 sm:p-8">
        {isEditingPost ? (
          <form onSubmit={handleSavePostEdit} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">게시글 수정</h2>
              <button
                type="button"
                onClick={handleDeletePost}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                삭제
              </button>
            </div>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              maxLength={120}
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            />
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={10}
              maxLength={5000}
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-sm leading-relaxed text-white outline-none focus:border-rose-500"
            />
            {isAdmin && (
              <div className="space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-300">관리자 이미지 수정</span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImage ? "업로드 중..." : "이미지 변경"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                  </label>
                </div>
                {editImageUrl && (
                  <div className="relative inline-block">
                    <img
                      src={editImageUrl}
                      alt="미리보기"
                      className="max-h-48 rounded-xl border border-zinc-700 object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setEditImageUrl("")}
                      className="absolute -right-2 -top-2 rounded-full bg-zinc-900 p-1 text-zinc-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
            {postActionError && <p className="text-xs text-rose-400">{postActionError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingPost(false)}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={savingPost}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                {savingPost ? "저장 중..." : "수정 완료"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="border-b border-zinc-800/80 pb-5">
              <div className="flex flex-wrap items-center gap-2">
                {post.isPinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                    <Pin className="h-3 w-3" />
                    고정 글
                  </span>
                )}
                <span className="text-xs text-zinc-500">No. {post.seqNo}</span>
              </div>

              <h1 className="mt-2 text-xl font-bold text-white sm:text-2xl">{post.title}</h1>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
                <div className="flex flex-wrap items-center gap-3">
                  <AuthorBadge author={post.author} isAnonymous={post.isAnonymous} />
                  <span>
                    {new Date(post.createdAt).toLocaleString("ko-KR", {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {post.viewCount}
                  </span>
                </div>

                {showEditPostButton && (
                  <button
                    type="button"
                    onClick={handleStartEditPost}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    수정
                  </button>
                )}
              </div>
            </div>

            {post.imageUrl && (
              <div className="mt-6">
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="max-h-[520px] w-auto rounded-2xl border border-zinc-800 object-contain"
                />
              </div>
            )}

            <div className="mt-6 whitespace-pre-wrap break-words text-sm leading-7 text-zinc-200 sm:text-[15px]">
              <PlainTextWithLinks text={post.content} />
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 border-t border-zinc-800/80 pt-6">
              <button
                type="button"
                onClick={handleTogglePostLike}
                className={`inline-flex items-center gap-2 rounded-2xl border px-6 py-2.5 text-sm font-semibold transition ${
                  postLiked
                    ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                    : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-rose-500/40"
                }`}
              >
                <Heart className={`h-4 w-4 ${postLiked ? "fill-rose-400 text-rose-400" : ""}`} />
                좋아요 {post.likeCount}
              </button>
              <ShareButton
                title={post.title}
                path={`/stories/${post.id}`}
                description="밤의 백과 - 밤의 이야기"
              />
            </div>
          </>
        )}
      </article>

      {/* Anonymous Post Password Prompt Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <form
            onSubmit={handleVerifyPostPin}
            className="w-full max-w-sm space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
          >
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <Lock className="h-4 w-4 text-rose-400" />
              게시글 비밀번호 확인
            </div>
            <p className="text-xs text-zinc-400">
              익명 게시글 작성 시 입력했던 숫자 4자리 비밀번호를 입력해주세요.
            </p>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="숫자 4자리"
              autoFocus
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-rose-500"
            />
            {pinError && <p className="text-xs text-rose-400">{pinError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-xs text-zinc-300"
              >
                취소
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                확인
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Comments Section */}
      <section className="space-y-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/30 p-6">
        <div className="flex items-center gap-2 text-base font-bold text-white">
          <MessageSquare className="h-4 w-4 text-rose-400" />
          댓글 {totalComments}
        </div>

        <form onSubmit={handleCreateComment} className="space-y-3">
          <textarea
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            rows={3}
            maxLength={2000}
            required
            placeholder="댓글을 입력해주세요. (HTML 태그 불가, 줄바꿈 가능)"
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 text-sm text-white outline-none focus:border-rose-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {currentUser ? (
              <span className="text-xs text-zinc-400">
                작성자: <strong className="text-zinc-200">{currentUser.nickname}</strong> (Lv.
                {currentUser.level} {currentUser.titleName})
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400">{ANONYMOUS_NICKNAME}</span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={commentPin}
                  onChange={(e) => setCommentPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="비밀번호 4자리"
                  required
                  className="w-32 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white outline-none focus:border-rose-500"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={submittingComment}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
            >
              {submittingComment ? "등록 중..." : "댓글 등록"}
            </button>
          </div>
          {commentError && <p className="text-xs text-rose-400">{commentError}</p>}
        </form>

        <div className="space-y-3 pt-2">
          {post.comments.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              첫 번째 댓글을 남겨보세요.
            </p>
          ) : (
            post.comments.map((c) => (
              <div key={c.id} className="space-y-2">
                {renderCommentItem(c, false)}

                {replyTargetId === c.id && (
                  <form
                    onSubmit={(e) => handleCreateReply(e, c.id)}
                    className="ml-6 space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5 sm:ml-10"
                  >
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      rows={2}
                      maxLength={2000}
                      required
                      placeholder="답글을 입력해주세요..."
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-xs text-white outline-none focus:border-rose-500"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {!currentUser ? (
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={replyPin}
                          onChange={(e) => setReplyPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                          placeholder="비밀번호 4자리"
                          required
                          className="w-32 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-rose-500"
                        />
                      ) : (
                        <span className="text-[11px] text-zinc-400">
                          {currentUser.nickname}님으로 답글 작성
                        </span>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setReplyTargetId(null)}
                          className="rounded-lg border border-zinc-700 px-3 py-1 text-xs text-zinc-300"
                        >
                          취소
                        </button>
                        <button
                          type="submit"
                          disabled={submittingReply}
                          className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          {submittingReply ? "등록 중..." : "답글 등록"}
                        </button>
                      </div>
                    </div>
                    {replyError && <p className="text-xs text-rose-400">{replyError}</p>}
                  </form>
                )}

                {c.replies &&
                  c.replies.length > 0 &&
                  c.replies.map((r) => renderCommentItem(r, true))}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
