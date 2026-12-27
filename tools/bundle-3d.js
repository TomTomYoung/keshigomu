'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const read = (p, enc = 'utf8') => fs.readFileSync(path.resolve(__dirname, '../3d', p), enc);
const html = read('index.html')
  .replace(/src="(\.\.\/(?:guide\/)?\w+\.webp)"/g, (_, p) => 'src="data:image/webp;base64,' + read(p, 'base64') + '"')
  .replace(/<link rel="stylesheet" href="(.+?)">/g, (_, p) => '<style>\n' + read(p) + '</style>')
  .replace(
    /<script src="([^"]+)"><\/script>/g,
    (_, p) => '<script>\n' + read(p).replace(/<\/script/gi, '<\\/script') + '\n</script>'
  );
if (/<script src=|<link rel="stylesheet"/.test(html)) throw new Error('An external file remains.');
process.stdout.write(html);
