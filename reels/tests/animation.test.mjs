import '../../reels/art_v2/perilvote/motion.js';
import assert from 'node:assert/strict';
import test from 'node:test';
const {pose,world,local,shoulder,hip,ARM,LEG,HANDS,action,locomotion,turning,grip,inReach,attachment,transitionTarget}=globalThis.ReelsMotion;
const delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const close=(a,b,tolerance=1e-6)=>assert.ok(delta(a,b)<tolerance,`${a} vs ${b}`);
const root={x:510,y:1260,s:675,lean:.06};
function joints(p, origins, lengths, min,max) {
  for(const hand of HANDS){
    const [a,b,c,angle]=p[hand];
    assert.ok([...a,...b,...c,angle].every(Number.isFinite));
    close(a,origins(hand));
    assert.ok(Math.abs(delta(a,b)-lengths[0])<1e-7);
    assert.ok(Math.abs(delta(b,c)-lengths[1])<1e-7);
    const dot=(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]);
    const angleAt=Math.acos(Math.max(-1,Math.min(1,dot/(lengths[0]*lengths[1]))))*180/Math.PI;
    assert.ok(angleAt>=min-1e-5&&angleAt<=max+1e-5,`joint angle ${angleAt}`);
  }
}
for(const actor of ['technician','officer']) for(const flip of [1,-1]) {
  const size=actor==='technician'?675:709;
  test(`${actor}: reach, mirror, limb limits, and transforms facing ${flip}`,()=>{
    const r={...root,flip,s:size};
    for(const hand of HANDS) {
      const k=hand==='L'?-1:1;
      for(const point of [[k*.251,-.7],[k*.114,-.286],[-k*.074,-.54],[k*.30,-.95],[0,-.55]]) {
        const target=world(r,point);
        close(local(r,target),point);
        const p=pose({...r,targets:{[hand]:target}});
        joints(p.arms,shoulder,ARM,8,149);
        joints(p.legs,hip,LEG,3,137);
        if(inReach(r,hand,target)) close(p.hands[hand],target);
        const reflected={...r,flip:-flip};
        const mirror=pose({...reflected,targets:{[hand]:world(reflected,point)}});
        close(p.arms[hand][1],mirror.arms[hand][1]);
        assert.ok(Math.abs(mirror.hands[hand][0]+p.hands[hand][0]-2*r.x)<1e-6);
      }
    }
  });
  for(const mode of ['walk','run']) test(`${actor}: ${mode}, facing ${flip}, planted feet`,()=>{
    let previous;
    for(let i=0;i<=120;i++) {
      const move=locomotion(i/60,{from:510,to:510+flip*350,y:1243,s:size,start:0,end:2,flip,mode});
      const p=pose(move);
      for(const hand of HANDS){
        close(p.ankles[hand],move.feet[hand],.001);
        if(previous?.move.planted[hand]&&move.planted[hand])close(previous.p.ankles[hand],p.ankles[hand],.001);
        if(previous)assert.ok(delta(previous.p.ankles[hand],p.ankles[hand])<43);
      }
      previous={move,p};
    }
  });
}
test('reach, grab, hold, release, point, press, push and pull seek deterministically',()=>{
  let prior;
  const r={...root,flip:1};
  const neutral=[640,1050],target=[678,960];
  for(const kind of ['reach','grab','hold','release','point','press','push','pull']){
    prior=null;
    for(let i=0;i<=120;i++){
      const config={kind,start:0,end:2,ready:neutral,target};
      const wrist=action(i/60,config);
      const p=pose({...r,targets:{R:wrist},emotion:i/120,gaze:target});
      assert.deepEqual(action(i/60,config),wrist);
      if(inReach(r,'R',wrist))close(p.hands.R,wrist);
      if(prior) assert.ok(delta(p.hands.R,prior)<16);
      prior=p.hands.R;
    }
  }
});
test('a transferred or carried object has one continuous attachment',()=>{
  const contact=[537,962];
  const a=pose({...root,x:405,y:1210,flip:1,targets:{R:contact}});
  const b=pose({...root,x:668,y:1210,flip:-1,targets:{R:contact}});
  close(a.hands.R,b.hands.R);
  let p;
  for(let i=0;i<=120;i++){
    const turn=turning(i/60,{start:0,end:2});
    const {flip,profile}=turn;
    const c=pose({...root,y:1190,lean:0,...turn,targets:{L:[510-40*flip*profile,890],R:[510+40*flip*profile,890]}});
    const prop=grip([c.hands.L,c.hands.R],[0,58]);
    if(p)close(prop,p,.5);
    p=prop;
  }
});

test('attachment changes hands, then a released object remains at the measured release pose',()=>{
  const contacts=[
    {at:.5,actor:'tech',hand:'L',offset:[0,40]},
    {at:1,releaseAt:1.75,actor:'officer',hand:'R',offset:[0,40]}
  ];
  const sample=(id,hand,t)=>[400+100*t,900];
  const seek=t=>attachment(t,[410,940],contacts,sample);
  close(seek(.1).position,[410,940]);
  close(seek(1).position,[500,940]);
  close(seek(.9999999).position,seek(1).position,1e-4);
  close(seek(2).position,[575,940]);
  assert.equal(seek(2).contact,null);
  assert.deepEqual(seek(1.23),seek(1.23));
});

test('a cross-body transition sweeps through the reachable arc instead of flipping at the shoulder',()=>{
  const rig={...root,flip:-1};
  const from=world(rig,[.10,-.297]),to=world(rig,[.10,-.773]);
  let previous;
  for(let n=0;n<=120;n++){
    const target=transitionTarget(rig,'R',from,to,n/120);
    const wrist=pose({...rig,targets:{R:target}}).hands.R;
    close(target,wrist);
    if(previous)assert.ok(delta(wrist,previous)<6);
    previous=wrist;
  }
});
