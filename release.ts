import {
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  existsSync,
} from 'node:fs'
import { join } from 'node:path'
import { registry } from './src/tools/registry'
import type { Plugin } from 'vite'

const read = (path: string) => readFileSync(path, 'utf8')
const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
const publicOrigin =
  process.env.CF_PAGES_BRANCH &&
  process.env.CF_PAGES_BRANCH !== (process.env.PRODUCTION_BRANCH || 'main')
    ? ''
    : process.env.SITE_URL || ''
if (
  publicOrigin &&
  (!publicOrigin.startsWith('https://') ||
    new URL(publicOrigin).origin !== publicOrigin)
) {
  throw Error('SITE_URL must be an HTTPS origin without a trailing slash')
}

// Keep dependency notices in a downloadable document, outside the JS payload.
function licenses() {
  const packages = JSON.parse(read('package-lock.json')).packages
  const sections = ['BloopWorld browser dependency notices']
  for (const [path, pkg] of Object.entries(packages) as [
    string,
    { version: string; dev?: boolean },
  ][]) {
    if (!path || pkg.dev || !existsSync(path) || path.includes('@napi-rs/'))
      continue
    const name = path.split('node_modules/').at(-1)
    const texts = readdirSync(path)
      .filter((f) => /^(licen[cs]e|notice|copying)([.-]|$)/i.test(f))
      .map((f) => read(join(path, f)))
    if (name === 'isarray')
      texts.push(read(join(path, 'README.md')).split('## License').at(-1)!)
    if (name === '@react-three/fiber')
      texts.push(read('public/licenses/fiber.txt'))
    if (name === 'three')
      texts.push(
        'Meshoptimizer decoder',
        read('public/licenses/meshoptimizer.txt'),
      )
    if (name === 'pako')
      texts.push(read(join(path, 'lib/zlib/inflate.js')).split('var utils')[0])
    if (!texts.length) throw Error('Missing notice for ' + name)
    sections.push(name + ' ' + pkg.version, ...texts)
  }
  return sections.join('\n\n')
}

export const headers = Object.fromEntries(
  read('public/_headers')
    .split(/\r?\n\r?\n/)[0]
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const colon = line.indexOf(':')
      return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()]
    }),
)
export function releasePages(): Plugin {
  return {
    name: 'bloop-release',
    apply: 'build',
    enforce: 'post',
    writeBundle(options) {
      const dir = options.dir!
      const home = read(join(dir, 'index.html'))
      const paths: string[] = []
      function page(
        path: string,
        title: string,
        description: string,
        html = home,
      ) {
        const url = publicOrigin + path
        const folder = join(dir, path)
        mkdirSync(folder, { recursive: true })
        paths.push(path)
        const image = publicOrigin + '/share.png'
        const tags = [
          '<title>' + escape(title) + '</title>',
          '<meta name="description" content="' + escape(description) + '">',
          publicOrigin
            ? '<link rel="canonical" href="' + url + '">'
            : '<meta name="robots" content="noindex">',
          ...Object.entries({
            'og:site_name': 'BloopWorld',
            'og:type': 'website',
            'og:title': title,
            'og:description': description,
            'og:url': url,
            'og:image': image,
            'og:image:width': '1200',
            'og:image:height': '630',
            'og:image:alt':
              'BloopWorld’s miniature island with six colorful tool shops and a yellow taxi',
          }).map(
            ([k, v]) =>
              '<meta property="' + k + '" content="' + escape(v) + '">',
          ),
          '<meta name="twitter:card" content="summary_large_image">',
          '<meta name="twitter:image" content="' + image + '">',
        ].join('\n')
        const output = html
          .replace(/<title>.*?<\/title>/, '')
          .replace(/<meta name="description"[^>]*>/, '')
          .replace('</head>', tags + '\n</head>')
        writeFileSync(join(folder, 'index.html'), output)
      }
      page(
        '/',
        'BloopWorld · 31 free browser tools',
        'Drive around a miniature island or jump straight to 31 tools for PDFs, images, code, text, design and more. Files stay on your device.',
      )
      page(
        '/about/',
        'About, privacy and credits · BloopWorld',
        'How BloopWorld processes files, what your browser remembers and who made the island.',
        read(join(dir, 'about/index.html')),
      )
      page(
        '/tools/',
        'All 31 tools · BloopWorld',
        'Search the toolbox or drop a file to match it to a local tool. No account or file uploads.',
      )
      for (const t of registry)
        page(
          '/tools/' + t.id + '/',
          t.title + ' · BloopWorld',
          t.hint +
            '. Free, local browser processing. No account or upload required.',
        )
      writeFileSync(
        join(dir, 'robots.txt'),
        publicOrigin
          ? 'User-agent: *\nAllow: /\nSitemap: ' +
              publicOrigin +
              '/sitemap.xml\n'
          : 'User-agent: *\nDisallow: /\n',
      )
      writeFileSync(
        join(dir, 'sitemap.xml'),
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          (publicOrigin
            ? paths
                .map((p) => '<url><loc>' + publicOrigin + p + '</loc></url>')
                .join('\n')
            : '') +
          '\n</urlset>\n',
      )
      writeFileSync(join(dir, 'third-party.txt'), licenses())
    },
  }
}
