import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { getUploadedFile } from "@/lib/uploaded-files";

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await context.params;
    if (!segments || segments.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Prevent path traversal
    const safeSegments = segments.filter((s) => s && !s.includes("..") && !s.includes("\\"));
    if (safeSegments.length !== segments.length) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    const key = safeSegments.join("/");
    const dbFile = await getUploadedFile(key);
    if (dbFile) {
      return new NextResponse(new Uint8Array(dbFile.data), {
        status: 200,
        headers: {
          "Content-Type": dbFile.mimeType || "application/octet-stream",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    // Fallback: legacy disk upload inside public/uploads
    const diskPath = path.join(process.cwd(), "public", "uploads", ...safeSegments);
    const bytes = await readFile(diskPath);
    const ext = path.extname(diskPath).toLowerCase();
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
