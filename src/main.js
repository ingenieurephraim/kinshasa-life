import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
const intro = document.querySelector('#intro');
const playButton = document.querySelector('#play');
const crosshair = document.querySelector('#crosshair');
const status = document.querySelector('#world-status');
const loading = document.querySelector('#loading');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb3b8);
scene.fog = new THREE.Fog(0x9bb3b8, 42, 145);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 300);
camera.position.set(7, 7, 18);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMappingExposure = 1.18;
renderer.info.autoReset = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
app.prepend(renderer.domElement);

const ambientLight = new THREE.HemisphereLight(0xd8e7ef, 0x78624b, 2);
scene.add(ambientLight);
const sun = new THREE.DirectionalLight(0xffd29a, 3.1);
sun.position.set(-35, 55, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.camera.left = -65; sun.shadow.camera.right = 65;
sun.shadow.camera.top = 65; sun.shadow.camera.bottom = -65;
scene.add(sun);

const mat = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness });
const asphalt = mat(0x343b3b), concrete = mat(0xb6aa91), roadLine = mat(0xe6d6ad);
const leaves = [0x496b46, 0x597447, 0x6c7d4b].map(c => mat(c));
const buildingMats = [0xc5a77e,0xb8b1a0,0xd0b98d,0x9c9b88,0xc18e68,0xd5c9a8].map(c => mat(c));
const dark = mat(0x303b3b);
const glass = new THREE.MeshStandardMaterial({ color: 0x607b80, roughness: .38, metalness: .15 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220,220), mat(0x8a795f));
ground.rotation.x = -Math.PI / 2; ground.position.y = -.12; ground.receiveShadow = true; scene.add(ground);

