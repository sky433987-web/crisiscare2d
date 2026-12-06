/* CrisisCare 2D: js/art.js — ภาพพิกเซลฉาก 96x64 (ละเอียดกว่าเดิม 2 เท่า)
 * ใช้พาเลต EP และหัวพยาบาล NHEAD จาก index.html · ลงทะเบียนทับ SCENES เดิม (ถ้าไฟล์นี้โหลดไม่ขึ้น เกมใช้ฉาก 48x32 เดิม)
 * ฉากรับ (ctx, เฟรม) · ตัวละครวาดแบบไม่มีขอบนอก แล้วใส่ขอบมืดให้อัตโนมัติ */
(function(){
if(typeof SCENES==='undefined'||typeof EP==='undefined'||typeof NHEAD==='undefined'){console.warn('art.js: ต้องโหลดหลัง index.html');return}
// ตัวละคร (พาเลต EP) วาดแบบไม่มีขอบนอก ตอนวาดจะใส่ขอบมืดให้อัตโนมัติ · '0' = เส้นแบ่งด้านใน
// พยาบาลคุกเข่า ยื่นมือไปข้างหน้า
const NURSE_K=[...NHEAD,
'...uttttttttT',
'...uttttttttttss',
'...uttttttTTTTSs',
'...utttttt',
'...uttttttT',
'...uttttTTT',
'...uttttTTT',
'...TTTTTTTTTTTT',
'...TttttttttttT',
'.66TTTTTTTTTTTT',
'.666TTTTTTTTTTT'];
// พยาบาลกดหน้าอก (CPR) แขนเหยียดตรงลงข้างหน้า
const NURSE_C=[...NHEAD,
'...uttttttttT',
'...uttttttTtt',
'...utttttt0Ttt',
'...utttttt..Ttt',
'...utttttt...Ttt',
'...uttttTT....Ttt',
'...uttttTT.....sss',
'...TTTTTTTTTTT..sS',
'...TttttttttttT',
'.66TTTTTTTTTTTT',
'.666TTTTTTTTTTT'];
// ผู้ป่วยนอนหงายมองจากด้านข้าง หน้าหันขึ้น (วาดศีรษะซ้าย ใช้แบบกลับด้านให้ศีรษะอยู่ขวา)
const PAT_LIE=[".....s......................","..mNsssss..YYYYY..........11",".mmNsssSs.YyyyyyYYY.......11","mmmmsSssssyyyyyyyyy444444411","mmmmmSssSsyysssssss333333311",".mmmmmSS.SyyyyyyyyS333333311","..mmmm....ooooooooo222222211"];
// ผู้ป่วยนั่งเหยียดขามาทางซ้าย (หาพยาบาล) แผลที่หน้าแข้ง
const PAT_SIT=[
'...............NNNNN',
'..............NNNNNNN',
'.............NNNNNNNNN',
'.............s0ss0sNNN',
'.............ssssssNNN',
'.............SprsssNN',
'..............SSSSS',
'..............yyyyyy',
'.............yyyyyyyy',
'............yyyyyyyyyy',
'...........ssyyyyyyyyo',
'..........ss.yyyyyyyyo',
'.............yyyyyyyyo',
'.............oooooooo',
'..BBBBBBBBBBBBBBBBBBBB',
'66bbbbRRbbbbbbbbbbbbbB',
'66BBBBBBBBBBBBBBBBBBBB',
'.6'];

// ฉาก 96x64 วาดด้วยโค้ด: ท้องฟ้าไล่สีแบบดิทเทอร์ + ตัวละครมีเส้นขอบ
const AW=96,AH=64;
function artKit(x){const R=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};return kit(R,(a,b,c)=>R(a,b,1,1,c))}
// ชุดเครื่องมือวาดบน R/P ใดๆ (ฉาก หรือภาพระยะใกล้ในเกม)
function kit(R,P){
 const spr=(X,Y,rows,flip,ol,pal=EP)=>{const w=Math.max(...rows.map(r=>r.length)),h=rows.length,f=(i,j)=>j>=0&&j<h&&i>=0&&i<w&&!!pal[rows[j][i]],xx=i=>X+(flip?w-1-i:i);
  if(ol)for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++)if(!f(i,j)&&(f(i-1,j)||f(i+1,j)||f(i,j-1)||f(i,j+1)))P(xx(i),Y+j,ol);
  rows.forEach((row,j)=>{for(let i=0;i<row.length;i++){const c=pal[row[i]];if(c)P(xx(i),Y+j,c)}})};
 // แถบสีไล่ระดับ: stops=[[y,สี],...] รอยต่อแต่ละแถบเป็นตารางหมากรุก 2 แถว
 const bands=(stops,x0=0,w=AW)=>{for(let i=0;i<stops.length;i++){const [y,c]=stops[i],y2=i+1<stops.length?stops[i+1][0]:AH;R(x0,y,w,y2-y,c);if(i>0){const pc=stops[i-1][1];for(let xx=x0;xx<x0+w;xx++){if(xx%2===0)P(xx,y,pc);if(xx%4===1)P(xx,y+1,pc)}}}};
 const dots=(n,seed,x0,y0,w,h,c)=>{let s=seed;for(let i=0;i<n;i++){s=(s*9301+49297)%233280;const a=x0+Math.floor(s/233280*w);s=(s*9301+49297)%233280;P(a,y0+Math.floor(s/233280*h),c)}};
 return {R,P,spr,bands,dots}}
