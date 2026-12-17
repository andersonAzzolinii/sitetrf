const T=require('three'),fs=require('fs'),sharp=require('sharp'),path=require('path'),es=require('esbuild');
const root=path.resolve(__dirname,'../../trf-site/public/assets')+'/',w=1280,h=720,L=w*h;
const vec=(...p)=>new T.Vector3(...p),D=Math.PI/180,pi=Math.PI,mix=(a,b,u)=>a+(b-a)*u,cl=t=>Math.min(1,Math.max(0,t)),ease=(t,a,b)=>{let f=cl((t-a)/(b-a));return f*f*(3-2*f)},cubic=(t,a,b)=>{let f=cl((t-a)/(b-a));return f<.5?4*f*f*f:1-4*(1-f)**3};
const raw=Buffer.alloc(L*4),pix=new Uint32Array(raw.buffer,raw.byteOffset,L),zbuf=new Float32Array(L),cam=new T.PerspectiveCamera(),screen=new T.Matrix4();
const color=n=>(255<<24)|((n&255)<<16)|(n&65280)|(n>>16);
const tex=new Map(),bg=new Uint32Array(L);
function back(){
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
 let a=Math.exp(-((x-1220)**2/650000+(y-410)**2/280000)),v=(Math.random()-.5)*3;
 bg[i]=(255<<24)|((9+33*a+v)<<16)|((10+37*a+v)<<8)|(7+31*a+v|0)
 }
}back();
function clear(){pix.set(bg);zbuf.fill(1e5)}
function rgbMix(a,b,t){const s=256-t;return (0xff000000|((((a&0xff00ff)*s+(b&0xff00ff)*t)>>8)&0xff00ff)|((((a&0xff00)*s+(b&0xff00)*t)>>8)&0xff00))}
function rect(x,y,W,H,n=0xffffff,opacity=1){
 const left=Math.max(0,Math.round(x)),right=Math.min(w,Math.round(x+W)),end=Math.min(h,Math.round(y+H)),co=color(n),a=cl(opacity)*256|0;
 if(!a||right<=left)return;
 for(let j=Math.max(0,Math.round(y));j<end;j++){let i=j*w+left,k=j*w+right;if(a===256)pix.fill(co,i,k);else for(;i<k;i++)pix[i]=rgbMix(pix[i],co,a)}
}
async function asset(name,input,resize){
 let img=sharp(input);if(resize)img=img.resize(resize);
 let {data,info}=await img.ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const o={w:info.width,h:info.height,p:new Uint32Array(data.buffer,data.byteOffset,data.length/4)};tex.set(name,o);return o
}
function svg(name,W,H,str){return asset(name,Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'">'+str+'</svg>'))}
function sprite(name,x,y,scale=1,alpha=1,clip=[0,0,w,h],angle=0,fade=0){
 const a=tex.get(name);if(!a||alpha<=0||scale<.001)return;
 const cs=Math.cos(angle),sn=Math.sin(angle),mx=cs/scale,my=sn/scale,sw=a.w*scale,sh=a.h*scale;
 const x1=Math.max(0,clip[0]|0,Math.floor(x-Math.max(0,sn*sh))),x2=Math.min(w,clip[2]|0,Math.ceil(x+cs*sw+Math.max(0,-sn*sh)));
 const y1=Math.max(0,clip[1]|0,Math.floor(y+Math.min(0,sn*sw))),y2=Math.min(h,clip[3]|0,Math.ceil(y+sh*cs+Math.max(0,sn*sw)));
 for(let j=y1;j<y2;j++){
 let tx=(x1-x)*mx+(j-y)*my,ty=(j-y)*mx-(x1-x)*my,i=j*w+x1;
 for(let k=x1;k<x2;k++,i++,tx+=mx,ty-=my){
 if(tx<0||ty<0||tx>=a.w||ty>=a.h)continue;
 const p=a.p[(ty|0)*a.w+(tx|0)],v=(p>>>24)*alpha*(fade?cl((k-x1)/fade):1);
 if(v>254)pix[i]=p;else if(v>=1)pix[i]=rgbMix(pix[i],p,v|0)
 }
 }
}
function photo(name,x,y,W,H,scale=1,dx=0,dy=0,alpha=1,fade=0){const a=tex.get(name),st=Math.max(W/a.w,H/a.h)*scale;sprite(name,x+(W-a.w*st)/2+dx,y+(H-a.h*st)/2+dy,st,alpha,[x,y,x+W,y+H],0,fade)}
function glow(x,y,rx,ry,n=0,alpha=.75){
 let p=color(n);for(let j=Math.max(0,y-ry|0);j<Math.min(h,y+ry);j++){
 let vy=1-((j-y)/ry)**2;for(let k=Math.max(0,x-rx|0),i=j*w+k;k<Math.min(w,x+rx);k++,i++){let f=vy-((k-x)/rx)**2;if(f>0)pix[i]=rgbMix(pix[i],p,f*f*alpha*256|0)}
 }}