function box(w,h,d,material,x,y,z,shadow=true){
 const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 mesh.position.set(x,y,z); mesh.castShadow=shadow; mesh.receiveShadow=true; scene.add(mesh); return mesh;
}
function makeBuilding(x,z,w,d,h,seed){
 box(w,h,d,buildingMats[seed%buildingMats.length],x,h/2,z);
 box(w+.25,.22,d+.25,mat(seed%2?0x6c6253:0x81715c),x,h+.1,z);
 const columns=Math.max(2,Math.floor(w/1.7)), floors=Math.max(2,Math.floor(h/2.6));
 for(let f=0;f<floors;f++) for(let c=0;c<columns;c++){
  const wx=x-w/2+.75+c*(w-1.2)/Math.max(1,columns-1), wy=1.1+f*2.35;
  if(wy>h-.7) continue;
  box(.48,.78,.035,glass,wx,wy,z+d/2+.022,false);
  box(.53,.07,.08,dark,wx,wy-.43,z+d/2+.04,false);
 }
 if(seed%3===0) box(w*.72,.18,.7,mat(0x8c4f36),x,.95,z+d/2+.35,false);
}
function streetLamp(x,z){
 const poleMat=mat(0x30383a,.7),glow=new THREE.MeshStandardMaterial({color:0xffd79a,emissive:0xffa947,emissiveIntensity:2.2});
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.065,.09,5.5,8),poleMat);pole.position.set(x,2.75,z);pole.castShadow=true;scene.add(pole);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,1.15),poleMat);arm.position.set(x,5.35,z+(x<0?.48:-.48));scene.add(arm);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),glow);bulb.position.set(x,5.2,z+(x<0?.95:-.95));scene.add(bulb);
 const light=new THREE.PointLight(0xffc77a,.65,13,2);light.position.copy(bulb.position);scene.add(light);
}
function addPowerLine(x1,z1,x2,z2,y){
 const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1,y,z1),new THREE.Vector3((x1+x2)/2,y-.7,(z1+z2)/2),new THREE.Vector3(x2,y,z2));
 const wire=new THREE.Mesh(new THREE.TubeGeometry(curve,18,.018,5,false),mat(0x252b2c,.65));scene.add(wire);
}
function tree(x,z,scale=1){
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.14*scale,.22*scale,2.1*scale,7),mat(0x604632));
 trunk.position.set(x,1.05*scale,z);trunk.castShadow=true;scene.add(trunk);
 const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.35*scale,1),leaves[Math.floor(Math.abs(x*7+z*3))%leaves.length]);
 crown.position.set(x,2.65*scale,z);crown.scale.set(1.1,1,.95);crown.castShadow=true;scene.add(crown);
}
function car(x,z,color,rotation=0){
 const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=rotation;
 const paint=mat(color,.55),tire=mat(0x202525);
 const body=new THREE.Mesh(new THREE.BoxGeometry(2.05,.65,4.1),paint);body.position.y=.72;body.castShadow=true;group.add(body);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.62,2.05),glass);cabin.position.set(0,1.32,-.1);group.add(cabin);
 const wheels=[];
 for(const xx of [-.82,.82])for(const zz of [-1.35,1.35]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.18,12),tire);wheel.rotation.z=Math.PI/2;wheel.position.set(xx,.42,zz);group.add(wheel);wheels.push(wheel);
 }
 group.userData.wheels=wheels;
 const lamp=mat(0xffd68a);for(const xx of [-.65,.65]){const light=new THREE.Mesh(new THREE.BoxGeometry(.35,.16,.05),lamp);light.position.set(xx,.78,-2.08);group.add(light);}
 scene.add(group);return group;
}
function person(x,z,shirt,phase=0){
 const group=new THREE.Group();group.position.set(x,0,z);
 const skin=mat(0x75452f,.9),top=mat(shirt,.95),pants=mat(0x343a3b),hair=mat(0x171513);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.25,.48,5,10),top);torso.position.y=1.22;group.add(torso);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.085,.1,.16,10),skin);neck.position.y=1.62;group.add(neck);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.19,18,14),skin);head.scale.set(.92,1.1,.94);head.position.y=1.83;group.add(head);
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.195,16,12),hair);cap.scale.set(1,.55,1);cap.position.set(0,1.96,-.005);group.add(cap);
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.48,4,8),pants);leg.position.set(side*.12,.43,0);group.add(leg);legs.push(leg);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.42,4,8),skin);arm.position.set(side*.3,1.2,0);group.add(arm);arms.push(arm);
  const shoe=new THREE.Mesh(new THREE.BoxGeometry(.16,.1,.25),mat(0x191b1c));shoe.position.set(side*.12,.09,.035);group.add(shoe);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.018,10,8),mat(0x171313));eye.position.set(side*.065,1.85,.17);group.add(eye);
  const ear=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),skin);ear.position.set(side*.18,1.83,0);group.add(ear);
 }
 const nose=new THREE.Mesh(new THREE.SphereGeometry(.027,10,8),skin);nose.scale.set(.75,1.15,.8);nose.position.set(0,1.81,.18);group.add(nose);
 const mouth=new THREE.Mesh(new THREE.BoxGeometry(.055,.009,.01),mat(0x43251f));mouth.position.set(0,1.755,.17);group.add(mouth);
 group.traverse(object=>{if(object.isMesh){object.castShadow=true;object.receiveShadow=true;}});

 group.userData={phase,legs,arms};scene.add(group);return group;
}

