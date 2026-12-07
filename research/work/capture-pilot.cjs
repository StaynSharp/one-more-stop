const {chromium,devices}=require('playwright');
const {readFileSync,writeFileSync,mkdirSync,existsSync,mkdtempSync,rmSync}=require('fs');
const {resolve,join}=require('path');
const {tmpdir}=require('os');
const {spawnSync}=require('child_process');
const source=resolve('..');
const [revision,batch]=process.argv.slice(2);
const cities=JSON.parse(readFileSync(batch || 'work/pilot-identities.json'));
if(batch && (!Array.isArray(cities) || !cities.length || new Set(cities.map(city=>city.rank)).size!==cities.length ||
  cities.some(city=>!Number.isInteger(city.rank) || city.rank<1 || city.rank>1000))) throw new Error('Expected unique catalog ranks in capture batch');
const modelDirectory=revision ? `work/pilot-revisions/${revision}` : 'work/pilot-models';
const captureDirectory=revision ? `outputs/landmark-pilot/${revision}` : 'outputs/landmark-pilot';
mkdirSync(captureDirectory,{recursive:true});
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 const frames=mkdtempSync(join(tmpdir(),'xmas-captures-'));
 try {
 for(const city of cities){
  const path=modelDirectory+'/'+city.rank+'.json';
  if(!existsSync(path) && batch) throw new Error(`Missing model for catalog rank ${city.rank}`);
  if(!existsSync(path)) continue;
  const data=JSON.parse(readFileSync(path));
  if(!data.model?.parts?.length && batch) throw new Error(`Empty model for catalog rank ${city.rank}`);
  if(!data.model?.parts?.length) continue;
  if(data.model.parts.length>48) throw new Error(`Rank ${city.rank} exceeds the arrival renderer limit of 48 parts`);
  const page=await browser.newPage({...devices['iPhone 13'],deviceScaleFactor:1});
  await page.route('https://local.test/**',route=>{
   const path=new URL(route.request().url()).pathname.slice(1);
   if(!path)return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{width:100vw;height:100vh}canvas{width:100%;height:100%}</style><main></main>'});
   return route.fulfill({contentType:'application/javascript',body:readFileSync(resolve(source,path))});
  });
  await page.goto('https://local.test/');
  await page.evaluate(async model=>{const {createFlight}=await import('/flight.js');window.renderer=createFlight(document.querySelector('main'),[],model)},data.model);
  const dir=join(frames,String(city.rank));mkdirSync(dir,{recursive:true});
  for(let i=0;i<12;i++){
   await page.evaluate(i=>window.renderer.draw(i*500,{village:true,elapsed:i*.5}),i);
   await page.locator('canvas').screenshot({path:dir+'/'+String(i).padStart(3,'0')+'.png'});
  }
  const dest=captureDirectory+'/'+city.rank;
  writeFileSync(dest+'.png',readFileSync(dir+'/004.png'));
  const result=spawnSync('ffmpeg',['-v','error','-y','-framerate','2','-i',dir+'/%03d.png','-vf','format=yuv420p','-movflags','+faststart',dest+'.mp4']);
  if(result.status!==0) throw Error(result.stderr.toString());
  await page.close(); console.log(city.destination, data.model.label);
 }
 } finally {
  await browser.close();
  rmSync(frames,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
