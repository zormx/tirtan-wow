import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp, { type Metadata } from "sharp";
import { db } from "@/lib/db";
import { getStorageDir } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { MAX_IMAGE_DIMENSION, MAX_UPLOAD_BYTES, type ALLOWED_IMAGE_MIME } from "@/lib/domain/constants";

type DetectedImage = { mime: (typeof ALLOWED_IMAGE_MIME)[number]; extension: "jpg" | "png" | "webp" };

/** Detects the real image type from file signatures. The browser-declared type is never trusted. */
export function detectImageType(buffer: Buffer): DetectedImage | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", extension: "jpg" };
  }
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(pngSignature)) {
    return { mime: "image/png", extension: "png" };
  }
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return { mime: "image/webp", extension: "webp" };
  }
  return null;
}

export function storageRoot(): string {
  return path.resolve(getStorageDir());
}

export function storagePathFor(storageKey: string): string {
  // storageKey is server-generated (hex + extension). Still verify it stays inside the storage root.
  if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(storageKey)) throw new AppError("مسیر فایل نامعتبر است.", "INVALID_STORAGE_KEY");
  const root = storageRoot();
  const resolved = path.resolve(root, "files", storageKey);
  if (!resolved.startsWith(path.join(root, "files") + path.sep)) throw new AppError("مسیر فایل نامعتبر است.", "INVALID_STORAGE_KEY");
  return resolved;
}

export type PreparedImage = {
  bytes: Buffer;
  mime: string;
  storageKey: string;
  width: number;
  height: number;
};

/**
 * Validates and re-encodes an image without storing it. Use this before any database write,
 * so a rejected file never leaves a half-created record behind.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  if (file.size <= 0) throw new AppError("فایل خالی است.", "EMPTY_FILE");
  if (file.size > MAX_UPLOAD_BYTES) throw new AppError("حجم هر تصویر نباید بیشتر از ۵ مگابایت باشد.", "FILE_TOO_LARGE");

  const input = Buffer.from(await file.arrayBuffer());
  if (input.length > MAX_UPLOAD_BYTES) throw new AppError("حجم هر تصویر نباید بیشتر از ۵ مگابایت باشد.", "FILE_TOO_LARGE");

  const detected = detectImageType(input);
  if (!detected) throw new AppError("فقط تصویر JPEG، PNG یا WebP پذیرفته می‌شود.", "UNSUPPORTED_TYPE");

  let meta: Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: 40_000_000 }).metadata();
  } catch {
    throw new AppError("فایل تصویر خراب است یا قابل خواندن نیست.", "UNREADABLE_IMAGE");
  }
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (width <= 0 || height <= 0 || width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    throw new AppError(`ابعاد تصویر نباید بیشتر از ${MAX_IMAGE_DIMENSION} پیکسل باشد.`, "IMAGE_DIMENSIONS");
  }

  // Re-encode: removes EXIF/GPS and other metadata, and applies the orientation.
  let pipeline = sharp(input, { limitInputPixels: 40_000_000 }).rotate();
  if (detected.extension === "jpg") pipeline = pipeline.jpeg({ quality: 86, mozjpeg: true });
  else if (detected.extension === "png") pipeline = pipeline.png({ compressionLevel: 9 });
  else pipeline = pipeline.webp({ quality: 86 });
  const output = await pipeline.toBuffer();
  if (output.length > MAX_UPLOAD_BYTES) throw new AppError("حجم تصویر پس از پردازش بیش از حد مجاز است.", "FILE_TOO_LARGE");

  return {
    bytes: output,
    mime: detected.mime,
    storageKey: `${crypto.randomBytes(16).toString("hex")}.${detected.extension}`,
    width,
    height,
  };
}

/** Writes a prepared image to private storage and creates its Upload row. */
export async function persistPreparedImage(
  prepared: PreparedImage,
  params: { kind: "PUBLIC_PRODUCT" | "PRIVATE_ATTACHMENT"; uploaderId: string | null; sellRequestId?: string; ticketId?: string },
): Promise<{ id: string }> {
  const target = storagePathFor(prepared.storageKey);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, prepared.bytes, { flag: "wx", mode: 0o640 });
  try {
    const upload = await db.upload.create({
      data: {
        kind: params.kind,
        storageKey: prepared.storageKey,
        mimeType: prepared.mime,
        sizeBytes: prepared.bytes.length,
        width: prepared.width,
        height: prepared.height,
        uploaderId: params.uploaderId,
        sellRequestId: params.sellRequestId ?? null,
        ticketId: params.ticketId ?? null,
      },
    });
    return { id: upload.id };
  } catch (error) {
    await fs.rm(target, { force: true });
    throw error;
  }
}

export async function readUploadBytes(storageKey: string): Promise<Buffer> {
  return fs.readFile(storagePathFor(storageKey));
}
