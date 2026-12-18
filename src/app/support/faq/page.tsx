import { prisma } from "@/lib/prisma";
import { FaqAccordion } from "@/components/FaqAccordion";

export const dynamic = "force-dynamic";

export default async function SupportFaqPage() {
  const faqs = await prisma.faq.findMany({
    where: { isVisible: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, question: true, answer: true },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">자주묻는 질문 (FAQ)</h1>
        <p className="mt-1 text-sm text-zinc-400">이용 중 자주 궁금해하시는 내용을 모았습니다.</p>
      </div>
      <FaqAccordion faqs={faqs} />
    </div>
  );
}
