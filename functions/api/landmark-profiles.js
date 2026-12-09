// Stylized profiles built from geometric cross sections, in metres.
function cantonTower() {
  const parts = [];
  const levels = 28;
  for (let level=0; level<levels; level++) {
    const t=level/levels;
    const radius=11+35*Math.pow(Math.abs(t-.66)/.66,1.6);
    const ring=Array.from({length:12},(_,i)=>{
      const angle=i*Math.PI/6;
      const twist=t*1.1;
      const x=radius*Math.cos(angle), z=radius*.68*Math.sin(angle);
      return [x*Math.cos(twist)-z*Math.sin(twist),x*Math.sin(twist)+z*Math.cos(twist)]
        .map(value=>Math.round(value*10)/10);
    });
    parts.push({ring,minHeight:t*450,height:(level+1)*450/levels+.15});
  }
  parts.push({ring:[[-3,-3],[3,-3],[3,3],[-3,3]],minHeight:450,height:600});
  return {label:'Canton Tower',id:'osm/231472/1132630',parts,source:'procedural'};
}

function bankOfChinaTower() {
  const corners=[[-29,-29],[29,-29],[29,29],[-29,29]];
  const parts=corners.map((corner,i)=>({
    ring:[[0,0],corner,corners[(i+1)%4]],height:[305,236,158,203][i]
  }));
  for (const x of [-24,22]) {
    parts.push({ring:[[x,-27],[x+2,-27],[x+2,-25],[x,-25]],minHeight:305,height:367});
  }
  return {label:'Bank of China Tower',id:'osm/222794/1141617',parts,source:'procedural'};
}

function orientalPearlTower() {
  const parts = [];
  function ring(radius, x=0, z=0) {
    return Array.from({length:12},(_,i)=>{
      const theta=i*Math.PI/6;
      return [x+Math.round(radius*Math.cos(theta)*10)/10,z+Math.round(radius*Math.sin(theta)*10)/10];
    });
  }
  for (let i=0; i<3; i++) {
    const angle=i*2*Math.PI/3;
    parts.push({ring:ring(6,10*Math.cos(angle),10*Math.sin(angle)),height:351});
  }
  for (const [center,radius] of [[92,25],[263,23],[350,9]]) {
    for (let i=0; i<10; i++) {
      const latitude=(i+.5)/5-1;
      parts.push({ring:ring(radius*Math.sqrt(1-latitude*latitude)),minHeight:center+radius*(i/5-1),height:center+radius*((i+1)/5-1)});
    }
  }
  parts.push({ring:ring(3),minHeight:350,height:468});
  return {label:'Oriental Pearl Tower',id:'osm/312418/1214958',parts,source:'procedural'};
}

const petronasId = 'osm/31578/1017116';
// Older Kuala Lumpur greetings could pin either of these discovery results.
const previousKualaLumpurIds = ['osm/31376/1016874','osm/31419/1016917'];

// Original geometry. Architectural dimensions and the KLCC location:
// https://www.petronastwintowers.com.my/the-towers/design-structure/
// https://www.wikidata.org/wiki/Q83063
function petronasTwinTowers() {
  const parts = [];
  for (const center of [-52,52]) {
    function section(radius, minHeight, height) {
      // Alternating radii suggest the eight-pointed plan and fluted facade.
      const ring = Array.from({length:16},(_,i) => {
        const angle = i*Math.PI/8;
        const r = radius*(i%2 ? .87 : 1);
        return [center+r*Math.cos(angle),r*Math.sin(angle)].map(value => Math.round(value*10)/10);
      });
      parts.push({ring,minHeight,height});
    }
    const tiers = [
      [23,0,189],[21,189,245],[19,245,291],[16,291,327],
      [13,327,355],[10,355,374],[7,374,389],[4.5,389,402],
      [2.2,402,428],[1.2,428,452]
    ];
    for (const [radius,bottom,top] of tiers) section(radius,bottom,top);
    for (const floor of [24,48,72,96,120,144,168]) section(24.1,floor,floor+2.3);
    for (const [radius,bottom] of tiers.slice(1,7)) section(radius+1.1,bottom,bottom+2.6);
  }
  const bridgeDeck = {ring:[[-31,-4],[31,-4],[31,4],[-31,4]],minHeight:165,height:174};
  parts.push(bridgeDeck);
  return {label:'Petronas Twin Towers',id:petronasId,parts,source:'procedural'};
}

