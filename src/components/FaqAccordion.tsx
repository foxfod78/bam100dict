"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

export function FaqAccordion({
  faqs,
}: {
  faqs: { id: string; question: string; answer: string }[];
}) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  if (faqs.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
        등록된 자주묻는 질문이 없습니다.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {faqs.map((faq) => {
        const isOpen = openId === faq.id;
        return (
          <div
            key={faq.id}
            className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40"
          >
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : faq.id)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white hover:bg-zinc-900/70"
            >
              <span>Q. {faq.question}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                  isOpen ? "rotate-180 text-rose-400" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="whitespace-pre-line border-t border-zinc-800/80 bg-zinc-950/60 px-5 py-4 text-sm leading-relaxed text-zinc-300">
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
