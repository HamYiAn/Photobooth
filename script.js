const video=document.getElementById("video");
const countdownEl=document.getElementById("countdown");
const flash=document.getElementById("flash");
const photoNumber=document.getElementById("photoNumber");
const startBtn=document.getElementById("startBtn");
const retakeBtn=document.getElementById("retakeBtn");
const nextBtn=document.getElementById("nextBtn");
const resetBtn=document.getElementById("resetBtn");
const downloadBtn=document.getElementById("downloadBtn");
const statusEl=document.getElementById("status");
const frameSelect=document.getElementById("frame");
const filterSelect=document.getElementById("filter");
const photoCountSelect=document.getElementById("photoCount");
const previewGrid=document.getElementById("previewGrid");
const photoCanvas=document.getElementById("photoCanvas");
const resultCanvas=document.getElementById("resultCanvas");
const pctx=photoCanvas.getContext("2d");
const rctx=resultCanvas.getContext("2d");
let stream=null,photos=[],currentPhoto=0,busy=false,sessionStarted=false;

async function startCamera(){
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:720}},audio:false});
  video.srcObject=stream;
  statusEl.textContent='Live camera siap. Klik "Mulai Foto".';
 }catch(e){statusEl.textContent="Kamera tidak bisa diakses. Izinkan kamera browser.";console.error(e)}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function countdown(seconds){
 countdownEl.classList.remove("hidden");
 for(let i=seconds;i>0;i--){countdownEl.textContent=i;await sleep(1000)}
 countdownEl.textContent="📸";await sleep(250);countdownEl.classList.add("hidden");
}

function applyFilter(ctx,w,h){
 const f=filterSelect.value;
 if(f==="normal")return;
 const image=ctx.getImageData(0,0,w,h),d=image.data;
 for(let i=0;i<d.length;i+=4){
  let r=d[i],g=d[i+1],b=d[i+2];
  if(f==="bw"){let v=.299*r+.587*g+.114*b;d[i]=d[i+1]=d[i+2]=v}
  if(f==="sepia"){d[i]=Math.min(255,r*.393+g*.769+b*.189);d[i+1]=Math.min(255,r*.349+g*.686+b*.168);d[i+2]=Math.min(255,r*.272+g*.534+b*.131)}
  if(f==="oldfilm"){let v=.299*r+.587*g+.114*b;d[i]=Math.min(255,v*1.12+18);d[i+1]=Math.min(255,v*1.03+10);d[i+2]=Math.min(255,v*.88)}
  if(f==="faded"){d[i]=r*.82+35;d[i+1]=g*.82+32;d[i+2]=b*.78+28}
  if(f==="redwhite"){d[i]=Math.min(255,r*1.1+12);d[i+1]=g*.9;b=b*.9}
 }
 ctx.putImageData(image,0,0);
}

function capturePhoto(){
 const w=video.videoWidth||1280,h=video.videoHeight||720;
 photoCanvas.width=w;photoCanvas.height=h;
 pctx.save();pctx.translate(w,0);pctx.scale(-1,1);pctx.drawImage(video,0,0,w,h);pctx.restore();
 applyFilter(pctx,w,h);
 const img=new Image();img.src=photoCanvas.toDataURL("image/jpeg",.93);return img;
}

function updateUI(){
 const count=Number(photoCountSelect.value);
 photoNumber.textContent=`Foto ${Math.min(currentPhoto+1,count)} / ${count}`;
 retakeBtn.disabled=!sessionStarted||photos.length===0||busy;
 nextBtn.disabled=!sessionStarted||photos.length===0||busy;
 startBtn.disabled=sessionStarted||busy;
}
function renderPreviews(){
 previewGrid.innerHTML="";
 photos.forEach((img,i)=>{
  const c=document.createElement("div");c.className="preview-card";
  if(i===currentPhoto&&sessionStarted&&photos.length<countPhotos())c.classList.add("current");
  const im=document.createElement("img");im.src=img.src;
  const s=document.createElement("span");s.textContent=`Foto ${i+1}`;
  c.append(im,s);previewGrid.appendChild(c);
 });
}
const countPhotos=()=>Number(photoCountSelect.value);

async function takeCurrentPhoto(){
 if(busy||!stream)return;
 busy=true;updateUI();
 statusEl.textContent=`Live camera aktif — Foto ${currentPhoto+1}. Bersiap...`;
 await countdown(3);
 flash.classList.remove("active");void flash.offsetWidth;flash.classList.add("active");
 const img=capturePhoto();await img.decode().catch(()=>{});
 if(photos.length>currentPhoto)photos[currentPhoto]=img;else photos.push(img);
 renderPreviews();
 statusEl.textContent=`Foto ${currentPhoto+1} diambil. Pilih Retake atau Next.`;
 busy=false;updateUI();
}

async function startPhotobooth(){
 if(busy||!stream||sessionStarted)return;
 photos=[];currentPhoto=0;sessionStarted=true;downloadBtn.disabled=true;
 rctx.clearRect(0,0,resultCanvas.width,resultCanvas.height);renderPreviews();updateUI();
 await takeCurrentPhoto();
}
async function retakePhoto(){
 if(!sessionStarted||busy||photos.length===0)return;
 currentPhoto=photos.length-1;
 statusEl.textContent=`Retake Foto ${currentPhoto+1}...`;
 await takeCurrentPhoto();
}
async function nextPhoto(){
 const count=countPhotos();
 if(!sessionStarted||busy||photos.length===0)return;
 if(photos.length>=count){
  buildPhotostrip();sessionStarted=false;
  statusEl.textContent="Selesai! Semua foto sudah dikunci. 🎉";
  updateUI();return;
 }
 currentPhoto=photos.length;renderPreviews();updateUI();await takeCurrentPhoto();
}
function reset(){
 photos=[];currentPhoto=0;sessionStarted=false;busy=false;previewGrid.innerHTML="";
 rctx.clearRect(0,0,resultCanvas.width,resultCanvas.height);downloadBtn.disabled=true;
 statusEl.textContent='Live camera siap. Klik "Mulai Foto".';updateUI();
}

