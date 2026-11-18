import * as T from './assets/three.module.js';
import { advance, makeTrack } from './route.js';
import { cities, distance } from './greeting.js';
import { makeSleigh } from './flight.js';

// Hand-authored outlines for a stylized globe. Navigation uses city coordinates.
const land = [
  [[-168,65],[-149,70],[-127,70],[-117,75],[-94,69],[-80,73],[-64,65],[-55,50],[-65,44],[-78,31],[-81,25],[-89,30],[-98,21],[-87,17],[-78,8],[-83,9],[-96,16],[-108,23],[-117,31],[-125,49],[-139,57],[-155,59],[-167,55]],
  [[-81,9],[-71,12],[-58,7],[-49,0],[-35,-6],[-40,-21],[-51,-31],[-65,-56],[-73,-48],[-73,-32],[-80,-15]],
  [[-73,77],[-58,83],[-28,82],[-17,74],[-27,67],[-44,59],[-58,65]],
  [[-11,36],[-9,44],[-2,48],[8,54],[8,59],[18,70],[32,71],[45,66],[62,71],[83,73],[108,76],[135,73],[156,68],[179,68],[179,62],[161,57],[144,51],[132,48],[128,38],[120,30],[112,23],[106,10],[103,3],[97,12],[94,22],[88,22],[79,8],[73,16],[68,24],[59,26],[54,22],[45,13],[42,18],[36,31],[28,36],[20,40],[13,37],[11,45],[4,43]],
  [[-17,33],[-1,36],[12,37],[31,31],[36,21],[43,12],[51,11],[43,0],[40,-13],[32,-24],[24,-35],[16,-30],[12,-17],[8,0],[-3,5],[-15,10]],
  [[112,-23],[116,-15],[129,-12],[138,-16],[144,-11],[154,-26],[151,-36],[139,-39],[129,-33],[116,-35]],
  [[-10,51],[-7,57],[-3,59],[1,53],[0,50]],[[130,32],[137,35],[143,44],[146,44],[140,35],[134,32]],
  [[95,5],[105,1],[116,-7],[109,-8],[100,-4]],[[108,6],[117,7],[119,-2],[111,-4]],[[140,-3],[150,-5],[153,-10],[142,-8]],
  [[166,-47],[176,-41],[178,-35],[173,-37],[171,-43]],[[48,-13],[50,-16],[46,-25],[43,-24]],
  [[-180,-71],[-120,-74],[-70,-67],[-25,-75],[30,-71],[90,-66],[145,-69],[180,-72],[180,-90],[-180,-90]]
];
const rad = Math.PI / 180;
const vector = ({lat,lon},radius=1) => new T.Vector3(radius*Math.cos(lat*rad)*Math.cos(lon*rad),
  radius*Math.sin(lat*rad),-radius*Math.cos(lat*rad)*Math.sin(lon*rad));

function earthTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext('2d');
  const x = lon => (lon+180)*canvas.width/360;
  const y = lat => (90-lat)*canvas.height/180;
  const water = context.createLinearGradient(0,0,0,1024);
  water.addColorStop(0,'#172a4d'); water.addColorStop(.45,'#112341'); water.addColorStop(1,'#192a4d');
  context.fillStyle = water;
  context.fillRect(0,0,2048,1024);
  const ground = context.createLinearGradient(0,0,0,1024);
  ground.addColorStop(0,'#a4b8d0'); ground.addColorStop(.23,'#537784');
  ground.addColorStop(.52,'#3e6865'); ground.addColorStop(1,'#6a819b');
  context.beginPath();
  for (const polygon of land) {
    polygon.forEach(([lon,lat],i) => i ? context.lineTo(x(lon),y(lat)) : context.moveTo(x(lon),y(lat)));
    context.closePath();
  }
  context.fillStyle = ground;
  context.fill();
  context.strokeStyle = '#a6c2c5b0';
  context.lineWidth = 1.5;
  context.stroke();
  context.save();
  context.clip();
  for (let i=1;i<2700;i++) {
    const px = (i*827.239)%2048, py = (i*389.791)%1024;
    context.fillStyle = i%5 ? '#c4e2ce24' : '#ffd08b85';
    context.fillRect(px,py,i%7 ? 1 : 2,1);
  }
  context.restore();
  for (const city of cities) {
    const cx = x(city.lon), cy = y(city.lat);
    const halo = context.createRadialGradient(cx,cy,0,cx,cy,19);
    halo.addColorStop(0,'#ffc98152'); halo.addColorStop(1,'#ffc98100');
    context.fillStyle = halo; context.fillRect(cx-19,cy-19,38,38);
    for(let i=1;i<=72;i++){
      const angle = i * 2.39996, radius = Math.sqrt(i)*.82;
      context.fillStyle = i%4 ? '#f5b970a0' : '#ffeeccb0';
      context.fillRect(cx+Math.cos(angle)*radius,cy+Math.sin(angle)*radius*.65,1.15,1.15);
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const globeVertex = `
varying vec3 surface;
varying vec3 eye;
varying vec2 atlas;
void main(){
  surface = normal;
  atlas = uv;
  vec4 world = modelMatrix * vec4(position,1.);
  eye = cameraPosition - world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

export function createGlobe(host, from, destination) {
  let renderer;
  try { renderer = new T.WebGLRenderer({antialias:true,alpha:true}); } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.45));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(55,1,.00012,15);
  scene.add(camera,new T.HemisphereLight(0xb7d6ff,0x69434c,2.2));
  const key = new T.DirectionalLight(0xffd2a4,2.3);
  key.position.set(1,2,1);
  camera.add(key,key.target);
  const sphere = new T.SphereGeometry(1,120,72);
  const map = earthTexture();
  scene.add(new T.Mesh(sphere,new T.ShaderMaterial({
    uniforms:{map:{value:map}},
    vertexShader:globeVertex,
    fragmentShader:`
      uniform sampler2D map;
      varying vec3 surface;
      varying vec3 eye;
      varying vec2 atlas;
      float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float noise(vec3 p){
        vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
      }
      void main(){
        vec3 n=normalize(surface);
        float cloud=noise(n*vec3(16.,27.,16.))*.58+noise(n*56.)*.27+noise(n*125.)*.15;
        float edge=pow(1.-max(0.,dot(n,normalize(eye))),4.);
        vec3 earth=texture2D(map,atlas).rgb;
        float cloudMask = smoothstep(.64,.85,cloud);
        earth = mix(earth,vec3(.28,.40,.58),cloudMask*.20);
        earth = mix(earth,vec3(.24,.49,.84),edge*.46);
        gl_FragColor=vec4(earth,1.);
        #include <colorspace_fragment>
      }`
  })));
  const atmosphere = new T.Mesh(sphere,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.BackSide,vertexShader:globeVertex,
    fragmentShader:`varying vec3 surface; varying vec3 eye;
      void main(){float rim=pow(1.-abs(dot(normalize(surface),normalize(eye))),7.);
      gl_FragColor=vec4(.24,.53,1.,rim*.48);}`
  }));
  atmosphere.scale.setScalar(1.014);
  scene.add(atmosphere);

  const {root:sleigh,deer}=makeSleigh(scene);
  sleigh.scale.setScalar(.015);
  const trail = new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffca73}));
  scene.add(trail);
  const guide = new T.BufferGeometry();
  if(destination){
    const direct = makeTrack([from,destination]);
    guide.setFromPoints(Array.from({length:81},(_,i)=>vector(direct.at(direct.length*i/80).point,1.009)));
    const route = new T.Line(guide,new T.LineDashedMaterial({color:0xb9cedf,dashSize:.012,gapSize:.009,transparent:true,opacity:.64}));
    route.computeLineDistances();
    scene.add(route);
  }
  const pinGeometry=new T.SphereGeometry(.009,12,8);
  for(const [city,color] of [[from,0xc5ddff],[destination,0xffcf83]]){
    if(!city) continue;
    const pin=new T.Mesh(pinGeometry,new T.MeshBasicMaterial({color}));
    pin.position.copy(vector(city,1.013));
    scene.add(pin);
  }

  const stars = new T.BufferGeometry();
  const starPoints = [];
  for(let i=1;i<2200;i++){
    const h=Math.sin(i*127.1)*43758.5453, a=Math.sin(i*311.7)*87293.186;
    const y=2*(h-Math.floor(h))-1, angle=(a-Math.floor(a))*Math.PI*2;
    const r=Math.sqrt(1-y*y);
    starPoints.push(r*Math.cos(angle)*6,y*6,r*Math.sin(angle)*6);
  }
  stars.setAttribute('position',new T.Float32BufferAttribute(starPoints,3));
  scene.add(new T.Points(stars,new T.PointsMaterial({size:1.45,sizeAttenuation:false,color:0xe1e8ff,transparent:true,opacity:.70})));

  const cityLayer = document.createElement('div');
  cityLayer.className = 'city-layer';
  host.append(renderer.domElement,cityLayer);
  const labels = [...new Map([from,destination,...cities].filter(Boolean).map(city=>[city.label,city])).values()].map(city=>{
    const node=document.createElement('span');
    node.textContent=city.label.split(',')[0];
    node.hidden=true;
    cityLayer.append(node);
    return {city,node,location:vector(city,1.002)};
  });
  function resize(){
    if(!host.clientWidth || !host.clientHeight) return;
    renderer.setSize(host.clientWidth,host.clientHeight,false);
    camera.aspect=host.clientWidth/host.clientHeight;
    camera.fov=camera.aspect<.65?63:55;
    camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const noMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let initialized=false, drawn=0, previousTrail, lost=false;
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    lost=true;
    renderer.domElement.hidden=true;
    cityLayer.hidden=true;
    host.dataset.unavailable='true';
  });
  const sleighBasis=new T.Matrix4();
  const orientation=new T.Quaternion(), cameraBasis=new T.Matrix4();
  const roll=new T.Quaternion(), forward=new T.Vector3(0,0,1);
  function draw(point,heading,time,phase,steering=0,path=[]){
    if(lost) return;
    const t=time/1000;
    const up=vector(point);
    const ahead=vector(advance(point,heading,1400));
    const tangent=ahead.clone().addScaledVector(up,-ahead.dot(up)).normalize();
    const side=new T.Vector3().crossVectors(tangent,up);
    const location=up.clone().multiplyScalar(1.045+(noMotion?0:Math.sin(t*2)*.003));
    const target=location.clone().addScaledVector(up,.36).addScaledVector(tangent,-.20).addScaledVector(side,.18);
    const look=location.clone().addScaledVector(tangent,.164).addScaledVector(up,-.07);
    cameraBasis.lookAt(target,look,up);
    orientation.setFromRotationMatrix(cameraBasis);
    if(!noMotion) orientation.multiply(roll.setFromAxisAngle(forward,steering*.065));
    if(!initialized){
      camera.position.copy(target);
      camera.quaternion.copy(orientation);
      initialized=true;
    } else {
      const blend=noMotion?1:1-Math.exp(-Math.min(.1,(time-drawn)/1000)*7);
      camera.position.lerp(target,blend);
      camera.quaternion.slerp(orientation,blend);
    }
    drawn=time;
    sleigh.position.copy(location);
    sleighBasis.lookAt(location,location.clone().add(tangent),up);
    sleigh.quaternion.setFromRotationMatrix(sleighBasis);
    if(!noMotion) sleigh.rotateZ(-steering*.35+Math.sin(t*2)*.045);
    if(path!==previousTrail){
      previousTrail=path;
      const vertices=path.length?[vector(path[0],1.017)]:[];
      for(let i=1;i<path.length;i++){
        const segment=makeTrack([path[i-1],path[i]]);
        const steps=Math.max(1,Math.min(50,Math.ceil(distance(path[i-1],path[i])/140)));
        for(let j=1;j<=steps;j++) vertices.push(vector(segment.at(segment.length*j/steps).point,1.017));
      }
      trail.geometry.dispose();
      trail.geometry=new T.BufferGeometry().setFromPoints(vertices);
    }
    for(const [i,{horse,legs}] of deer.entries()){
      horse.position.y=noMotion?0:Math.sin(t*7+i)*.14;
      legs.forEach((leg,j)=>{ leg.rotation.x=noMotion?0:Math.sin(t*9+j*1.8+i)*.60; });
    }
    renderer.render(scene,camera);
    const used=[];
    for(const {city,node,location} of labels){
      const visible=location.dot(camera.position)>1.006;
      const pos=location.clone().project(camera);
      const x=(pos.x+1)*host.clientWidth/2, y=(1-pos.y)*host.clientHeight/2;
      node.hidden=!visible || pos.z>1 || pos.z<0 || x<64 || x>host.clientWidth-64 ||
        y<host.clientHeight*.26 || y>host.clientHeight*.66 || used.length>=3 ||
        used.some(p=>Math.abs(p.x-x)<108 && Math.abs(p.y-y)<32);
      if(!node.hidden){
        node.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`;
        node.classList.toggle('destination-pin',city.label===destination?.label);
        used.push({x,y});
      }
    }
  }
  return {draw,dispose(){
    observer.disconnect();
    const geometries=new Set(), materials=new Set();
    scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)materials.add(object.material);});
    geometries.forEach(item=>item.dispose());
    materials.forEach(item=>item.dispose());
    map.dispose(); renderer.dispose(); renderer.domElement.remove(); cityLayer.remove();
  }};
}
