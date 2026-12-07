import {readFile, mkdir, writeFile, rename} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';

registerHooks({load(url, context, nextLoad) {
  if(url.endsWith('/landmark-catalog.json')) {
    return {format:'module',source:`export default ${readFileSync(new URL(url),'utf8')}`,shortCircuit:true};
  }
  return nextLoad(url,context);
}});
const {modelAt}=await import('../../functions/api/landmark.js');
const [rawLimit,inputPath='outputs/landmark-pilot/geometry-inputs.json',batchName='map-extraction-v1']=process.argv.slice(2);
if(!/^[a-z0-9-]+$/.test(batchName)) throw Error('Invalid batch name');
const reviewHeight=process.env.OMS_REVIEW_MIN_HEIGHT;
if(reviewHeight!==undefined && !['2','3','4','5'].includes(reviewHeight)) throw Error('Expected review height from 2 to 5 metres');
const inputs=JSON.parse(await readFile(inputPath,'utf8'));
const limit=rawLimit===undefined ? inputs.length : Number(rawLimit);
if(!Number.isInteger(limit) || limit<1 || limit>inputs.length) throw Error('Invalid batch size');
const directory=`work/pilot-revisions/${batchName}`;
await mkdir(directory,{recursive:true});
const pattern=JSON.parse(await readFile('work/ofm-tilejson.json','utf8')).tiles[0];
if(!/^https:\/\/tiles\.openfreemap\.org\/planet\/\w+\/\{z\}\/\{x\}\/\{y\}\.pbf$/.test(pattern)) throw Error('Unexpected tile path');

for(const city of inputs.slice(0,limit)) {
  const path=`${directory}/${city.rank}.json`;
  const start=performance.now();
  let model=null, status, detail='';
  const tileRequests=new Map();
  const diagnostics={};
  try {
    model=await modelAt(pattern,{label:city.landmark,lat:city.landmark_lat,lon:city.landmark_lon},
      AbortSignal.timeout(12000),null,tileRequests,diagnostics,reviewHeight===undefined ? undefined : Number(reviewHeight));
    const responses=await Promise.allSettled(tileRequests.values());
    const failures=responses.filter(response=>response.status==='rejected');
    status=model ? 'Geometry candidate; identity unverified' : failures.length ? 'Incomplete tile retrieval' : 'No suitable geometry';
    if(failures.length) detail=`${failures.length}/${responses.length} failed tiles: ${failures[0].reason?.cause?.code || failures[0].reason?.message}`;
  } catch(error) {
    status='Source request failed';
    detail=error.cause?.code || error.message;
  }
  const result={city,model,status,detail,diagnostics,distance_method:"footprint-edge",tile_pattern:pattern,seconds:Math.round(performance.now()-start)/1000};
  await writeFile(`${path}.tmp`,JSON.stringify(result,null,2));
  await rename(`${path}.tmp`,path);
  console.log(`${city.rank} ${city.destination}: ${status} (${detail || result.seconds+'s'})`);
}
