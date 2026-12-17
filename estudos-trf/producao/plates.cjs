// Render the actual homepage rig offline. Each plate has a screen-space contact track.
const F=require('./small.cjs'), fx=require('./graded.cjs')
const {T,sharp,w,h,fs,path,point,ease:e,mix}=F
const out=path.join(__dirname,'.cache')
const file=i=>path.join(out,String(i).padStart(4,'0'))
module.exports={file,out}
require.extensions['.ts']=(m,file)=>m._compile(F.es.transformSync(fs.readFileSync(file,'utf8'),{loader:'ts',format:'cjs'}).code,file)
const {mountGrip}=require('../../trf-site/src/lib/gripStudy.ts')
const scene=new T.Scene()
let move
async function init(){
 sharp.concurrency(1)
 fs.mkdirSync(out,{recursive:true})
 const [arm,tool]=await Promise.all(['irb4600','gripper-11002495'].map(F.glb))
 arm.getObjectByName('ToolMount').add(tool)
 scene.add(arm)
 arm.traverse(m=>{if(m.isMesh){const c=m.material.color;m.userData.col=c.g>.39&&c.b<.055?0xb6e913:c.getHex()}})
 move=mountGrip(scene,arm)
}
function shot(t){
 if(t<3.71){
   let pan=e(t,.17,1.42), lift=e(t,1.84,3.27),punch=e(t,1.04,1.82)-e(t,1.9,3.05),exit=e(t,3.19,3.87)
   let phase=.025+.303*e(t,0,1.18)+.182*e(t,1.1,1.89)+.28*e(t,1.84,3.03)+.19*e(t,3.00,3.7)
   return [phase,[.54*(1-pan),1.43-.61*punch,4.82-2.09*punch+.23*lift],[.55*punch,.91-.31*punch,0],28.5,826-561*pan+44*punch,373-45*pan+66*punch-710*exit,1+3*t/3.7+1.9*exit]
 }
 if(t<6){
   const enter=e(t,3.49,4.14),push=e(t,4.65,5.65),grip=e(t,3.94,4.77)
   return [.996-.213*grip-.11*push,[1.45-.84*enter,1.02+.34*enter,4.55-1.71*push],[.7,.96+.25*push,0],26.8,595+28*push,390+825*(1-enter),6.1+(t-3.71)*2.9]
 }
 let enter=e(t,7.27,8.16),lift=e(t,8.08,9.36)
 return [.32+.19*enter+.28*lift+.21*e(t,9.25,10.12),[-.55+.67*lift,1.65-.49*lift,3.48+1.31*lift],[.15,.71+.27*lift,0],28.5,323+129*lift,357+350*(1-enter),13.2+(t-7.38)*3.47]
}
async function render(i){
 let t=i/24
 if(t>5.65&&t<7.26)return
 let [phase,eye,target,fov,cx,cy,light]=shot(t)
 const state=move(phase,1.85,'Industrial')
 F.clear(); F.camera(eye,target,fov,cx,cy);F.draw(scene)
 const anchor=obj=>{
  const [x,y]=point(0,0,0,obj),[u,v]=point(0,.154,0,obj),[sx,sy]=point(0,-.154,0,obj)
  return {x,y,d:Math.hypot(u-sx,v-sy),angle:Math.atan2(u-sx,sy-v)}
 }
 let trace={word:anchor(state.word),contact:anchor(state.contact)}
 fx.illuminate(light,eye[2]+.015)
 await fx.optics(light)
 await sharp(F.raw,{raw:{width:w,height:h,channels:4}}).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile(file(i)+'.jpg')
 fs.writeFileSync(file(i)+'.json',JSON.stringify(trace))
}
if(require.main===module)(async()=>{
 let args=process.argv.slice(2)
 if(args.length===0){
   const workers=3
   await Promise.all(Array.from({length:workers},(_,i)=>new Promise((resolve,reject)=>{
    const sub=require('child_process').fork(__filename,['part',i,workers],{windowsHide:true})
    sub.on('exit',c=>c?reject(Error('Render worker '+c)):resolve())
   })))
 }else{
   try{require('os').setPriority(8)}catch{}
   await init()
   if(args[0]==='part'){
     for(let i=+args[1];i<240;i+=+args[2])if(!fs.existsSync(file(i)+'.json'))await render(i)
   }else for(let i of args.map(Number))await render(i)
 }
})().catch(err=>{console.error(err);process.exitCode=1})
