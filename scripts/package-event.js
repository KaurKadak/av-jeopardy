import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { isGame, mediaFields, isHosted } from '../src/game.js';

if (!process.argv[2]) throw Error('Provide the path to a Quizboard JSON export.');
const game = JSON.parse(await readFile(process.argv[2], 'utf8'));
if (!isGame(game)) throw Error('Invalid Quizboard export.');
const extensions = { 'x-wav': 'wav', mpeg: 'mp3', jpeg: 'jpg' };
for (const [item, key] of mediaFields(game)) {
  if (isHosted(item[key], key)) {
    await readFile('public/' + item[key]);
    continue;
  }
  const [header, encoded] = item[key].split(',');
  const subtype = header.split('/')[1].split(';')[0];
  const ext = key === 'audio' && subtype === 'mp4' ? 'm4a' : extensions[subtype] ?? subtype;
  const bytes = Buffer.from(encoded, 'base64');
  const id = createHash('sha256').update(bytes).digest('hex').slice(0, 24);
  const dir = 'media/' + (key === 'audio' ? key : key + 's');
  await mkdir('public/' + dir, { recursive: true });
  item[key] = dir + '/' + id + '.' + ext;
  await writeFile('public/' + item[key], bytes);
}
if (!isGame(game)) throw Error('Invalid packaged game.');
await writeFile('public/game.json', JSON.stringify(game, null, 2) + '\n');
console.log('Event ready in public/. Review the game and media before publishing.');
