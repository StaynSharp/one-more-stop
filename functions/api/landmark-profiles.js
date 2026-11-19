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

export function knownLandmark(lat,lon,id) {
  if(Math.hypot(lat-23.13,lon-113.26)<.045 && (!id || id==='osm/231472/1132630')) return cantonTower();
  if(Math.hypot(lat-22.32,lon-114.17)<.028 && (!id || id==='osm/222794/1141617')) return bankOfChinaTower();
  return null;
}