for(let i=0;i<9;i++){
 const z=-31+i*7.8;
 makeBuilding(-13-(i%3)*.7,z,7+(i%2)*2,6.2,7+(i%4)*2.3,i);
 makeBuilding(14+(i%2)*.8,z+1.2,7.5+(i%3),6.5,8+(i%3)*2.1,i+3);
}
box(13,.12,110,asphalt,0,.01,0,false);
for(let z=-53;z<55;z+=7)box(.16,.025,3.2,roadLine,0,.085,z,false);
for(const side of [-1,1]){
 box(2.3,.18,110,concrete,side*7.7,.02,0,false);
 for(let i=0;i<11;i++)tree(side*(10.2+(i%2)*.5),-47+i*9,.75+(i%3)*.12);
 for(let i=0;i<6;i++)streetLamp(side*8.65,-42+i*16);
}
for(let z=-42;z<=42;z+=14){
 addPowerLine(-10,z,-10,z+14,7.2);
 addPowerLine(10,z,10,z+14,7.2);
}
for(let i=0;i<6;i++){
 const x=i%2?9.2:-9.2,z=-20+i*8;
 box(2.1,1.9,1.8,mat(i%2?0xb87942:0x9c6841),x,1,z,false);
 box(2.5,.18,2.15,mat(0x526a55),x,2,z,false);
 box(2.15,.9,.06,mat(0x3d3026),x,1.15,z+.94,false);
}
const cars=[car(-3.2,18,0x9d4934),car(3.2,-8,0xd0b65f,Math.PI),car(-3.2,-37,0x526e70)];

