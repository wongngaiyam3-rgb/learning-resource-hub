// Orthographic software renderer for our three single-mesh Tripo GLBs.
export async function display(canvas,url,rotate){
 const response=await fetch(url,{signal:AbortSignal.timeout(30000)})
 if(!response.ok)throw Error(response.status)
 const file=await response.arrayBuffer(),size=new DataView(file).getUint32(12,true)
 const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(file,20,size)))
 const offset=i=>28+size+(gltf.bufferViews[i].byteOffset||0)
 const read=i=>{
  const a=gltf.accessors[i],type={5125:Uint32Array,5123:Uint16Array,5126:Float32Array}[a.componentType]
  return new type(file,offset(a.bufferView)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC2:2}[a.type]))
 }
 const {attributes,indices}=gltf.meshes[0].primitives[0],xyz=read(attributes.POSITION),uv=read(attributes.TEXCOORD_0),norm=read(attributes.NORMAL),faces=read(indices)
 const im=gltf.images[0],start=offset(im.bufferView)
 const bmp=await createImageBitmap(new Blob([file.slice(start,start+gltf.bufferViews[im.bufferView].byteLength)],{type:im.mimeType}))
 const tex=document.createElement('canvas'),W=tex.width=bmp.width,H=tex.height=bmp.height,ctx=tex.getContext('2d')
 ctx.drawImage(bmp,0,0);bmp.close()
 const rgb=ctx.getImageData(0,0,W,H).data
 const S=canvas.width=canvas.height=540,context=canvas.getContext('2d'),frame=context.createImageData(S,S),pixels=frame.data
 const X=new Float32Array(xyz.length/3),Y=X.slice(),Z=X.slice(),L=X.slice(),depth=new Float32Array(S*S)
 let angle=0,tilt=.09,zoom=.88
 function render(){
  pixels.fill(0);depth.fill(-9)
  const c=Math.cos(angle),s=Math.sin(angle),u=Math.cos(tilt),v=Math.sin(tilt)
  for(let i=0,j=0;i<X.length;i++,j+=3){
   let z=c*xyz[j]+s*xyz[j+2],nz=c*norm[j]+s*norm[j+2]
   X[i]=S*(.5+zoom*(s*xyz[j]-c*xyz[j+2]))
   Y[i]=S*(.5-zoom*(u*xyz[j+1]-v*z))
   Z[i]=u*z+v*xyz[j+1]
   L[i]=.84+.24*Math.max(0,.85*nz+.45*norm[j+1]+.22*norm[j+2])
  }
  for(let f=0;f<faces.length;f+=3){
   const a=faces[f],b=faces[f+1],d=faces[f+2],x=X[a],y=Y[a],bx=X[b]-x,by=Y[b]-y,dx=X[d]-x,dy=Y[d]-y,det=bx*dy-by*dx
   if(Math.abs(det)<.0001)continue
   const right=Math.min(S-1,Math.max(x,X[b],X[d])),bottom=Math.min(S-1,Math.max(y,Y[b],Y[d])),left=Math.max(0,Math.ceil(Math.min(x,X[b],X[d])))
   for(let j=Math.max(0,Math.ceil(Math.min(y,Y[b],Y[d])));j<=bottom;j++)for(let i=left;i<=right;i++){
    const B=((i-x)*dy-(j-y)*dx)/det,D=((j-y)*bx-(i-x)*by)/det,A=1-B-D
    if(A<-.0001||B<-.0001||D<-.0001)continue
    let at=j*S+i,z=A*Z[a]+B*Z[b]+D*Z[d]
    if(z<=depth[at])continue
    depth[at]=z
    let tx=Math.min(W-1,Math.max(0,W*(A*uv[2*a]+B*uv[2*b]+D*uv[2*d])|0))
    let ty=Math.min(H-1,Math.max(0,H*(A*uv[2*a+1]+B*uv[2*b+1]+D*uv[2*d+1])|0))
    let m=(ty*W+tx)*4,k=at*4,light=A*L[a]+B*L[b]+D*L[d]
    pixels[k]=rgb[m]*light;pixels[k+1]=rgb[m+1]*light;pixels[k+2]=rgb[m+2]*light;pixels[k+3]=255
   }
  }
  context.putImageData(frame,0,0)
 }
 const fingers=new Map(),distance=()=>{let [a,b]=fingers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 const scale=q=>zoom=Math.max(.55,Math.min(1.8,zoom*q))
 canvas.autoRotate=rotate
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)}
 canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
 canvas.onpointermove=e=>{
  const old=fingers.get(e.pointerId);if(!old)return
  if(fingers.size===2){const before=distance();fingers.set(e.pointerId,e);if(before)scale(distance()/before)}
  else{angle+=(e.clientX-old.clientX)*.013;tilt=Math.max(-1.45,Math.min(1.45,tilt+(e.clientY-old.clientY)*.01));fingers.set(e.pointerId,e)}
  render()
 }
 canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001));render()}
 canvas.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();angle+=e.key==='ArrowLeft'?-.25:e.key==='ArrowRight'?.25:0;tilt+=e.key==='ArrowUp'?-.14:e.key==='ArrowDown'?.14:0;render()}
 let last=performance.now()+1500
 function loop(time){
  if(!canvas.isConnected)return
  if(time-last>=40){
   if(canvas.autoRotate&&!fingers.size){angle+=Math.min(80,time-last)*.00046;render()}
   last=time
  }
  requestAnimationFrame(loop)
 }
 render();requestAnimationFrame(loop)
}