// Checked building geometry returned by OpenFreeMap for the Empire State Building.
const empireStateBuilding = {
  label:"Empire State Building",
  id:"osm/407483/-739856",
  source:"OpenStreetMap",
  parts:[
    {"ring":[[-17.9,-30.4],[-15.6,-30.9],[13.8,-14.2],[14.7,-12.4],[5.6,3.5],[3.8,3.9],[-26,-12.8],[-26.9,-14.6]],"height":330,"minHeight":0},
    {"ring":[[-19.2,-34.5],[-17,-35],[16.9,-16],[17.8,-12.4],[7,7.5],[4.7,8],[-30.1,-11.5],[-31,-13.3]],"height":320,"minHeight":0},
    {"ring":[[-22.8,-6.5],[-25.1,-2.9],[-37.7,-10.1],[-19.7,-42.6],[-6.6,-35.4],[-8.8,-31.3],[8.8,-21.8],[10.6,-20.5],[12.4,-24.6],[25.5,-17.3],[7,15.2],[-5.7,8],[-3.4,4.4]],"height":290,"minHeight":255},
    {"ring":[[-19.7,-35.4],[-17,-35.9],[18.3,-16.4],[19.6,-12.8],[7.4,8.4],[4.7,9.3],[-31,-11],[-31.9,-13.7]],"height":310,"minHeight":290},
    {"ring":[[-20.6,-45.3],[-3.9,-35.9],[-7,-30.4],[8.8,-21.8],[12,-27.3],[28.2,-18.2],[7.9,17.9],[-8.4,8.9],[-5.2,3.5],[-21,-5.6],[-24.2,-0.2],[-40.5,-9.2]],"height":255,"minHeight":115},
    {"ring":[[28.2,-18.2],[25.1,-12.4],[30.5,-9.6],[16.5,15.2],[11.1,12],[7.9,17.9],[-40.5,-9.2],[-37.3,-15.1],[-42.7,-17.8],[-28.7,-42.6],[-23.7,-39.9],[-20.6,-45.3]],"height":115,"minHeight":90},
    {"ring":[[36.8,-18.2],[28.2,-2.4],[26.9,-3.3],[19.6,9.8],[21,10.7],[12.4,25.6],[-6.1,15.2],[-3.9,11.1],[-28.7,-2.4],[-31,1.6],[-49.5,-8.7],[-40.9,-24.6],[-39.6,-23.7],[-32.3,-36.3],[-33.7,-37.2],[-25.1,-52.6],[-6.1,-42.2],[-8.4,-38.6],[12,-27.3],[16,-24.6],[18.3,-28.6]],"height":90,"minHeight":75},
    {"ring":[[-36.8,-54.4],[-26.9,-49],[-25.1,-52.6],[-6.1,-42.2],[-8.4,-38.6],[16,-24.6],[18.3,-28.6],[36.8,-18.2],[35,-14.2],[44.9,-8.7],[25.1,27.4],[14.7,21.5],[12.4,25.6],[-6.1,15.2],[-3.9,11.1],[-28.7,-2.4],[-31,1.6],[-49.5,-8.7],[-47.2,-12.8],[-57.2,-18.2]],"height":75,"minHeight":18},
  ]
};

export function knownLandmark(lat,lon,id) {
  if (Math.hypot(lat-3.1412,lon-101.6865)<.018 &&
      (!id || id===petronasId || previousKualaLumpurIds.includes(id))) return petronasTwinTowers();
  if(Math.hypot(lat-23.13,lon-113.26)<.045 && (!id || id==='osm/231472/1132630')) return cantonTower();
  if(Math.hypot(lat-31.222,lon-121.46)<.065 && (!id || id==='osm/312418/1214958')) return orientalPearlTower();
  if(Math.hypot(lat-40.714,lon+74.006)<.035 && (!id || id===empireStateBuilding.id)) return empireStateBuilding;
  if(Math.hypot(lat-22.32,lon-114.17)<.052 && (!id || id==='osm/222794/1141617')) return bankOfChinaTower();
  return null;
}
