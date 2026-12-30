import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb3b8);
scene.fog = new THREE.Fog(0x9bb3b8, 55, 180);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 300);
camera.position.set(7, 7, 18);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
app.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8e7ef, 0x78624b, 2.0));
const sun = new THREE.DirectionalLight(0xffd29a, 3.1);
sun.position.set(-35, 55, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -65; sun.shadow.camera.right = 65;
sun.shadow.camera.top = 65; sun.shadow.camera.bottom = -65;
scene.add(sun);

const mat = (color, roughness=1) => new THREE.MeshStandardMaterial({ color, roughness });
const asphalt = mat(0x343b3b), concrete = mat(0xb6aa91), sand = mat(0x9b7957);
const roadLine = mat(0xe6d6ad), leaf = [0x496b46,0x597447,0x6c7d4b].map(c=>mat(c));
const buildingColors = [0xc5a77e,0xb8b1a0,0xd0b98d,0x9c9b88,0xc18e68,0xd5c9a8];
const buildingMats = buildingColors.map(c=>mat(c));
const dark = mat(0x303b3b), glass = new THREE.MeshStandardMaterial({color:0x607b80,roughness:.38,metalness:.15});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220,220), mat(0x8a795f));
ground.rotation.x=-Math.PI/2; ground.position.y=-.12; ground.receiveShadow=true; scene.add(ground);

function box(w,h,d,material,x,y,z,shadow=true){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=true; scene.add(m); return m;
}
function makeBuilding(x,z,w,d,h,seed){
 const body=box(w,h,d,buildingMats[seed%buildingMats.length],x,h/2,z);
 box(w+.25,.22,d+.25,mat(seed%2?0x6c6253:0x81715c),x,h+.1,z);
 const floors=Math.max(2,Math.floor(h/2.6));
 for(let f=0;f<floors;f++){
  for(let c=0;c<Math.max(2,Math.floor(w/1.7));c++){
   const wx=x-w/2+.75+c*(w-1.2)/Math.max(1,Math.floor(w/1.7)-1);
   const wy=1.1+f*2.35;
   if(wy>h-.7) continue;
   box(.48,.78,.035,glass,wx,wy,z+d/2+.022,false);
   box(.53,.07,.08,dark,wx,wy-.43,z+d/2+.04,false);
  }
 }
 // Exterior plaster marks and small awning give the street a lived-in feel.
 if(seed%3===0) box(w*.72,.18,.7,mat(0x8c4f36),x,.95,z+d/2+.35,false);
 return body;
}
function tree(x,z,scale=1){
 const trunk=mat(0x604632);
 const t=new THREE.Mesh(new THREE.CylinderGeometry(.14*scale,.22*scale,2.1*scale,7),trunk);
 t.position.set(x,1.05*scale,z);t.castShadow=true;scene.add(t);
 const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.35*scale,1),leaf[Math.floor(Math.abs(x*7+z*3))%leaf.length]);
 crown.position.set(x,2.65*scale,z);crown.scale.set(1.1,1,.95);crown.castShadow=true;scene.add(crown);
}
function car(x,z,color,rotation=0){
 const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=rotation;
 const paint=mat(color,.55), tire=mat(0x202525);
 const base=new THREE.Mesh(new THREE.BoxGeometry(2.05,.65,4.1),paint);base.position.y=.72;base.castShadow=true;group.add(base);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.62,2.05),glass);cabin.position.set(0,1.32,-.1);cabin.castShadow=true;group.add(cabin);
 for(const xx of [-.82,.82])for(const zz of [-1.35,1.35]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.18,12),tire);wheel.rotation.z=Math.PI/2;wheel.position.set(xx,.42,zz);group.add(wheel);
 }
 const lamp=mat(0xffd68a);for(const xx of [-.65,.65]){const l=new THREE.Mesh(new THREE.BoxGeometry(.35,.16,.05),lamp);l.position.set(xx,.78,-2.08);group.add(l);}
 scene.add(group);return group;
}
function person(x,z,shirt,phase=0){
 const g=new THREE.Group();g.position.set(x,0,z);
 const skin=mat(0x754b35), top=mat(shirt), pants=mat(0x343a3b);
 const torso=new THREE.Mesh(new THREE.CylinderGeometry(.22,.27,.85,7),top);torso.position.y=1.25;g.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),skin);head.position.y=1.85;g.add(head);
 for(const side of [-1,1]){
  const leg=new THREE.Mesh(new THREE.BoxGeometry(.18,.72,.2),pants);leg.position.set(side*.13,.48,0);g.add(leg);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.14,.65,.16),skin);arm.position.set(side*.31,1.25,0);arm.rotation.z=side*.12;g.add(arm);
 }
 g.userData.phase=phase;scene.add(g);return g;
}