function camera(eye,target,fov=29,x=640,y=360){
 cam.position.set(...eye);cam.fov=fov;cam.lookAt(...target);cam.setViewOffset(w,h,640-x,360-y,w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld();screen.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
}
function point(x,y,z,obj){const v=vec(x,y,z);if(obj)v.applyMatrix4(obj.matrixWorld);v.applyMatrix4(screen);return [(v.x+1)*640,(1-v.y)*360]}

const mats=new Uint32Array(L),normals=new Uint16Array(L),shadowZ=new Float32Array(L);
let p2=new Float32Array(2000000);
const mv=new T.Matrix4(),norm=new T.Matrix3();
function drawMesh(obj,shadow){
 let d=obj.userData.geo;
 if(!d){
 let g=obj.geometry;
 if(!g.attributes.normal){
  if(g.index)g=g.toNonIndexed();
  g.computeVertexNormals();
 }
 const a=g.attributes.position,b=g.attributes.normal,P=new Float32Array(a.count*6);
 for(let i=0,j=0;i<a.count;i++){P[j++]=a.getX(i);P[j++]=a.getY(i);P[j++]=a.getZ(i);P[j++]=b.getX(i);P[j++]=b.getY(i);P[j++]=b.getZ(i)}
 d=obj.userData.geo={P,idx:g.index?g.index.array:Uint32Array.from({length:a.count},(_,k)=>k)}
 }
 const {P,idx}=d,M=shadow?obj.matrixWorld:mv.multiplyMatrices(cam.matrixWorldInverse,obj.matrixWorld),N=norm.getNormalMatrix(M).elements,A=M.elements,F=cam.projectionMatrix.elements,fl=F[5]*360,cx=(1-F[8])*640,cy=(1+F[9])*360;
 if(P.length>p2.length)p2=new Float32Array(P.length+3);
 let v=p2,buf=shadow?shadowZ:zbuf;
 for(let j=0;j<P.length;j+=6){
 const x=P[j],y=P[j+1],z=P[j+2],nx=P[j+3],ny=P[j+4],nz=P[j+5];
 if(shadow){let X=A[0]*x+A[4]*y+A[8]*z+A[12],Y=A[1]*x+A[5]*y+A[9]*z+A[13],Z=A[2]*x+A[6]*y+A[10]*z+A[14];v[j]=520+X*111+Y*86;v[j+1]=175+Z*78+Y*46;v[j+2]=-Y;continue}
 const depth=-(A[2]*x+A[6]*y+A[10]*z+A[14]),q=fl/depth;
 v[j]=cx+(A[0]*x+A[4]*y+A[8]*z+A[12])*q;v[j+1]=cy-(A[1]*x+A[5]*y+A[9]*z+A[13])*q;v[j+2]=1/depth;
 let X=N[0]*nx+N[3]*ny+N[6]*nz,Y=N[1]*nx+N[4]*ny+N[7]*nz,Z=N[2]*nx+N[5]*ny+N[8]*nz;
 let m=127.4/(Math.sqrt(X*X+Y*Y+Z*Z)||1);v[j+3]=X*m;v[j+4]=Y*m;v[j+5]=Z*m;
 }
 const mat=obj.userData.col??0xb3bbbe;
 for(let j=0;j<idx.length;j+=3){
 let a=idx[j]*6,b=idx[j+1]*6,c=idx[j+2]*6;
 let ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1],az=v[a+2],bz=v[b+2],cz=v[c+2];
 if(!shadow&&(az<.0001||bz<.0001||cz<.0001))continue;
 const x1=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x2=Math.min(w-1,Math.floor(Math.max(ax,bx,cx))),y1=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y2=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
 if(x2<x1||y2<y1)continue;
 const dx1=bx-ax,dy1=by-ay,dx2=cx-ax,dy2=cy-ay,det=dx1*dy2-dx2*dy1;
 if(Math.abs(det)<.015)continue;
 const u1=dy2/det,u2=-dx2/det,t1=-dy1/det,t2=dx1/det,sign=det>0?-1:1;
 const R=v[a+3],G=v[a+4],r1=v[b+3]-R,r2=v[c+3]-R,g1=v[b+4]-G,g2=v[c+4]-G;
 const wide=(x2-x1)*(y2-y1)>500;
 for(let y=y1;y<=y2;y++){
 let left=x1,right=x2;
 if(wide){
  let lo=x2,hi=x1;
  if((y-ay)*(y-by)<=0&&dy1!==0){const xx=ax+(y-ay)*dx1/dy1;lo=Math.min(lo,xx);hi=Math.max(hi,xx)}
  if((y-ay)*(y-cy)<=0&&dy2!==0){const xx=ax+(y-ay)*dx2/dy2;lo=Math.min(lo,xx);hi=Math.max(hi,xx)}
  if((y-by)*(y-cy)<=0&&by!==cy){const xx=bx+(y-by)*(cx-bx)/(cy-by);lo=Math.min(lo,xx);hi=Math.max(hi,xx)}
  left=Math.max(x1,lo|0);right=Math.min(x2,(hi|0)+1)
 }
 let u=(left-ax)*u1+(y-ay)*u2,t=(left-ax)*t1+(y-ay)*t2;
 for(let x=left,i=y*w+x;x<=right;x++,i++,u+=u1,t+=t1){
 if(u<-.000001||t<-.000001||t+u>1.000001)continue;
 let z=az+(bz-az)*u+(cz-az)*t;if(!shadow)z=1/z;
 if(z>=buf[i])continue;
 buf[i]=z;if(shadow)continue;mats[i]=mat;
 normals[i]=((128+sign*(R+r1*u+r2*t)|0)|((128+sign*(G+g1*u+g2*t)|0)<<8));
 }
 }
 }
}

function draw(scene){
 scene.updateMatrixWorld(true);shadowZ.fill(1e5);mats.fill(0);zbuf.fill(1e5)
 scene.traverseVisible(o=>{if(o.isMesh){drawMesh(o,false);if(!o.userData.scenery)drawMesh(o,true)}})
}
async function glb(name){
 const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
 const b=fs.readFileSync(root+'media/'+name+'.glb');
 const length=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+length));
 if(g.images){for(let m of g.materials){delete m.pbrMetallicRoughness.baseColorTexture;delete m.normalTexture;delete m.occlusionTexture}
 b.write(JSON.stringify(g).padEnd(length),20,length,'utf8')}
 return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene
}
module.exports={T,fs,sharp,path,es,root,w,h,L,vec,D,pi,mix,cl,ease,cubic,raw,pix,zbuf,cam,color,tex,clear,rgbMix,rect,asset,svg,sprite,photo,glow,camera,point,draw,glb,mats,normals,shadowZ};
