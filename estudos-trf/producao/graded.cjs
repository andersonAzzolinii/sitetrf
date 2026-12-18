const f=require('./small.cjs'),{T,cl,ease,mix,shadowZ,cam,raw,w,h,pix,zbuf,normals,mats,sharp,color,L}=f
const rn=new Float32Array(65536),gn=new Float32Array(65536),bn=new Float32Array(65536)
for(let i=0;i<65536;i++){let x=rn[i]=((i&255)-128)/127.4,y=gn[i]=((i>>8)-128)/127.4;bn[i]=Math.sqrt(Math.max(0,1-x*x-y*y))}
const noise=new Float32Array(262144)
let seed=127
for(let j=0;j<noise.length;j++){seed=Math.imul(seed,1664525)+1013904223|0;noise[j]=seed/4294967296}
const sat=x=>Math.min(1,Math.max(0,x)),sq=x=>x*x,abs=Math.abs
const colorLUT=new Uint8Array(65536)
for(let j=0;j<65536;j++){let l=j/4096;let v=l<.56?l:.56+.44*(1-Math.exp(-2.17*(l-.56)));colorLUT[j]=Math.round(255*Math.min(1,v))}
function tone(x){return colorLUT[Math.min(65535,Math.max(0,x*4096))|0]}
function shadow(x,y,z,bias,floor){
 let u=520+111*x+86*y,v=175+78*z+46*y
 if(u<9||v<9||u>w-10||v>h-10)return 1
 let j=(u|0)+w*(v|0),d=-y-bias,fx=u-(u|0),fy=v-(v|0)
 let a=shadowZ[j],b=shadowZ[j+1],c=shadowZ[j+w],e=shadowZ[j+w+1]
 let k=(1-fy)*((a>d?1-fx:0)+(b>d?fx:0))+fy*((c>d?1-fx:0)+(e>d?fx:0))
 let R=floor?3:1,Q=w*R
 let n=(shadowZ[j-R]>d)+(shadowZ[j+R]>d)+(shadowZ[j-Q]>d)+(shadowZ[j+Q]>d)+(shadowZ[j-Q-R]>d)+(shadowZ[j-Q+R]>d)+(shadowZ[j+Q-R]>d)+(shadowZ[j+Q+R]>d)
 return k*.26+n*.0925
}
let grain=new Float32Array(L),grain2=new Float32Array(L),blurAmount=new Uint8Array(L),zone=new Uint8Array(L)
for(let i=0;i<L;i++){grain[i]=noise[Math.imul(i+3839,16373)&262143];grain2[i]=noise[Math.imul(i,28297)&262143]}
function falloff(dx,dy,sx,sy){return sat(1-(dx*dx*sx+dy*dy*sy))}
function illuminate(t,dist){
 const sky=cam.matrixWorld.elements,F=cam.projectionMatrix.elements,fl=F[5]*360,cx=(1-F[8])*640,cy=(1+F[9])*360
 const ox=sky[12],oy=sky[13],oz=sky[14]
 const stage1=ease(t,4.52,6.74),stage2=ease(t,10.65,12.32),stage3=ease(t,17.3,21.39)
 const warm=1-stage1+.45*stage2+.46*stage3,cool=stage1-.36*stage2-.47*stage3
 const pflash=ease(t,4.84,5.93)-ease(t,5.93,6.85),rimFlash=ease(t,10.52,11.71)-ease(t,11.71,12.69)
 const shift=t*.068+1.75*stage1+1.15*stage2+.91*stage3,angle=Math.sin(t*.71)
 let focus=Math.max(.4,dist),heavy=1-ease(t,17.65,21.5),rat=cl(.82+.18*angle)
 const focusWidth=focus*(.058+.026*stage3)
 for(let j=0,n=0;j<h;j++){
 let v=(cy-j)/fl,bx=sky[4]*v-sky[8],by=sky[5]*v-sky[9],bz=sky[6]*v-sky[10]
 for(let i=0;i<w;i++,n++){
 let u=(i-cx)/fl,dx=bx+u*sky[0],dy=by+u*sky[1],dz=bz+u*sky[2],nrm=1/Math.sqrt(1+u*u+v*v)
 let d=zbuf[n],obj=d<100,base=mats[n],q=normals[n],a=rn[q],b=gn[q],c=bn[q]
 if(!obj){d=dy<-.001?(-.008-oy)/dy:100;d=Math.min(75,d);zbuf[n]=d}
 let x=ox+d*dx,y=oy+d*dy,z=oz+d*dz,xd=x-.75,zd=z-1.86
 let noise1=grain[n],noise2=grain2[n]
 let G=0,R=0,B=0
 let aperture=sat((abs(d-focus)-focusWidth)/(focus*.46+.025))
 blurAmount[n]=Math.round(255*aperture*(.18+.82*heavy))
 let keyLine=x+.771*y+.425*(z+.59*y)-shift
 let bar=abs(keyLine-3.19*Math.floor(keyLine/3.19+.5))
 let sash=abs(bar-.53)
 let gobo=(.32+.68*ease(bar,.13,.40))*(.64+.36*ease(sash,.018,.085))
 let sun=.28+.72*gobo
 let a1=falloff(xd,zd,.024,.019),a2=falloff(x-2.22,z-3.42,.087,.067)
 let rail=abs((x-.35*z+1.52)-(t-3.55)*1.11)
 let sweep=sq(sat(1-rail/.92))*.64+sq(sat(1-abs(z+x*.36-1.17-(t-7.85)*1.47)/.57))*.44
 let keyGain=.69+(.43*pflash+.21*rimFlash+.12*angle)
 let fog=0
 if(!obj){
   let scale=.6+.4*sat(a1)
   let lane=abs(z-5.26)<.649&&abs(x-2.19)<2.20&&t>-.01
   let light=shadow(x,y,z,.045,true)
   let ux=x*.497+.21,uz=z*.497+.375,gr=Math.min(abs(ux-Math.round(ux)),abs(uz-Math.round(uz)))
   let line=1-ease(gr,.00075,.0031+d*.00025)
   let nr=noise[((Math.floor(x*19)&511)+((Math.floor(z*19)&511)<<9))],nr1=noise[(Math.floor(x*199)&511)+((Math.floor(z*199)&511)<<9)]
   let concrete=(1+nr*.032+nr1*.071+noise1*.04-line*.51)
   let spot=falloff(x-.42,z-1.72,.018,.02),shaft=sq(sat(1-abs(keyLine-1.3)*.195))
   let floorA=(.036+.056*spot+.085*a1+.043*stage3+.21*shaft+.063*rimFlash)*(.38+.62*light)*(.65+.75*gobo)*concrete
   let anis=falloff(dx*nrm-.18,dz*nrm+.5,10,3)*.119+falloff(dx*nrm+.64,dz*nrm+.35,36,4)*.21
   let occl=1-.61*sq(falloff(x-baseX,z-3.48,1.37,1.67))-.42*sq(falloff(x-.1,z+.5,.46,.56))
   floorA*=occl*scale
   let stip=abs(z-.0)<.98&&x>-3.4&&x<3.77?abs(z-.831):9
   let guide=(abs(x-4.045)<.018&&z>1&&z<4.2)||(stip<.012&&x<2.05)
   R=floorA*(.78+.52*warm-.16*cool)+anis*light*.76+sweep*.05
   G=floorA*(.95+.11*warm+.083*cool)+anis*light+(.03+pflash*.05)*sweep
   B=floorA*(1.05-.28*warm+.47*cool)+anis*light*(1.04+.34*cool)
   if(guide){R+=.135;G+=.149;B+=.085}
   if(lane){R*=.21;G*=.21;B*=.21}
   fog=cl((d-focus-3)*.067)
 }else{
   let nx=sky[0]*a+sky[4]*b+sky[8]*c,ny=sky[1]*a+sky[5]*b+sky[9]*c,nz=sky[2]*a+sky[6]*b+sky[10]*c
   let eye=sat((c-u*a-v*b)*nrm),fres=1-eye,fres2=fres*fres
   let rx=dx*nrm+2*eye*nx,ry=dy*nrm+2*eye*ny,rz=dz*nrm+2*eye*nz
   let colR=base>>16,colG=(base>>8)&255,colB=base&255
   let kraft=colR>colG*1.22&&colB<177,lime=colG>128&&colB<78&&colR>61,matte=colR>215&&colG>188
   let metal=kraft?.04:lime?.26:matte?.16:colG<73?.44:.925
   let lit=sat((-.77*nx+ny-.59*nz)*.722),fill=sat(.448*nx+.73*ny+.489*nz),kick=sat(.83*nx+.38*ny-.35*nz)
   let occ=shadow(x,y,z,.028+.021*(1-lit),false)
   let key=(lit*.90+.17)*(.13+.87*occ)*sun*keyGain
   let front=(.22+.31*fill+.067*ny+.058*sat(-nx))*(.77+.23*occ)
   let rim=kick*kick*(.29+rimFlash*.32)*(.68+.32*occ)
   let ao=0,edge=0
   if(i>16&&i<w-16&&j>16&&j<h-16){
    let cr=d-zbuf[n+2],cu=d-zbuf[n-2],cv=d-zbuf[n-2*w],ch=d-zbuf[n+2*w],bs=.0025*d
    edge=(cr<-.025||cu<-.025||cv<-.025||ch<-.025)?.12:0
    ao=((cr>bs&&cr<.31)+(cu>bs&&cu<.31)+(cv>bs&&cv<.31)+(ch>bs&&ch<.31))*.072
    let left=d-zbuf[n-12],right=d-zbuf[n+12],up=d-zbuf[n-w*12],down=d-zbuf[n+w*12]
    ao+=((left>bs*5&&left<.37)+(right>bs*5&&right<.37)+(up>bs*5&&up<.37)+(down>bs*5&&down<.37))*.079
   }
   let lightbox=abs(rx+.22*rz+x*.041-.101*angle),window=abs(ry-.445+z*.045+rz*.073)
   let strip=sq(sat(1-abs(ry-.771-.14*rz-y*.031)*12))*1.16+
    sq(sat(1-abs(ry-.11+rx*.13-z*.011)*21))*.55+
    sq(sat(1-abs(rx-.82-.14*rz)*13))*.78+sq(sat(1-abs(window-.083)*18))*.48
   let skybox=sat(1-abs(ry-.84)*2.3)*.36+sq(sat(1-lightbox*5))*.63
   let hot=sq(sat(1-abs(rx+.571-rz*.22+x*.019)*8.9))*(.37+.95*lit)+
     sq(sat(1-abs(ry-.545+rx*.24-z*.03)*12))*.58
   let reflect=metal*(.26+.74*occ)
   let chrome=(strip*.72+skybox*.54)*reflect*(.76+.13*cool)+edge*metal*.61
   let rimLight=(.56+metal*.42)*fres2*(.35+.35*occ+.26*kick)
   let warmSpec=hot*reflect*sun*.63
   if(lime){front*=1.035;key+=.062}
   let grainVal=1+(kraft?.089:.026)*noise1
   if(kraft)grainVal+=.014*noise[(Math.floor((y+x*.012)*533)&511)*512+(Math.floor((x-z)*11)&511)]
   let surf=(1-ao)*grainVal/255*(kraft?.98:lime?1.02:matte?.85:.68)
   let spec=chrome+rimLight+warmSpec
   R=colR*surf*(front*.945+key*(1.14+.31*warm)+rim*.55+sweep*.35)+chrome*(.85-.21*cool)+rimLight*(.88-.18*cool)+warmSpec*1.18
   G=colG*surf*(front*1.04+key*(1.09+.03*warm)+rim*.95+sweep*.44)+chrome*.983+rimLight*1.04+warmSpec*.91
   B=colB*surf*(front*(1.17+.13*cool)+key*(.96-.21*warm)+rim*(1.2+.3*cool)+sweep*.53)+chrome*1.17+rimLight*1.14+warmSpec*.59
   if(lime){B*=.75;G+=.043;R+=.011}
   if(base===0xb4bfc1){R*=.69;G*=.698;B*=.722}
   if(base==0x30383a||base==0x848984||base==0x333c41||base==0x353b3c||base==0x939e91){R*=.55;G*=.55;B*=.54}
   if(abs(x-.65)>5.3||abs(z-1.77)>5.3){R*=.41;G*=.41;B*=.41;if(base===0x848984){R+=.13*warm;G+=.096;B+=.09*cool}}
   if(base===0xd9ff61){R=1.26;G=1.6;B=.40}
   if(base===0xfffbf0){R=1.55;G=1.42;B=1.10}
   if(base===0x30383a){R*=.65;G*=.72;B*=.83}
   fog=sat((d-focus-.32)*.08)*.58
 }
 let vignette=1-.2*((i/640-1)**2+(j/360-1)**2)
 let warmMist=.07*warm*sat(.9-u*2)
 let volume=(sq(sat(1-abs(u+.46*v-.054-angle*.04)*4.6))*.032+sq(sat(1-abs(u+.46*v+.195-angle*.061)*7.3))*.06)*(.6+.4*warm)
 let gain=vignette*(1-fog*.92)
 R=R*gain+fog*(.081+warmMist)+volume*(.9+.45*warm)
 G=G*gain+fog*.119+volume
 B=B*gain+fog*(.139+cool*.05)+volume*(.78+.42*cool)
 pix[n]=(0xff000000|tone(R)<<0|tone(G)<<8|tone(B)<<16)
 }
 }
}
const baseX=1.94
async function optics(t){
 const small=await sharp(raw,{raw:{width:w,height:h,channels:4}}).resize(480,270,{kernel:'linear'}).raw().toBuffer()
 const mini=await sharp(small,{raw:{width:480,height:270,channels:4}}).blur(2.55).resize(1280,720,{kernel:'linear'}).raw().toBuffer()
 let post=new Uint32Array(mini.buffer,mini.byteOffset,L)
 let space=ease(t,26.32,29.68)
 let focusPulse=.43*(ease(t,5.38,5.94)-ease(t,5.94,6.48))+.46*(ease(t,11.42,11.86)-ease(t,11.86,12.4))
 for(let y=0,n=0;y<h;y++)for(let x=0;x<w;x++,n++){
  let a=pix[n],b=post[n],k=blurAmount[n]/255,amt=sat(k*k*1.14+focusPulse*.66)
  let u=b&255,v=b>>8&255,r=b>>16&255
  let bloom=Math.max(0,(u+v+r-373)*.00037)
  let B=amt+bloom+.025,G=1-amt
  let nn=grain2[n]*3.8
  let red=G*(a&255)+u*B+nn,green=G*((a>>8)&255)+v*B+nn,blue=G*((a>>16)&255)+r*B+nn
  if(space>0){
   let level=space*1.43-1+(x/w)*.63-(y/h)*.24
   let wgt=ease(level,-.105,.104)
   if(wgt>0){
    let d=zbuf[n],obj=mats[n],line=0
    if(obj&&x<w-1&&y<h-1)line=Math.min(1.0,(abs(zbuf[n+1]-d)+abs(zbuf[n+w]-d))*12+(Math.abs(normals[n+1]-normals[n])>1900?.64:0))
    let grid=(!obj&&(x%64<1||y%64<1))?12:0
    let tint=obj?.64+.36*sat((red+blue+green)/538):1
    let g=nn-grid-line*116
    red=mix(red,244*tint+g,wgt);green=mix(green,241*tint+g,wgt);blue=mix(blue,229*tint+g,wgt)
   }
  }
  pix[n]=(0xff000000|Math.max(0,Math.min(255,red))|Math.max(0,Math.min(255,green))<<8|Math.max(0,Math.min(255,blue))<<16)
 }
}
module.exports={illuminate,optics}
