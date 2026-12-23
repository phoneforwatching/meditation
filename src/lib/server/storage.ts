import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '$env/dynamic/private';

export type UploadBucket = 'avatars' | 'daily-checkins';

const VALID_BUCKETS = new Set<string>(['avatars', 'daily-checkins']);
const SAFE_FILENAME_RE = /^[A-Za-z0-9._-]+$/;

export function getUploadDir(): string {
    return env.UPLOAD_DIR || path.resolve(process.cwd(), 'uploads');
}

export function isValidBucket(bucket: string): bucket is UploadBucket {
    return VALID_BUCKETS.has(bucket);
}

export function isSafeFileName(fileName: string): boolean {
    return (
        SAFE_FILENAME_RE.test(fileName) &&
        fileName !== '.' &&
        fileName !== '..' &&
        !fileName.includes('..')
    );
}

export async function saveUpload(
    bucket: UploadBucket,
    fileName: string,
    buffer: Buffer
): Promise<string> {
    const cleanName = path.basename(fileName);
    if (!isSafeFileName(cleanName)) {
        throw new Error('Invalid upload filename');
    }

    const dir = path.join(getUploadDir(), bucket);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, cleanName), buffer);

    return `/uploads/${bucket}/${cleanName}`;
}

export async function readUpload(
    bucket: string,
    fileName: string
): Promise<{ data: Buffer; contentType: string } | null> {
    if (!isValidBucket(bucket) || !isSafeFileName(fileName)) {
        return null;
    }

    const filePath = path.join(getUploadDir(), bucket, fileName);
    try {
        const data = await readFile(filePath);
        const ext = path.extname(fileName).toLowerCase();
        const contentType =
            ext === '.jpg' || ext === '.jpeg'
                ? 'image/jpeg'
                : ext === '.png'
                  ? 'image/png'
                  : ext === '.webp'
                    ? 'image/webp'
                    : ext === '.gif'
                      ? 'image/gif'
                      : 'application/octet-stream';
        return { data, contentType };
    } catch {
        return null;
    }
}
