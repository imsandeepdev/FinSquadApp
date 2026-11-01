// Builds prototype/FinSquad-Prototype.html: the REAL app (../App.tsx and everything under ../src) compiled for the
// browser with react-native-web, wrapped in a phone-frame page. One self-contained file, no server, no network.
//
//   cd prototype && npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '..');
const shim = name => path.join(here, 'shims', name);
const jsOnly = process.argv.includes('--js-only');

// react-native-web resolves padding/margin/border shorthands against longhands by CSS order, React Native by
// specificity. This puts shims/rn-style-precedence.js in front of every element's style.
const styleSpecificity = {
  name: 'rn-style-specificity',
  setup(b) {
    b.onLoad({ filter: /react-native-web[\\/]dist[\\/]modules[\\/]createDOMProps[\\/]index\.js$/ }, args => {
      const src = readFileSync(args.path, 'utf8');
      const anchor = 'StyleSheet([style, pointerEvents';
      if (!src.includes(anchor)) {
        throw new Error('react-native-web changed: update the rn-style-specificity plugin in prototype/build.mjs');
      }
      const head = `import { rnPrecedence } from ${JSON.stringify(shim('rn-style-precedence.js'))};\n`;
      return { contents: head + src.replace(anchor, 'StyleSheet([rnPrecedence(style), pointerEvents'), loader: 'js' };
    });
  },
};

const bundle = await build({
  plugins: [styleSpecificity],
  absWorkingDir: here,
  entryPoints: [path.join(here, 'web-entry.js')],
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'none',
  jsx: 'automatic',
  tsconfigRaw: { compilerOptions: { jsx: 'react-jsx' } },
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs', '.json'],
  loader: { '.js': 'jsx', '.png': 'dataurl', '.jpg': 'dataurl', '.ttf': 'dataurl' },
  define: {
    __DEV__: 'false',
    'process.env.NODE_ENV': '"production"',
    global: 'globalThis',
  },
  alias: {
    // One React for the app, react-native-web and the navigation libraries.
    react: path.join(app, 'node_modules/react'),
    'react-dom': path.join(here, 'node_modules/react-dom'),
    'react-native': shim('react-native.js'),
    'react-native-linear-gradient': shim('linear-gradient.js'),
    'react-native-safe-area-context': shim('safe-area.js'),
    'react-native-screens': shim('screens.js'),
    'react-native-image-picker': shim('image-picker.js'),
    'react-native-device-info': shim('device-info.js'),
    'react-native-navigation-bar-color': shim('nav-bar-color.js'),
    'react-native-gesture-handler': shim('empty.js'),
  },
  logLevel: 'warning',
});

const js = bundle.outputFiles[0].text;
console.log(`app bundle: ${(js.length / 1024 / 1024).toFixed(2)} MB`);
if (jsOnly) {
  writeFileSync(path.join(here, '.app.bundle.js'), js);
  process.exit(0);
}

// The bundle goes into the page as a JSON string (every "<" escaped), and the host page injects it into the
// phone iframe with script.textContent, so neither "</script>" nor "<!--" inside the bundle can break the HTML.
const LS = String.fromCharCode(0x2028);
const PS = String.fromCharCode(0x2029);
const asString = JSON.stringify(js).replace(/</g, '\\u003c').split(LS).join('\\u2028').split(PS).join('\\u2029');
const font = readFileSync(path.join(app, 'node_modules/react-native-vector-icons/Fonts/Ionicons.ttf')).toString('base64');

const html = readFileSync(path.join(here, 'host.html'), 'utf8')
  .replace('/*__APP_JS__*/""', () => asString)
  .replace('__IONICONS_B64__', () => font);

const out = path.join(here, 'FinSquad-Prototype.html');
writeFileSync(out, html);
console.log(`wrote ${path.relative(app, out)} (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
