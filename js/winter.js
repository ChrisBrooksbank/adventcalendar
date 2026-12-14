import { THREE, M, G, box, mesh, sph, tor, star3d, pine, gift, grp, prism, put, halo, twinkles, rnd, clamp, TAU, sheep, mulberry } from './kit.js';
import { blobShadow, snowman } from './friends.js';
import { DW, DH } from './doors.js';

// A small repeating surface for the masonry and the overlapping gable shingles.
export function surface(roof = false) {
  const c = document.createElement('canvas'), rand = mulberry(42);
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = roof ? '#361a20' : '#a57460';
  ctx.fillRect(0,0,256,256);
  for (let row=0; row<8; row++) {
    const w = roof ? 32 : 64;
    for (let x=-w*(row%2)/2; x<256; x+=w) {
      ctx.fillStyle = 'hsl('+(roof ? 6 : 14)+' 47% '+(24+rand()*11)+'%)';
      ctx.beginPath();
      ctx.roundRect(x,row*32,w-2,30,roof ? [1,1,9,9] : 3);
      ctx.fill();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(roof ? 0.22 : 4,roof ? 0.22 : 4);
  return Object.assign(M(0xffffff),{map,bumpMap:map,bumpScale:0.08});
}

export function doorDetails(d) {
  d.badge = mesh(star3d(0.24,0.06),G(0xffd24e,2),DW/2,DH,0.3,d.group);
  d.warm = halo(0xffa738,4,0,DH/2,0.14,d.group,0.25);
  d.frost = mesh(new THREE.PlaneGeometry(DW,DH),G(0xadcfff,1,{o:0.14}),0,DH/2,0.12,d.group);
  d.frost.material.depthWrite = false;
}

// Only one wreath is ever needed. It follows the current door at midnight.
export function wreath() {
  const ring = new THREE.Group();
  mesh(tor(0.7,0.065,8,40),G(0xffc854,1.7),0,0,0,ring);
  const lights = [];
  for (let i=0;i<24;i++) {
    const a = i*TAU/24, x = Math.sin(a)*0.71, y = Math.cos(a)*0.71;
    const leaf = mesh(sph(0.09,6,5),M(i%3 ? 0xf4af35 : 0xffec97,{e:0x935400}),x,y,0.04,ring);
    leaf.scale.x = 1.6; leaf.rotation.z = -a+0.6;
    if (!(i%3)) lights.push([x,y,0.12,0xffed8d]);
  }
  ring.add(twinkles(lights,3,3,0.35));
  for (const side of [-1,1]) mesh(sph(0.12,8,6),M(0xbf1625),side*0.12,-0.69,0.12,ring).scale.x = 1.3;
  ring.position.set(0,DH/2,0.22);
  return ring;
}

export function winter({ scene, gy, pickables, fx, moon, sm1, reduced, audio, toast, theme }) {
  const stages = [], drifts = [], snow = M(0xeaf1ff);
  const colours = theme === 'forest' ? [0x4affb2,0xffea94] : theme === 'berry' ? [0xff4363,0xffcac0] : [0xffb526,0xfff4c9];
  const stage = (at,o) => { stages.push([at,o]); return o; };
  // Distant cottages light up one after another across both banks.
  for (let i=0;i<6;i++) {
    const x = (i%2 ? -1 : 1)*(18+Math.floor(i/2)*6), z = -13-i;
    const house = grp(scene,x,gy(x,z),z);
    house.rotation.y = -Math.sign(x)*(0.2+0.08*(i%3));
    house.scale.setScalar(0.88+0.1*(i%3));
    mesh(box(4,2.5,3),M([0xa24832,0x336166,0x91603c][i%3]),0,1,0,house);
    mesh(prism(4.8,1.85,3.75),M(0x713932),0,2.25,0,house);
    const trim = M(0xd3af80), wood = M(0x341b19);
    for (const side of [-1,1]) {
      const roof = grp(house,side*1.24,3.21,0);
      roof.rotation.z = -side*0.657;
      mesh(box(3.29,0.22,4.1),snow,0,0.09,0,roof);
      mesh(box(3.29,0.15,0.16),wood,0,-0.09,1.99,roof);
      mesh(box(0.14,2.4,0.15),trim,side*1.89,1.1,1.57,house);
      mesh(box(0.11,1,0.12),trim,side,1.25,1.73,house);
      mesh(box(0.82,0.09,0.12),trim,side,1.34,1.73,house);
    }
    mesh(box(4,0.16,0.18),trim,0,2.22,1.91,house);
    mesh(box(1.15,0.16,0.72),snow,0,1.72,1.79,house);
    mesh(sph(0.37),wood,0,2.99,1.89,house).scale.z = 0.18;
    mesh(box(0.74,1.62,0.15),M(0x382339),0,0.81,1.51,house);
    mesh(box(0.6,1.4,0.6),M(0x502b22),1.2,3.35,-0.2,house);
    mesh(box(0.78,0.2,0.78),snow,1.2,4.05,-0.2,house);
    for (const side of [-1,1]) {
      mesh(box(0.94,1.26,0.12),M(0x182441),side,1.25,1.54,house);
      mesh(box(1.1,0.14,0.29),snow,side,0.64,1.6,house);
    }
    const windows = stage(1+4*i,grp(house));
    mesh(sph(0.27),G(0xffc778,1.7),0,2.99,1.95,windows).scale.z = 0.18;
    for (const sx of [-1,1]) {
      mesh(box(0.7,1,0.1),G(0xffbb60,2),sx,1.25,1.62,windows);
      halo(0xffaf47,4,sx,1.25,1.7,windows,0.65);
    }
  }
  for (let i=0;i<16;i++) {
    const x = (i%2 ? -1 : 1)*(2+i*0.53), z = 1+i%4;
    const mound = mesh(sph(1,10,6),snow,x,gy(x,z)-0.2,z,scene);
    mound.scale.x = 1.6;
    drifts.push(mound);
  }
  const grove = grp(scene);
  const tree = put(pine(4.4),grove,0,0,0);
  // Rounded pockets of snow along the outer boughs, batched into one mesh.
  const powder = new THREE.InstancedMesh(sph(1,9,6),snow,48);
  const branch = new THREE.Object3D();
  for (let i=0;i<48;i++) {
    const level = Math.floor(i/12), a = i*TAU/12+level*0.7;
    const r = 1.01-level*0.211;
    branch.position.set(r*Math.sin(a),1.03+level*0.84+0.08*Math.sin(i*7),r*Math.cos(a));
    branch.rotation.set(0.42,a,0,'YXZ');
    branch.scale.set(0.27*r,0.096*r,0.34*r);
    branch.updateMatrix();
    powder.setMatrixAt(i,branch.matrix);
  }
  tree.add(powder);
  const top = stage(24,mesh(star3d(0.37,0.08),G(0xffcf60,2),0,4.5,0,tree));
  halo(0xffd340,2,0,0,0.1,top,0.65);
  for (let i=0;i<24;i++) {
    const y = 0.9+i*0.14, a = i*2.4, r = (4.6-y)*0.29;
    stage(i+1,mesh(sph(0.09,7,6),G(colours[i%2],2.4),Math.sin(a)*r,y,Math.abs(Math.cos(a))*r,tree));

  }
  for (let i=0;i<6;i++) {
    const x = -1.3+i*0.45, z = 1+i%2*0.55;
    const parcel = stage(i*4+1,grp(grove,x,0,z));
    put(gift(0.5+i%3*0.14),parcel,0,0,0,1,i);
    put(blobShadow(1,0.48),parcel,0,0.04,0);
  }
  const builder = put(sheep(),scene,0,0,5.4,0.95);
  const pal = put(snowman({scarf:0x295999}),scene,-4,gy(-4,9),9,0.7);
  const {head,armL,armR} = pal.userData;
  for (const obj of pal.children) stage(obj===head ? 18 : [armL,armR].includes(obj) ? 14 : obj.position.y > 0.9 ? 10 : 4,obj);
  stage(4,put(blobShadow(1.1,0.42),scene,-4,gy(-4,9)+0.04,9));
  for (let i=0;i<20;i++) {
    const x = -2+Math.sin(i*0.22)+0.12*(i%2 ? 1 : -1), z = 3+i*0.85;
    const print = put(blobShadow(0.32,0.5),scene,x,gy(x,z)+0.04,z);
    print.scale.y = 1.9;
  }
  let count = -1, time = 0, shake = -10, flight = -10, tumble = -10, hits = 0;
  pickables.push(tree,moon);
  tree.userData.click = () => {
    shake = time; audio.pff();
    for (let i=0;i<75;i++) fx.emit(grove.position.x+rnd(-1,1),rnd(2,4)*grove.scale.y,grove.position.z+rnd(0,1),rnd(-1,1),-rnd(1,3),0,0xffffff,1.5,1.4,0.6);
  };
  const fly = () => { flight = time; audio.bells(); };
  moon.userData.click = fly;
  const tip = sm1.userData.click;
  sm1.userData.click = () => {
    tip();
    if (++hits%3===0) { tumble = time; toast('Oops! Someone fetch my head!'); audio.boing(true); }
  };
  return { fly, layout(portrait, distance) {
    const x = portrait ? -0.55 : 3.55, z = portrait ? Math.min(distance*0.365,distance-23) : 6.7;
    grove.position.set(x,gy(x,z),z);
    grove.scale.setScalar(portrait ? 0.58 : 0.53);
  }, update(t,progress,team,onLawn) {
    grove.visible = builder.visible = onLawn;
    time = t;
    if (count !== progress) {
      count = progress;
      for (const [at,obj] of stages) obj.visible = count>=at;
      for (const mound of drifts) mound.scale.y = 0.24+count*0.022;
    }
    const still = reduced.matches, walk = still ? 0 : Math.sin(t*0.35);
    builder.position.x = -2.4+walk*0.9;
    builder.position.y = gy(builder.position.x,5.4)+(still ? 0 : Math.abs(Math.sin(t*3))*0.07);
    builder.rotation.y = -1+walk*0.5;
    tree.rotation.z = still ? 0 : Math.sin((t-shake)*27)*0.12*clamp(1-t+shake);
    const fall = still ? 0 : Math.sin(Math.PI*clamp((t-tumble)/2.5))**2;
    sm1.userData.head.position.set(-fall,1.95-1.6*fall,fall*0.4);
    sm1.userData.head.rotation.z = -fall*TAU;
    const k = (t-flight)/5;
    if (!still && k<1) {
      const x = (k-0.5)*54, y = 12+Math.sin(k*Math.PI)*3;
      team.position.set(x,y,6); team.lookAt(x+1,y,6);
    }
  }};
}
