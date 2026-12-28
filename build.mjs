import { build } from 'esbuild';
import fs from 'node:fs';
import subset from 'subset-font';

const read = (p) => fs.readFileSync(p, 'utf8');
const url = (type, data) => 'data:' + type + ';base64,' + data.toString('base64');
const template = read('src/template.html');
const css = read('src/style.css');
const body = fs
  .readdirSync('src')
  .map((p) => read('src/' + p))
  .join('');
const text = Array.from(new Set(Array.from(body + 'ー秒、。「」！？京都奈良悟最高記録0123456789　'))).join(
  ''
);
async function font(family, weight) {
  const data = fs.readFileSync(
    'node_modules/@fontsource/' + family + '/files/' + family + '-japanese-' + weight + '-normal.woff2'
  );
  return url('font/woff2', await subset(data, text, { targetFormat: 'woff2' }));
}
const {
  outputFiles: [bundle],
} = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
  format: 'iife',
  legalComments: 'none',
  define: {
    MUSIC: JSON.stringify(url('audio/mpeg', fs.readFileSync('assets/night.mp3'))),
    SIKA_COAT: JSON.stringify(url('image/webp', fs.readFileSync('assets/sika-coat.webp'))),
    SIKA_HEAD: JSON.stringify(url('image/webp', fs.readFileSync('assets/sika-head.webp'))),
  },
});
const style = css
  .replace('__SERIF__', await font('shippori-mincho', 600))
  .replace('__SANS__', await font('zen-kaku-gothic-new', 500))
  .replace('__SKY__', url('image/webp', fs.readFileSync('assets/nara.webp')));
const licenses = [
  'three/LICENSE',
  '@fontsource/shippori-mincho/LICENSE',
  '@fontsource/zen-kaku-gothic-new/LICENSE',
]
  .map((s) => read('node_modules/' + s))
  .join('\n');
const html = template
  .replace('__CSS__', () => style)
  .replace('__JS__', () => bundle.text.replace(/<\/script/gi, '<\\/script'))
  .replace('</head>', () => '<\!--\n' + licenses.replaceAll('--', '—') + '\n-->\n</head>');
// Publish the standalone game under docs/ and keep a local copy for desktop play.
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/index.html', html);
fs.writeFileSync('index.html', html);
console.log('index.html', Math.round(Buffer.byteLength(html) / 1024), 'KiB');