const walkers=[
 person(-8.5,5,0xc36e35,0),person(8.6,-3,0x526c87,1),
 person(-8.4,-24,0x8c9b55,2),person(9,27,0x9c5148,3),
 person(-7.9,18,0x7c4d83,4),person(8.2,13,0xb49a42,5),
 person(-8.3,-8,0x3f7a6c,6),person(8.4,-34,0x9a6047,7),
 person(-7.8,39,0x536b8c,8),person(8.1,43,0x8d4b45,9)
];
// Avatar humain amélioré : volumes anatomiques, visage, cheveux, vêtements et chaussures.
const avatar=new THREE.Group();
const avatarSkin=new THREE.MeshStandardMaterial({color:0x75452f,roughness:.88});
const avatarHairMat=new THREE.MeshStandardMaterial({color:0x171513,roughness:1});
const avatarShirt=new THREE.MeshStandardMaterial({color:0x263f52,roughness:.94});
const avatarPants=new THREE.MeshStandardMaterial({color:0x252a30,roughness:.98});
const avatarShoe=new THREE.MeshStandardMaterial({color:0x17191b,roughness:.8});
const avatarEye=new THREE.MeshStandardMaterial({color:0x171313,roughness:.5});
const avatarTorso=new THREE.Mesh(new THREE.CapsuleGeometry(.31,.58,6,12),avatarShirt);
avatarTorso.position.y=1.27;avatar.add(avatarTorso);
const neck=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.2,12),avatarSkin);neck.position.y=1.75;avatar.add(neck);
const avatarHead=new THREE.Mesh(new THREE.SphereGeometry(.235,24,18),avatarSkin);
avatarHead.scale.set(.91,1.12,.94);avatarHead.position.y=1.99;avatar.add(avatarHead);
const avatarHair=new THREE.Mesh(new THREE.SphereGeometry(.245,20,14),avatarHairMat);
avatarHair.scale.set(1,.62,1.04);avatarHair.position.set(0,2.17,-.005);avatar.add(avatarHair);
const avatarLegs=[],avatarArms=[],avatarEyes=[];
for(const side of [-1,1]){
 const ear=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),avatarSkin);
 ear.position.set(side*.22,1.99,0);avatar.add(ear);
 const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,10,8),avatarEye);
 eye.position.set(side*.083,2.025,.207);avatar.add(eye);avatarEyes.push(eye);
 const brow=new THREE.Mesh(new THREE.BoxGeometry(.075,.018,.025),avatarHairMat);
 brow.position.set(side*.083,2.075,.205);avatar.add(brow);
}
const nose=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),avatarSkin);
nose.scale.set(.7,1.1,.8);nose.position.set(0,1.965,.225);avatar.add(nose);
const mouth=new THREE.Mesh(new THREE.BoxGeometry(.075,.012,.012),mat(0x43251f));
mouth.position.set(0,1.89,.213);avatar.add(mouth);
// Détails de surface supplémentaires pour casser l'aspect trop lisse du personnage.
const shirtSeam=new THREE.Mesh(new THREE.BoxGeometry(.43,.018,.018),mat(0x526879));
shirtSeam.position.set(0,1.01,.265);avatar.add(shirtSeam);
const collar=new THREE.Mesh(new THREE.TorusGeometry(.115,.025,8,20),mat(0x182b38));
collar.position.set(0,1.57,.02);collar.rotation.x=Math.PI/2;avatar.add(collar);
const eyeHighlights=[];
for(const side of [-1,1]){
 const glint=new THREE.Mesh(new THREE.SphereGeometry(.008,8,6),new THREE.MeshBasicMaterial({color:0xe7d9c8}));
 glint.position.set(side*.078,2.03,.229);avatar.add(glint);eyeHighlights.push(glint);
}
for(const side of [-1,1]){
 const hip=new THREE.Mesh(new THREE.SphereGeometry(.15,14,12),avatarPants);
 hip.scale.set(1,.8,1);hip.position.set(side*.145,.88,0);avatar.add(hip);
 const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.55,5,10),avatarPants);
 leg.position.set(side*.15,.48,0);avatar.add(leg);avatarLegs.push(leg);
 const shoe=new THREE.Mesh(new THREE.BoxGeometry(.19,.12,.32),avatarShoe);
 shoe.position.set(side*.15,.105,.045);avatar.add(shoe);
 const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.115,14,12),avatarShirt);
 shoulder.position.set(side*.34,1.48,0);avatar.add(shoulder);
 const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.078,.48,5,10),avatarSkin);
 arm.position.set(side*.39,1.22,0);arm.rotation.z=side*.12;avatar.add(arm);avatarArms.push(arm);
 const hand=new THREE.Mesh(new THREE.SphereGeometry(.085,12,10),avatarSkin);
 hand.position.set(side*.4,.91,0);avatar.add(hand);
}
avatar.traverse(object=>{if(object.isMesh){object.castShadow=true;object.receiveShadow=true;}});
avatar.position.set(0,0,10);scene.add(avatar);
const vendorPosition=new THREE.Vector3(-2.8,0,5);
const vendorMarker=new THREE.Group();vendorMarker.position.copy(vendorPosition);
const markerRing=new THREE.Mesh(new THREE.TorusGeometry(.8,.055,8,32),mat(0xf2b65e));
markerRing.rotation.x=Math.PI/2;markerRing.position.y=.08;vendorMarker.add(markerRing);
const markerOrb=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),mat(0xffd071));
markerOrb.position.y=2.6;vendorMarker.add(markerOrb);scene.add(vendorMarker);
let vendorVisited=false,marketVisited=false,taxiVisited=false,toastTimer=null;
const interactionHint=document.querySelector('#interaction-hint');
const dialogueToast=document.querySelector('#dialogue-toast');
const marketPosition=new THREE.Vector3(9.2,0,-20);
const taxiPosition=new THREE.Vector3(5.3,0,-25);
const missionTaxi=car(taxiPosition.x,taxiPosition.z,0xe0b72d,Math.PI);
missionTaxi.userData.wheels.forEach(wheel=>wheel.rotation.x=0);
const taxiMarker=new THREE.Group();taxiMarker.position.copy(taxiPosition);
const taxiRing=new THREE.Mesh(new THREE.TorusGeometry(.82,.055,8,32),mat(0xffd44f));
taxiRing.rotation.x=Math.PI/2;taxiRing.position.y=.08;taxiMarker.add(taxiRing);
const taxiOrb=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),mat(0xffe27a));
taxiOrb.position.y=2.55;taxiMarker.add(taxiOrb);scene.add(taxiMarker);
const wallet=document.createElement('div');wallet.id='wallet';wallet.textContent='PORTEFEUILLE · 0 FC';
Object.assign(wallet.style,{position:'absolute',top:'76px',right:'18px',zIndex:'8',padding:'10px 13px',border:'1px solid rgba(255,255,255,.22)',borderRadius:'8px',background:'rgba(12,20,24,.72)',color:'#f6d68a',font:'600 12px system-ui',letterSpacing:'.06em',backdropFilter:'blur(8px)'});app.append(wallet);
let cash=0;
const marketMarker=new THREE.Group();marketMarker.position.copy(marketPosition);
const marketRing=new THREE.Mesh(new THREE.TorusGeometry(.78,.055,8,32),mat(0x6ed6a0));
marketRing.rotation.x=Math.PI/2;marketRing.position.y=.08;marketMarker.add(marketRing);
const marketOrb=new THREE.Mesh(new THREE.SphereGeometry(.15,12,10),mat(0x8df0b8));
marketOrb.position.y=2.5;marketMarker.add(marketOrb);scene.add(marketMarker);
function showDialogue(message){
 dialogueToast.textContent=message;dialogueToast.classList.add('visible');
 if(toastTimer)clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>dialogueToast.classList.remove('visible'),6500);
}
function interactWithVendor(){
 if(!active)return;
 const vendorDistance=Math.hypot(playerX-vendorPosition.x,playerZ-vendorPosition.z);
 const marketDistance=Math.hypot(playerX-marketPosition.x,playerZ-marketPosition.z);
 if(!vendorVisited&&vendorDistance<=3.5){
  vendorVisited=true;vendorMarker.visible=false;
  document.querySelector('#objective').textContent='OBJECTIF : REJOINDRE LA VENDEUSE AU MARCHÉ';
  showDialogue('VENDEUR : « Mbote ndeko ! Ozali koluka nini ? » — Bonjour, qu’est-ce que tu cherches ?');
  return;
 }
 if(vendorVisited&&!marketVisited&&marketDistance<=3.5){
  marketVisited=true;marketMarker.visible=false;
  document.querySelector('#objective').textContent='OBJECTIF : REJOINDRE LE TAXI JAUNE';
  showDialogue('VENDEUSE : « Merci ndeko ! Taxi ezali wana. » — Merci ! Le taxi t’attend là-bas.');
  return;
 }
 const taxiDistance=Math.hypot(playerX-taxiPosition.x,playerZ-taxiPosition.z);
 if(marketVisited&&!taxiVisited&&taxiDistance<=3.5){
  taxiVisited=true;taxiMarker.visible=false;cash+=1500;wallet.textContent='PORTEFEUILLE · '+cash.toLocaleString('fr-FR')+' FC';
  document.querySelector('#objective').textContent='MISSION TERMINÉE · PREMIÈRE COURSE +1 500 FC';
  showDialogue('CHAUFFEUR : « Tokeyi ! » — C’est parti ! Tu as gagné 1 500 FC pour ta première course.');
 }
}

