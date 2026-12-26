import { NextResponse } from "next/server";
import path from "path";
import { getCurrentUser } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/uploaded-files";

const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);
const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "업로드할 파일이 없습니다." }, { status: 400 });
    }

    const folderParam = formData.get("folder");
    const folder =
      folderParam === "stories" ? "stories" : folderParam === "guides" ? "guides" : "banners";

    const ext = path.extname(file.name).toLowerCase() || ".png";
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json({ error: "지원하지 않는 이미지 형식입니다." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    if (bytes.byteLength > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "이미지 크기는 8MB 이하만 업로드 가능합니다." }, { status: 400 });
    }

    const buffer = Buffer.from(bytes);
    const prefix = folder === "stories" ? "story" : folder === "guides" ? "guide" : "banner";
    const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    const key = `${folder}/${filename}`;
    const mimeType = file.type || MIME_BY_EXT[ext] || "image/png";

    await saveUploadedFile(key, mimeType, buffer);

    return NextResponse.json({ url: `/api/uploads/${key}` }, { status: 201 });
  } catch (error) {
    console.error("Upload banner image error:", error);
    return NextResponse.json({ error: "이미지 업로드 중 오류가 발생했습니다." }, { status: 500 });
  }
}
