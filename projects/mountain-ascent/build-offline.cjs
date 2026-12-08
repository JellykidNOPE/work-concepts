const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="ascent.css">', () => '<style>\n' + read('ascent.css') + '</style>')
  .replace('<script defer src="model.js"></script>', '')
  .replace('<script defer src="ascent.js"></script>', '')
  .replace(/^  <a class="back" .*<\/a>\r?\n/m, '')
  .replace('</body>', () => '<script>\n' + read('model.js') + '\n' + read('ascent.js') + '</script>\n</body>');
fs.writeFileSync(path.join(__dirname, 'offline.html'), html);
