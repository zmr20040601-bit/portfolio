import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripPngMetadata, stripWebpMetadata, syncMediaDirectory } from './media-sanitize.mjs';

function makeChunk(type, payload) {
  const len = Buffer.alloc(4); len.writeUInt32BE(payload.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  return Buffer.concat([len, t, payload, crc]);
}

test('stripPngMetadata removes tEXt/iTXt/eXIf/tIME chunks and preserves IHDR/IDAT/IEND', () => {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const raw = Buffer.concat([
    sig,
    makeChunk('IHDR', Buffer.alloc(13)),
    makeChunk('tEXt', Buffer.from('Software\0macOS')),
    makeChunk('iTXt', Buffer.from('XML:com.adobe.xmp')),
    makeChunk('IDAT', Buffer.from([1, 2, 3])),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
  const clean = stripPngMetadata(raw);
  assert(!clean.includes(Buffer.from('tEXt')));
  assert(!clean.includes(Buffer.from('iTXt')));
  assert(clean.includes(Buffer.from('IHDR')));
  assert(clean.includes(Buffer.from('IDAT')));
  assert(clean.includes(Buffer.from('IEND')));
});

test('stripWebpMetadata removes EXIF/XMP/ICCP chunks and updates RIFF length', () => {
  const riffChunk = (fourcc, data) => {
    const pad = data.length % 2 ? Buffer.from([0]) : Buffer.alloc(0);
    const size = Buffer.alloc(4); size.writeUInt32LE(data.length, 0);
    return Buffer.concat([Buffer.from(fourcc, 'ascii'), size, data, pad]);
  };
  const body = Buffer.concat([
    Buffer.from('WEBP', 'ascii'),
    riffChunk('VP8 ', Buffer.from([1, 2, 3, 4])),
    riffChunk('EXIF', Buffer.from('secret-camera')),
    riffChunk('XMP ', Buffer.from('<xmp/>')),
  ]);
  const header = Buffer.alloc(8);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(body.length, 4);
  const clean = stripWebpMetadata(Buffer.concat([header, body]));
  assert(!clean.includes(Buffer.from('EXIF')));
  assert(!clean.includes(Buffer.from('XMP ')));
  assert.equal(clean.readUInt32LE(4), clean.length - 8);
});

test('syncMediaDirectory rejects .pdf files and sanitizes copied PNGs', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'media-sync-'));
  const src = join(dir, 'src'), dst = join(dir, 'dst');
  try {
    await Promise.all([mkdir(src), mkdir(dst)]);
    await writeFile(join(src, 'resume.pdf'), '%PDF-1.4');
    await assert.rejects(() => syncMediaDirectory(src, dst), /Unsupported media/);
    await rm(join(src, 'resume.pdf'));

    const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const png = Buffer.concat([
      sig,
      makeChunk('IHDR', Buffer.alloc(13)),
      makeChunk('tEXt', Buffer.from('Comment\0Screenshot')),
      makeChunk('IEND', Buffer.alloc(0)),
    ]);
    await writeFile(join(src, 'shot.png'), png);
    const copied = await syncMediaDirectory(src, dst);
    assert.deepEqual(copied, ['shot.png']);
    const out = await readFile(join(dst, 'shot.png'));
    assert(!out.includes(Buffer.from('tEXt')));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('stripPngMetadata and stripWebpMetadata throw on truncated/malformed buffers', () => {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const badLen = Buffer.alloc(12);
  badLen.writeUInt32BE(999, 0);
  badLen.write('tEXt', 4, 'ascii');
  assert.throws(() => stripPngMetadata(Buffer.concat([sig, badLen])), /Malformed|truncated/i);

  const badWebp = Buffer.alloc(20);
  badWebp.write('RIFF', 0, 'ascii');
  badWebp.writeUInt32LE(500, 4);
  badWebp.write('WEBP', 8, 'ascii');
  badWebp.write('EXIF', 12, 'ascii');
  badWebp.writeUInt32LE(200, 16);
  assert.throws(() => stripWebpMetadata(badWebp), /Malformed|truncated/i);
});
