/* DynamiteOrbit.ai — reading the archives a board comes in that are not a .zip : a .tar, a .tgz (.tar.gz), and the files an ODB++ product
   model may keep in « UNIX compress » format (.Z). The counterpart of core/unzip.js. No dependency : a .gz is inflated by the browser
   itself (DecompressionStream « gzip », in Node too) ; tar headers and LZW codes are read by hand.
   - tar : the POSIX ustar layout (512-byte header : name, size in octal, type, prefix), GNU long names (type « L »), pax headers skipped.
   - .Z : LZW codes of 9 to 16 bits, block mode (code 256 clears the table), codes read in groups of n_bits bytes — a group is left when the
     width of a code changes, as the original compress writes it. Checked against files written by an independent compressor (tests). */

const dec = new TextDecoder("utf-8");
const str = (b, o, n) => { let e = o; while (e < o + n && b[e]) e++; return dec.decode(b.subarray(o, e)); };
const octal = (b, o, n) => { const s = str(b, o, n).trim(); return s ? parseInt(s, 8) : 0; };

/** Is it gzip (1f 8b), UNIX compress (1f 9d), a tar (« ustar » at 257) ? */
export const isGzip = (b) => b.length > 2 && b[0] === 0x1f && b[1] === 0x8b;
export const isCompress = (b) => b.length > 2 && b[0] === 0x1f && b[1] === 0x9d;
export const isTar = (b) => b.length >= 512 && str(b, 257, 5) === "ustar";

/** A .gz inflated. → Uint8Array */
export async function gunzip(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** A .tar → { files: [{ name, bytes }], skipped: [{ name, why }] }. o : { maxFiles (4000), maxBytes (per file : 64 MB) } */
export function untar(bytes, o = {}) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), files = [], skipped = [], maxFiles = o.maxFiles || 4000, maxBytes = o.maxBytes || 64 * 1024 * 1024;
  let at = 0, longName = null;
  while (at + 512 <= b.length) {
    if (b.subarray(at, at + 512).every((x) => x === 0)) break;      // two empty blocks end the archive
    const size = octal(b, at + 124, 12), type = String.fromCharCode(b[at + 156] || 48), prefix = str(b, at + 345, 155), start = at + 512;
    let name = longName || (prefix ? `${prefix}/${str(b, at, 100)}` : str(b, at, 100)); longName = null;
    if (start + size > b.length) throw new Error("Archive .tar tronquée.");
    if (type === "L") longName = str(b, start, size);                  // GNU : the long name of the next entry
    else if (type === "0" || type === "\0" || type === "7") {
      name = name.replace(/^\.\//, "");
      if (files.length >= maxFiles) skipped.push({ name, why: `plus de ${maxFiles} fichiers` });
      else if (size > maxBytes) skipped.push({ name, why: "fichier trop gros" });
      else files.push({ name, bytes: b.slice(start, start + size) });
    }                                                                  // directories, links, pax headers (x, g) : nothing to read
    at = start + Math.ceil(size / 512) * 512;
  }
  return { files, skipped };
}

/** A « UNIX compress » (.Z) stream decoded. → Uint8Array ; throws a French message when it is not one. */
export function unlzw(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (!isCompress(b)) throw new Error("Ce n'est pas un fichier compressé « .Z ».");
  const flags = b[2], maxBits = flags & 0x1f, block = !!(flags & 0x80);
  if (maxBits < 9 || maxBits > 16) throw new Error(`Fichier .Z : largeur de code ${maxBits} non prise en charge.`);
  const prefix = new Uint32Array(1 << maxBits), suffix = new Uint8Array(1 << maxBits), stack = new Uint8Array(1 << maxBits);
  for (let i = 0; i < 256; i++) suffix[i] = i;
  const out = []; let chunk = new Uint8Array(1 << 16), len = 0;
  const put = (x) => { if (len === chunk.length) { out.push(chunk); chunk = new Uint8Array(chunk.length); len = 0; } chunk[len++] = x; };
  let nBits = 9, maxCode = (1 << nBits) - 1, free = block ? 257 : 256, oldCode = -1, finChar = 0;
  let bitPos = 3 * 8, groupStart = bitPos;                               // codes are read in groups of nBits bytes, from just after the header
  const total = b.length * 8;
  for (;;) {
    if (bitPos + nBits > total) break;
    let code = 0; for (let k = 0; k < nBits; k++) { const p = bitPos + k; if (b[p >> 3] & (1 << (p & 7))) code |= 1 << k; }
    bitPos += nBits;
    if (oldCode === -1) { if (code > 255) throw new Error("Fichier .Z abîmé (premier code)."); finChar = code; oldCode = code; put(code); continue; }
    if (code === 256 && block) {                                          // clear : the table starts again, the rest of the group is skipped
      free = 256; const g = nBits * 8; bitPos = groupStart + Math.ceil((bitPos - groupStart) / g) * g; groupStart = bitPos; nBits = 9; maxCode = (1 << nBits) - 1; continue;
    }
    let inCode = code, sp = 0;
    if (code >= free) { if (code > free) throw new Error("Fichier .Z abîmé (code hors table)."); stack[sp++] = finChar; code = oldCode; }
    while (code >= 256) { stack[sp++] = suffix[code]; code = prefix[code]; }
    finChar = suffix[code]; stack[sp++] = finChar;
    while (sp) put(stack[--sp]);
    if (free < (1 << maxBits)) { prefix[free] = oldCode; suffix[free] = finChar; free++; }
    oldCode = inCode;
    if (free > maxCode && nBits < maxBits) { const g = nBits * 8; bitPos = groupStart + Math.ceil((bitPos - groupStart) / g) * g; groupStart = bitPos; nBits++; maxCode = (1 << nBits) - 1; }
  }
  out.push(chunk.subarray(0, len));
  const all = new Uint8Array(out.reduce((s, c) => s + c.length, 0)); let o = 0; for (const c of out) { all.set(c, o); o += c.length; }
  return all;
}

/** Whatever an archive holds : a .tgz / .tar.gz / .tar → its files ; a file ending in .Z is decoded and loses its .Z. */
export async function expandArchive(bytes, o = {}) {
  let b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (isGzip(b)) b = await gunzip(b);
  if (!isTar(b)) throw new Error("Archive illisible : ni .tar, ni .tgz.");
  const r = untar(b, o);
  r.files = r.files.map((f) => (/\.Z$/.test(f.name) && isCompress(f.bytes) ? { name: f.name.slice(0, -2), bytes: unlzw(f.bytes) } : f));
  return r;
}
