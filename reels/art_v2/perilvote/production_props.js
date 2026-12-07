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
