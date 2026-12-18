import { getCurrentUser } from "@/lib/auth";
import { ContactForm } from "@/components/ContactForm";

export const dynamic = "force-dynamic";

export default async function SupportContactPage() {
  const user = await getCurrentUser();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">문의하기</h1>
        <p className="mt-1 text-sm text-zinc-400">궁금한 점이나 건의사항, 제휴 문의를 남겨주세요.</p>
      </div>
      <ContactForm defaultName={user?.nickname} defaultEmail={user?.email} />
    </div>
  );
}
