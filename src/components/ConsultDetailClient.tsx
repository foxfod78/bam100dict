"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlainTextWithLinks } from "@/components/PlainTextWithLinks";
import { ShareButton } from "@/components/ShareButton";
import { CONSULT_CATEGORIES, getConsultCategory, needsDisclaimer } from "@/lib/consult";
import { requestPushPrompt } from "@/lib/web-push-client";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  CornerDownRight,
  Edit3,
  Eye,
  Heart,
  Lock,
  MessageCircle,
  Pin,
  Trash2,
} from "lucide-react";

interface AuthorInfo {
  id: string;
  nickname: string;
  level: number;
  titleName: string;
}

export interface ConsultAnswerNode {
  id: string;
  parentId: string | null;
  content: string;
  isAccepted: boolean;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
  author: AuthorInfo;
  replies: ConsultAnswerNode[];
}

export interface ConsultDetailData {
  id: string;
  seqNo: number;
  category: string;
  title: string;
  content: string;
  authorId: string;
  displayNickname: string;
  acceptedAnswerId: string | null;
  isPinned: boolean;
  isVisible: boolean;
  viewCount: number;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
  answers: ConsultAnswerNode[];
}

interface CurrentUserInfo {
  id: string;
  nickname: string;
  role: "USER" | "ADMIN";
  level: number;
  titleName: string;
}

