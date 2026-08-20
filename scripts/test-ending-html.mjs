/**
 * Tests automatisés du bloc HTML (Merci) — options fonctionnelles.
 * Exécution : node --experimental-strip-types scripts/test-ending-html.mjs
 * (ou via tsx / node avec imports compilés)
 */
import { JSDOM } from 'jsdom'

// DOM pour sanitizeCustomEndingHtml
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>')
globalThis.document = dom.window.document
globalThis.Node = dom.window.Node
globalThis.HTMLElement = dom.window.HTMLElement
globalThis.DocumentFragment = dom.window.DocumentFragment

const {
  buildEndingHtmlSrcDoc,
  sanitizeCustomEndingHtml,
  scopedEndingCss,
} = await import('../src/components/builder/ending/sanitizeEndingHtml.ts')

const {
  createEndingBlock,
  normalizeEndingBlocks,
  normalizeEndingConfig,
} = await import('../src/components/builder/ending/endingTypes.ts')

let passed = 0
let failed = 0

function assert(name, condition, detail = '') {
  if (condition) {
    passed += 1
    console.log(`  ✅ ${name}`)
  } else {
    failed += 1
    console.log(`  ❌ ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

console.log('\n=== 1. HTML / CSS (srcDoc iframe) ===')
{
  const html = '<h2 style="color:tomato">Hello</h2>'
  const css = 'h2 { text-decoration: underline; }'
  const srcDoc = buildEndingHtmlSrcDoc(html, css, false)
  assert('HTML présent dans srcDoc', srcDoc.includes('Hello') && srcDoc.includes('tomato'))
  assert('CSS présent dans srcDoc', srcDoc.includes('text-decoration: underline'))
  assert('Balise style présente', srcDoc.includes('<style>') && srcDoc.includes('</style>'))
}

console.log('\n=== 2. CSS sans iframe (scoped) ===')
{
  const scoped = scopedEndingCss('h2 { text-decoration: underline; }', 'eh-test')
  assert('@scope généré', scoped.includes('@scope (.eh-test)'))
  assert('règle CSS conservée', scoped.includes('text-decoration: underline'))
  assert('vide si CSS vide', scopedEndingCss('  ', 'eh-test') === '')
}

console.log('\n=== 3. Sanitize (scripts retirés en éditeur) ===')
{
  const dirty = '<h2>Hi</h2><script>alert(1)</script><img src="https://x.test/a.png" alt="a">'
  const clean = sanitizeCustomEndingHtml(dirty)
  assert('garde h2', clean.includes('<h2>') && clean.includes('Hi'))
  assert('retire script', !clean.toLowerCase().includes('<script'))
  assert('garde img https', clean.includes('<img') && clean.includes('https://x.test/a.png'))
}

console.log('\n=== 4. Persistance des champs bloc ===')
{
  const block = createEndingBlock('html', {
    html: '<h2 style="color:tomato">Hello</h2>',
    css: 'h2 { text-decoration: underline; }',
    allowScripts: true,
    renderInIframe: true,
    halfWidth: true,
    hideAlways: false,
  })
  const normalized = normalizeEndingBlocks([block])
  const b = normalized.find((x) => x.type === 'html')
  assert('html conservé', b?.html?.includes('Hello') === true)
  assert('css conservé', b?.css?.includes('underline') === true)
  assert('allowScripts=true', b?.allowScripts === true)
  assert('renderInIframe=true', b?.renderInIframe === true)
  assert('halfWidth=true', b?.halfWidth === true)
  assert('hideAlways=false/undefined', b?.hideAlways !== true)
}

console.log('\n=== 5. Toujours masquer (page publique) ===')
{
  const blocks = normalizeEndingBlocks([
    createEndingBlock('html', { html: '<p>A</p>', hideAlways: true }),
    createEndingBlock('html', { html: '<p>B</p>', hideAlways: false }),
  ])
  const visible = blocks.filter((b) => !b.hideAlways)
  assert('masqué exclu', !visible.some((b) => b.html?.includes('>A<')))
  assert('visible gardé', visible.some((b) => b.html?.includes('>B<')))
}

console.log('\n=== 6. Demi-largeur (classe) ===')
{
  const half = createEndingBlock('html', { halfWidth: true })
  const full = createEndingBlock('html', { halfWidth: false })
  const widthClass = (b) => (b.halfWidth ? 'w-full max-w-[50%]' : 'w-full')
  assert('demi → max-w-[50%]', widthClass(half) === 'w-full max-w-[50%]')
  assert('plein → w-full', widthClass(full) === 'w-full')
}

console.log('\n=== 7. Scripts : éditeur vs publié ===')
{
  const withScript = '<p>x</p><script>document.body.style.background="lime"</script>'
  const editorDoc = buildEndingHtmlSrcDoc(withScript, '', false)
  const publishedDoc = buildEndingHtmlSrcDoc(withScript, '', true)
  assert('éditeur : script retiré', !editorDoc.toLowerCase().includes('<script'))
  assert('publié + allowScripts : script gardé', publishedDoc.toLowerCase().includes('<script'))
}

console.log('\n=== 8. Config ending complète ===')
{
  const config = normalizeEndingConfig({
    type: 'page',
    confetti: true,
    blocks: [
      { id: 'thanks-main', type: 'thanks', label: 'Merci' },
      createEndingBlock('html', {
        html: '<h2 style="color:tomato">Hello</h2>',
        css: 'h2 { text-decoration: underline; }',
        halfWidth: true,
        renderInIframe: true,
      }),
    ],
  })
  assert('bloc thanks présent', config.blocks?.some((b) => b.type === 'thanks') === true)
  assert('bloc html présent', config.blocks?.some((b) => b.type === 'html') === true)
  const htmlBlock = config.blocks?.find((b) => b.type === 'html')
  assert(
    'css + halfWidth après normalizeEndingConfig',
    htmlBlock?.css?.includes('underline') === true && htmlBlock?.halfWidth === true,
  )
}

console.log(`\n——— Résultat : ${passed} OK, ${failed} KO ———\n`)
process.exit(failed > 0 ? 1 : 0)
