import { cp, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const files = ['index.html','flag-santa.html','flag-santa.js','style.css','app.js','flight.js','globe.js','greeting.js','music.js','route.js','assets','cities-data'];
await mkdir('dist',{recursive:true});
for (const file of files) {
  if (file.endsWith('.js') && spawnSync(process.execPath,['--check',file],{stdio:'inherit'}).status !== 0) process.exit(1);
  await cp(file,`dist/${file}`,{recursive:true});
}