export function ConsultDetailClient({
  initialQuestion,
  currentUser,
  initialLiked,
  initialLikedAnswerIds,
}: {
  initialQuestion: ConsultDetailData;
  currentUser: CurrentUserInfo | null;
  initialLiked: boolean;
  initialLikedAnswerIds: string[];
}) {
  const router = useRouter();
  const [question, setQuestion] = useState<ConsultDetailData>(initialQuestion);
  const [liked, setLiked] = useState(initialLiked);
  const [likedAnswerIds, setLikedAnswerIds] = useState<Set<string>>(
    () => new Set(initialLikedAnswerIds)
  );

  // Edit question
  const [isEditing, setIsEditing] = useState(false);
  const [editCategory, setEditCategory] = useState(question.category);
  const [editNick, setEditNick] = useState(question.displayNickname);
  const [editTitle, setEditTitle] = useState(question.title);
  const [editContent, setEditContent] = useState(question.content);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // New answer
  const [answerText, setAnswerText] = useState("");
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [answerError, setAnswerError] = useState("");

  // Reply
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);

  const isAdmin = currentUser?.role === "ADMIN";
  const isOwner = Boolean(currentUser && currentUser.id === question.authorId);
  const canEditQuestion = isAdmin || isOwner;
  const cat = getConsultCategory(question.category);

  const sortedAnswers = [...question.answers].sort((a, b) => {
    if (a.isAccepted !== b.isAccepted) return a.isAccepted ? -1 : 1;
    if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  async function handleToggleLike() {
    const res = await fetch(`/api/consult/${question.id}/like`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setLiked(data.liked);
      setQuestion((prev) => ({ ...prev, likeCount: data.likeCount }));
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/consult/${question.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: editCategory,
          displayNickname: editNick,
          title: editTitle,
          content: editContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "수정 실패");
        return;
      }
      setQuestion((prev) => ({
        ...prev,
        category: data.question.category,
        displayNickname: data.question.displayNickname,
        title: data.question.title,
        content: data.question.content,
      }));
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteQuestion() {
    if (!confirm("이 질문을 삭제하시겠습니까?")) return;
    const res = await fetch(`/api/consult/${question.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/consult");
      router.refresh();
    }
  }

  async function handleSubmitAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!answerText.trim()) return;
    setAnswerError("");
    setSubmittingAnswer(true);
    try {
      const res = await fetch(`/api/consult/${question.id}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: answerText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnswerError(data.error || "답변 등록 실패");
        return;
      }
      setQuestion((prev) => ({
        ...prev,
        answers: [...prev.answers, data.answer],
      }));
      setAnswerText("");
      router.refresh();
      requestPushPrompt("answer");
    } finally {
      setSubmittingAnswer(false);
    }
  }

  async function handleSubmitReply(parentId: string, e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSubmittingReply(true);
    try {
      const res = await fetch(`/api/consult/${question.id}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyText, parentId }),
      });
      const data = await res.json();
      if (res.ok) {
        setQuestion((prev) => ({
          ...prev,
          answers: prev.answers.map((a) =>
            a.id === parentId ? { ...a, replies: [...a.replies, data.answer] } : a
          ),
        }));
        setReplyText("");
        setReplyTargetId(null);
        requestPushPrompt("comment");
      }
    } finally {
      setSubmittingReply(false);
    }
  }

  async function handleAccept(answerId: string) {
    if (!confirm("이 답변을 채택하시겠습니까? 작성자에게 +40 XP가 지급됩니다.")) return;
    const res = await fetch(`/api/consult/answers/${answerId}/accept`, { method: "POST" });
    if (res.ok) {
      setQuestion((prev) => ({
        ...prev,
        acceptedAnswerId: answerId,
        answers: prev.answers.map((a) => ({
          ...a,
          isAccepted: a.id === answerId,
        })),
      }));
      router.refresh();
    }
  }

  async function handleToggleAnswerLike(answerId: string) {
    const res = await fetch(`/api/consult/answers/${answerId}/like`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setLikedAnswerIds((prev) => {
        const next = new Set(prev);
        if (data.liked) next.add(answerId);
        else next.delete(answerId);
        return next;
      });
      setQuestion((prev) => ({
        ...prev,
        answers: prev.answers.map((a) =>
          a.id === answerId
            ? { ...a, likeCount: data.likeCount }
            : {
                ...a,
                replies: a.replies.map((r) =>
                  r.id === answerId ? { ...r, likeCount: data.likeCount } : r
                ),
              }
        ),
      }));
    }
  }

  async function handleDeleteAnswer(answerId: string) {
    if (!confirm("이 답변을 삭제하시겠습니까?")) return;
    const res = await fetch(`/api/consult/answers/${answerId}`, { method: "DELETE" });
    if (res.ok) {
      setQuestion((prev) => ({
        ...prev,
        acceptedAnswerId: prev.acceptedAnswerId === answerId ? null : prev.acceptedAnswerId,
        answers: prev.answers
          .filter((a) => a.id !== answerId)
          .map((a) => ({ ...a, replies: a.replies.filter((r) => r.id !== answerId) })),
      }));
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/consult"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        밤의 상담소 목록
      </Link>

      {/* Question Card */}
      <article className="rounded-3xl border border-zinc-800/80 bg-zinc-900/50 p-6 sm:p-8">
        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">질문 수정</h2>
              <button
                type="button"
                onClick={handleDeleteQuestion}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" /> 삭제
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
              >
                {CONSULT_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={editNick}
                onChange={(e) => setEditNick(e.target.value)}
                maxLength={20}
                required
                className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              maxLength={120}
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white"
            />
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={8}
              maxLength={5000}
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-sm text-white"
            />
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-xs text-zinc-300"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
              >
                {saving ? "저장 중..." : "수정 완료"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="border-b border-zinc-800/80 pb-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {question.isPinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 font-semibold text-amber-300">
                    <Pin className="h-3 w-3" /> 고정
                  </span>
                )}
                <span className={`rounded-full border px-2.5 py-0.5 font-semibold ${cat.badgeClass}`}>
                  {cat.label}
                </span>
                {question.acceptedAnswerId ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> 해결 완료
                  </span>
                ) : (
                  <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-zinc-400">
                    답변 대기
                  </span>
                )}
                <span className="text-zinc-500">No. {question.seqNo}</span>
              </div>

              <h1 className="mt-3 text-xl font-bold text-white sm:text-2xl">{question.title}</h1>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-zinc-100">{question.displayNickname}</span>
                  <span>
                    {new Date(question.createdAt).toLocaleString("ko-KR", {
                      timeZone: "Asia/Seoul",
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" /> {question.viewCount}
                  </span>
                </div>

                {canEditQuestion && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> 수정
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 whitespace-pre-wrap break-words text-sm leading-7 text-zinc-200 sm:text-[15px]">
              <PlainTextWithLinks text={question.content} />
            </div>

            {needsDisclaimer(question.category) && (
              <div className="mt-6 flex items-start gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-amber-200/90">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  본 질문의 답변은 일반 참고 의견이며 의학적 진단·처방이나 전문 법률·투자 자문을
                  대신하지 않습니다. 증상이나 분쟁이 심각하다면 반드시 전문가와 상담하세요.
                </span>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 border-t border-zinc-800/80 pt-6">
              <button
                type="button"
                onClick={handleToggleLike}
                className={`inline-flex items-center gap-2 rounded-2xl border px-6 py-2.5 text-sm font-semibold transition ${
                  liked
                    ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                    : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-rose-500/40"
                }`}
              >
                <Heart className={`h-4 w-4 ${liked ? "fill-rose-400 text-rose-400" : ""}`} />
                공감 {question.likeCount}
              </button>
              <ShareButton
                title={question.title}
                path={`/consult/${question.id}`}
                description="밤의 백과 - 밤의 상담소"
              />
            </div>
          </>
        )}
      </article>

      {/* Answers */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-purple-400" />
          <h2 className="text-lg font-bold text-white">답변 {question.answers.length}개</h2>
        </div>

        {/* Answer Form */}
        {currentUser ? (
          <form
            onSubmit={handleSubmitAnswer}
            className="space-y-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4"
          >
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>
                답변 작성자: <strong className="text-white">{currentUser.nickname}</strong>{" "}
                <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                  Lv.{currentUser.level}
                </span>
              </span>
              <span className="text-amber-300">답변 +15 XP · 채택 +40 XP</span>
            </div>
            <textarea
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              rows={4}
              maxLength={3000}
              required
              placeholder="질문자에게 도움이 될 현실적이고 따뜻한 답변을 남겨주세요. (순수 텍스트)"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-purple-500"
            />
            {answerError && <p className="text-xs text-rose-400">{answerError}</p>}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingAnswer}
                className="rounded-xl bg-purple-600 px-5 py-2 text-xs font-bold text-white hover:bg-purple-500 disabled:opacity-50"
              >
                {submittingAnswer ? "등록 중..." : "답변 등록"}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/30 p-4 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-amber-400" />
              답변은 로그인한 회원만 작성할 수 있습니다.
            </span>
            <Link
              href="/login"
              className="rounded-lg bg-rose-600 px-3.5 py-1.5 font-semibold text-white hover:bg-rose-500"
            >
              로그인하기
            </Link>
          </div>
        )}

        {/* Answer List */}
        {sortedAnswers.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/20 py-10 text-center text-xs text-zinc-500">
            아직 등록된 답변이 없습니다. 첫 번째 답변을 남겨주세요!
          </div>
        ) : (
          <div className="space-y-4">
            {sortedAnswers.map((ans) => {
              const ansLiked = likedAnswerIds.has(ans.id);
              const canDeleteAns = isAdmin || currentUser?.id === ans.author.id;
              return (
                <div
                  key={ans.id}
                  className={`rounded-2xl border p-5 ${
                    ans.isAccepted
                      ? "border-emerald-500/50 bg-emerald-500/5"
                      : "border-zinc-800/80 bg-zinc-900/40"
                  }`}
                >
                  {ans.isAccepted && (
                    <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                      <Award className="h-3.5 w-3.5" />
                      질문자 채택 답변
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-white">{ans.author.nickname}</span>
                      <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                        Lv.{ans.author.level}
                      </span>
                      <span className="text-zinc-400">{ans.author.titleName}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-500">
                        {new Date(ans.createdAt).toLocaleString("ko-KR", {
                          timeZone: "Asia/Seoul",
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {(isOwner || isAdmin) && !ans.isAccepted && (
                        <button
                          type="button"
                          onClick={() => handleAccept(ans.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          채택하기
                        </button>
                      )}
                      {canDeleteAns && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAnswer(ans.id)}
                          className="text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-zinc-200">
                    <PlainTextWithLinks text={ans.content} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => handleToggleAnswerLike(ans.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-medium transition ${
                        ansLiked
                          ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                          : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-rose-500/30"
                      }`}
                    >
                      <Heart className={`h-3 w-3 ${ansLiked ? "fill-rose-400" : ""}`} />
                      도움돼요 {ans.likeCount}
                    </button>
                    {currentUser && (
                      <button
                        type="button"
                        onClick={() =>
                          setReplyTargetId((prev) => (prev === ans.id ? null : ans.id))
                        }
                        className="inline-flex items-center gap-1 text-zinc-400 hover:text-white"
                      >
                        <CornerDownRight className="h-3.5 w-3.5" />
                        추가 댓글
                      </button>
                    )}
                  </div>

                  {/* Replies */}
                  {ans.replies.length > 0 && (
                    <div className="mt-4 space-y-2 border-l-2 border-zinc-800 pl-4">
                      {ans.replies.map((r) => (
                        <div key={r.id} className="rounded-xl bg-zinc-950/70 p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-zinc-200">
                                {r.author.nickname}
                              </span>
                              <span className="text-zinc-500">Lv.{r.author.level}</span>
                            </div>
                            {(isAdmin || currentUser?.id === r.author.id) && (
                              <button
                                type="button"
                                onClick={() => handleDeleteAnswer(r.id)}
                                className="text-zinc-500 hover:text-rose-400"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                          <p className="mt-1.5 whitespace-pre-wrap text-zinc-300">{r.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {replyTargetId === ans.id && (
                    <form
                      onSubmit={(e) => handleSubmitReply(ans.id, e)}
                      className="mt-3 flex gap-2"
                    >
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        maxLength={500}
                        required
                        placeholder="추가 질문이나 감사 인사를 남겨주세요..."
                        className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-purple-500"
                      />
                      <button
                        type="submit"
                        disabled={submittingReply}
                        className="rounded-xl bg-zinc-800 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
                      >
                        등록
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
