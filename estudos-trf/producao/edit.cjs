// 24 fps. The interface stays crisp while the 3D layers travel behind it.
const {file,out}=require('./plates.cjs')
const {sharp,w,h,fs,path,root,ease:e,mix,cl}=require('./small.cjs')
const run=(...args)=>require('node:child_process').execFileSync('ffmpeg',['-loglevel','error','-y',...args],{windowsHide:true})
const white='#fafbf7',lime='#c0fa25',ink='#101712'
const seq=path.join(out,'cut')
const text=(x,y,s,str,fill=white,weight=600,space=-.052)=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-family="Roboto,Arial" font-size="'+s+'" font-weight="'+weight+'" letter-spacing="'+space*s+'">'+str+'</text>'
const wrap=(inside,x=0,y=0,a=1,scale=1,angle=0)=>a<=0?'':'<g opacity="'+cl(a)+'" transform="translate('+x+' '+y+') rotate('+angle*180/Math.PI+') scale('+scale+')">'+inside+'</g>'
const box=(x,y,w,h,col,r=0,attr='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+col+'" '+attr+'/>'
const circ=(x,y,r,col,attr='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+col+'" '+attr+'/>'
const line=(d,col,width=2)=>'<path d="'+d+'" stroke="'+col+'" stroke-width="'+width+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
const arrow=(x,y,s=1,col=ink)=>wrap(line('M0 16L16 0M2 0H16V14',col,2.2),x,y,1,s)
const small=(x,y,str,col=white)=>text(x,y,13,str,col,600,.12)
const eye=(label)=>box(0,-5,27,2,lime)+small(39,0,label)
const defs='<defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#020607" stop-opacity=".78"/><stop offset=".20" stop-color="#060812" stop-opacity="0"/><stop offset=".60" stop-color="#080910" stop-opacity="0"/><stop offset="1" stop-color="#020607" stop-opacity=".82"/></linearGradient><radialGradient id="aura"><stop stop-color="#ddff62" stop-opacity=".42"/><stop offset="1" stop-color="#a8f939" stop-opacity="0"/></radialGradient></defs>'
const svg=body=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1280" height="720">'+defs+body+'</svg>')
const img=(f,x,y,w,h)=>'<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" xlink:href="data:image/jpeg;base64,'+fs.readFileSync(f,'base64')+'"/>'
let logo
function nav(i){
 const p=.13*e(i,1,25)+.15*e(i,25,73)+.18*e(i,77,100)+.12*e(i,102,130)+.19*e(i,130,174)+.13*e(i,176,196)+.1*e(i,196,234)
 const idx=i<87?0:i<180?1:2
 const scroll=e(i%30,0,30)
 let g=logo+text(448,51,16,'Soluções',white,500,-.016)+text(559,51,16,'Segmentos',white,500,-.016)+text(684,51,16,'A Torfresma',white,500,-.016)
 g+=box(1072,23,152,43,'none',23,'stroke="white" stroke-opacity=".57"')+text(1091,50,15,'Fale conosco',white,500,-.018)+arrow(1191,39,.65,white)
 g+=box(1246,230,2,260,'#ffffff38')+box(1245,230+224*p,4,36,lime,2)
 g+=box(55,666,1170,1,'#ffffff48')+box(55,665,1170*p,2,lime)
 g+=small(56,646,'0'+(1+idx),lime)+wrap(small(87,646,'/   03'),0,0,.57)
 g+=small(172,646,['ROBÓTICA','LINHA INTEGRADA','CONTATO'][idx])
 if(idx!==2)g+=text(1056,646,15,'Role para explorar',white,400,-.008)+wrap(line('M0 0v15m-6-6 6 6 6-6',lime,1.6),1213,626+7*scroll)
 else g+=text(1078,646,16,'trfautomation.com',white,500,-.015)
 return g
}
function opening(i,{x,y,d,angle}){
 const a=e(i,4,19),b=e(i,17,30)
 let g=wrap(eye('TORFRESMA')+text(-4,88,78,'Automação')+text(-4,166,78,'industrial',lime),66,276-227*a,1-e(i,4,16))
 const stem='<path d="M-35 -62H35V-44H11V44H35V62H-35V44H-11V-44H-35Z" fill="'+white+'"/>'
 g+=wrap(stem+text(39,62,166,'ndustrial',white,600,-.056),x,y+312*(1-b),b*(1-e(i,81,85)),d/125,angle)
 const r=e(i,63,71)*(1-e(i,78,82))
 const baseline=291-710*e(i,76.56,92.88)
 g+=wrap(text(0,0,107,'Robótica',lime),503,Math.min(baseline-66,y-d*.78)-12*(1-r),r)
 return g
}
function play(i,{x,y,d}){
 let on=e(i,106,113),off=e(i,114,122),arrive=e(i,88,96)
 let g=wrap(eye('PROCESSO')+text(-4,81,74,'Do produto')+text(-4,155,74,'ao pallet.',lime),772+85*off,278+285*(1-arrive),arrive*(1-off))
 let u=e(i,110,124)
 g+=wrap(circ(0,0,69+u*175,'none','stroke="'+lime+'" stroke-width="1.7"'),x,y,on*(1-u))
 g+=wrap(circ(0,0,155,'url(#aura)'),x,y,on)
 const icon='<path d="M-10 -19L21 0L-10 19Z" fill="'+ink+'"/>'
 g+=wrap(circ(0,0,50,white)+wrap(circ(0,0,50,lime),0,0,on)+icon,x,y,arrive,d/100*(1+.32*off))
 if(i>=116){
   const expand=e(i,116,135),r=44+839*expand
   let mx=mix(x,640,expand),my=mix(y,360,expand)
   g+='<defs><clipPath id="portal">'+circ(mx,my,r,'white')+'</clipPath></defs><g clip-path="url(#portal)">'+img(path.join(out,'line'+Math.max(120,i)+'.jpg'),0,0,w,h)+'</g>'+circ(mx,my,r,'none','stroke="'+lime+'" stroke-width="3"')
 }
 return g
}
function flow(i){
 const j=i<148?0:i<163?1:2
 const start=[126,148,163][j]
 const a=e(i,start,start+4),end=e(i,176,184)
 return wrap(box(0,0,330,57,'#080d11df',29)+circ(31,29,6,lime)+text(54,37,24,['Encaixotamento','Transporte','Paletização'][j],white,500,-.022)+small(280,34,'0'+(j+1),lime),55,529+19*(1-a)-230*end,a*(1-end))
}
function contact(i,{x,y,d,angle}){
 const enter=e(i,180,193),land=e(i,215,225)
 const a=e(i,192,201),slide=e(i,206,220)
 let g=wrap(eye('SEU PROJETO')+text(-3,75,68,'E na sua')+text(-3,142,68,'fábrica?',lime),785-100*slide,206-35*slide+180*(1-enter),enter*(1-a))
 const pill=box(-56,-55,508,110,lime,55)+text(-14,14,40,'Fale com a TRF',ink,600,-.04)+circ(393,0,39,ink)+arrow(381,-12,1.46,white)
 g+=wrap(circ(0,0,220,'url(#aura)'),x,y,enter*.44)
 g+=wrap(pill,x,y,enter,d/110,angle)
 g+=wrap(text(-3,0,64,'Vamos projetar')+text(-3,65,64,'sua linha?',lime),645,182-31*(1-land),land)
 return g
}
async function frame(i){
 let src,layer='',trace
 if(i<=135||i>=175){
  src=file(i)+'.jpg'
  trace=JSON.parse(fs.readFileSync(file(i)+'.json','utf8')).word
 }else src=path.join(out,'line'+i+'.jpg')
 if(i<89)layer=opening(i,trace)
 else if(i<=135)layer=play(i,trace)
 if(i>=175&&i<=186){
   const lift=e(i,175,186)
   layer+=img(path.join(out,'line'+i+'.jpg'),0,-h*lift,w,h)
   layer+=box(0,h*(1-lift)-3,w,3,lime)
 }
 if(i>179)layer+=contact(i,trace)
 const sw=e(i,83,89)-e(i,89,95)
 if(sw>0)layer+=wrap(box(0,0,w,h,'#0d161e'),0,0,sw*.79)
 const blur=4.8*sw+2.6*(e(i,173,180)-e(i,180,188))
 let plate=sharp(src)
 if(blur>.35)plate.blur(blur)
 layer+=box(0,0,w,h,'url(#shade)')
 if(i>=126&&i<185)layer+=flow(i)
 await plate.composite([{input:svg(layer+nav(i))}]).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile(path.join(seq,String(i).padStart(4,'0')+'.jpg'))
}
async function edit(){
 sharp.concurrency(2)
 fs.mkdirSync(seq,{recursive:true})
 let png=await sharp(root+'trf-logo-header.svg').resize(360).png().toBuffer()
 logo='<image x="55" y="28" width="166" height="31" xlink:href="data:image/png;base64,'+png.toString('base64')+'"/>'
 run('-i',path.join(__dirname,'linha.mp4'),'-start_number','120','-q:v','1',path.join(out,'line%d.jpg'))
 const preview=process.argv.slice(2).map(Number)
 for(let i of preview.length?preview:Array.from({length:240},(_,j)=>j))await frame(i)
 if(!preview.length)run('-framerate','24','-i',path.join(seq,'%04d.jpg'),'-frames:v','240','-c:v','libx264','-crf','15','-preset','fast','-threads','3','-pix_fmt','yuv420p','-an','-movflags','+faststart',path.join(__dirname,'../videos/TRF-Robo-Scroll.mp4'))
}
edit().catch(err=>{console.error(err);process.exitCode=1})
