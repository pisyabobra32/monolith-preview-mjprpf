import { build } from 'vite'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const names = (await readdir('public/images')).filter(name => name.endsWith('.webp'))
const images = {}
for (const name of names) {
  const bytes = await readFile('public/images/' + name)
  images[name.slice(0, -5)] = 'data:image/webp;base64,' + bytes.toString('base64')
}
assert.equal(names.length, 7)

const result = await build({
  mode: 'portable',
  define: {
    __OFFLINE_IMAGES__: JSON.stringify(images),
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    lib: { entry: 'src/main.tsx', name: 'Monolith', formats: ['iife'] },
    cssCodeSplit: false,
    minify: true,
    write: false,
    copyPublicDir: false,
  },
})
const output = (Array.isArray(result) ? result[0] : result).output
const chunks = output.filter(file => file.type === 'chunk')
const styles = output.filter(file => file.fileName.endsWith('.css'))
assert.equal(chunks.length, 1)
assert.equal(styles.length, 1)
const js = chunks[0].code.replace(/<\/script/gi, '<\\/script')
const css = styles[0].source.toString()
for (const photo of Object.values(images)) assert.ok(js.includes(photo), 'Missing photo')
for (const url of css.matchAll(/url\(([^)]+)\)/g)) assert.match(url[1], /^["']?data:/)
assert.doesNotMatch(js, /import\.meta\.|__OFFLINE_IMAGES__|\/api\/bookings/)

const licenses = output.find(file => file.fileName === 'licenses.txt').source.toString()
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const html = (await readFile('index.html', 'utf8'))
  .replace(/^ *<meta property="og:.*\n/gm, '')
  .replace(/^ *<link rel="preload".*\n/gm, '')
  .replace(/<link rel="icon".*\/>/, '<link rel="icon" href="data:," />')
  .replace('</head>', () => '<style>' + css + '</style>\n</head>')
  .replace(/<script type="module".*<\/script>/, () => '<script>' + js + '</script>')
  .replace('</body>', () => '<template id="licenses">' + licenses + '</template>\n</body>')

assert.doesNotMatch(html, /<script[^>]+(?:src=|type="module")|%BASE_URL%/)
await mkdir('delivery-monolith', { recursive: true })
const file = 'delivery-monolith/MONOLITH-site.html'
await writeFile(file, html)
console.log(file, Buffer.byteLength(html), 'bytes')
