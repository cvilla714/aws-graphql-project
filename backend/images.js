const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

const CONTENT_TYPES = { jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp' };

const contentType = (name) => CONTENT_TYPES[name.split('.').pop()];

// Reads the type from the first bytes, because a file name can say anything
function imageExtension(data) {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (data.subarray(0, 8).equals(Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'))) return 'png';
  const start = data.toString('latin1', 0, 12);
  if (/^GIF8[79]a/.test(start)) return 'gif';
  if (/^RIFF.{4}WEBP$/s.test(start)) return 'webp';
  return null;
}

module.exports = { MAX_IMAGE_BYTES, contentType, imageExtension };
