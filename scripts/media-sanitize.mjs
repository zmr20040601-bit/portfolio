import { readdir, readFile, writeFile, mkdir, lstat } from 'node:fs/promises';
import { resolve, extname } from 'node:path';

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const PNG_STRIP = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']);
const WEBP_STRIP = new Set(['EXIF', 'XMP ', 'ICCP']);
const ALLOWED_MEDIA_EXTS = new Set(['.webp', '.png', '.svg', '.jpg', '.jpeg']);

export function stripPngMetadata(buffer) {
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(PNG_SIG)) return buffer;
  const parts = [PNG_SIG];
  let offset = 8;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const end = offset + 12 + length;
    if (end > buffer.length) return buffer;
    if (!PNG_STRIP.has(type)) parts.push(buffer.subarray(offset, end));
    offset = end;
  }
  return Buffer.concat(parts);
}

export function stripWebpMetadata(buffer) {
  if (buffer.length < 12 || buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
    return buffer;
  }
  const chunks = [];
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const type = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const padded = size + (size % 2);
    const end = offset + 8 + padded;
    if (end > buffer.length) return buffer;
    if (!WEBP_STRIP.has(type)) {
      const chunk = Buffer.from(buffer.subarray(offset, end));
      if (type === 'VP8X' && size >= 4) {
        // Clear ICCP (0x20), EXIF (0x08), and XMP (0x04) feature flags.
        chunk[8] &= ~(0x20 | 0x08 | 0x04);
      }
      chunks.push(chunk);
    }
    offset = end;
  }
  const body = Buffer.concat([Buffer.from('WEBP', 'ascii'), ...chunks]);
  const header = Buffer.alloc(8);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

export async function syncMediaDirectory(sourceDir, targetDir) {
  let entries;
  try {
    entries = await readdir(sourceDir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  await mkdir(targetDir, { recursive: true });
  const copied = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = resolve(sourceDir, entry.name);
    const stat = await lstat(srcPath);
    if (stat.isSymbolicLink()) throw Error(`Symlink not allowed in media: ${entry.name}`);
    if (stat.isDirectory()) throw Error(`Nested directories not allowed in media: ${entry.name}`);
    const ext = extname(entry.name).toLowerCase();
    if (!ALLOWED_MEDIA_EXTS.has(ext)) {
      throw Error(`Unsupported media file type: ${entry.name}`);
    }
    let data = await readFile(srcPath);
    if (ext === '.png') data = stripPngMetadata(data);
    else if (ext === '.webp') data = stripWebpMetadata(data);
    await writeFile(resolve(targetDir, entry.name), data);
    copied.push(entry.name);
  }
  return copied.sort();
}
