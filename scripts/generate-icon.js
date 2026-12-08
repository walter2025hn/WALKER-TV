const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico');

async function main() {
  const assetsDir = path.join(__dirname, '..', 'src', 'assets');
  const source = path.join(assetsDir, 'walker-logo.png');
  const output = path.join(assetsDir, 'walker-logo-small.ico');

  if (!fs.existsSync(source)) throw new Error('No se encontró src/assets/walker-logo.png');

  const png = await sharp(source)
    .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  fs.writeFileSync(output, await pngToIco(png));
  console.log('Icono WALKER TV generado desde la imagen original (256x256).');
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
