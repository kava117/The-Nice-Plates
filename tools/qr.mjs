// The QR codes on the demo and questions slides, white on the dark stage. Run once: node tools/qr.mjs
import QRCode from 'qrcode';
import { writeFileSync } from 'node:fs';
const targets = { 'assets/qr-site.svg': 'https://the-nice-plates-gmgx.onrender.com', 'assets/qr-repo.svg': 'https://github.com/kava117/The-Nice-Plates' };
for (const [file, url] of Object.entries(targets)) {
  writeFileSync(file, await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#f4f4f1', light: '#0000' } }));
  console.log(file, url);
}
