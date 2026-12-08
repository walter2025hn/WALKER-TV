const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico');

async function main() {
  const assetsDir = path.join(__dirname, '..', 'src', 'assets');
  const source = path.join(assetsDir, 'walker-logo.png');
  const output = path.join(assetsDir, 'walker-logo-small.ico');

  if (!fs.existsSync(source)) {
    throw new Error('No se encontró src/assets/walker-logo.png');
  }

  // Crear un ICO de Windows con varios tamaños desde el logo original azul.
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const images = await Promise.all(
    sizes.map(size =>
      sharp(source)
        .resize(size, size, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .png()
        .toBuffer()
    )
  );

  fs.writeFileSync(output, await pngToIco(images));
  console.log('Icono WALKER TV mult tamaño generado desde walker-logo.png.');
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
