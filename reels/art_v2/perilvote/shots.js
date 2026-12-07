const SHOTS=[];
const delivery=t=>ease(clamp((t-.05)/1.8,0,1));
function staging(c,t,scale=1,tx=0,ty=0) {
  c.save();c.translate(tx,ty);c.scale(scale,scale);
  const reach=delivery(t), now=clamp(t/2.5,0,1);
  const x=578-32*reach, y=1133+10*reach;
  const hand=[x+82,y-87];
  controlRoom(c);
  operator(c,'officer',337,1259,709,[.22,-.32],now);
  operator(c,'technician',739,1243,675,[(hand[0]-739)/675,(hand[1]-1243)/675],.44+now*.36);
  c.save();c.translate(0,-62);desk(c);c.restore();
  order(c,x,y,.55,-.15);
  circle(c,...hand,15);fillStroke(c,'#d1cfca',7,PV.ink);
  foreground(c);
  c.restore();
}

SHOTS.push({start:0,end:2.5,tr:'cut',draw(c,t){
  staging(c,t);
  captionPV(c,'BAY 04','Your crew is still inside.');
}});
SHOTS.push({start:2.5,end:5.25,tr:'cut',draw(c,t){
  staging(c,t,1.27,-147,-222);
  captionPV(c,'THE ORDER','Your brother signed it.');
}});
SHOTS.push({start:5.25,end:8,tr:'cut',draw(c,t){
  controlRoom(c);
  facet(c,[[-180,552],[877,490],[1180,1470],[0,1610]],'#4b4a4b');
  for(let i=0;i<7;i++) line(c,-50,662+i*126,1140,591+i*126,5,'#646467');
  light(c,785,558,1050,'255,59,48',.21);
  const slide=1-ease(clamp(t/.65,0,1));
  order(c,541+slide*95,1008-slide*28,1.88,-.11+slide*.11);
  captionPV(c,'SIGNED BY M. VALE','The seal order is live.');
}});
SHOTS.push({start:8,end:15,tr:'cut',draw(c){
  staging(c,2.5,1.02,-9,-124);
  vote(c,{
    context:'BAY 04  /  THE SEAL ORDER',
    question:['How do you handle','your brother’s order?'],
    choices:['Expose the order','Pause to verify it','Hand off the decision']
  });
}});