// กล่องปฐมพยาบาล 9x7
const BOTTLE=['.66.','.66.','cccc','c66c','cbbc','cbbc','cccc'];
const KIT=['..00000..','.0R666R0.','000000000','0rrr6rrr0','0rr666rr0','0RRR6RRR0','000000000'];
// ฝน: เม็ดฝนเป็นเส้นเอียงลงซ้าย (ลมพัดจากขวา) ตกตามแนวเอียงเดียวกัน · n เม็ด ยาว len ตกเร็ว v พิกเซลต่อเฟรม ถึงแค่ y1
const hash=(a,b)=>(Math.imul(a+1,2654435761)^Math.imul(b+7,2246822519))>>>0;
function rain(P,t,n,len,v,c,seed,y1){const span=y1+len;for(let i=0;i<n;i++){const h=hash(i,seed),x0=h%AW,y=(((h>>>8)%span)+t*v)%span-len;for(let k=0;k<len;k++){const yy=y+k;if(yy>=0&&yy<y1)P(((x0-(yy>>1))%AW+AW)%AW,yy,c)}}}
// วงน้ำกระเพื่อม 3 เฟรม: จุด → ขีด → วงแตกออก แล้วย้ายไปจุดใหม่
function ripples(R,P,t,n,x0,y0,w,h,c,seed){for(let j=0;j<n;j++){const ph=(t+j)%3,g=hash(((t+j)/3|0)*31+j,seed),a=x0+g%w,y=y0+(g>>>9)%h;if(ph===0)P(a,y,c);else if(ph===1)R(a-1,y,3,1,c);else{P(a-2,y,c);P(a+2,y,c)}}}
// น้ำกระเซ็นบนพื้น 2 เฟรม: จุด → หยดเด้งออกสองข้าง
function splashes(P,t,n,x0,w,y,c,seed){for(let j=0;j<n;j++){const ph=(t+j)%2,a=x0+hash(((t+j)/2|0)*17+j,seed)%w;if(ph===0)P(a,y,c);else{P(a-1,y-1,c);P(a+1,y-1,c);P(a-2,y,c);P(a+2,y,c)}}}
const ART_SCENES={
flood(x,t){const {R,P,spr,bands,dots}=artKit(x);
 // ท้องฟ้าพายุ: มืดด้านบน สว่างขึ้นที่ขอบฟ้า + เมฆฝนก้อนใหญ่ (ขอบบนสว่าง ท้องเมฆมืด) ลอยช้าๆ
 bands([[0,'#262b44'],[8,'#3a4466'],[17,'#5a6988'],[25,'#8b9bb4']]);
 const puff=(cx,cy,r,c)=>{for(let dy=-r;dy<=r;dy++){const w=Math.floor(Math.sqrt(r*r-dy*dy+r*.8));R(cx-w,cy+dy,2*w+1,1,c)}};
 const CLOUD=[[-8,3,4],[-2,0,6],[6,1,5],[12,4,3]],dx=t>>3;
 [[6,3],[38,1],[70,4]].forEach(([x0,y0])=>[0,-AW-24].forEach(o=>{const cx=(x0+dx)%(AW+24)+o;
  CLOUD.forEach(([a,b,r])=>puff(cx+a,y0+b-1,r,'#5a6988'));CLOUD.forEach(([a,b,r])=>puff(cx+a,y0+b+1,r,'#262b44'));CLOUD.forEach(([a,b,r])=>puff(cx+a,y0+b,r,'#3a4466'))}));
 // บ้านจมน้ำไกลๆ
 [[4,22,14],[60,20,16],[80,24,12]].forEach(([a,b,w])=>{R(a,b+5,w,8,'#c0cbdc');R(a+w-2,b+5,2,8,'#8b9bb4');R(a+2,b+7,3,3,'#3a4466');for(let i=0;i<=w/2+1;i++)R(a-1+i,b+5-i*0.6|0,w+2-2*i,1,i%2?'#be4a2f':'#a22633')});
 // เสาไฟ + สายไฟ (ไฟฟ้ารั่วในน้ำ)
 R(44,12,2,22,'#733e39');R(41,13,8,1,'#3e2731');R(42,12,1,1,'#3e2731');R(47,12,1,1,'#3e2731');
 for(let i=0;i<44;i++)P(i,14+Math.round(Math.sin(i/14)*2),'#262b44');for(let i=46;i<96;i++)P(i,14+Math.round(Math.sin((i-46)/16)*2),'#262b44');
 if((t>>2)%2){P(46,15,'#fee761');P(47,16,'#feae34');P(48,15,'#fee761');P(46,17,'#ffffff')}
 // น้ำท่วม
 R(0,30,96,20,'#0099db');R(0,38,96,12,'#124e89');bands([[30,'#0099db'],[40,'#1a6fb0'],[45,'#124e89']],0,96);R(0,30,96,1,'#2ce8f5');
 for(let r=0;r<4;r++){const y=33+r*4;for(let a=((r*7+t)%12)-12;a<96;a+=12){R(a,y,5,1,'#2ce8f5');R(a+5,y+1,3,1,'#ffffff')}}
 // เรือกู้ภัย
 const bx=70;R(bx,34,18,3,'#f77622');R(bx+1,37,16,1,'#be4a2f');R(bx+2,33,14,1,'#feae34');R(bx+5,28,2,5,'#ffffff');R(bx+4,27,4,2,'#e43b44');R(bx+10,29,3,4,'#262b44');R(bx+10,28,3,1,'#e8b796');
 // ฝนชั้นไกล (สั้น จาง) + วงน้ำกระเพื่อมบนผิวน้ำ
 rain(P,t,70,3,5,'rgba(192,203,220,.7)',11,46);ripples(R,P,t,9,0,31,96,15,'rgba(255,255,255,.65)',5);
 // คันดิน + กระสอบทราย
 R(0,48,96,16,'#733e39');R(0,48,96,2,'#3e8948');R(0,47,96,1,'#63c74d');dots(40,7,0,51,96,13,'#b86f50');dots(25,3,0,52,96,12,'#3e2731');
 for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){const a=2+j*8+i*4,b=42-i*5;R(a,b,8,5,'#ead4aa');R(a,b+4,8,1,'#c28569');R(a,b,1,5,'#c28569');P(a+4,b+2,'#c28569')}
 spr(18,42,KIT);
 // พยาบาลคุกเข่าอยู่หลังผู้ป่วย แล้ววาดแขนทับหน้าอกอีกรอบ
 spr(30,27,NURSE_C,0,'#181425');
 spr(32,42,PAT_LIE,1,'#181425');
 spr(30,39,NURSE_C.slice(12,18).map(r=>' '.repeat(12)+r.slice(12)),0,'#181425');
 // เงา
 R(30,49,34,1,'#3e2731');
 // ฝนชั้นใกล้ (ยาว ชัด ตกเร็ว) ทับทั้งฉาก + น้ำกระเซ็นบนคันดิน
 rain(P,t,26,6,9,'rgba(255,255,255,.8)',3,AH);splashes(P,t,6,0,96,47,'rgba(255,255,255,.7)',9)},
earthquake(x,t){const {R,P,spr,bands,dots}=artKit(x);
 bands([[0,'#b86f50'],[10,'#d77643'],[22,'#e4a672'],[34,'#ead4aa']]);
 dots(40,11,0,0,96,40,'#ead4aa');
 // ตึกไกล
 [[0,14,16,'#8b9bb4'],[18,20,12,'#5a6988'],[70,10,14,'#8b9bb4'],[86,18,10,'#5a6988']].forEach(([a,b,w,c])=>{R(a,b,w,48-b,c);R(a,b,1,48-b,'#c0cbdc');for(let yy=b+3;yy<44;yy+=5)for(let xx=a+2;xx<a+w-2;xx+=4)R(xx,yy,2,2,'#3a4466')});
 // ตึกพังเอียง
 for(let i=0;i<20;i++)R(34+i,18+(i>>1),1,30-(i>>1),i<2?'#c0cbdc':'#8b9bb4');for(let i=0;i<4;i++)R(37+i*4,24+i*2,2,2,'#3a4466');
 R(52,26,10,22,'#5a6988');R(52,26,10,1,'#c0cbdc');[[55,30],[55,36]].forEach(([a,b])=>R(a,b,2,2,'#262b44'));
 for(let i=0;i<6;i++)P(56+i,22+i,'#3a4466');P(58,20,'#3a4466');P(60,21,'#3a4466');
 // ซากปูน
 R(0,46,96,18,'#5a6988');R(0,46,96,1,'#8b9bb4');dots(60,5,0,48,96,16,'#3a4466');dots(30,9,0,48,96,16,'#8b9bb4');
 [[60,38,14,9],[72,42,12,6],[4,40,12,7]].forEach(([a,b,w,h])=>{R(a,b,w,h,'#8b9bb4');R(a,b,w,1,'#c0cbdc');R(a,b+h-1,w,1,'#3a4466');R(a+w-1,b,1,h,'#5a6988')});
 R(64,36,1,3,'#733e39');R(67,35,1,4,'#733e39');
 spr(6,42,KIT);
 spr(30,31,PAT_SIT,0,'#181425');
 spr(20,27,NURSE_C,0,'#181425');
 R(20,49,34,1,'#262b44')},
wildfire(x,t){const {R,P,spr,bands,dots}=artKit(x);
 bands([[0,'#3e2731'],[8,'#733e39'],[18,'#be4a2f'],[28,'#f77622'],[36,'#feae34']]);
 // ควัน
 [[10,6,22],[44,3,26],[74,8,20]].forEach(([a,b,w])=>{R(a,b,w,5,'#3a4466');R(a+3,b-2,w-8,3,'#3a4466');R(a+2,b+1,w-6,2,'#5a6988')});
 // ภูเขา+ต้นไม้ไหม้
 for(let i=0;i<96;i++){const h=32+Math.round(Math.sin(i/9)*3+Math.sin(i/4)*1);R(i,h,1,48-h,'#193c3e')}
 const tree=(a,g)=>{R(a+2,g-4,2,4,'#3e2731');R(a,g-8,6,4,'#265c42');R(a+1,g-11,4,3,'#265c42');R(a+2,g-13,2,2,'#193c3e')};
 [3,14,80,90].forEach(a=>tree(a,46));
 const fl=(a,g,h,ph)=>{const k=((t>>1)+ph)%2;R(a,g-h+3,6,h-3,'#e43b44');R(a+1+k,g-h,4,4,'#e43b44');R(a+1,g-h+4,4,h-4,'#f77622');R(a+2,g-h+6,2,h-6,'#fee761');P(a+2+k,g-h+3,'#feae34')};
 [[0,46,12,0],[20,44,9,1],[66,46,13,1],[84,46,10,0],[56,40,8,0]].forEach(([a,g,h,p])=>fl(a,g,h,p));
 dots(24,t,0,10,96,34,'#fee761');dots(12,t+5,0,10,96,34,'#feae34');
 // พื้นไหม้
 R(0,46,96,18,'#3e2731');R(0,46,96,1,'#733e39');dots(40,4,0,48,96,16,'#262b44');dots(14,8,0,48,96,16,'#be4a2f');
 spr(6,42,KIT);
 spr(26,31,PAT_SIT.map((r,i)=>i==15?r.replace('RR','bb'):i==10?r.replace('ss','rS'):r),0,'#181425');
 spr(16,27,NURSE_K,0,'#181425');
 spr(29,31,BOTTLE,0,'#181425');
 // ขวดน้ำราดแขน
 [[34,31],[35,32],[36,33],[36,34],[37,35],[37,36],[37,37],[37,38],[37,39]].forEach(([a,b],i)=>P(a,b,(i+(t>>1))%3?'#2ce8f5':'#ffffff'));R(36,40,3,1,'#2ce8f5')
 R(16,49,34,1,'#181425')}};

