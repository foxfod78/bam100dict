import { SupportSidebar } from "@/components/SupportSidebar";

export default function SupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <SupportSidebar />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