// Two rows of mixed-height buildings frame a broad Kinshasa street.
for(let i=0;i<8;i++){
 const z=-27+i*7.6;
 makeBuilding(-13-(i%3)*.7,z,7+(i%2)*2,6.2,7+(i%4)*2.3,i);
 makeBuilding(14+(i%2)*.8,z+1.2,7.5+(i%3),6.5,8+(i%3)*2.1,i+3);
}
const road=box(13,.12,100,asphalt,0,.0,0,false);
road.position.y=.01;
for(let z=-48;z<50;z+=7) box(.16,.025,3.2,roadLine,0,.085,z,false);
for(let side of [-1,1]){
 box(2.3,.18,100,concrete,side*7.7,.02,0,false);
 for(let i=0;i<10;i++)tree(side*(10.2+(i%2)*.5),-42+i*9,.75+(i%3)*.12);
}
// Street-side kiosks and market stalls.
for(let i=0;i<5;i++){
 const x=i%2?9.2:-9.2,z=-17+i*8;
 box(2.1,1.9,1.8,mat(i%2?0xb87942:0x9c6841),x,1,z,false);
 box(2.5,.18,2.15,mat(0x526a55),x,2,z,false);
 box(2.15,.9,.06,mat(0x3d3026),x,1.15,z+.94,false);
}
// Traffic and pedestrians.
const cars=[car(-3.2,18,0x9d4934),car(3.2,-8,0xd0b65f,Math.PI),car(-3.2,-37,0x526e70)];
const walkers=[
 person(-8.5,5,0xc36e35,0),person(8.6,-3,0x526c87,1),
 person(-8.4,-24,0x8c9b55,2),person(9,27,0x9c5148,3)
];
for(let i=0;i<7;i++){
 const x=(i%2?1:-1)*(1.5+(i%3)*.65);
 const z=-32+i*10;
 const stall=box(.8,.8,.8,mat([0x9e573a,0x3f786c,0xc19a42][i%3]),x,.5,z,false);
 stall.rotation.y=.15*i;
}

let yaw=0,pitch=-.13,moveX=0,moveZ=0;
const keys=new Set();
addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
let dragging=false,lastX=0,lastY=0;
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointerup',()=>dragging=false);
renderer.domElement.addEventListener('pointermove',e=>{
 if(!dragging)return;
 yaw-=(e.clientX-lastX)*.004;pitch=Math.max(-.65,Math.min(.35,pitch+(e.clientY-lastY)*.003));
 lastX=e.clientX;lastY=e.clientY;
});
const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);
 const forward=(keys.has('w')||keys.has('z')?1:0)-(keys.has('s')?1:0);
 const strafe=(keys.has('d')?1:0)-(keys.has('a')?1:0);
 const speed=8*dt;
 moveX+= (Math.sin(yaw)*forward+Math.cos(yaw)*strafe)*speed;
 moveZ+= (Math.cos(yaw)*forward-Math.sin(yaw)*strafe)*speed;
 moveX=THREE.MathUtils.clamp(moveX,-9,9);moveZ=THREE.MathUtils.clamp(moveZ,-43,43);
 const target=new THREE.Vector3(moveX,2.5,moveZ);
 const look=new THREE.Vector3(Math.sin(yaw)*22,2.5+pitch*16,moveZ+Math.cos(yaw)*22);
 camera.position.lerp(new THREE.Vector3(moveX-Math.sin(yaw)*10,7.3,moveZ-Math.cos(yaw)*10),.08);
 camera.lookAt(look);
 const t=clock.elapsedTime;
 cars[0].position.z-=dt*4.4;if(cars[0].position.z<-50)cars[0].position.z=48;
 cars[1].position.z+=dt*3.1;if(cars[1].position.z>50)cars[1].position.z=-48;
 cars[2].position.z-=dt*2.8;if(cars[2].position.z<-50)cars[2].position.z=48;
 walkers.forEach((p,i)=>{p.position.z+=Math.sin(t*.8+i)*dt*.22;p.position.x+=Math.cos(t*.7+i)*dt*.08;});
 renderer.render(scene,camera);
}
animate();
setTimeout(()=>document.querySelector('#loading')?.classList.add('hidden'),700);
setTimeout(()=>document.querySelector('#loading')?.remove(),1500);
const updateClock=()=>{const d=new Date();document.querySelector('#clock').textContent=d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});};
updateClock();setInterval(updateClock,30000);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
