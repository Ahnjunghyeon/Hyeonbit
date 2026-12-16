import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = name => readFile(join(root, name), 'utf-8');
const standalone = process.argv.includes('--standalone');
const [template, css, client, rawProjects, weather] = await Promise.all([
  read('src/template.html'),
  read('src/style.css'),
  read('src/app.js'),
  read('src/projects.json'),
  build({
    entryPoints: [join(root, 'src/weather/weather-layer.tsx')],
    bundle: true, minify: true, write: false, format: 'iife',
    globalName: 'HyeonWeather', target: 'es2020',
  }),
]);
const projects = JSON.parse(rawProjects);
async function media(url) {
  if (!standalone) return url;
  const buffer = await readFile(join(root, 'public', url.replace(/^\//, '')));
  return (url.endsWith('.png') ? 'data:image/png;base64,' : 'data:image/webp;base64,') + buffer.toString('base64');
}
if (standalone) {
  await Promise.all(projects.map(async project => { project.image = await media(project.image); }));
}
const projectData = JSON.stringify(projects).replaceAll('<', '\\u003c');
const app = client.replace('%%PROJECTS%%', () => projectData);
const replacements = {
  CSS: css, WEATHER: weather.outputFiles[0].text, APP: app,
  DESIGN_CARD: await media('/media/design.webp'),
  APP_CARD: await media('/media/app.webp'),
  VIBE_CARD: await media('/media/vibe-coding.webp'),
};
const html = template.replace(/%%(CSS|WEATHER|APP|DESIGN_CARD|APP_CARD|VIBE_CARD)%%/g, (_, key) => replacements[key]).replace(/%%(DESIGN_CARD|APP_CARD|VIBE_CARD)%%/g, (_, key) => replacements[key]);
const destination = standalone ? 'Heyhyeon-Poster-V10.html' : 'public/preview.html';
await writeFile(join(root,destination), html);
console.log('Created ' + destination);