/* ---------- ภาพระยะใกล้ในเกม 96x64 (เคสไฟดูด + AED ของเรื่องพี่ต้น) ----------
 * ตำแหน่งทุกอย่าง = ภาพเดิม 48x32 คูณ 2 จุดวางของ (zones) จึงยังตรงกับตาราง 48x32 เดิม
 * s={t,vit,done,placed,pressing,fx} เหมือน CU เดิม */
const OK='#181425',ZP='#fee761',ZW='#ffffff',TL='#2fb5a3',TD='#1d7f78',TU='#8ee6d4';
const faceV=v=>v>=70?'#e8b796':v>=40?'#d8c2ad':'#c6bcb3',faceS=v=>v>=70?'#c28569':v>=40?'#b59f8b':'#a2988f',lipV=v=>v<40?'#7d5e8c':'#b5434c';
// กล่องมีขอบมืด
const ob=(R,x,y,w,h,c)=>{R(x,y,w,h,OK);R(x+1,y+1,w-2,h-2,c)};
// ประกายไฟฟ้า 2 ท่าสลับกัน
const zap=(P,x,y,f)=>{P(x,y,ZW);if(f%2){P(x-1,y,ZP);P(x+1,y,ZP);P(x,y-1,ZP);P(x,y+1,ZP);P(x+2,y-2,ZP);P(x-2,y+2,ZP)}else{P(x-1,y-1,ZP);P(x+1,y+1,ZP);P(x+1,y-1,ZP);P(x-1,y+1,ZP);P(x+2,y,ZP);P(x-2,y,ZP)}};
function seg(P,x0,y0,x1,y1,c){const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;const pts=[];
 for(let i=0;i<400;i++){pts.push([x0,y0]);if(c)P(x0,y0,c);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}return pts}
// มือผู้ช่วย (ผู้เล่น) ชี้ขึ้น แขนเสื้อเขียวทีลยาวลงถึงขอบล่าง
const HANDU=['..s.s.s...','.sSsSsSs..','.sSsSsSs..','.ssssssss.','ssssssssS.','sSsssssS..','.sssssssS.','.SsssssSS.','..SSSSSS..'];
function hand(R,P,K,x,y){R(x,y+8,10,64-y-8,OK);R(x+1,y+9,8,64-y-9,TL);R(x+1,y+9,8,1,TU);R(x+7,y+10,2,64-y-10,TD);K.spr(x,y,HANDU,0,OK)}
const PHONE=['11111111','1bbbbbb1','1b6bbcb1','1bbbbbb1','1bggggb1','1bbbbbb1','1bbbbbb1','11111111','11155111','11111111'];
function phoneH(R,P,K,x,y,t){K.spr(x,y,PHONE,0,OK);if((t>>2)%2){P(x+10,y,ZW);P(x+11,y+1,ZW);P(x+12,y+2,ZW);P(x+11,y+3,ZW);P(x+10,y+4,ZW);P(x+13,y-1,TU);P(x+14,y+2,TU);P(x+13,y+5,TU)}}
// ผู้ป่วยนอนหงายมองจากด้านข้าง ศีรษะทางซ้าย หน้าหันขึ้น (63x13) · s/S/L เปลี่ยนตามสัญญาณชีพ
const LIE=[".........s.....................................................","...mNss.sss.........YYYYYY.....................................",".mmmNss0ssssL.....YYyyyyyyYYY..............................22..",".mmmNsssssssss...YyyyyyyyyyyyYYYYYYYYYY...................2112.","mmmmmNsssssssss.YyyyyyyyyyyyyyyyyyyyyyyY1444..............1115.","mmmmmNsSSssssss.yooooooyyyyyyyyyyyyyssyy133344444.........1115.","mmmmmmsSnssssSSsyooooosssssssssssssssssy13333333344444444.1115.","mmmmmmmSSsssSSssyooooosssssssssssssssssy13333333333333333s1115.","mmmmmmmmmSSSSsssyoooooSSSSSSSSSSSSSssssy13333333333333333s1115.","mmmmmmmmmmmmSSSSoyyyyyyyyyyyyyyyyyySSSSy13333333333333333s1115.",".mmmmmmmmmm.....ooyyyyyyyyyyyyyyyyyyyyyy13333333333333333s1115.","..mmmmmmmm.......ooooooooooooooooooooooo12222222222222222S1115.","....mmmmm.........oooooooooooooooooooooo12222222222222222S1115."];
// ผู้ช่วย (ผู้เล่น) คุกเข่าข้างเดียว วาดหันขวา ใช้แบบกลับด้านให้หันหาผู้ป่วย · HPHONE = ถือโทรศัพท์แนบหู
const HKNEE=["....mmmmmm....","..mmmmmmmmmm..",".mmmmmmmmmmmm.",".mmNmmmmmmmmm.",".mNNmmsmmsmsss",".mNmmssssssss.",".mmmmss0sss0s.",".mmmSsspssssp.","..mmSssssLsS..","...m.SSSSSS...","......tTt.....","....uttttttt..","...utttttttttT","...uttttttttTT","...utttkttttTT","...uttttkKttTT","....tttttkkTT.","....ttttttTkk.","....TTTTTTTKk.","...333333333333","..2333333333333","..222222223333","..22......333.","..22......233.","1122......233.","111.......2222","..........11111"];
const HPHONE=["....mmmmmm....","..mmmmmmmmmm..",".mmmmmmmmmmmm.",".mmNmmmmmmmmm.",".mN11msmmsmsss",".mN1cssssssss.",".mm1css0sss0s.",".mm11sspssssp.","..mkkssssLsS..","...kkSSSSSS...","...kk.tTt.....","...kktttttt...","...kkttttttT..","...uttttttTTT.","...uttttttTTT.","...uttttttTTT.","....tttttttT..","....tttttttT..","....TTTTTTTT..","...333333333333","..2333333333333","..222222223333","..22......333.","..22......233.","1122......233.","111.......2222","..........11111"];
// ยายนอนหงาย: ผมหงอก เสื้อม่วง ผ้าถุง น่องเปลือย (89x13) ใช้ในเคสงูกัด
const LIE2=[".........s","...mNss.sss",".mmmNss0ssssL.....VVVVVVV",".mmmNsssssssss...VvvvvvvvVVVVVVVVVVVV................................................ss","mmmmmNsssssssss.VVVVVVVvvvvvvvvvvvvvvVnnnnnn........N...............................sss","mmmmmNsSSssssss.vvvvvvvvvvvvvvvvvvvvvvnDnnnDnnnnnnnnN...............................ssss","mmmmmmsSnssssSSsvvvvvvssssssssssssssssDnnnDnnnDnnnDnNsssssssss......................ssss","mmmmmmmSSsssSSssvvvvvvssssssssssssssssnnnDnnnDnnnDnnNsssssssssssssssssssssssssssssssssss","mmmmmmmmmSSSSsssvvvvvvSSSSSSSSSSSSSsssnnDnnnDnnnDnnnNsssssssssssssssssssssssssssssssssss","mmmmmmmmmmmmSSSSvvvvvvvvvvvvvvvvvvvSSSnDnnnDnnnDnnnDNsssssssssssssssssssssssssssssssssss",".mmmmmmmmmm.....vvvvvvvvvvvvvvvvvvvvvvDnnnDnnnDnnnDnNsssssssssssssssssssssssssssssssssss","..mmmmmmmm.......vvvvvvvvvvvvvvvvvvvvvNNNNNNNNNNNNNNNSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS","....mmmmm.........vvvvvvvvvvvvvvvvvvvvNNNNNNNNNNNNNNNSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS"];
// สีมือผู้ช่วย k/K: มือเปล่า / สวมถุงมือ
const HP=Object.assign({},EP,{k:'#e8b796',K:'#c28569'}),HPG=Object.assign({},EP,{k:'#0099db',K:'#124e89'});
const skinP=(v,o)=>Object.assign({},EP,o,{s:faceV(v),S:faceS(v),L:lipV(v)});
// ทับสีน้ำลงบนส่วนของสไปรต์ตั้งแต่แถว from ลงไป (รวมเส้นขอบ) ให้ดูจมน้ำ
function sink(P,X,Y,rows,from,c){const w=Math.max(...rows.map(r=>r.length)),h=rows.length,f=(i,j)=>j>=0&&j<h&&i>=0&&i<rows[j].length&&rows[j][i]!=='.';
 for(let j=from;j<=h;j++)for(let i=-1;i<=w;i++)if(f(i,j)||f(i-1,j)||f(i+1,j)||f(i,j-1))P(X+i,Y+j,c)}
