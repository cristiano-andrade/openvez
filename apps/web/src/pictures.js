// Read dimensions before asking the browser to allocate a decoded bitmap.
const maxFile = 8 * 1024 * 1024;
const maxPixels = 16_000_000;
const edge = 512;
const maxJpeg = 192 * 1024;

function checkSize(width, height) {
  if (!width || !height) throw 'invalid';
  if (width > 8192 || height > 8192 || width * height > maxPixels) throw 'size';
}

function checkPng(bytes) {
  const data = new DataView(bytes.buffer);
  if (
    data.getUint32(0) !== 0x89504e47 ||
    data.getUint32(4) !== 0x0d0a1a0a ||
    data.getUint32(8) !== 13 ||
    data.getUint32(12) !== 0x49484452
  )
    throw 'invalid';
  checkSize(data.getUint32(16), data.getUint32(20));
  for (let i = 33; i + 12 <= bytes.length; ) {
    const length = data.getUint32(i);
    const type = data.getUint32(i + 4);
    if (type === 0x6163544c || type === 0x49484452) throw 'invalid'; // animation or second header
    if (type === 0x49454e44 && !length && i + 12 === bytes.length) return;
    i += length + 12;
  }
  throw 'invalid';
}

// Walk marker lengths, including EXIF, up to the first scan. Accept only
// baseline and progressive JPEG with an unambiguous frame size.
function checkJpeg(bytes, stored = false) {
  const data = new DataView(bytes.buffer);
  if (data.getUint16(0) !== 0xffd8 || data.getUint16(bytes.length - 2) !== 0xffd9) throw 'invalid';
  let frame = false;
  for (let i = 2; i < bytes.length; ) {
    if (bytes[i++] !== 0xff) throw 'invalid';
    while (bytes[i] === 0xff) i++;
    const marker = bytes[i++];
    const length = data.getUint16(i);
    if (length < 2 || i + length > bytes.length) throw 'invalid';
    if (marker === 0xda && frame) return;
    if (marker === 0xc0 || marker === 0xc2) {
      if (frame || length < 8 || bytes[i + 2] !== 8) throw 'invalid';
      const height = data.getUint16(i + 3),
        width = data.getUint16(i + 5);
      checkSize(width, height);
      if (stored && Math.max(width, height) > edge) throw 'size';
      frame = true;
    } else if ((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe) {
      if (stored && (marker === 0xe1 || marker === 0xed || marker === 0xfe)) throw 'invalid';
    } else if (![0xc4, 0xdb, 0xdd].includes(marker)) {
      throw 'invalid';
    }
    i += length;
  }
  throw 'invalid';
}

// Only accept the payload of a small raster. Never use a stored URL as src.
export function validPicture(encoded) {
  try {
    if (!encoded || encoded.length > (maxJpeg * 4) / 3) return false;
    const raw = atob(encoded);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    checkJpeg(bytes, true);
    return true;
  } catch {
    return false;
  }
}

export async function readPicture(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return null;
  if (file.size > maxFile) throw 'size';
  if (!['image/jpeg', 'image/png'].includes(file.type)) throw 'invalid';
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (file.type === 'image/png') checkPng(bytes);
  else checkJpeg(bytes);

  // Apply EXIF orientation before discarding the source. Only pixels go
  // through the canvas, never the file name, coordinates or other tags.
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    checkSize(bitmap.width, bitmap.height);
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/jpeg', 0.82);
    if (!data.startsWith('data:image/jpeg;base64,')) throw 'invalid';
    const encoded = data.split(',')[1];
    if (encoded.length > (maxJpeg * 4) / 3) throw 'size';
    if (!validPicture(encoded)) throw 'invalid';
    return encoded;
  } finally {
    bitmap.close();
  }
}