function frameDecor(ctx,x,y,w,h){
 const s=frameSelect.value;ctx.save();
 if(s==="classic"){ctx.strokeStyle="#fff";ctx.lineWidth=18;ctx.strokeRect(x+9,y+9,w-18,h-18)}
 if(s==="polaroid"){ctx.fillStyle="#f8f0dd";ctx.fillRect(x,y+h-55,w,55);ctx.fillStyle="#44372b";ctx.font="bold 22px Georgia";ctx.textAlign="center";ctx.fillText("SMILE • MEMORY",x+w/2,y+h-20)}
 if(s==="merah"){ctx.strokeStyle="#9e261f";ctx.lineWidth=24;ctx.strokeRect(x+12,y+12,w-24,h-24);ctx.fillStyle="#f4e8ce";ctx.fillRect(x+18,y+18,w-36,8);ctx.fillRect(x+18,y+h-26,w-36,8)}
 if(s==="poster"){ctx.strokeStyle="#30271f";ctx.lineWidth=16;ctx.strokeRect(x+8,y+8,w-16,h-16);ctx.fillStyle="#8d241d";ctx.fillRect(x+22,y+22,w-44,36);ctx.fillStyle="#f4e8ce";ctx.font="bold 22px Georgia";ctx.textAlign="center";ctx.fillText("KENANGAN",x+w/2,y+49)}
 if(s==="koran"){ctx.strokeStyle="#43382d";ctx.lineWidth=12;ctx.strokeRect(x+6,y+6,w-12,h-12);ctx.fillStyle="#43382d";ctx.font="bold 16px Georgia";ctx.textAlign="center";ctx.fillText("EDISI KENANGAN • INDONESIA",x+w/2,y+h-16)}
 if(s==="film"){ctx.strokeStyle="#2e2922";ctx.lineWidth=20;ctx.strokeRect(x+10,y+10,w-20,h-20);ctx.fillStyle="#d6b06b";ctx.fillRect(x+28,y+28,12,28);ctx.fillRect(x+w-40,y+28,12,28);ctx.fillRect(x+28,y+h-56,12,28);ctx.fillRect(x+w-40,y+h-56,12,28)}
 if(s==="vintage"){ctx.strokeStyle="#a66d38";ctx.lineWidth=14;ctx.strokeRect(x+7,y+7,w-14,h-14);ctx.strokeStyle="#e6cf9d";ctx.lineWidth=4;ctx.strokeRect(x+23,y+23,w-46,h-46)}
 if(s==="stamp"){ctx.strokeStyle="#7f211c";ctx.lineWidth=10;ctx.setLineDash([8,6]);ctx.strokeRect(x+7,y+7,w-14,h-14);ctx.setLineDash([]);ctx.fillStyle="#7f211c";ctx.font="bold 18px Georgia";ctx.textAlign="right";ctx.fillText("INDONESIA",x+w-25,y+h-20)}
 ctx.restore();
}

function buildPhotostrip(){
 const W=900,pW=780,pH=520,gap=28,top=140,bottom=110,n=photos.length;
 resultCanvas.width=W;resultCanvas.height=top+n*pH+(n-1)*gap+bottom;
 rctx.fillStyle="#eee0c3";rctx.fillRect(0,0,W,resultCanvas.height);
 rctx.fillStyle="#241d16";rctx.textAlign="center";rctx.font="bold 43px Georgia";rctx.fillText("PHOTOBOOTH",W/2,55);
 rctx.font="bold 25px Georgia";rctx.fillText("KENANGAN • INDONESIA",W/2,92);
 rctx.font="16px Arial";rctx.fillStyle="#665b4c";rctx.fillText("Edisi Foto Retro",W/2,118);
 photos.forEach((img,i)=>{const x=(W-pW)/2,y=top+i*(pH+gap);rctx.drawImage(img,x,y,pW,pH);frameDecor(rctx,x,y,pW,pH)});
 rctx.fillStyle="#665b4c";rctx.font="18px Georgia";rctx.fillText(new Date().toLocaleDateString("id-ID"),W/2,resultCanvas.height-42);
 downloadBtn.disabled=false;
}

downloadBtn.addEventListener("click",()=>{const a=document.createElement("a");a.download=`photobooth-retro-${Date.now()}.png`;a.href=resultCanvas.toDataURL("image/png");a.click()});
startBtn.addEventListener("click",startPhotobooth);
retakeBtn.addEventListener("click",retakePhoto);
nextBtn.addEventListener("click",nextPhoto);
resetBtn.addEventListener("click",reset);
frameSelect.addEventListener("change",()=>{if(photos.length&&!sessionStarted)buildPhotostrip()});
filterSelect.addEventListener("change",()=>{if(!sessionStarted&&photos.length)buildPhotostrip()});
photoCountSelect.addEventListener("change",()=>{if(!sessionStarted)updateUI()});
updateUI();startCamera();
