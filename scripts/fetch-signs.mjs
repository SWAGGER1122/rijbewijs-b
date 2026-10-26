// Downloads official sign images (Bijlage 1 RVV 1990) if they are not present yet.
import fs from 'node:fs'
import path from 'node:path'
const dir = 'public/signs'
const map = JSON.parse(fs.readFileSync('scripts/pngmap.json', 'utf8'))
fs.mkdirSync(dir, { recursive: true })
const missing = Object.entries(map).filter(([c]) => !fs.existsSync(path.join(dir, c + '.webp')))
if (missing.length === 0) { console.log('signs present'); process.exit(0) }
const sharp = (await import('sharp')).default
const base = 'https://repository.officiele-overheidspublicaties.nl/bwb/BWBR0004825/2026-07-01_0/xml/'
for (const [code, imgs] of missing) {
  try {
    const r = await fetch(base + imgs[0]); if (!r.ok) throw new Error(r.status)
    const buf = Buffer.from(await r.arrayBuffer())
    await sharp(buf).trim({ background: '#ffffff', threshold: 10 }).resize(320, 320, { fit: 'inside' }).webp({ quality: 88 }).toFile(path.join(dir, code + '.webp'))
  } catch (e) { console.warn('sign failed', code, e.message) }
}
console.log('fetched', missing.length)