for(let i=0;i<8;i++){
 const x=(i%2?1:-1)*(1.5+(i%3)*.65),z=-35+i*10;
 const stall=box(.8,.8,.8,mat([0x9e573a,0x3f786c,0xc19a42][i%3]),x,.5,z,false);stall.rotation.y=.15*i;
}
// Small roadside details and a water tank make the skyline less uniform.
for(let i=0;i<4;i++){
 const x=i%2?17:-17,z=-25+i*17;
 const tank=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,1.25,12),mat(0x53636a));
 tank.position.set(x,9.2+(i%2),z);scene.add(tank);
}

let yaw=0,pitch=-.13,playerX=0,playerZ=10,active=false,dragging=false,lastX=0,lastY=0;
const keys=new Set(),touchMove=new Set(),clock=new THREE.Clock();
// Bande-son originale synthétisée : groove urbain inspiré de la rumba congolaise.
let musicContext=null,musicMaster=null,musicTimer=null,musicStep=0,musicEnabled=true;
const guitarNotes=[392,440,523.25,587.33,523.25,440,349.23,392];
function musicTone(freq,when,duration,type='triangle',volume=.1,slide=1){
 const osc=musicContext.createOscillator(),gain=musicContext.createGain(),filter=musicContext.createBiquadFilter();
 osc.type=type;osc.frequency.setValueAtTime(freq,when);osc.frequency.exponentialRampToValueAtTime(Math.max(35,freq*slide),when+duration);
 filter.type='lowpass';filter.frequency.value=type==='sawtooth'?1500:3200;
 gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(volume,when+.018);
 gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
 osc.connect(filter);filter.connect(gain);gain.connect(musicMaster);
 osc.start(when);osc.stop(when+duration+.03);
}
function musicNoise(when,duration,volume){
 const buffer=musicContext.createBuffer(1,Math.ceil(musicContext.sampleRate*duration),musicContext.sampleRate);
 const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const src=musicContext.createBufferSource(),filter=musicContext.createBiquadFilter(),gain=musicContext.createGain();
 src.buffer=buffer;filter.type='highpass';filter.frequency.value=4800;
 gain.gain.setValueAtTime(volume,when);gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
 src.connect(filter);filter.connect(gain);gain.connect(musicMaster);src.start(when);src.stop(when+duration);
}
function playMusicStep(){
 if(!musicContext||musicContext.state!=='running'||!musicEnabled)return;
 const now=musicContext.currentTime+.025,step=musicStep%16;
 // Guitare claire en contretemps, basse ronde et percussion légère.
 if([0,3,6,8,11,14].includes(step)){
  const n=guitarNotes[(musicStep+Math.floor(musicStep/16))%guitarNotes.length];
  musicTone(n,now,.24,'triangle',.055,.985);
  musicTone(n*2,now+.012,.16,'sine',.018,.98);
 }
 if(step===0||step===8)musicTone(step===0?82.41:73.42,now,.34,'sine',.19,.52);
 if([4,12].includes(step))musicTone(196,now,.13,'triangle',.055,.7);
 if([2,6,10,14].includes(step))musicNoise(now,.055,.025);
 if([4,12].includes(step))musicNoise(now,.085,.045);
 musicStep++;
}
async function startKinshasaMusic(){
 try{
  if(!musicContext){
   const AudioContextClass=window.AudioContext||window.webkitAudioContext;
   if(!AudioContextClass)return;
   musicContext=new AudioContextClass();
   musicMaster=musicContext.createGain();musicMaster.gain.value=.42;musicMaster.connect(musicContext.destination);
  }
  await musicContext.resume();musicEnabled=true;
  if(musicTimer)clearInterval(musicTimer);
  musicStep=0;playMusicStep();musicTimer=setInterval(playMusicStep,210);
 }catch(error){console.warn('Audio indisponible dans ce navigateur.',error);}
}
function stopKinshasaMusic(){
 musicEnabled=false;if(musicTimer){clearInterval(musicTimer);musicTimer=null;}
}

