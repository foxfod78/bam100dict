import { prisma } from "@/lib/prisma";
import { getAiConfigPublic } from "@/lib/ai-client";
import { getBotProfileLogs, getBotProfilesConfig } from "@/lib/bot-profiles";
import { getAllScheduleTimesMap } from "@/lib/bot-times";
import { AdminBotManager } from "@/components/AdminBotManager";

export const dynamic = "force-dynamic";

export default async function AdminBotsPage() {
  const [schedules, accounts, logs, aiConfig, botProfilesConfig, botProfileLogs] =
    await Promise.all([
      prisma.botSchedule.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.user.findMany({
        where: { status: "ACTIVE" },
        orderBy: [{ role: "desc" }, { level: "desc" }],
        select: {
          id: true,
          nickname: true,
          email: true,
          role: true,
          level: true,
          titleName: true,
        },
      }),
      prisma.botExecutionLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      getAiConfigPublic(),
      getBotProfilesConfig(),
      getBotProfileLogs(),
    ]);

  const scheduleTimesMap = await getAllScheduleTimesMap(schedules.map((s) => s.id));

  return (
    <AdminBotManager
      initialAiConfig={aiConfig}
      initialSchedules={schedules.map((s) => ({
        ...s,
        accountIds: Array.isArray(s.accountIds) ? (s.accountIds as string[]) : [],
        startAt: s.startAt.toISOString(),
        endAt: s.endAt.toISOString(),
        lastRunAt: s.lastRunAt ? s.lastRunAt.toISOString() : null,
        createdAt: s.createdAt.toISOString(),
      }))}
      initialScheduleTimes={scheduleTimesMap}
      accounts={accounts}
      initialLogs={logs.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
      }))}
      initialBotProfilesConfig={botProfilesConfig}
      initialBotProfileLogs={botProfileLogs}
    />
  );
}
