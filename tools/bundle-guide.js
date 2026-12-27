// Self-contained guide with both sets of portraits. Matches open on the live site.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const read = (name, encoding='utf8') => fs.readFileSync(path.resolve(__dirname,'../guide',name), encoding);
const html=read('index.html')
  .replace(/src="(portraits[23]\.webp)"/g, (_, name) => 'src="data:image/webp;base64,'+read(name,'base64')+'"')
  .replace('<link rel="stylesheet" href="book.css">', () => '<style>'+read('book.css')+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, name) => '<script>\n'+read(name)+'\n</script>');
if (/<script src=|<link rel="stylesheet"|src="portraits/.test(html)) throw Error('Missing resource');
process.stdout.write(html);
