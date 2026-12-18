import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const subject = String(body.subject ?? "").trim();
    const content = String(body.content ?? "").trim();

    if (!name || !email || !email.includes("@") || !subject || !content) {
      return NextResponse.json(
        { error: "이름, 올바른 이메일, 제목, 문의 내용을 모두 입력해 주세요." },
        { status: 400 }
      );
    }

    let emailSent = false;
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      try {
        const mailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.MAIL_FROM || "noreply@bam100.xyz",
            to: "biz@bam100.xyz",
            reply_to: email,
            subject: `[밤의 백과 문의] ${subject}`,
            text: `보낸 사람: ${name} (${email})\n제목: ${subject}\n\n${content}`,
          }),
        });
        emailSent = mailRes.ok;
      } catch {
        emailSent = false;
      }
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        name,
        email,
        subject,
        content,
        emailSent,
      },
      select: { id: true, createdAt: true },
    });

    return NextResponse.json({ inquiry, emailSent }, { status: 201 });
  } catch (error) {
    console.error("Create inquiry error:", error);
    return NextResponse.json({ error: "문의 접수 중 오류가 발생했습니다." }, { status: 500 });
  }
}
