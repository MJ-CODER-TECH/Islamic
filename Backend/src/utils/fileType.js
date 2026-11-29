'use strict';

/**
 * Lightweight magic-number detection for the whitelisted upload types.
 * Returns { mime, extensions } or null. Never trusts client supplied names/mime types.
 */
const ascii = (buf, start, end) => buf.toString('ascii', start, end);

const SIGNATURES = [
  { mime: 'image/jpeg', extensions: ['jpg', 'jpeg'], test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/png', extensions: ['png'], test: (b) => b.length > 8 && b[0] === 0x89 && ascii(b, 1, 4) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a },
  { mime: 'image/webp', extensions: ['webp'], test: (b) => b.length > 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP' },
  { mime: 'application/pdf', extensions: ['pdf'], test: (b) => b.length > 5 && ascii(b, 0, 5) === '%PDF-' },
  { mime: 'audio/wav', extensions: ['wav'], test: (b) => b.length > 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WAVE' },
  { mime: 'audio/mpeg', extensions: ['mp3'], test: (b) => b.length > 3 && (ascii(b, 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) },
  { mime: 'video/webm', extensions: ['webm'], test: (b) => b.length > 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3 },
  {
    // ISO base media container: mp4 (video) and m4a (audio) share the "ftyp" box.
    mime: 'video/mp4',
    extensions: ['mp4', 'm4a'],
    test: (b) => b.length > 12 && ascii(b, 4, 8) === 'ftyp',
    resolve: (b) => (ascii(b, 8, 12).trim().toUpperCase().startsWith('M4A') ? { mime: 'audio/mp4', extensions: ['m4a'] } : null),
  },
];

const detectFileType = (buffer) => {
  if (!buffer || !buffer.length) return null;
  for (const signature of SIGNATURES) {
    if (signature.test(buffer)) {
      const resolved = signature.resolve ? signature.resolve(buffer) : null;
      return resolved || { mime: signature.mime, extensions: signature.extensions };
    }
  }
  return null;
};

module.exports = { detectFileType };
