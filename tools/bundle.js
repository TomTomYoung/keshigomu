// Bundle the repository's static assets into one offline HTML file.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const html = read('index.html')
  .replace(/src="((?:players|effects|guide\/portraits2)\.webp)"/g, (_,name) => 'src="data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'..',name)).toString('base64')+'"')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_,name) => '<style>\n'+read(name)+'</style>')
  .replace(/<script src="((?:guide\/)?[a-z]+\.js)"><\/script>/g, (_, name) => '<script>\n'+read(name)+'</script>');
if (/<script src=|<link rel="stylesheet"/.test(html)) throw new Error('An external file remains.');
process.stdout.write(html);
