// npm i --no-save three@0.160.0 @dimforge/rapier3d-compat@0.14.0 esbuild@0.25.2
const fs = require('fs'),
  path = require('path'),
  build = require('esbuild').buildSync;
const d = path.dirname(require.resolve('three')) + '/../';
const r = path.dirname(require.resolve('@dimforge/rapier3d-compat'));
for (const [name, source, loc] of [
  [
    'three',
    'export * from "three";export {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js"',
    d
  ],
  ['rapier', 'export * from "@dimforge/rapier3d-compat"', r]
]) {
  const license = fs.readFileSync(path.join(loc, 'LICENSE'), 'utf8');
  build({
    stdin: { contents: source, resolveDir: process.cwd() },
    nodePaths: [path.resolve(d, '..')],
    bundle: true,
    format: 'iife',
    minify: true,
    globalName: name === 'three' ? 'THREE' : 'RAPIER',
    banner: { js: '/*! ' + name + '\n' + license + '\n*/' },
    outfile: __dirname + '/' + name + '.js'
  });
}