// รูปทรงจากช่วงแถว spans=[[y,x0,x1],...] (x1 รวม): ขอบมืดรอบรูป แล้วเติมสี + เงาขอบซ้ายขวา 2 พิกเซล
function shape(R,spans,base,shade){spans.forEach(([y,a,b])=>R(a-1,y-1,b-a+3,3,OK));spans.forEach(([y,a,b])=>{R(a,y,b-a+1,1,base);if(shade){R(a,y,2,1,shade);R(b-1,y,2,1,shade)}})}
// แขนหนามีขอบ จากไหล่ (x0,y0) ถึงมือ (x1,y1)
function limb(P,x0,y0,x1,y1,c,hi){for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)+Math.abs(dy)<=3)seg(P,x0+dx,y0+dy,x1+dx,y1+dy,OK);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)seg(P,x0+dx,y0+dy,x1+dx,y1+dy,c);if(hi)seg(P,x0-1,y0-1,x1-1,y1-1,hi)}
// เศษปูนปักแผล + สีผ้าห่ม
const SHARD=['..5..','..45.','.454.','.4443','34443','34443','3444.','.333.'];
const BLANK={Y:'#0099db',y:'#124e89',o:'#0d3b6b','4':'#0099db','3':'#124e89','2':'#0d3b6b','1':'#124e89','5':'#124e89',s:'#124e89',S:'#0d3b6b'};
const CU_HD={
// เลือดออก (แผ่นดินไหว): ซากอาคาร ลุงสมชายนอนหงาย เศษปูนปักต้นขา · ผู้ช่วยคุกเข่าด้านหน้า มือผู้ช่วย = จุดใส่ถุงมือ
bleed(R,P,s){const K=kit(R,P),t=s.t,has=k=>s.done.includes(k),fx=s.fx,v=s.vit,
 gl=has('gloves'),stop=has('gauze'),gz=stop||s.placed,cov=has('blanket'),fl=(t>>1)%2,inh=v>=40&&(t>>3)%2;
 // ผนังคอนกรีตร้าว แผ่นพื้นหักเอียง เหล็กเส้นโผล่
 R(0,0,96,30,'#8b9bb4');R(0,0,96,3,'#5a6988');[[6,6,14,8],[30,10,10,6],[74,4,12,9]].forEach(([x,y,w,h])=>R(x,y,w,h,'#7f8ea8'));
 let cx=30;for(let y=3;y<24;y++){if(y%3===0)cx+=(y*7)%3-1;P(cx,y,'#5a6988');if(y===9){P(cx+1,y+1,'#5a6988');P(cx+2,y+2,'#5a6988')}if(y===15){P(cx-1,y+1,'#5a6988');P(cx-2,y+2,'#5a6988')}}
 for(let i=0;i<34;i++)R(62+i,2+(i>>1),1,8,i<2?'#c0cbdc':'#a7b3c8');for(let i=0;i<34;i++)P(62+i,10+(i>>1),'#5a6988');
 [[66,3],[72,6],[80,10]].forEach(([x,y])=>{R(x,y-4,1,4,'#be4a2f');P(x+1,y-5,'#be4a2f')});
 // พื้นปูนมีเศษซาก + ฝุ่นลอย
 R(0,30,96,34,'#7d8597');R(0,30,96,1,'#5a6988');K.dots(50,5,0,32,96,32,'#6b7385');K.dots(30,9,0,32,96,32,'#929bad');
 [[2,46,10,6],[80,50,12,7],[70,40,8,5],[60,56,9,6]].forEach(([x,y,w,h])=>{ob(R,x,y,w,h,'#a7b3c8');R(x+1,y+1,w-2,1,'#c0cbdc');R(x+1,y+h-2,w-2,1,'#8b9bb4')});
 for(let i=0;i<8;i++){const x=(i*29+t)%96,y=(i*13+(t>>1))%28+2;P(x,y,'#d9dfe8')}
 // ลุงสมชายนอนหงาย (ผมหงอก เสื้อเขียว กางเกงกากี) อกขยับตามการหายใจ
 const PX=11,PY=29;K.spr(PX,PY,LIE,0,OK,skinP(v,{m:'#5a6988',N:'#8b9bb4',Y:'#63c74d',y:'#3e8948',o:'#265c42','4':'#e4a672','3':'#b86f50','2':'#733e39'}));
 if(inh&&!cov){R(PX+20,PY-1,8,1,OK);R(PX+20,PY,8,1,'#63c74d')}
 // แผลที่ต้นขา + เศษปูนปัก (ใช้คีม = ดึงขึ้น เลือดทะลัก)
 const sy=fx==='pliers'?-8:0,bleeding=!stop;
 if(bleeding){R(52,34,7,2,'#a22633');P(53,34,'#e43b44');P(57,35,'#e43b44');R(59,36,1,5,'#a22633');const n=gz?1:3+(fx==='pliers'?3:0);R(55-n,43,8+2*n,2,'#a22633');R(56-n,43,6+2*n,1,'#e43b44');if(!gz)P(59,37+((t>>1)%6),'#e43b44')}
 if(fx==='pliers'){[[54,30],[58,28],[52,27],[60,32]].forEach(([x,y],i)=>{if((i+t)%2)R(x,y-((t>>1)%3),2,2,'#e43b44')});seg(P,52,10,55,22+sy+8,OK);seg(P,60,10,57,22+sy+8,OK);R(51,6,3,5,'#3a4466');R(59,6,3,5,'#3a4466')}
 K.spr(53,25+sy,SHARD,0,OK);
 if(fx==='alcohol')[[51,31],[60,32],[53,29],[58,30]].forEach(([x,y],i)=>P(x,y-((t+i)%3),(i+t)%2?'#fee761':'#feae34'));
 if(fx==='water'){ob(R,14,14,5,10,'#2ce8f5');R(15,16,3,6,'#0099db');R(15,13,3,2,'#124e89');P(16,24+(t%3),'#2ce8f5');P(17,27,'#2ce8f5')}
 // ผ้าก๊อซกดรอบเศษปูน (ไม่ดึงออก)
 if(gz){ob(R,49,31,6,5,'#ffffff');ob(R,58,31,6,5,'#ffffff');R(50,34,4,1,'#d6dbe4');R(59,34,4,1,'#d6dbe4');if(!stop&&fl)P(53,33,'#e43b44')}
 // ผ้าห่มกันช็อก (ศีรษะโผล่)
 if(cov){K.spr(PX,PY-1,LIE.map(r=>' '.repeat(16)+r.slice(16,58)),0,OK,BLANK);for(let x=PX+22;x<PX+56;x+=7){R(x,PY+2,1,9,'#0d3b6b');P(x+1,PY+3,'#0099db')}R(PX+16,PY+11,42,1,'#0d3b6b')}
 // ผู้ช่วย: คุกเข่าด้านหน้า (ซ้ายล่าง) · กดแผล = ขยับไปข้างแผล เหยียดแขนกดลงบนผ้าก๊อซ
 const hp=gl?HPG:HP;
 if(s.pressing){K.spr(34,44,HKNEE.map((r,j)=>j>=14&&j<=18?r.replace(/[kK]/g,'t'):r),0,OK,hp);const o=(t>>1)%2;limb(P,43,55,54,36+o,TL,TU);R(51,33+o,8,5,OK);R(52,34+o,6,3,hp.k);R(52,36+o,6,1,hp.K)}
 else K.spr(14,44,HKNEE,0,OK,hp)},
// งูกัด (น้ำท่วม): ชานบ้านไม้ริมน้ำ งูว่ายหนีไป ยายบัวคำนอนหงาย รอยเขี้ยวที่น่อง กำไลที่ข้อเท้า · ผู้ช่วยคุกเข่าด้านหน้า
snake(R,P,s){const K=kit(R,P),t=s.t,has=k=>s.done.includes(k),fx=s.fx,v=s.vit,
 called=has('fl_phone'),ank=has('fl_anklet'),spl=has('fl_splint'),fl=(t>>1)%2,early=fx==='fl_anklet'||fx==='fl_splint',swell=v<70||(early&&!ank);
 // น้ำท่วม + ระลอก + งูว่ายหนีไปทางขวา
 R(0,0,96,22,'#3f6b73');R(0,0,96,6,'#365f67');for(let y=4;y<22;y+=5)for(let x=((t>>1)*2+y*5)%16-16;x<96;x+=16){R(x,y,6,1,'#5b8f94');R(x+6,y+1,3,1,'#4a7c82')}
 const sx=(18+t*2)%130-10;for(let i=0;i<14;i++){const x=sx-i,y=10+Math.round(Math.sin((i+t)/2)*1.5);P(x,y,OK);P(x,y+1,i?(i%3?'#3e8948':'#63c74d'):'#265c42');P(x,y+2,OK)}P(sx+1,10,OK);P(sx+1,11,'#265c42');P(sx+1,12,OK);
 // ชานบ้านไม้ (กระดานแนวนอน)
 R(0,22,96,42,'#b86f50');R(0,22,96,2,'#d77643');R(0,24,96,1,'#733e39');for(let y=30;y<64;y+=7){R(0,y,96,1,'#733e39');R(0,y+1,96,1,'#c98563')}
 [[20,26],[52,33],[76,40],[34,47],[88,54],[10,58]].forEach(([x,y])=>{R(x,y,1,5,'#733e39');P(x+3,y+2,'#8a4b2a')});
 // ยายนอนหงาย ขารับพิษ (ขันชะเนาะ = ขาซีดเขียว)
 const PX=4,PY=30,leg=fx==='fl_tq'?{s:'#c6bcb3',S:'#a2988f'}:{};
 K.spr(PX,PY,LIE2,0,OK,Object.assign(skinP(v,{m:'#c0cbdc',N:'#8b9bb4'})));
 if(fx==='fl_tq'){for(let x=PX+56;x<PX+84;x++)R(x,PY+8,1,4,'#b5a9a6');R(PX+56,PY+7,28,1,'#c6bcb3')}
 // น่องบวม
 if(swell){R(PX+57,PY+5,14,1,OK);R(PX+58,PY+6,12,1,faceV(v));R(PX+71,PY+6,1,1,OK)}
 // รอยเขี้ยว 2 จุด + รอยช้ำ
 R(PX+60,PY+7,7,2,'#d99a8a');P(PX+61,PY+7,'#a22633');P(PX+65,PY+7,'#a22633');if(swell)R(PX+60,PY+9,7,1,'#b55088');
 // กำไลข้อเท้า (ถอดแล้ว = วางบนพื้น)
 const AX=PX+79;if(!ank){R(AX,PY+6,3,7,OK);R(AX,PY+7,2,5,'#feae34');P(AX,PY+8,'#fee761');P(AX+1,PY+10,'#fee761');if(swell&&fl){P(AX-1,PY+6,'#e43b44');P(AX+3,PY+6,'#e43b44')}}
 else{ob(R,74,50,8,4,'#feae34');R(76,51,4,2,'#b86f50');P(75,51,'#fee761')}
 // ไม้ดาม + ผ้าผูกหลวม 2 จุด ไม่ทับรอยกัด
 if(spl){ob(R,PX+54,PY+13,34,3,'#d77643');R(PX+55,PY+14,32,1,'#e4a672');[PX+57,PX+74].forEach(x=>{R(x,PY+5,3,11,OK);R(x+1,PY+6,1,9,'#ffffff')})}
 // ของหลอก
 if(fx==='fl_tq'){R(PX+54,PY+3,4,11,OK);R(PX+55,PY+4,2,9,'#ffffff');seg(P,PX+56,PY+2,PX+60,PY-4,'#733e39');P(PX+56,PY+1,OK)}
 if(fx==='fl_knife'){seg(P,PX+70,PY-2,PX+64,PY+6,OK);seg(P,PX+69,PY-2,PX+63,PY+6,'#e4ecf5');ob(R,PX+69,PY-6,4,5,'#733e39');R(PX+62,PY+7,4,2,'#e43b44')}
 if(fx==='fl_herb'){ob(R,PX+59,PY+5,9,4,'#3e8948');R(PX+60,PY+6,7,1,'#63c74d');P(PX+62,PY+7,'#265c42')}
 // ผู้ช่วยด้านหน้า: โทรแล้วถือโทรศัพท์แนบหู
 K.spr(12,44,called?HPHONE:HKNEE,0,OK,HP);if(called&&(t>>2)%2){P(14,47,ZW);P(13,48,ZW);P(13,49,ZW);P(14,50,ZW);P(11,46,TU);P(10,48,TU);P(10,49,TU);P(11,51,TU)}},
// ไฟดูดในน้ำท่วม: ห้องที่น้ำท่วม ตู้เบรกเกอร์เหนือบันไดไม้ที่แห้ง ผู้ป่วยนอนหงายในน้ำตื้นข้างปลั๊กพ่วงที่จมน้ำ
// ผู้ช่วย (ผู้เล่น) คุกเข่าบนบันไดที่แห้ง · ตัดไฟและโทรแล้วจึงลงไปคุกเข่าข้างผู้ป่วยเพื่อดูการหายใจ
elec(R,P,s){const K=kit(R,P),t=s.t,has=k=>s.done.includes(k),fx=s.fx,v=s.vit,
 off=has('fl_breaker'),called=has('fl_phone'),checked=has('fl_eye'),live=!off,fl=(t>>1)%2,other=fx&&!['fl_hand','fl_pole','fl_wade'].includes(fx),
 shock=live&&(fx==='fl_hand'||fx==='fl_pole'||fx==='fl_wade');
 // ผนัง + รอยต่อแผ่นผนัง + คราบระดับน้ำเก่า (ใต้คราบผนังเปียกสีเข้ม)
 R(0,0,96,64,'#8b9bb4');R(0,0,96,2,'#5a6988');for(let x=11;x<96;x+=16)R(x,2,1,62,'#7c8aa4');
 R(0,21,96,9,'#76839c');for(let x=0;x<96;x++){const y=19-((x*7>>3)%3===0?1:0)-(Math.sin(x/5)>.6?1:0);R(x,y,1,21-y,'#7f7a78');if(x%2)P(x,y,'#8f8580');if(x%3===0)P(x,y+3+(x%2),'#6c7891')}
 // กรอบรูปครอบครัว
 ob(R,4,4,16,12,'#b86f50');R(6,6,12,8,'#c0cbdc');R(6,11,12,3,'#3e8948');R(8,8,3,4,'#733e39');R(13,9,3,3,'#e43b44');P(9,7,'#e8b796');P(14,8,'#e8b796');
 // เต้ารับบนผนัง + สายไฟห้อยลงน้ำ
 ob(R,50,8,9,9,'#ead4aa');R(52,10,1,2,'#3a4466');R(55,10,1,2,'#3a4466');R(52,13,1,2,'#3a4466');R(55,13,1,2,'#3a4466');R(54,17,1,13,'#262b44');P(55,17,'#262b44');
 // ตู้เบรกเกอร์: คันโยกบน = ไฟยังมา (แดง) ล่าง = ปิดแล้ว (เขียว)
 ob(R,78,2,14,17,'#c0cbdc');R(79,3,12,1,'#ffffff');R(90,3,1,15,'#8b9bb4');ob(R,81,5,7,10,'#3a4466');R(84,6,1,8,OK);
 if(off){ob(R,82,10,5,4,'#63c74d');R(83,10,3,1,'#9be08a')}else{ob(R,82,6,5,4,'#e43b44');R(83,6,3,1,'#f6757a')}
 R(89,15,2,2,off?'#3a4466':(fl?ZP:'#f77622'));R(80,17,9,1,'#8b9bb4');
 if(other&&live&&fl){R(76,0,18,2,ZP);R(76,19,18,2,ZP);R(76,0,2,21,ZP);R(92,0,2,21,ZP)}
 // น้ำท่วมขุ่น + ระลอกคลื่นเลื่อน
 R(0,30,66,34,'#3f6b73');R(0,48,66,16,'#38636b');R(0,30,66,1,'#7fb3b0');
 for(let y=34;y<64;y+=5)for(let x=((t>>1)*2+y*3)%14-14;x<66;x+=14){R(x,y,5,1,'#5b8f94');R(x+5,y+1,3,1,'#4a7c82')}
 // บันไดไม้แห้งชิดผนัง (ขั้นบนอยู่ลึกเข้าไป วาดก่อน)
 const step=(x,y,w)=>{R(x,y,w,64-y,'#733e39');R(x,y,w,3,'#d77643');R(x,y,w,1,'#e4a672');R(x,y+3,w,1,'#3e2731');R(x,y,1,64-y,'#3e2731');for(let yy=y+7;yy<64;yy+=5)R(x+3+((yy*5)%7),yy,4,1,'#5e3330')};
 step(90,35,6);step(82,45,14);step(64,55,32);for(let y=56;y<64;y+=3)P(63,y+(t&1),'#7fb3b0');
 // สายไฟใต้น้ำ + ปลั๊กพ่วงจมน้ำ
 for(let y=31;y<47;y++)P(54+((y>>2)%2),y,'#24434a');
 ob(R,44,47,16,7,'#c0cbdc');R(45,48,14,1,'#ffffff');[47,51,55].forEach(x=>R(x,50,2,2,'#3a4466'));R(57,49,1,3,'#e43b44');R(44,51,16,3,'rgba(54,95,103,.55)');
 // ผู้ช่วย: ตำแหน่งตามสถานการณ์
 const pose=called?HPHONE:HKNEE,ol=shock&&fl?ZP:OK;
 if(checked)K.spr(24,11,HPHONE,1,OK,HP);
 // ผู้ป่วยนอนหงาย ครึ่งล่างจมน้ำ
 const PX=5,PY=30;K.spr(PX,PY,LIE,0,OK,skinP(v));sink(P,PX,PY,LIE,9,'rgba(54,95,103,.6)');
 for(let x=PX-1;x<PX+64;x++)if((x+(t>>1))%3)P(x,PY+9,'#7fb3b0');
 // ไฟฟ้ารั่วรอบปลั๊กพ่วง (วงกระเพื่อม + ประกายไฟ)
 if(live){[[44,46],[60,48],[48,56],[58,56],[52,45],[42,52]].forEach(([x,y],i)=>{if((i+(t>>1))%2)zap(P,x,y,t+i)});
  const r=2+((t>>1)%4)*2;P(43-r,50,ZP);P(60+r,50,ZP);P(52,56+r,ZP);P(42-r,49,'#fde68a');P(61+r,51,'#fde68a');
  if(other){zap(P,40,48,t);zap(P,62,46,t+1);zap(P,52,59,t);zap(P,36,44,fl);zap(P,64,42,fl+1)}}
 // ผู้ช่วยบนบันได / ลุยน้ำ (ของหลอก)
 if(fx==='fl_wade'){K.spr(52,24,HKNEE,1,ol,HP);sink(P,52,24,HKNEE,14,'rgba(54,95,103,.7)');for(let x=50;x<69;x++)if((x+(t>>1))%3)P(x,38,'#7fb3b0')}
 else if(!checked){K.spr(68,29,pose,1,ol,HP);
  if(called&&(t>>2)%2){P(81,33,ZW);P(82,34,ZW);P(82,35,ZW);P(81,36,ZW);P(84,32,TU);P(85,34,TU);P(85,35,TU);P(84,37,TU)}}
 // ของหลอก: ผลที่ตามมา
 if(fx==='fl_hand'){R(63,40,9,4,OK);R(64,41,4,2,'#e8b796');R(68,41,4,2,TL);P(64,42,'#c28569')}
 if(fx==='fl_pole'){for(let dy=-1;dy<=3;dy++)for(let dx=-1;dx<=1;dx++)seg(P,72+dx,43+dy,48+dx,52+dy,OK);const ln=seg(P,72,43,48,52,'#e4ecf5');seg(P,72,44,48,53,'#9aa8bd');seg(P,72,45,48,54,'#5a6988');R(70,42,4,4,'#e8b796');
  const k=ln.length-1-((t*2)%ln.length);zap(P,ln[k][0],ln[k][1],t)}
 if(shock)[[60,40],[74,34],[80,44],[70,52],[66,30],[56,30]].forEach(([x,y],i)=>{if((i+t)%2)zap(P,fx==='fl_wade'?x-14:x,y,t+i)});
 // ตรวจการหายใจ: ฟองคำพูดเส้นแบน = ไม่หายใจ
 if(checked){ob(R,4,18,14,9,'#ffffff');R(5,26,12,1,'#c0cbdc');R(6,22,3,1,'#e43b44');R(9,22,4,1,fl?'#e43b44':'#f6757a');R(13,22,3,1,'#e43b44');R(14,27,2,2,OK);P(14,27,'#ffffff');P(15,29,OK)}},
// ติดแผ่น AED: มองจากด้านบน ศีรษะอยู่บน ด้านขวาของผู้ป่วย = ด้านซ้ายของภาพ หน้าอกเปียกน้ำจนกว่าจะเช็ด
// ไม่มีมือลอย: กดปุ่มช็อก = มือจากขอบขวากดที่เครื่อง + เส้นประเหลือง "ห้ามแตะ" รอบตัว · แตะตัวตอนช็อก = แขนจากขอบซ้าย
aed(R,P,s){const K=kit(R,P),t=s.t,has=k=>s.done.includes(k),fx=s.fx,v=s.vit,face=faceV(v),fs=faceS(v),
 dry=has('fl_towel'),p1=has('fl_pad1'),p2=has('fl_pad2'),shock=has('fl_clear'),armed=s.placed&&!shock,fl=(t>>1)%2;
 // พื้นกระเบื้อง + แอ่งน้ำ
 R(0,0,96,64,'#7d8597');for(let x=0;x<96;x+=16){R(x,0,1,64,'#6b7385');R(x+1,0,1,64,'#929bad')}for(let y=14;y<64;y+=16){R(0,y,96,1,'#6b7385');R(0,y+1,96,1,'#929bad')}
 [[1,34,8,4],[88,46,7,4]].forEach(([x,y,w,h])=>{R(x+1,y,w-2,h,'#7fc8e8');R(x,y+1,w,h-2,'#7fc8e8');R(x+2,y+1,3,1,'#d6f1ff');P(x+w-3,y+h-2,'#5aa9cc')});
 const mir=sp=>sp.map(([y,a,b])=>[y,95-b,95-a]),rows=(y0,y1,a,b)=>{const o=[];for(let y=y0;y<=y1;y++)o.push([y,a,b]);return o};
 // เสื้อที่ตัดเปิดแล้ว (ผ้าส้มรองใต้ตัวทั้งสองข้าง)
 const flap=[...rows(21,63,19,30)];shape(R,flap,'#f77622');shape(R,mir(flap),'#f77622');
 for(let y=26;y<64;y+=7){R(20,y,6,1,'#d65a1a');R(70,y+3,6,1,'#d65a1a')}
 // แขนสองข้าง: ต้นแขนใส่แขนเสื้อ ปลายแขนเรียวลง
 const arm=[[21,14,20],[22,12,21],...rows(23,40,11,21),...rows(41,63,12,20)];
 [arm,mir(arm)].forEach((sp,i)=>{shape(R,sp,face,fs);const a=sp[2][1];R(a,22,11,9,'#feae34');R(a,22,11,1,'#fee761');R(a,30,11,1,'#d65a1a');R(i?a+8:a,23,2,7,'#f77622');R(i?a+1:a+7,23,1,7,'#fee761');R(a+1,58,9,1,fs)});
 // ลำตัว: ไหล่โค้ง เอวคอดเล็กน้อย เงาสองข้าง
 const torso=[[17,44,51],[18,43,52],[19,40,55],[20,34,61],[21,29,66],[22,26,69],...rows(23,43,24,71),...rows(44,63,25,70)];
 shape(R,torso,face,fs);torso.forEach(([y,a,b])=>{if(y>22){R(a+2,y,1,1,'#f2caa8');R(b-3,y,1,1,'#d9a07a')}});
 // กล้ามอก ไหปลาร้า กระดูกอก ซี่โครง สะดือ
 R(31,23,12,1,'#d9a07a');R(53,23,12,1,'#d9a07a');
 [[30,36,13],[53,36,13]].forEach(([x,y,w])=>{R(x+1,y,w-2,1,fs);P(x,y-1,fs);P(x+w-1,y-1,fs);R(x+2,y+1,w-4,1,'#d9a07a')});
 R(47,25,2,15,'#d9a07a');R(47,27,1,11,fs);[44,48,52].forEach((y,i)=>{R(30+i,y,7,1,'#d9a07a');R(59-i,y,7,1,'#d9a07a')});R(47,53,2,2,fs);
 R(25,58,46,6,'#3a4466');R(25,58,46,1,'#262b44');R(25,61,46,1,'#262b44');R(45,58,6,4,'#c0cbdc');R(46,59,4,2,'#8b9bb4');
 // ศีรษะ (หน้าหันขึ้นหากล้อง หลับตา ปากสีตามอาการ)
 const hw=[4,6,7,7,8,8,8,8,8,8,8,7,7,6,5,4,3],head=hw.map((w,y)=>[y,48-w,47+w]);
 shape(R,head,face,fs);R(39,7,1,4,fs);R(56,7,1,4,fs);P(39,8,'#d9a07a');P(56,8,'#d9a07a');
 head.slice(0,5).forEach(([y,a,b])=>R(a,y,b-a+1,1,'#3e2731'));R(40,5,3,4,'#3e2731');R(53,5,3,4,'#3e2731');R(44,1,5,1,'#733e39');R(42,2,2,1,'#733e39');R(43,5,4,1,'#3e2731');
 R(43,8,3,1,'#3e2731');R(50,8,3,1,'#3e2731');R(42,6,4,1,'#5d3a2e');R(50,6,4,1,'#5d3a2e');R(47,10,2,2,fs);R(46,13,4,1,lipV(v));R(43,15,10,1,fs);
 // หน้าอกเปียก (ก่อนเช็ด) / ผ้าขนหนูที่ใช้แล้ววางข้างตัว
 if(!dry)[[30,27],[38,32],[46,24],[54,29],[62,26],[34,40],[44,44],[58,42],[66,48],[50,36],[29,50],[40,52],[60,54],[52,48],[65,36]].forEach(([x,y],i)=>{const c=(i+(t>>1))%3;R(x,y,2,2,'#7fc8e8');P(x,y,c?'#d6f1ff':ZW);if(!c)P(x+1,y+2,'#7fc8e8')});
 else{ob(R,0,2,16,11,'#ffffff');R(1,5,14,2,TL);R(1,8,14,1,'#c0cbdc');R(1,10,14,1,TU);R(1,3,14,1,'#ffffff');for(let x=2;x<15;x+=3)P(x,12,'#c0cbdc')}
 // เครื่อง AED ข้างศีรษะ
 ob(R,76,0,20,18,'#feae34');R(77,1,18,1,'#fee761');R(92,1,3,16,'#d97706');ob(R,78,2,12,8,'#181425');
 if(armed){if(s.pressing){R(80,5,((t%4)+1)*2,2,ZW)}else if(fl)R(80,6,8,2,'#f77622')}
 else if(shock){R(81,6,2,1,'#63c74d');R(82,7,2,1,'#63c74d');R(84,4,1,3,'#63c74d');R(85,3,1,2,'#63c74d')}
 else R(80,4,2,2,fl?'#63c74d':'#262b44');
 if(fx==='fl_clear'&&!(p1&&p2))R(80,4,8,4,fl?'#f77622':'#262b44');
 ob(R,86,10,8,6,armed&&fl?ZW:'#f77622');P(89,11,'#ffffff');P(90,12,'#ffffff');P(89,13,'#ffffff');P(90,14,'#ffffff');R(80,12,3,3,'#f77622');
 // แผ่นแปะ + สาย
 const pad=(x,y,w,h)=>{ob(R,x,y,w,h,'#ffffff');R(x+1,y+h-2,w-2,1,'#c0cbdc');const cx=x+(w>>1),cy=y+(h>>1);R(cx-1,cy-1,3,3,'#e43b44');P(cx,cy-2,'#e43b44')};
 const cable=(x0,y0,x1,y1)=>{seg(P,x0,y0+1,x1,y1+1,OK);seg(P,x0,y0,x1,y1,'#3a4466')};
 if(p1){cable(77,13,42,27);pad(28,24,14,10)}
 if(p2){cable(80,17,68,38);pad(58,36,12,14)}
 // ของหลอก/ผิดลำดับ: ผลที่ตามมา
 if(fx==='fl_pad1'&&!p1){const o=(t%2)*2;pad(28,26+o,14,10);R(28,26+o,4,2,'#7fc8e8');R(32,38+o,2,2,'#7fc8e8');R(38,40,2,2,'#7fc8e8');if(fl)zap(P,43,30,t)}
 if(fx==='fl_pad2'&&!p2){const o=(t%2)*2;pad(58,38+o,12,14);R(58,38+o,4,2,'#7fc8e8');R(62,52,2,2,'#7fc8e8');R(66,54+o,2,2,'#7fc8e8');if(fl)zap(P,56,44,t)}
 if(fx==='fl_padsame'){pad(50,26,12,10);pad(58,30,12,10);if(fl){zap(P,56,36,t);zap(P,62,24,t+1)}}
 // แขนผู้ช่วยมองจากด้านบน: แขนเสื้อทีลจากขอบภาพ + มือ
 const reach=(y,x1,fromRight)=>{const a=fromRight?x1:0,w=fromRight?96-x1:x1;R(a,y-1,w,8,OK);R(a,y,w,6,TL);R(a,y,w,1,TU);R(a,y+5,w,1,TD);
  const hx=fromRight?x1-8:x1;R(hx-1,y-2,10,10,OK);R(hx,y-1,8,8,'#e8b796');R(hx,y+6,8,1,'#c28569');R(fromRight?hx:hx+7,y-1,1,8,'#c28569');R(fromRight?hx-4:hx+8,y+1,5,2,OK);R(fromRight?hx-3:hx+8,y+1,4,1,'#e8b796')};
 if(fx==='fl_touch'){reach(38,22,false);if((p1||p2)&&fl)[[30,34],[40,46],[26,44],[36,34]].forEach(([x,y],i)=>zap(P,x,y,t+i))}
 // กดปุ่มช็อก: มือกดที่เครื่อง + เส้นประเหลืองรอบตัว = ทุกคนห้ามแตะ
 if(s.pressing){ob(R,86,11,8,5,'#d65a1a');P(89,12,ZW);P(90,13,ZW);P(89,14,ZW);if(fl){R(84,8,12,1,ZP);R(84,17,12,1,ZP);R(84,8,1,10,ZP);R(95,8,1,10,ZP)}for(let y=18+((t>>1)%2)*3;y<64;y+=6){R(6,y,2,3,ZP);R(88,y,2,3,ZP)}if(fl){zap(P,74,4,t);zap(P,73,12,t+1)}}}};

