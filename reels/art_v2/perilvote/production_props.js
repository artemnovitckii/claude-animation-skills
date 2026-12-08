function plot(c,x,y,w,h,t,kind='pulse'){
  for(let i=0;i<8;i++)line(c,x+i*w/7,y-h,x+i*w/7,y+h,1,'#47505c');
  for(let i=-2;i<=2;i++)line(c,x,y+i*h/2,x+w,y+i*h/2,1,'#47505c');
  const p=[];
  for(let i=0;i<40;i++){
    const u=i/39;
    const signal=kind==='map'?Math.sin(i*.22)*.69:
      Math.sin(u*19-t*2)*.13+.73*Math.sin(u*11-t*2)**13;
    p.push([x+u*w,y+signal*h]);
  }
  path(c,p,false);c.strokeStyle='#ed7c73';c.lineWidth=3;c.stroke();
  circle(c,...p.at(-1),4);fillStroke(c,'#f5c2b9',0);
}
function dial(c,x,y,r,t,reverse=1) {
  circle(c,x,y,r);fillStroke(c,'#202633',13,'#767b89');
  circle(c,x,y,r-14);fillStroke(c,'#454e5d',4,'#191e2a');
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2;
    line(c,x+(r-18)*Math.sin(a),y+(r-18)*Math.cos(a),
      x+(r-29)*Math.sin(a),y+(r-29)*Math.cos(a),4,i%3===0?'#e7d8d1':'#a2a3ae');
  }
  let a=t*reverse-.45;
  line(c,x,y,x+(r-37)*Math.sin(a),y-(r-37)*Math.cos(a),7,'#f48878');
  a=t*.3+.9;
  line(c,x,y,x+(r-55)*Math.sin(a),y-(r-55)*Math.cos(a),9,'#b3afba');
  circle(c,x,y,10);fillStroke(c,'#d7c1bc',2,'#262b34');
}
function reptile(c,x,y,s,t,{eye=false,wake=false}={}) {
  c.save();c.translate(x,y);c.scale(s,s);
  const breath=5*Math.sin(t*1.35);
  ellipse(c,6,131,320,37,0);fillStroke(c,'rgba(9,11,16,.65)',0);
  if(!eye){
    facet(c,[[-294,76],[-235,8],[-129,-25],[61,12],[216,43],[296,34],[339,-9],[325,43],[237,86],[15,111]],'#2c2834');
    let body=[[-216,25],[-155,-58-breath],[-50,-102-breath],[39,-91-breath],[153,-31],[199,53],[159,110],[-94,116],[-189,82]];
    path(c,body);fillStroke(c,'#56505f',9,'#1b2029');
    facet(c,[[-167,28],[-99,-75-breath],[13,-108-breath],[95,-70],[136,-17],[71,12],[-17,-10]]);
    c.fillStyle='#706474';c.fill();
    for(let i=0;i<15;i++){
      const xx=-153+i*19,yy=-62-30*Math.sin(i*.22)-breath;
      facet(c,[[xx-7,yy+11],[xx+4,yy-28],[xx+24,yy+12]],i%2?'#756475':'#625766');
    }
    for(let row=0;row<5;row++)
      for(let i=0;i<12;i++){
        const xx=-144+21*i+(row%2)*8, yy=-49+row*23+breath;
        if(xx<119&&xx>-155){path(c,[[xx-8,yy],[xx,yy+6],[xx+8,yy]],false);c.strokeStyle='#393140';c.lineWidth=2;c.stroke();}
      }
    for(const xx of [-102,119]){
      path(c,[[xx-42,69],[xx-51,114],[xx+35,132],[xx+62,113],[xx+5,91]]);
      fillStroke(c,'#464151',7,'#252434');
      for(let j=0;j<3;j++)facet(c,[[xx+5+j*18,120],[xx+16+j*18,134],[xx+21+j*18,119]],'#b2a1a0');
    }
  }
  c.save();c.translate(eye?0:-170,eye?2:23+breath*.4);
  if(eye)c.scale(2.6,2.6);
  path(c,[[-129,-22],[-86,-40],[-50,-79],[34,-87],[87,-52],[104,17],[53,57],[-62,63],[-128,29]]);
  fillStroke(c,'#655969',8,'#2a2835');
  for(const a of [-33,14])facet(c,[[a,-64],[a+55,-118],[a+43,-64]],'#92838d');
  facet(c,[[-126,-20],[-69,-26],[-47,5],[-73,25],[-125,14]],'#82717d');
  line(c,-120,38,12,39,4,'#2c2833');
  circle(c,-104,1,6);fillStroke(c,'#302631',0);
  const amount=wake?motion.ramp(t,.18,1.3):.16;
  ellipse(c,-33,-19,30,4+amount*11,-.16);fillStroke(c,'#e0a57f',4,'#2b2834');
  if(amount>.3){ellipse(c,-36+6*amount,-19,4,4+amount*6,0);fillStroke(c,'#29212b',0);}
  c.restore();c.restore();
}
function organism(c,x,y,s,t,react=0) {
  c.save();c.translate(x,y);c.scale(s,s);
  const breath=3*Math.sin(t*2.7),d=motion.ramp(t,.2,1.1)*react;
  ellipse(c,0,96,81,18,0);fillStroke(c,'rgba(11,14,22,.58)',0);
  // Four independent articulated supports and two feelers distinguish this
  // creature from the humanoid rig and keep its centre planted.
  for(let i=0;i<4;i++){
    const k=i%2?-1:1,far=i<2;
    const end=[k*(far?43:67),far?75:93];
    path(c,[[k*23,26],[k*(far?52:80),47+Math.sin(t*2+i)*6],end],false);
    c.lineCap=c.lineJoin='round';c.lineWidth=14;c.strokeStyle='#232b37';c.stroke();
    c.lineWidth=8;c.strokeStyle=far?'#6c7d80':'#8c9795';c.stroke();
    ellipse(c,end[0],end[1],11,6,k*.4);fillStroke(c,'#9baba5',2,'#2e3942');
  }
  ellipse(c,0,31,43,58,0);fillStroke(c,'#657a7a',5,'#2d3740');
  ellipse(c,-4,-27+breath,55,47,.09);fillStroke(c,'#aab8a9',6,'#35424a');
  facet(c,[[16,-65],[43,-51],[49,-26],[29,0],[4,14],[18,-22]],'#7e9892');
  for(const k of [-1,1]){
    c.beginPath();c.moveTo(k*25,-61);c.quadraticCurveTo(k*(45+d*17),-123,k*(63+d*24),-98);
    c.lineWidth=7;c.strokeStyle='#6e8584';c.stroke();
    circle(c,k*(63+d*24),-98,6);fillStroke(c,'#bbcbc0',2,'#384a50');
    ellipse(c,k*21,-30+breath,12,17,.15*k);fillStroke(c,'#263944',2);
    circle(c,k*21-3,-33+breath,3);fillStroke(c,PSET.white,0);
  }
  line(c,-8,-7+breath,7,-5+breath,3,'#35444c');
  c.restore();
}
function paper(c,label,t,kind) {
  const antique=['scroll','ledger','map'].includes(kind);
  c.save();c.rotate(-.08);
  panel(c,-213,-135,426,275,'#272a35','#12161d',13);
  panel(c,-198,-123,396,251,antique?'#b49787':'#cac9c1','#6f6264',7);
  if(kind==='scroll'){
    for(const y of [-127,131])panel(c,-222,y,444,14,'#725058','#382f3d',5);
  }
  type(c,label,-174,-87,23,{font:'Mono',color:'#2d2630'});
  line(c,-171,-65,171,-65,2,'#81757b');
  if(kind==='photo'){
    panel(c,-155,-49,310,134,'#474d5c','#8b8b92',6);
    for(let i=0;i<3;i++){
      const x=-92+i*85,y=-(i===1?10:-7);
      circle(c,x,y,28);fillStroke(c,'#d8c9c4',5,'#2c2936');
      arch(c,x-38,y+24,76,58,['#8d5961','#7a7587','#646b7a'][i],'#2e2e38',3);
    }
  } else if(kind==='map'){
    for(let i=0;i<5;i++)line(c,-165,-52+i*33,157,-52+i*33,1,'#867b83');
    for(let i=0;i<9;i++)line(c,-167+i*40,-50,-167+i*40,84,1,'#867b83');
    path(c,[[-152,45],[-77,-14],[-16,22],[49,-23],[117,42]],false);c.strokeStyle='#843b40';c.lineWidth=5;c.stroke();
  } else if(kind==='calendar'){
    for(let i=0;i<14;i++){
      const xx=-171+(i%7)*50,yy=-47+Math.floor(i/7)*58;
      panel(c,xx,yy,43,49,'#b9b4b1','#8b787d',2);
      type(c,String(i+1),xx+10,yy+23,18,{font:'Mono',color:i===((t*2)|0)%14?'#941e2a':'#3e3a42'});
    }
  } else {
    for(let i=0;i<5;i++)line(c,-161,-39+i*28,62+(i*17)%90,-39+i*28,3,'#82767c');
    if(antique||label==='REQUEST DENIED'){
      circle(c,138,68,31);fillStroke(c,'rgba(147,50,53,.28)',5,'#974d53');
      line(c,114,70,162,70,5,'#8e363a');
    }
  }
  c.restore();
}
function productionProp(c,kind,x,y,s,t,label,detail=0) {
  c.save();c.translate(x,y);c.scale(s,s);
  if(['paper','photo','scroll','ledger','map','calendar','letter'].includes(kind))paper(c,label,t,kind);
  else if(['trace','monitor','panel','switch','screen','compare','phone'].includes(kind)){
    const phone=kind==='phone',w=phone?245:440,h=phone?328:263;
    panel(c,-w/2,-h/2,w,h,'#343a48','#121620',phone?24:11);
    panel(c,-w/2+13,-h/2+15,w-26,h-31,'#1c2633','#687181',phone?16:6);
    type(c,label,0,-h/2+41,phone?17:23,{align:'center',font:'Mono'});
    if(kind==='switch'){
      circle(c,0,28,61);fillStroke(c,'#282d38',9,'#121721');
      circle(c,0,24,44);fillStroke(c,'#a83c3b',5,'#e48176');
      circle(c,0,19,30);fillStroke(c,'#c24c43',5,'#b14b49');
    } else if(kind==='compare'||kind==='monitor'){
      for(let i=0;i<(kind==='compare'?2:1);i++){
        const sx=kind==='compare'?-186+i*196:-180,ww=kind==='compare'?172:360;
        panel(c,sx,-40,ww,142,'#444a56','#69707b',6);
        for(let j=0;j<7;j++)line(c,sx+j*ww/6,-36,sx+j*ww/6,92,3,'#2f3441');
        if(i===1){c.fillStyle='#151b25';c.fillRect(sx+18,-6,ww-35,40);}
        else {
          circle(c,sx+ww*.54,17,26);fillStroke(c,'#c0abac',4,'#2b2d3b');
          arch(c,sx+ww*.54-37,42,74,51,'#8e7786','#33313e',3);
        }
      }
    } else plot(c,-w/2+25,31,w-50,60,t,kind==='panel'?'map':'pulse');
    if(phone){circle(c,0,h/2-25,5);fillStroke(c,'#aa9faa',0);}
  }
  else if(['clock','coin','key','belt','spool'].includes(kind)){
    if(kind==='clock'){
      dial(c,label==='TWO CLOCKS'?-91:0,0,label==='TWO CLOCKS'?93:128,t);
      if(label==='TWO CLOCKS')dial(c,107,0,93,t,-.51);
    }
    if(kind==='coin'){
      const squeeze=.38+.62*Math.abs(Math.cos(t*.9));
      c.save();c.scale(squeeze,1);
      circle(c,0,0,104);fillStroke(c,'#756060',11,'#211d26');
      circle(c,-5,-9,91);fillStroke(c,'#a18173',7,'#d0a892');
      circle(c,-5,-9,68);fillStroke(c,'#866b66',4,'#5d494e');
      for(let i=0;i<9;i++)line(c,-60+i*13,-47,-30+i*10,48,3,'#cda08d');
      c.restore();
    }
    if(kind==='key'){
      circle(c,-104,-5,59);fillStroke(c,'#9f7773',14,'#332c34');
      circle(c,-104,-5,31);fillStroke(c,'#302b36',4);
      panel(c,-58,-17,244,27,'#b58d81','#4b3b40',5);
      for(const x of [98,153])panel(c,x,4,26,34,'#a98174','#504148',3);
    }
    if(kind==='belt'){
      panel(c,-245,-54,490,108,'#513a47','#191d28',33);
      for(const x of [-159,159]){circle(c,x,0,33);fillStroke(c,'#a28481',7,'#463842');}
      arch(c,-97,-70,194,153,'#b19b99','#5d4b52',11);
      type(c,'TITLE',0,14,32,{font:'Mono',align:'center',color:'#413644'});
    }
    if(kind==='spool'){
      box(c,-245,-108,490,235,'#6b7382','#3b4757','#262d3a',23);
      for(const x of [-110,110]){
        c.save();c.translate(x,-6);c.rotate(t*(x>0?.46:.39));
        circle(c,0,0,84);fillStroke(c,'#a1a5ad',7,'#252e3d');
        for(let i=0;i<6;i++) {
          const a=i*Math.PI/3;
          circle(c,47*Math.cos(a),47*Math.sin(a),16);fillStroke(c,'#4d5260',4,'#6d717f');
        }
        circle(c,0,0,22);fillStroke(c,'#2c3545',4,'#646771');c.restore();
      }
      line(c,-105,83,119,83,12,'#201e29');
      panel(c,-34,73,67,30,'#844b51','#3c333f',5);
      circle(c,170,93,9);fillStroke(c,'#ef6f64',2);
    }
  }
  else if(kind==='crown'){
    const points=[[-198,25],[-205,-94],[-111,-22],[-53,-121],[6,-34],[67,-119],[132,-25],[203,-89],[192,28],[140,67],[-141,67]];
    path(c,points);fillStroke(c,'#a58c89',12,'#3b333d');
    facet(c,[[-187,26],[-125,10],[14,20],[187,26],[138,67],[-132,67]],'#74626e');
    for(const x of [-119,0,119]){circle(c,x,22,x?13:22);fillStroke(c,x?'#bbaba8':'#9f4f53',4,'#5b4957');}
  }
  else if(kind==='dragon'||kind==='dragon_eye')reptile(c,0,0,kind==='dragon'?1.1:1.04,t,{eye:kind==='dragon_eye',wake:kind==='dragon_eye'});
  else if(kind==='alien')organism(c,0,0,1.55,t,detail);
  else if(kind==='plant'||kind==='root'||kind==='seed'||kind==='fruit'){
    if(kind==='plant')for(let i=0;i<3;i++)productionPlant(c,(i-1)*126,126,1.16+(i===1?.36*motion.ramp(t,0,2):0),t,i);
    if(kind==='root'){
      productionPlant(c,0,-30,.68,t);
      panel(c,-190,-24,380,145,'#4c4651','#8e8090',5);
      for(let i=0;i<8;i++){const x=-160+i*42;path(c,[[0,-23],[x*.5,19],[x,89]],false);c.strokeStyle='#a39684';c.lineWidth=3;c.stroke();}
      ellipse(c,0,53,102,22,0);fillStroke(c,'rgba(255,60,48,.21)',1);
    }
    if(kind==='seed'||kind==='fruit'){
      ellipse(c,0,11,kind==='seed'?74:127,kind==='seed'?103:105,-.58);fillStroke(c,'#7d9287',8,'#344a4b');
      ellipse(c,-18,-2,kind==='seed'?44:86,kind==='seed'?81:78,-.58);fillStroke(c,'#a7ac95',4,'#596f65');
      line(c,-86,50,74,-74,4,'#e0c3a6');
      for(let i=0;i<8;i++){circle(c,-44+i*13,23-i*7,4);fillStroke(c,'#75645e',0);}
    }
  }
  else if(kind==='bed')productionBed(c,0,31,1.1);
  else if(kind==='pipe')pipes(c,t,-287,-82,4);
  else if(kind==='grid'||kind==='station'){
    for(let i=0;i<3;i++){
      const xx=(i-1)*150;
      box(c,xx-48,-53,93,110,'#798391','#4a5263','#2f394c',18);
      for(let j=0;j<3;j++)panel(c,xx-34+j*22,-36,13,67,'#8f929d','#364152',2);
      if(i<2)line(c,xx+53,7,xx+105,7,9,'#af7172');
    }
    circle(c,0,3,39);fillStroke(c,'#6a5669',5,'#9b7a85');
  }
  else if(kind==='flag')flagSet(c,-94,60,t);
  else if(kind==='bars')for(let i=0;i<8;i++)line(c,-194+i*55,-155,-194+i*55,137,19,'#777c87');
  else if(kind==='thread'){
    for(let i=0;i<7;i++){
      const x=-220+i*70;
      c.beginPath();c.moveTo(x,112);c.quadraticCurveTo(x+Math.sin(t*1.3+i)*52,-2,0,-160);
      c.strokeStyle='rgba(255,106,94,.55)';c.lineWidth=4;c.stroke();
    }
  }
  else if(kind==='train'||kind==='bus'){
    box(c,-235,-80,448,154,'#7e7e8b','#4d5967','#313747',27);
    for(let i=0;i<6;i++)panel(c,-207+i*67,-56,52,61,'#232c3a','#7f8691',6);
    line(c,-225,31,205,31,6,'#b56160');
    for(const x of [-160,147]){circle(c,x,70,27);fillStroke(c,'#23232a',4,'#727883');}
  }
  else if(kind==='helmet'||kind==='bag'||kind==='glove'||kind==='blanket'){
    panel(c,-139,-67,278,142,'#514c5d','#272934',40);
    for(let i=0;i<5;i++)line(c,-91+i*39,-51,-20+i*34,67,5,'#81768b');
    if(kind==='helmet'){arch(c,-111,-104,224,160,'#626572','#353947',12);line(c,-106,28,99,28,8,'#adb1bd');}
    if(kind==='blanket'){circle(c,-70,-13,46);fillStroke(c,'#c5adb3',6,'#5d4e5e');arch(c,-119,-72,102,59,'#8b7b94','#52465d',6);}
  }
  else if(kind==='sample'||kind==='scope'||kind==='crate'||kind==='mirror'){
    if(kind==='mirror'){arch(c,-151,-169,302,327,'#515a69','#a28a96',14);facet(c,[[-105,90],[57,-147],[116,-98],[-54,141]],'#757382');}
    else if(kind==='crate'){
      box(c,-155,-66,298,130,'#82736f','#5b5059','#3a323c',31);
      for(let i=0;i<4;i++)line(c,-135+i*78,-54,-128+i*78,57,8,'#84747a');
    } else {
      box(c,-151,55,302,53,'#75818b','#434d5b','#263340',23);
      if(kind==='scope'){
        c.save();c.rotate(.58);panel(c,-32,-154,64,200,'#8f99a4','#354151',12);panel(c,-41,-135,83,36,'#424d5d','#232c36',8);c.restore();
      }
      else {panel(c,-114,-111,228,162,'#4c6874','#a1b3bb',18);facet(c,[[-54,33],[-83,-43],[-16,-90],[47,-68],[67,10]],'#738784');}
    }
  }
  // The actual hand insert is painted by the native solved actor layer.
  else if(kind!=='hands')throw new Error(`No native prop renderer for ${kind}`);
  c.restore();
}


