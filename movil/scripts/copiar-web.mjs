// Copia la web (../caza) a www/, que es lo que va dentro de la app.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origen = join(raiz, '..', 'caza');
const destino = join(raiz, 'www');
rmSync(destino, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });
cpSync(origen, destino, { recursive: true, filter: (f) => !f.endsWith('README.md') });
console.log('Web copiada a www/');
