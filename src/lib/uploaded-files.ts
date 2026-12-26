import { prisma } from "./prisma";

let tableReady: Promise<void> | null = null;

export async function ensureUploadedFilesTable(): Promise<void> {
  if (!tableReady) {
    tableReady = prisma
      .$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS uploaded_files (
          key TEXT PRIMARY KEY,
          mime_type TEXT NOT NULL,
          data BYTEA NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `)
      .then(() => undefined)
      .catch((err) => {
        tableReady = null;
        throw err;
      });
  }
  return tableReady;
}

export async function saveUploadedFile(key: string, mimeType: string, data: Buffer): Promise<void> {
  await ensureUploadedFilesTable();
  await prisma.$executeRaw`
    INSERT INTO uploaded_files (key, mime_type, data)
    VALUES (${key}, ${mimeType}, ${data})
    ON CONFLICT (key) DO UPDATE SET
      mime_type = EXCLUDED.mime_type,
      data = EXCLUDED.data,
      created_at = NOW()
  `;
}

export async function getUploadedFile(
  key: string
): Promise<{ mimeType: string; data: Buffer } | null> {
  await ensureUploadedFilesTable();
  const rows = await prisma.$queryRaw<Array<{ mime_type: string; data: Buffer }>>`
    SELECT mime_type, data
    FROM uploaded_files
    WHERE key = ${key}
    LIMIT 1
  `;
  if (!rows[0]) return null;
  return {
    mimeType: rows[0].mime_type,
    data: Buffer.isBuffer(rows[0].data) ? rows[0].data : Buffer.from(rows[0].data),
  };
}
