const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico');

async function main() {
  const assets = path.join(__dirname, '..', 'src', 'assets');
  const svg = path.join(assets, 'walker-logo.svg');
  const png = path.join(assets, 'walker-logo.png');
  const ico = path.join(assets, 'walker-logo.ico');

  await sharp(svg, { density: 300 }).resize(512, 512, { fit: 'contain' }).png().toFile(png);
  const icoBuffer = await pngToIco(png);
  fs.writeFileSync(ico, icoBuffer);
  console.log('WALKER TV app icons generated.');
}

main().catch(error => {
  console.error('Could not generate WALKER TV app icons:', error);
  process.exit(1);
});
