import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { deflateSync } from 'node:zlib'

/**
 * Generate the PWA icons without a raster library.
 *
 * The art is a 16×16 pixel beast face, scaled with nearest-neighbour blocks so
 * it keeps the same look as the in-game sprites.
 */
const OUT = resolve('public/icons')

const PALETTE = {
  k: [26, 16, 32, 255], // outline
  r: [217, 72, 72, 255], // crimson
  R: [168, 47, 52, 255], // shaded crimson
  c: [242, 236, 224, 255], // cream face
  d: [36, 28, 48, 255], // eyes
  g: [242, 193, 78, 255], // gold muzzle
}
const BACKGROUND = [26, 20, 32, 255]

const ART = [
  '..kk........kk..',
  '.krrk......krrk.',
  '.krrrkkkkkkrrrk.',
  'krrrrrrrrrrrrrrk',
  'krRRrrrrrrrrRRrk',
  'krRrccccccccrRrk',
  'krRccccccccccRrk',
  'krccccccccccccrk',
  'krccddccccddccrk',
  'krccddccccddccrk',
  'krccccccccccccrk',
  'krRccggggggccRrk',
  '.kRrrccccccrrRk.',
  '..kkRRRRRRRRkk..',
  '...kkkkkkkkkk...',
  '................',
]

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const name = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])))
  return Buffer.concat([length, name, data, crc])
}

function png(width, height, rgba) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1)
    raw[rowStart] = 0 // no filter
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function renderIcon(size, margin = 0) {
  const pixels = Buffer.alloc(size * size * 4)
  const drawSize = size * (1 - margin * 2)
  const offset = (size - drawSize) / 2
  const artCell = drawSize / 16
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = BACKGROUND
      const ax = Math.floor((x - offset) / artCell)
      const ay = Math.floor((y - offset) / artCell)
      if (ax >= 0 && ax < 16 && ay >= 0 && ay < 16) {
        const pixel = PALETTE[ART[ay][ax]]
        if (pixel) color = pixel
      }
      const index = (y * size + x) * 4
      pixels[index] = color[0]
      pixels[index + 1] = color[1]
      pixels[index + 2] = color[2]
      pixels[index + 3] = color[3]
    }
  }
  return png(size, size, pixels)
}

mkdirSync(OUT, { recursive: true })
const icons = [
  ['icon-192.png', 192, 0],
  ['icon-512.png', 512, 0],
  ['icon-maskable-512.png', 512, 0.12],
  ['apple-touch-icon-180.png', 180, 0],
]
for (const [name, size, margin] of icons) {
  const data = renderIcon(size, margin)
  writeFileSync(resolve(OUT, name), data)
  console.log(`${name}: ${size}×${size}, ${data.length} bytes`)
}
