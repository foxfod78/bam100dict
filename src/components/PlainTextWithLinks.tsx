import Link from "next/link";

const INTERNAL_URL_REGEX = /(https:\/\/bam100\.xyz\/[a-zA-Z0-9/_-]+)/g;

export function PlainTextWithLinks({ text }: { text: string }) {
  const parts = text.split(INTERNAL_URL_REGEX);

  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("https://bam100.xyz/")) {
          const path = part.replace("https://bam100.xyz", "") || "/";
          return (
            <Link
              key={idx}
              href={path}
              className="font-medium text-rose-400 underline decoration-rose-500/40 underline-offset-2 transition hover:text-rose-300"
            >
              {part}
            </Link>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}