function enterWorld(){
 startKinshasaMusic();
 active=true;intro.classList.add('dismissed');crosshair.style.display='block';
 status.textContent='EXPLORATION LIBRE · KINSHASA';
 document.querySelector('#status').textContent='EXPLORATION LIBRE · KINSHASA';
 if(matchMedia('(pointer:fine)').matches) renderer.domElement.requestPointerLock?.();
}
playButton.addEventListener('click',enterWorld);
document.querySelector('#interact').addEventListener('click',interactWithVendor);
document.addEventListener('pointerlockchange',()=>{
 if(active && document.pointerLockElement!==renderer.domElement && matchMedia('(pointer:fine)').matches)
  document.querySelector('#status').textContent='CLIQUE SUR LA SCÈNE POUR REPRENDRE';
});
renderer.domElement.addEventListener('click',()=>{if(active&&matchMedia('(pointer:fine)').matches&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.();});
document.addEventListener('keydown',e=>{keys.add(e.code);if(e.code==='KeyE')interactWithVendor();if(e.code==='KeyM'){if(musicEnabled)stopKinshasaMusic();else startKinshasaMusic();}if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();});
document.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('mousemove',e=>{
 if(!active||document.pointerLockElement!==renderer.domElement)return;
 yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0018,-.55,.35);
});
renderer.domElement.addEventListener('pointerdown',e=>{
 if(!active||matchMedia('(pointer:fine)').matches)return;
 dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointerup',()=>dragging=false);
renderer.domElement.addEventListener('pointercancel',()=>dragging=false);
renderer.domElement.addEventListener('pointermove',e=>{
 if(!dragging)return;
 yaw-=(e.clientX-lastX)*.004;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-lastY)*.003,-.55,.35);
 lastX=e.clientX;lastY=e.clientY;
});
document.querySelectorAll('[data-move]').forEach(button=>{
 const direction=button.dataset.move;
 const down=e=>{e.preventDefault();touchMove.add(direction);button.classList.add('pressed');};
 const up=e=>{e.preventDefault();touchMove.delete(direction);button.classList.remove('pressed');};
 button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointerleave',up);button.addEventListener('pointercancel',up);
});
const runButton=document.querySelector('#run');
runButton.addEventListener('pointerdown',()=>{keys.add('ShiftLeft');runButton.classList.add('pressed');});
['pointerup','pointerleave','pointercancel'].forEach(type=>runButton.addEventListener(type,()=>{keys.delete('ShiftLeft');runButton.classList.remove('pressed');}));

