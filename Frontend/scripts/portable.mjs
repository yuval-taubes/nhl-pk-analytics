import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { build } from 'vite'

// Produce one file that also runs from file://, including the historical reports.
const destination = process.argv[2] ?? 'dist/PK-Lab.html'
const bundle = await build({
  base: './',
  build: {
    write: false,
    cssCodeSplit: false,
    modulePreload: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const chunks = bundle.output.filter((item) => item.type === 'chunk')
const styles = bundle.output.filter((item) => item.fileName.endsWith('.css'))
if (chunks.length !== 1 || styles.length !== 1) throw Error('Expected one script and one stylesheet')
async function data(name, file) {
  const json = JSON.stringify(JSON.parse(await readFile('public/data/' + file, 'utf8')))
  return (
    '<script type="application/json" id="pk-' + name + '">' + json.replaceAll('<', '\\u003c') + '</script>'
  )
}
const source = await readFile('index.html', 'utf8')
const icon = (await readFile('public/favicon.svg')).toString('base64')
const script = chunks[0].code.replace(/<\/script/gi, '<\\/script')
const inline = [
  await data('games', 'games.json'),
  ...(await Promise.all(
    [2021, 2022, 2023, 2024, 2025, 2026].map((year) => data('plays-' + year, 'plays-' + year + '.json'))
  )),
  await data('dashboard', 'dashboard.json'),
  '<script type="module">' + script + '</script>',
].join('\n')
const html = source
  .replace('/favicon.svg', 'data:image/svg+xml;base64,' + icon)
  .replace('</head>', () => '<style>' + styles[0].source + '</style></head>')
  .replace('<script type="module" src="/src/main.tsx"></script>', () => inline)
if (!html.includes(inline)) throw Error('Could not find entry script')
await mkdir(dirname(destination), { recursive: true })
await writeFile(destination, html)
console.log('Portable app written to ' + destination)