// Native story-specific models for PV 61–70. All timing is seekable.
const previousProductionProp=productionProp;
const pvNewKinds=new Set(["filmstrip","spy_camera","birthday_tape","suburb","archive_wall","sleeping_child","ward_gate","beast_pack","med_kit","ward_rune","tunnel_beast","wedding_arch","rings","treaty","festival_crowd","sim_chair","sim_visor","cell_calendar","door_leaf","family_group","crowded_cells","animal_herd","wildfire","migration_map","herd_fence","crop_rows","harvester","speaker_wave","ad_board","house_key","med_record","lighthouse","reef_ship","sea_creatures","broken_radio","lamp_control","claw_door","career_card","easel","diving_helmet","benefits_board","allocation_chart","pain_transfer","house_robot","toolbox","modular_houses","blueprint"]);
function pvLens(c,x,y,r){circle(c,x,y,r);fillStroke(c,'#272b31',5,'#777d87');circle(c,x,y,r*.58);fillStroke(c,'#0e1114',3,'#555c66');circle(c,x-r*.18,y-r*.21,r*.14);fillStroke(c,'#f5f5ef',0);}
function pvAnimal(c,x,y,s,t,monster=false,phase=0){c.save();c.translate(x,y);c.scale(s,s);let b=Math.sin(t*5+phase);ellipse(c,0,47,80,13,0);fillStroke(c,'rgba(0,0,0,.4)',0);for(let i=0;i<4;i++){let x=-40+i*27;path(c,[[x,7],[x+13*Math.sin(t*5+i+phase),28],[x+12*b,49]],false);c.lineWidth=9;c.strokeStyle='#22252b';c.stroke();c.lineWidth=5;c.strokeStyle='#777d87';c.stroke();}ellipse(c,0,-10,66,33,.08);fillStroke(c,monster?'#393b41':'#777b82',6,'#17191e');path(c,[[35,-31],[49,-69],[80,-62],[96,-32],[66,-10]]);fillStroke(c,'#646971',5,'#17191e');for(let k of [-1,1])facet(c,[[60+k*11,-65],[65+k*27,-90],[72+k*12,-65]],'#9da0a4');circle(c,82,-48,4);fillStroke(c,monster?'#ff3b30':'#101114',0);c.restore();}
function pvFigure(c,x,y,s,t){c.save();c.translate(x,y);c.scale(s,s);circle(c,0,-69,25);fillStroke(c,'#f5f5ef',5,'#101114');arch(c,-35,-42,70,80,'#727680','#101114',5);for(let k of [-1,1])line(c,k*16,36,k*23,80,11,'#282b32');c.restore();}
function pvBuildingRobot(c,t){box(c,-260,55,520,57,'#777d87','#3c424c','#22262c',22);for(let x of [-190,190])box(c,x-22,-155,44,220,'#a4a8ae','#777d87','#353940',14);line(c,-225,-160,229,-160,17,'#777d87');let x=-145+290*(.5+.5*Math.sin(t*.8));box(c,x-24,-174,48,53,'#a5a9ae','#484b52','#20232a',12);line(c,x,-128,x,-44,7,'#999da1');panel(c,x-38,-50,76,45,'#676b74','#17191d');for(let i=0;i<4;i++)box(c,-155+i*76,15-i%2*34,72,41,'#b0b0ab','#73767d','#45484f',9);}
function pvNewProp(c,k,t,label){
 const red='#ff3b30',grey='#777d87',iv='#f5f5ef',ink='#101114';
 if(k==='spy_camera'){box(c,-135,-80,250,151,'#62666c','#32353c','#191b20',34);pvLens(c,88,-2,67);circle(c,-92,-47,7);fillStroke(c,Math.sin(t*4)>0?red:'#772b29',0);line(c,-55,74,-55,119,15,grey);panel(c,-119,113,139,25,'#4a4e55');}
 else if(k==='filmstrip'||k==='birthday_tape'||k==='archive_wall'){for(let i=0;i<(k==='archive_wall'?6:3);i++){let x=k==='archive_wall'?-220+i%3*149:-223+i*150,y=k==='archive_wall'?-119+Math.floor(i/3)*128:-92;panel(c,x,y,136,112,'#31343b',grey,5);if(k==='birthday_tape'){pvFigure(c,x+68,y+62,.45,t);panel(c,x+32,y+77,70,20,'#a6a4a0');line(c,x+68,y+63,x+68,y+78,3,red);}else pvFigure(c,x+68,y+54,.55,t);for(let j=0;j<5;j++)panel(c,x+8+j*24,y+4,13,7,'#c6c6bd');}if(k!=='archive_wall')line(c,-226,31,218,31,4,red);}
 else if(k==='suburb'||k==='modular_houses'){for(let i=0;i<3;i++)pvHouse(c,(i-1)*195,100,.87);if(k==='suburb'){for(let i=0;i<3;i++){circle(c,(i-1)*195,-150,22);fillStroke(c,'#a6a9ab',3,ink);type(c,'$',(i-1)*195,-150,24,{align:'center',color:ink});}}}
 else if(k==='sleeping_child'){productionBed(c,0,64,1.45);c.save();c.rotate(-.08);circle(c,-112,-56,32);fillStroke(c,iv,5,ink);line(c,-124,-57,-111,-57,2,ink);line(c,-103,-57,-93,-57,2,ink);panel(c,-78,-79,225,96,'#777d87',ink,26);c.restore();}
 else if(k==='ward_gate'){arch(c,-205,-215,410,387,'#292d34',grey,16);for(let i=0;i<9;i++)line(c,-169+i*42,-72,-169+i*42,168,13,'#777d87');for(let i=0;i<5;i++){circle(c,0,-39,70+i*21+3*Math.sin(t*2+i));c.strokeStyle='rgba(255,59,48,.45)';c.lineWidth=3;c.stroke();}}
 else if(k==='ward_rune'){circle(c,0,0,142);fillStroke(c,'#34363d',9,grey);for(let i=0;i<8;i++){let a=i*Math.PI/4;line(c,104*Math.cos(a),104*Math.sin(a),137*Math.cos(a+.15),137*Math.sin(a+.15),5,red);}c.save();c.rotate(t*.15);path(c,[[0,-83],[72,41],[-72,41],[0,-83]],false);c.strokeStyle=red;c.lineWidth=5;c.stroke();c.restore();}
 else if(['beast_pack','tunnel_beast','sea_creatures','animal_herd','herd_fence'].includes(k)){const count=k==='tunnel_beast'?2:9;for(let i=0;i<count;i++){let row=Math.floor(i/3),x=(i%3-1)*170+(row%2)*30;pvAnimal(c,x+8*Math.sin(t*.7+i),-85+row*79,.55+row*.16,t,k!=='animal_herd'&&k!=='herd_fence',i);}if(k==='herd_fence')pvFence(c,-280,166,560,t);}
 else if(k==='med_kit'||k==='toolbox'){box(c,-176,-65,352,151,'#92959c','#4f535b','#2d3037',25);panel(c,-67,-116,134,41,'#777d87',ink,10);if(k==='med_kit'){panel(c,-15,-40,30,91,iv);panel(c,-44,-10,88,30,iv);}else{for(let i=0;i<4;i++)line(c,-118+i*71,-25,-93+i*71,48,9,'#b2b4b6');}}
 else if(k==='wedding_arch'){arch(c,-225,-215,450,400,'#42444c',grey,17);for(let i=0;i<8;i++){const a=i*Math.PI/7;circle(c,210*Math.cos(a),-25-210*Math.sin(a),15);fillStroke(c,i%2?iv:'#8a4c4b',2,ink);}}
 else if(k==='rings'){for(let i of [-1,1]){ellipse(c,i*66,0,83,60,i*.35);c.strokeStyle='#b9b8af';c.lineWidth=22;c.stroke();ellipse(c,i*66,0,83,60,i*.35);c.strokeStyle='#53555b';c.lineWidth=3;c.stroke();}}
 else if(k==='treaty'||k==='med_record'||k==='career_card'||k==='blueprint'){paper(c,label,t,k==='treaty'?'scroll':k==='blueprint'?'map':'paper');if(k==='career_card'){panel(c,-141,-48,70,80,'#555a63');pvFigure(c,-106,-9,.36,t);}if(k==='med_record')plot(c,-130,59,260,32,t);}
 else if(k==='festival_crowd'||k==='family_group'||k==='crowded_cells'){for(let i=0;i<12;i++)pvFigure(c,-195+(i%6)*76,-83+Math.floor(i/6)*120,.56+.12*Math.floor(i/6),t+i);if(k==='festival_crowd')for(let i=0;i<3;i++)flagSet(c,-220+i*205,-20,t+i);if(k==='crowded_cells')for(let i=0;i<8;i++)line(c,-250+i*70,-180,-250+i*70,174,11,grey);}
 else if(k==='sim_chair'||k==='sim_visor'){if(k==='sim_chair'){for(let x of [-120,120]){box(c,x-81,-135,162,210,'#868a90','#535862','#252931',24);panel(c,x-67,-111,134,107,'#a8a9a4',ink,24);line(c,x-60,78,x-77,142,12,grey);line(c,x+60,78,x+77,142,12,grey);circle(c,x,-95,30);fillStroke(c,iv,5,ink);panel(c,x-34,-115,68,31,'#292e36',grey,9);}}else{arch(c,-178,-100,356,165,'#4b515a',grey,12);panel(c,-155,-64,310,99,'#1c2028',ink,25);line(c,-121,-17,121,-17,4,red);}}
 else if(k==='cell_calendar'){paper(c,'12 YEARS',t,'calendar');for(let i=0;i<9;i++)line(c,-207+i*52,-160,-207+i*52,146,8,'#565b64');}
 else if(k==='door_leaf'||k==='claw_door'){panel(c,-140,-207,280,407,'#464a51',grey,6);panel(c,-110,-178,220,322,'#34373e','#62666c',4);circle(c,101,15,12);fillStroke(c,'#bfc1ba',4,ink);if(k==='claw_door'){for(let i=0;i<4;i++){let yy=-95+i*32;path(c,[[202,yy-38],[155,yy],[117-17*motion.ramp(t,0,.8),yy+12]],false);c.lineWidth=14;c.strokeStyle='#17191f';c.stroke();c.lineWidth=7;c.strokeStyle=grey;c.stroke();}}}
 else if(k==='wildfire'){for(let i=0;i<9;i++){let x=(i-4)*64,y=65-20*Math.sin(i);facet(c,[[x-38,y],[x-24,y-73],[x+4,y-151-24*Math.sin(t*4+i)],[x+20,y-61],[x+43,y]],i%2?'#b54840':red);facet(c,[[x-14,y],[x+5,y-76],[x+20,y]],'#d5c1b2');}}
 else if(k==='migration_map'){paper(c,'PASSAGE',t,'map');path(c,[[-180,90],[-75,-8],[0,37],[98,-37],[171,-79]],false);c.strokeStyle=red;c.lineWidth=7;c.stroke();}
 else if(k==='crop_rows'){for(let row=0;row<4;row++)for(let i=0;i<8;i++)productionPlant(c,-218+i*62,-80+row*57,.32+row*.09,t,i);}
 else if(k==='harvester'){box(c,-190,-90,260,130,'#777d87','#535760','#262932',20);panel(c,-149,-126,122,84,'#434951',grey,9);for(let x of [-117,52]){circle(c,x,50,53);fillStroke(c,'#22252a',6,grey);}box(c,73,4,153,49,'#777d87','#4b4f56','#24272b',14);for(let i=0;i<7;i++)line(c,83+i*20,24,83+i*20,81,5,grey);}
 else if(k==='speaker_wave'||k==='broken_radio'||k==='lamp_control'||k==='allocation_chart'){box(c,-213,-129,426,258,'#737781','#3b3e46','#23252b',18);panel(c,-192,-107,384,179,'#1e2329',grey,5);plot(c,-173,-19,346,64,t);if(k==='broken_radio'){path(c,[[-32,-108],[2,-43],[-29,3],[37,75]],false);c.strokeStyle=red;c.lineWidth=7;c.stroke();}if(k==='lamp_control'){dial(c,107,48,53,t*.16);}if(k==='allocation_chart'){for(let i=0;i<5;i++)panel(c,-170+i*69,35-13*i,41,20+13*i,i===4?red:grey);}}
 else if(k==='ad_board'||k==='benefits_board'){panel(c,-245,-159,490,290,'#25282e',grey,9);if(k==='ad_board'){pvFigure(c,-118,20,1.03,t);plot(c,-40,0,245,57,t);}else{for(let i=0;i<3;i++){panel(c,-214+i*143,-48,116,110,'#51565e',grey);type(c,['JOB','HOME','INCOME'][i],-156+i*143,6,20,{align:'center'});}}line(c,-208,137,-208,200,12,grey);line(c,208,137,208,200,12,grey);}
 else if(k==='house_key'){pvHouse(c,-71,50,.72);circle(c,103,-26,45);fillStroke(c,grey,11,ink);circle(c,103,-26,23);fillStroke(c,ink,3);panel(c,141,-36,101,20,'#a2a3a0',ink);panel(c,218,-16,18,24,grey);}
 else if(k==='lighthouse'){facet(c,[[-66,162],[-42,-134],[42,-134],[66,162]],'#a7a9a5');panel(c,-55,-175,110,55,'#252a31',grey);for(let i=0;i<3;i++)line(c,-32+i*32,-170,-32+i*32,-125,5,grey);facet(c,[[-68,-175],[0,-222],[68,-175]],'#777d87');let a=Math.sin(t*.9);facet(c,[[0,-147],[a*285-180,-213],[a*285+180,-65]],'rgba(245,245,239,.22)');for(let i=0;i<3;i++)pvAnimal(c,145+i*71,130,.38,t,true,i);}
 else if(k==='reef_ship'){facet(c,[[-236,10],[241,10],[161,99],[-173,99]],'#4e555e');box(c,-174,-87,324,95,'#b9b9b4','#777d87','#343942',18);for(let i=0;i<8;i++)panel(c,-160+i*39,-66,26,27,'#272d36',grey,3);for(let i=0;i<6;i++)facet(c,[[-230+i*90,150],[-190+i*90,83+20*Math.sin(i)],[-149+i*90,150]],'#2a2c30');}
 else if(k==='easel'){for(let x of [-108,108])line(c,x,-147,x*1.3,172,12,grey);panel(c,-146,-160,292,252,'#cacac2',ink,3);facet(c,[[-133,58],[-60,-110],[20,12],[105,-72],[132,58]],'#777d87');circle(c,73,-94,31);fillStroke(c,red,0);}
 else if(k==='diving_helmet'){circle(c,0,-7,120);fillStroke(c,'#777d87',10,ink);pvLens(c,0,-12,80);for(let x of [-102,102])circle(c,x,19,29),fillStroke(c,'#50545d',6,ink);box(c,-92,103,184,37,'#a4a6a7','#535962','#282d34',13);}
 else if(k==='pain_transfer'){for(let x of [-160,160]){productionBed(c,x,91,.76);circle(c,x-64,-2,28);fillStroke(c,iv,4,ink);panel(c,x-30,-26,114,52,'#737781',ink,18);}panel(c,-46,-162,92,115,'#262b31',grey,8);for(let x of [-160,160]){path(c,[[x,-28],[x,-85],[0,-98]],false);c.strokeStyle=x<0?'#777d87':red;c.lineWidth=6;c.stroke();}for(let i=0;i<5;i++)circle(c,-110+i*55,-90,4+4*Math.max(0,Math.sin(t*5+i))),fillStroke(c,red,0);}
 else if(k==='house_robot')pvBuildingRobot(c,t);
 else throw new Error('Unimplemented batch-native prop: '+k);
 if(label&& !['paper','treaty','med_record','career_card','blueprint','migration_map'].includes(k)){c.save();c.font='700 18px Mono, sans-serif';let px=Math.min(23,430/Math.max(1,c.measureText(label).width)*18);panel(c,-225,193,450,39,'#202329',grey,4);type(c,label,0,213,px,{align:'center',font:'Mono'});c.restore();}
}
productionProp=function(c,k,x,y,s,t,label,detail=0){if(!pvNewKinds.has(k))return previousProductionProp(c,k,x,y,s,t,label,detail);c.save();c.translate(x,y);c.scale(s,s);pvNewProp(c,k,t,label);c.restore();};
