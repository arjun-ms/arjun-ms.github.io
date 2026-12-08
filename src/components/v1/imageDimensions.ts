import fs from 'node:fs';

export interface ImageDimensions {
  width: number;
  height: number;
  ratio: number;
}

function readExifOrientation(tiff: Buffer): number {
  if (tiff.length < 8) return 1;
  const byteOrder = tiff.toString('ascii', 0, 2);
  const le = byteOrder === 'II';
  if (!le && byteOrder !== 'MM') return 1;

  const u16 = (off: number) => (le ? tiff.readUInt16LE(off) : tiff.readUInt16BE(off));
  const u32 = (off: number) => (le ? tiff.readUInt32LE(off) : tiff.readUInt32BE(off));

  if (u16(2) !== 42) return 1;
  const ifd0Offset = u32(4);
  if (ifd0Offset + 2 > tiff.length) return 1;

  const entries = u16(ifd0Offset);
  for (let i = 0; i < entries; i += 1) {
    const entryOffset = ifd0Offset + 2 + i * 12;
    if (entryOffset + 12 > tiff.length) break;
    const tag = u16(entryOffset);
    if (tag === 0x0112) {
      return u16(entryOffset + 8);
    }
  }
  return 1;
}

function applyExifOrientation(width: number, height: number, orientation: number): ImageDimensions {
  if (orientation >= 5 && orientation <= 8) {
    return { width: height, height: width, ratio: height / width };
  }
  return { width, height, ratio: width / height };
}

function parseJpeg(buf: Buffer): ImageDimensions {
  let offset = 2;
  let orientation = 1;
  let rawWidth = 0;
  let rawHeight = 0;

  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) break;

    const segLength = buf.readUInt16BE(offset + 2);
    if (segLength < 2 || offset + 2 + segLength > buf.length) break;

    if (marker === 0xe1 && segLength >= 8) {
      if (buf.toString('ascii', offset + 4, offset + 10) === 'Exif\0\0') {
        orientation = readExifOrientation(buf.subarray(offset + 10, offset + 2 + segLength));
      }
    } else if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      if (segLength >= 7) {
        rawHeight = buf.readUInt16BE(offset + 5);
        rawWidth = buf.readUInt16BE(offset + 7);
      }
      if (rawWidth > 0 && rawHeight > 0) break;
    }

    offset += 2 + segLength;
  }

  if (rawWidth <= 0 || rawHeight <= 0) {
    throw new Error('Could not parse JPEG dimensions');
  }
  return applyExifOrientation(rawWidth, rawHeight, orientation);
}

function parsePng(buf: Buffer): ImageDimensions {
  if (buf.length < 24 || buf.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('Could not parse PNG dimensions');
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height, ratio: width / height };
}

function parseWebp(buf: Buffer): ImageDimensions {
  if (buf.length < 30 || buf.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('Could not parse WebP dimensions');
  }
  let width = 0;
  let height = 0;
  let orientation = 1;
  let offset = 12;

  while (offset + 8 <= buf.length) {
    const chunk = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    const payloadStart = offset + 8;

    if (chunk === 'VP8X' && size >= 10 && payloadStart + 10 <= buf.length) {
      width = 1 + (buf[payloadStart + 4] | (buf[payloadStart + 5] << 8) | (buf[payloadStart + 6] << 16));
      height = 1 + (buf[payloadStart + 7] | (buf[payloadStart + 8] << 8) | (buf[payloadStart + 9] << 16));
    } else if (chunk === 'VP8 ' && size >= 10 && width === 0 && payloadStart + 10 <= buf.length) {
      if (buf[payloadStart + 3] === 0x9d && buf[payloadStart + 4] === 0x01 && buf[payloadStart + 5] === 0x2a) {
        width = buf.readUInt16LE(payloadStart + 6) & 0x3fff;
        height = buf.readUInt16LE(payloadStart + 8) & 0x3fff;
      }
    } else if (chunk === 'VP8L' && size >= 5 && width === 0 && payloadStart + 5 <= buf.length) {
      const bits = buf.readUInt32LE(payloadStart + 1);
      width = (bits & 0x3fff) + 1;
      height = ((bits >> 14) & 0x3fff) + 1;
    } else if (chunk === 'EXIF' && payloadStart + size <= buf.length) {
      const tiffStart = buf.toString('ascii', payloadStart, payloadStart + 6) === 'Exif\0\0'
        ? payloadStart + 6
        : payloadStart;
      orientation = readExifOrientation(buf.subarray(tiffStart, payloadStart + size));
    }

    offset = payloadStart + size + (size % 2);
  }

  if (width <= 0 || height <= 0) {
    throw new Error('Could not parse WebP dimensions');
  }
  return applyExifOrientation(width, height, orientation);
}

/**
 * Reads orientation-corrected pixel dimensions from a local JPEG, PNG, or WebP file.
 */
export function readImageDimensions(filePath: string): ImageDimensions {
  const buf = fs.readFileSync(filePath);
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) {
    return parseJpeg(buf);
  }
  if (buf.length >= 8 && buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') {
    return parsePng(buf);
  }
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return parseWebp(buf);
  }
  throw new Error(`Unsupported image format: ${filePath}`);
}