function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
 if(active){
  const forward=(keys.has('KeyW')||keys.has('KeyZ')||keys.has('ArrowUp')||touchMove.has('forward')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')||touchMove.has('back')?1:0);
  const strafe=(keys.has('KeyD')||touchMove.has('right')?1:0)-(keys.has('KeyA')||keys.has('KeyQ')||touchMove.has('left')?1:0);
  const speed=(keys.has('ShiftLeft')?12:6)*dt;
  playerX+=(Math.cos(yaw)*strafe-Math.sin(yaw)*forward)*speed;
  playerZ+=(-Math.sin(yaw)*strafe-Math.cos(yaw)*forward)*speed;
  const moving=Math.abs(forward)+Math.abs(strafe)>0;
  if(moving) avatar.rotation.y=yaw+Math.atan2(strafe,forward);
  avatar.position.set(playerX,0,playerZ);
  const vendorDistance=Math.hypot(playerX-vendorPosition.x,playerZ-vendorPosition.z);
  const marketDistance=Math.hypot(playerX-marketPosition.x,playerZ-marketPosition.z);
  const taxiDistance=Math.hypot(playerX-taxiPosition.x,playerZ-taxiPosition.z);
  const nearVendor=!vendorVisited&&vendorDistance<4.2;
  const nearMarket=vendorVisited&&!marketVisited&&marketDistance<4.2;
  const nearTaxi=marketVisited&&!taxiVisited&&taxiDistance<4.2;
  interactionHint.classList.toggle('visible',nearVendor||nearMarket||nearTaxi);
  interactionHint.querySelector('span').textContent='E';
  interactionHint.childNodes[1].textContent=nearMarket?' PARLER À LA VENDEUSE ':nearTaxi?' MONTER DANS LE TAXI ':' PARLER AU VENDEUR ';
  vendorMarker.position.y=.12+Math.sin(t*2.8)*.08;
  markerOrb.position.y=2.55+Math.sin(t*2.8)*.16;
  marketMarker.position.y=.12+Math.sin(t*2.4+1)*.08;
  marketOrb.position.y=2.5+Math.sin(t*2.4+1)*.16;
  taxiMarker.position.y=.12+Math.sin(t*2.6+.5)*.08;
  taxiOrb.position.y=2.55+Math.sin(t*2.6+.5)*.16;

  const stride=moving?Math.sin(t*10)*(keys.has('ShiftLeft')?0.62:0.38):Math.sin(t*2)*0.025;
  avatarLegs[0].rotation.x=stride;avatarLegs[1].rotation.x=-stride;
  avatarArms[0].rotation.x=-stride*.7;avatarArms[1].rotation.x=stride*.7;
  avatarTorso.position.y=1.32+(moving?Math.abs(Math.sin(t*10))*.035:0);
  // Clignement discret des yeux pour éviter l'effet de mannequin figé.
  const blink=Math.max(0,1-Math.abs(((t+1.7)%4.6)-4.48)/.09);
  avatarEyes.forEach(eye=>{eye.scale.y=1-blink*.82;});
  playerX=THREE.MathUtils.clamp(playerX,-9,9);playerZ=THREE.MathUtils.clamp(playerZ,-48,48);
 }
 // Caméra rapprochée à l'épaule, dans l'esprit d'un jeu d'action en monde ouvert.
 const desired=new THREE.Vector3(playerX+Math.sin(yaw)*6.8,4.25,playerZ+Math.cos(yaw)*6.8);
 camera.position.lerp(desired,.075);
 camera.lookAt(playerX-Math.sin(yaw)*2.2,1.65+pitch*4,playerZ-Math.cos(yaw)*2.2);
 cars[0].position.z-=dt*4.4;if(cars[0].position.z<-52)cars[0].position.z=52;
 cars[1].position.z+=dt*3.1;if(cars[1].position.z>52)cars[1].position.z=-52;
 cars[2].position.z-=dt*2.8;if(cars[2].position.z<-52)cars[2].position.z=52;
 cars.forEach((vehicle,index)=>vehicle.userData.wheels.forEach(wheel=>{wheel.rotation.x+=dt*(index===1?-9:9);}));
 walkers.forEach((p,i)=>{
  p.position.z+=Math.sin(t*.8+i)*dt*.22;p.position.x+=Math.cos(t*.7+i)*dt*.08;
  p.userData.legs.forEach((leg,j)=>{leg.rotation.x=Math.sin(t*3+i+j)*.12;});
  p.userData.arms.forEach((arm,j)=>{arm.rotation.x=-Math.sin(t*3+i+j)*.1;});
 });
 renderer.render(scene,camera);
}
animate();
setTimeout(()=>loading?.classList.add('hidden'),700);
setTimeout(()=>loading?.remove(),1500);
function updateClock(){
 const now=new Date();document.querySelector('#clock').textContent=now.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 const hour=now.getHours()+now.getMinutes()/60;
 document.querySelector('#daypart').textContent=hour<12?'MATIN':hour<18?'APRÈS-MIDI':'SOIR';
 // L'éclairage du quartier suit l'heure locale : lumière chaude le jour, ambiance bleutée la nuit.
 const daylight=THREE.MathUtils.clamp(Math.sin(((hour-6)/12)*Math.PI),0,1);
 ambientLight.intensity=.48+1.52*daylight;
 sun.intensity=.22+2.88*daylight;
 sun.color.setRGB(THREE.MathUtils.lerp(.28,1,daylight),THREE.MathUtils.lerp(.38,.82,daylight),THREE.MathUtils.lerp(.68,.58,daylight));
 sun.position.set(-35,18+37*daylight,25);
 const sky=new THREE.Color().setRGB(THREE.MathUtils.lerp(.025,.61,daylight),THREE.MathUtils.lerp(.045,.71,daylight),THREE.MathUtils.lerp(.09,.73,daylight));
 scene.background.copy(sky);scene.fog.color.copy(sky);
 scene.traverse(object=>{if(object.isPointLight&&object.distance===13)object.intensity=.65*(1-daylight);});
}
updateClock();setInterval(updateClock,30000);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));});
