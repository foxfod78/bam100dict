"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Search, Edit3, Trash2, KeyRound, X, Users } from "lucide-react";

function getKstDateKey(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export interface AdminUserItem {
  id: string;
  email: string;
  nickname: string;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
  xp: number;
  level: number;
  approvedTermCount: number;
  titleName: string;
  createdAt: string;
}

export function AdminUserManager({
  initialUsers,
  currentAdminId,
}: {
  initialUsers: AdminUserItem[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newNickname, setNewNickname] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"USER" | "ADMIN">("USER");
  const [createError, setCreateError] = useState("");

  const [editing, setEditing] = useState<AdminUserItem | null>(null);
  const [editError, setEditError] = useState("");
  const [resetResult, setResetResult] = useState<{
    email: string;
    tempPassword: string;
    emailSent: boolean;
  } | null>(null);

  const todayKst = getKstDateKey(new Date());
  const todayNewCount = users.filter((u) => getKstDateKey(new Date(u.createdAt)) === todayKst).length;

  const filtered = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (q.trim()) {
      const kw = q.trim().toLowerCase();
      if (!u.email.toLowerCase().includes(kw) && !u.nickname.toLowerCase().includes(kw)) {
        return false;
      }
    }
    return true;
  });

  async function reloadUsers() {
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
      router.refresh();
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateError("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: newEmail,
        nickname: newNickname,
        password: newPassword,
        role: newRole,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCreateError(data.error ?? "회원 등록에 실패했습니다.");
      return;
    }
    setShowCreate(false);
    setNewEmail("");
    setNewNickname("");
    setNewPassword("");
    setNewRole("USER");
    await reloadUsers();
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setEditError("");
    const res = await fetch(`/api/admin/users/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nickname: editing.nickname,
        role: editing.role,
        status: editing.status,
        xp: editing.xp,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setEditError(data.error ?? "수정에 실패했습니다.");
      return;
    }
    setEditing(null);
    await reloadUsers();
  }

  async function handleResetPassword(u: AdminUserItem) {
    if (!confirm(`${u.nickname}(${u.email}) 회원의 비밀번호를 초기화하시겠습니까?`)) return;
    const res = await fetch(`/api/admin/users/${u.id}/reset-password`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setResetResult(data);
    }
  }

  async function handleDelete(u: AdminUserItem) {
    if (!confirm(`${u.nickname} 회원을 정말 삭제하시겠습니까?`)) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error ?? "삭제할 수 없습니다.");
      return;
    }
    await reloadUsers();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">회원관리</h1>
          <p className="mt-1 text-sm text-zinc-400">
            회원 조회, 회원구분 설정(관리자 등급 부여), 정보 수정, 비밀번호 초기화 및 계정 관리를 수행합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
        >
          <UserPlus className="h-4 w-4" />
          회원 직접 등록
        </button>
      </div>

      {/* Member Summary KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 px-5 py-4">
          <div>
            <div className="text-xs text-zinc-400">총 회원수</div>
            <div className="mt-1 text-2xl font-bold text-white">
              {users.length.toLocaleString()}
              <span className="ml-1 text-xs font-normal text-zinc-400">명</span>
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800/80 text-zinc-300">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-4">
          <div>
            <div className="text-xs text-emerald-200/80">금일 신규 가입 ({todayKst} KST)</div>
            <div className="mt-1 text-2xl font-bold text-emerald-300">
              +{todayNewCount.toLocaleString()}
              <span className="ml-1 text-xs font-normal text-emerald-200/70">명</span>
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <UserPlus className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="닉네임 또는 이메일 검색..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-rose-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200"
        >
          <option value="">전체 회원구분</option>
          <option value="USER">일반회원</option>
          <option value="ADMIN">관리자</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-800 bg-zinc-950/60 text-zinc-400">
            <tr>
              <th className="px-4 py-3">닉네임 / 이메일</th>
              <th className="px-4 py-3">회원구분</th>
              <th className="px-4 py-3">상태</th>
              <th className="px-4 py-3">레벨 · 호칭 · XP</th>
              <th className="px-4 py-3">가입일</th>
              <th className="px-4 py-3 text-right">관리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-zinc-900/60">
                <td className="px-4 py-3">
                  <div className="font-semibold text-white">{u.nickname}</div>
                  <div className="text-[11px] text-zinc-400">{u.email}</div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      u.role === "ADMIN"
                        ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                        : "border-zinc-700 bg-zinc-800 text-zinc-300"
                    }`}
                  >
                    {u.role === "ADMIN" ? "관리자" : "일반회원"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      u.status === "ACTIVE"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {u.status === "ACTIVE" ? "활성" : "정지"}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-300">
                  Lv.{u.level} · {u.titleName} ({u.xp.toLocaleString()} XP)
                </td>
                <td className="px-4 py-3 text-zinc-400">{u.createdAt.slice(0, 10)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleResetPassword(u)}
                      className="rounded-lg border border-zinc-700 px-2 py-1 text-[11px] text-amber-300 hover:bg-zinc-800"
                      title="비밀번호 초기화"
                    >
                      <KeyRound className="inline h-3 w-3 mr-1" />
                      비번초기화
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditError("");
                        setEditing(u);
                      }}
                      className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:bg-zinc-800"
                      title="정보 및 회원구분 수정"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {u.id !== currentAdminId && (
                      <button
                        type="button"
                        onClick={() => handleDelete(u)}
                        className="rounded-lg border border-zinc-800 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
                        title="삭제"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 회원 등록 모달 */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">회원 직접 등록</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">이메일</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">닉네임</label>
              <input
                type="text"
                required
                value={newNickname}
                onChange={(e) => setNewNickname(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">초기 비밀번호 (6자 이상)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">회원구분</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as "USER" | "ADMIN")}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              >
                <option value="USER">일반회원 (USER)</option>
                <option value="ADMIN">관리자 (ADMIN)</option>
              </select>
            </div>
            {createError && <p className="text-xs text-rose-400">{createError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl border border-zinc-800 px-4 py-2 text-xs text-zinc-400">
                취소
              </button>
              <button type="submit" className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white">
                등록
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 회원 정보 및 등급 수정 모달 */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">회원 정보 · 구분 설정</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">닉네임</label>
              <input
                type="text"
                required
                value={editing.nickname}
                onChange={(e) => setEditing({ ...editing, nickname: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">회원구분 (등급 부여)</label>
                <select
                  value={editing.role}
                  onChange={(e) => setEditing({ ...editing, role: e.target.value as "USER" | "ADMIN" })}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                >
                  <option value="USER">일반회원</option>
                  <option value="ADMIN">관리자</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">계정 상태</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as "ACTIVE" | "SUSPENDED" })}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                >
                  <option value="ACTIVE">활성</option>
                  <option value="SUSPENDED">정지</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">누적 경험치 (XP)</label>
              <input
                type="number"
                min={0}
                value={editing.xp}
                onChange={(e) => setEditing({ ...editing, xp: Number(e.target.value) })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
              />
            </div>
            {editError && <p className="text-xs text-rose-400">{editError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-zinc-800 px-4 py-2 text-xs text-zinc-400">
                취소
              </button>
              <button type="submit" className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white">
                저장
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 비밀번호 초기화 결과 모달 */}
      {resetResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
            <h3 className="text-base font-bold text-white">임시 비밀번호 발급 완료</h3>
            <p className="text-xs leading-relaxed text-zinc-300">
              대상 이메일: <strong>{resetResult.email}</strong>
              <br />
              {resetResult.emailSent
                ? "이메일로 임시 비밀번호가 정상 발송되었습니다."
                : "이메일 발송 키(RESEND_API_KEY)가 설정되지 않아 아래 임시 비밀번호를 직접 전달해 주세요."}
            </p>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-center font-mono text-sm font-bold text-amber-300">
              {resetResult.tempPassword}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setResetResult(null)}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