window.CU_HD=CU_HD;
// ไอคอนของในกระเป๋า 16x16 (พาเลต EP แสงจากซ้ายบน) ใช้แทนภาพ 12x12 เดิมผ่าน itSvg() ใน index.html
window.ITEM_ART={
gloves:["................","....cc.cc.......","...cbbcbbcc.....","...cbBcbBcbb....","...cbBcbBcbB....","...cbBcbBcbB.cc.","...cbBcbBcbBcbb.","...cbbbbbbbbbbB.","...cbbbbbbbbbB..","...cbbbbbbbbbB..","....cbbbbbbbB...","....cbbbbbbbB...","....666666666...","....5555555556..","....444444444...","................"],
gauze:["................","................","....666666......","..6655555566....",".655666666556...",".65644444465656.","6564466664465656","6564666666465656","6564466664465656",".65644444465656.",".655666666556.6.","..6655555566..6.","....666666...6..","..........666...","................","................"],
blanket:["................","................","..bbbbbbbbbbbb..",".bccccccccccccb.",".bbbbbbbbbbbbbB.",".bBBBBBBBBBBBBB.",".YbYbYbYbYbYbYB.",".bbbbbbbbbbbbbB.",".bccccccccccccB.",".bbbbbbbbbbbbbB.",".bBBBBBBBBBBBBB.",".YbYbYbYbYbYbYB.",".bbbbbbbbbbbbbB.","..BBBBBBBBBBBB..","................","................"],
pliers:["................",".55.........55..",".455.......554..","..455.....554...","...455...554....","....45555554....",".....455554.....","......4554......",".....r3443r.....","....rr.33.rr....","...rrR....Rrr...","..rrR......Rrr..",".rrR........Rrr.",".rR..........Rr.","................","................"],
water:["................","......BBBB......","......bbbb......","......BBBB......",".....c5555c.....","....c556665c....","....c566665c....","....bbbbbbbb....","....b66bbbbb....","....b6bbbbbb....","....bbbbbbbb....","....c566665c....","....c566665c....","....c556655c....",".....cccccc.....","................"],
alcohol:["................","......rrrr......","......RRRR......",".....655556.....","....65555556....","....65555556....","....66666666....","....666rr666....","....6rrrrrr6....","....666rr666....","....6666666y....","....65555556....","....65555556....","....55555555....",".....444444.....","................"],
fl_breaker:["................","..44444444444...",".4555555555554..",".4566666666654..",".4561111111654..",".45611111Y1654..",".4561111YY1654..",".456111YY11654..",".45611YYYY1654..",".456111YY11654..",".45611YY111654..",".4561Y11111654..",".4566666666654..",".455rrrrrrr554..","..44RRRRRRR44...","................"],
fl_phone:["................","....11111111....","...1222222221...","...12gggggg21...","...12g66gggg1...","...12g666ggg1...","...12gg66ggg1...","...12gg666gg1...","...12ggg6666g...","...12gggg666g...","...12gggggg21...","...12222222221..","...12226622221..","...1222222221...","....11111111....","................"],
fl_eye:["................","................","................",".....555555.....","...5566666655...","..566bbbbb6665..",".566bBBBBBb6665.","566bBB00BBb66665","566bBB00BBb66665",".566bBBBBBb6665.","..566bbbbb6665..","...5566666655...",".....555555.....","................","................","................"],
fl_hand:["................",".....s.s.s......","....sSsSsSs.....","....sSsSsSs.....","....sSsSsSs.....","....sSsSsSs.ss..","....sssssssSss..","....ssssssssSs..","....ssssssssss..","....sssssssssS..",".....sssssssS...",".....ssssssSS...","......SSSSSS....","......ssssss....","......SSSSSS....","................"],
fl_pole:["................",".............55.","............5664","...........56643","..........56643.",".........56643..","........56643...",".......5nn43....","......56dn3.....",".....56643......","....56643.......","...56643........","..56643.........",".56643..........",".4443...........","................"],
fl_wade:["................",".....2222.......",".....3443.......",".....3443.......",".....3443.......",".....3443.......",".....34432222...",".....344444443..",".....222222222..","..cc.bbbbbbbbb.c",".cbbbbBBBBBBBbbb","bbbbBBBbbbbbBBbb","bBBbbbbbBBbbbbBb","bbbbbcbbbbbcbbbb",".bbbbbbbbbbbbbb.","................"],
fl_towel:["................","................","..666666666666..",".66666666666665.",".6uuuuuuuuuuu65.",".6ttttttttttt65.",".66666666666665.",".5555555555555..",".66666666666665.",".6uuuuuuuuuuu65.",".6ttttttttttt65.",".66666666666665.",".55555555555554.","..444444444444..","................","................"],
fl_pad1:["................","..666666666666..",".66555555555566.",".65666666666656.",".656rr6rr66665..",".65rrrrrrr6665..",".65rrrrrrr6665..",".656rrrrr66065..",".6566rrr660065..",".65666r6666065..",".6566666666066..",".65666666600065.",".66555555555566.","..555555555555..","................","................"],
fl_pad2:["................","..666666666666..",".66555555555566.",".65666666666656.",".656rr6rr66665..",".65rrrrrrr6665..",".65rrrrrrr6665..",".656rrrrr60065..",".6566rrr666605..",".65666r6666065..",".6566666660666..",".65666666600065.",".66555555555566.","..555555555555..","................","................"],
fl_clear:["................",".......YY.......","......YYYY......","......YYYY......",".....YY00YY.....",".....YY00YY.....","....YYY00YYY....","....YYY00YYY....","...YYYY00YYYY...","...YYYYYYYYYY...","..YYYYY00YYYYY..","..YYYYY00YYYYY..",".YYYYYYYYYYYYYY.",".yyyyyyyyyyyyyy.","................","................"],
fl_padsame:["................",".666666666......",".6555555556.....",".6566rr6656.....",".656rrrr656.....",".6566rr666666666",".656666665555556",".656666665666rr6",".655555565666rrr",".666666665666rr6","........65666666","........65555556","........66666666","................","................","................"],
fl_touch:["...........Y....",".....s.s.s.YY...","....sSsSsSs.Y...","....sSsSsSs.YY..","....sSsSsSs..Y..","....sSsSsSs.ss..","....sssssssSss..","....ssssssssSs..","....ssssssssss..","....sssssssssS..",".....sssssssS...",".....ssssssSS...","......tttttt....","......tTTTTt....","......tttttt....","................"],
fl_anklet:["................","................",".....yYYYYy.....","...yYy....yYy...","..yY........Yy..",".yY..........Yy.",".Y............Y.","rY............Yr",".Y............Y.",".yY..........Yy.","..yY........Yy..","...yYy.YY.yYy...",".....yYYYYy.....","......yrry......",".......rr.......","................"],
fl_splint:["................","......DeeD......","......DeeD......","......nDDn......","....66666666....","....65555556....","......DeeD......","......DeeD......","......nDDn......","......DeeD......","....66666666....","....65555556....","......DeeD......","......nDDn......","......NNNN......","................"],
fl_tq:["................","..........N.....","..........nN....","..........nN....","...........nN...","66666666666nN666","65555555555Nn556","666666666666nN66","............nN..",".............nN.",".............NN.","................","................","................","................","................"],
fl_knife:["................",".............56.","............5664","...........56643","..........56643.",".........56643..","........56643...",".......56643....","......4443......",".....NnN........","....NnnN........","...NnnN.........","..NnnN..........",".NnnN...........",".NNN............","................"],
fl_herb:["................","......g.........",".....gGg..g.....","....gGh..gGg....","...gGhh.gGhG....","......h.Gh......","..ggGGgGggGGgg..","..3444444444443.","..4555555555554.","..3444444444443.","...34444444443..","....344444443...",".....3444443....","......33333.....","....33333333....","................"]};


for(const k in ART_SCENES){const f=(x,t)=>ART_SCENES[k](x,t||0);f.w=AW;f.h=AH;SCENES[k]=f}
})();
