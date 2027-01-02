import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {ATTRIBUTION} from 'open-anatomy-3d'

const modelUrl=new URL('../node_modules/open-anatomy-3d/models/anatomy-male.glb',import.meta.url).href

export default function LiveBodyFuel({calories,goal}:{calories:number;goal:number}){
 const host=useRef<HTMLDivElement>(null),progress=useRef(0),paused=useRef(false),reset=useRef<()=>void>(()=>{})
 const [status,setStatus]=useState('Loading bundled 3D anatomy…'),[motion,setMotion]=useState(true)
 const percent=Math.max(0,Math.min(100,Math.round(calories/Math.max(1,goal)*100)))
 progress.current=percent/100
 useEffect(()=>{
  const el=host.current;if(!el)return
  let disposed=false,frame=0,renderer:THREE.WebGLRenderer|undefined,observer:ResizeObserver|undefined,visibilityObserver:IntersectionObserver|undefined,controls:OrbitControls|undefined
  let visible=true,dirty=true
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.01,100)
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if(reduced){paused.current=true;setMotion(false)}
  const disposeScene=(root:THREE.Object3D)=>root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}})
  async function init(){
   try{
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'})
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25))
    renderer.setClearColor(0x080a0c,0)
    renderer.outputColorSpace=THREE.SRGBColorSpace
    renderer.domElement.style.cssText='width:100%;height:100%;display:block;touch-action:none'
    el!.appendChild(renderer.domElement)
    controls=new OrbitControls(camera,renderer.domElement);controls.enablePan=false;controls.enableDamping=true;controls.addEventListener('change',()=>{dirty=true})
    scene.add(new THREE.HemisphereLight(0xd9e8f6,0x23252e,2.3))
    const key=new THREE.DirectionalLight(0xdfeeff,3);key.position.set(-3,4,5);scene.add(key)
    const rim=new THREE.DirectionalLight(0x9dbccc,2.4);rim.position.set(4,3,-4);scene.add(rim)
    const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(modelUrl)
    if(disposed){disposeScene(gltf.scene);return}
    const body=gltf.scene;scene.add(body);body.updateMatrixWorld(true)
    const bounds=new THREE.Box3().setFromObject(body),height=bounds.max.y-bounds.min.y,center=bounds.getCenter(new THREE.Vector3())
    body.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));body.updateMatrixWorld(true)
    const heart=body.getObjectByName('heart'),skin=body.getObjectByName('skin'),bones=body.getObjectByName('skeleton'),vessels=body.getObjectByName('vessels')
    if(!heart||!skin||!bones||!vessels||height<=0)throw Error('Anatomy layers missing')
    const hc=new THREE.Box3().setFromObject(heart).getCenter(new THREE.Vector3())
    const pivot=new THREE.Group();pivot.position.copy(hc);scene.add(pivot);pivot.attach(heart)
    for(const n of ['muscles','nerves','joints','organs']){const o=body.getObjectByName(n);if(o)o.visible=false}
    heart.visible=true
    const apply=(o:THREE.Object3D,mat:THREE.Material,order:number)=>o.traverse(m=>{if(m instanceof THREE.Mesh){m.material=mat;m.renderOrder=order}})
    apply(skin,new THREE.MeshPhongMaterial({color:0xc3d8e3,transparent:true,opacity:.115,depthWrite:false,side:THREE.DoubleSide,shininess:90,specular:0xffffff}),4)
    apply(bones,new THREE.MeshPhongMaterial({color:0xaebdc6,transparent:true,opacity:.63,depthWrite:false,shininess:45,specular:0xdbe8ee}),1)
    const hm=new THREE.MeshPhongMaterial({color:0xe5535b,emissive:0x8f1523,emissiveIntensity:.5,shininess:28});apply(heart,hm,3)
    const vb=new THREE.Box3().setFromObject(vessels)
    const range=Math.max(.01,vb.min.distanceTo(hc),vb.max.distanceTo(hc))*1.25
    const amount={value:0},clock={value:0},origin={value:hc},extent={value:range}
    const vm=new THREE.MeshPhongMaterial({color:0xff384d,emissive:0xa51629,transparent:true,depthWrite:false})
    vm.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uProgress:amount,uTime:clock,uHeart:origin,uRange:extent})
     s.vertexShader='varying vec3 vFuelPos;\n'+s.vertexShader.replace('#include <project_vertex>','vFuelPos=(modelMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>')
     s.fragmentShader='varying vec3 vFuelPos; uniform float uProgress; uniform float uTime; uniform vec3 uHeart; uniform float uRange;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float d=length(vFuelPos-uHeart); float fuelActivation=smoothstep(d-0.02,d+0.03,uProgress*uRange)*smoothstep(0.0,0.03,uProgress); fuelActivation=mix(fuelActivation,1.0,smoothstep(0.98,1.0,uProgress)); float wave=pow(0.5+0.5*sin(d*60.0-uTime*7.0),7.0); diffuseColor.a=mix(0.025,0.94,fuelActivation); outgoingLight=mix(vec3(0.14,0.03,0.04),mix(vec3(0.76,0.03,0.06),vec3(1.0,0.45,0.38),wave),fuelActivation);\n#include <opaque_fragment>')
    };apply(vessels,vm,2)
    for(const radius of [.36,.42,.49]){const ring=new THREE.Mesh(new THREE.RingGeometry(height*radius,height*radius+.003,96),new THREE.MeshBasicMaterial({color:0xa4c5cf,transparent:true,opacity:.32,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=-.012;scene.add(ring)}
    function resize(){if(!renderer||!el)return;const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}
    observer=new ResizeObserver(resize);observer.observe(el!);resize()
    if(typeof IntersectionObserver!=='undefined'){visibilityObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true},{threshold:.05});visibilityObserver.observe(el!)}
    reset.current=()=>{if(!controls)return;const vf=THREE.MathUtils.degToRad(camera.fov)/2,hf=Math.atan(Math.tan(vf)*camera.aspect);const d=Math.max(height*.56/Math.tan(vf),(bounds.max.x-bounds.min.x)*.58/Math.tan(hf));camera.position.set(0,height*.51,d);controls.target.set(0,height*.49,0);controls.minDistance=height*.75;controls.maxDistance=height*4;controls.update();dirty=true}
    reset.current();setStatus('')
    let previous=performance.now(),elapsed=0
    function draw(now:number){
     if(disposed)return
     frame=requestAnimationFrame(draw)
     if(document.hidden||!visible||document.querySelector('#jacked-slideout-menu[aria-hidden="false"]')||document.querySelector('[role="dialog"][aria-modal="true"]:not(#jacked-slideout-menu aside)')){previous=now;return}
     if(now-previous<33)return
     const dt=Math.min(.1,(now-previous)/1000);previous=now
     const changed=Math.abs(progress.current-amount.value)>.0005
     if(paused.current&&!dirty&&!changed&&pivot.scale.x===1)return
     amount.value+= (progress.current-amount.value)*Math.min(1,dt*6)
     if(!paused.current){elapsed+=dt;const phase=elapsed%1.07;const beat=.08*Math.exp(-Math.pow((phase-.12)/.055,2))+.045*Math.exp(-Math.pow((phase-.34)/.07,2));pivot.scale.setScalar(1+beat);hm.emissiveIntensity=.38+beat*4;clock.value=elapsed}else{pivot.scale.setScalar(1);amount.value=progress.current}
     dirty=false;controls?.update();renderer?.render(scene,camera)
    }
    frame=requestAnimationFrame(draw)
   }catch{if(!disposed){setStatus('3D unavailable on this device. Calorie tracking still works.');renderer?.dispose();renderer?.domElement.remove()}}
  }
  void init()
  return()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();visibilityObserver?.disconnect();controls?.dispose();disposeScene(scene);renderer?.dispose();renderer?.domElement.remove();reset.current=()=>{}}
 },[])
 return <section className="overflow-hidden rounded-2xl border border-card-line bg-[#090b0d] text-white">
  <div className="flex items-center justify-between gap-3 p-4"><div><p className="text-xs tracking-widest text-[#a5b0b8]">JACKED / NUTRITION</p><h2 className="text-xl font-extrabold">Live Body Fuel</h2></div><strong className="text-3xl tabular-nums text-[#ff6478]">{percent}%</strong></div>
  <div className="relative mx-auto w-full max-w-lg" style={{height:'min(67vh,560px)',minHeight:320,background:'radial-gradient(ellipse,#20282e 0%,#090b0d 72%)'}}>
   <div ref={host} className="absolute inset-0"/>
   {status&&<div role="status" className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-[#b9c4cc]">{status}</div>}
   <div className="absolute right-2 top-2 flex flex-col gap-2"><button type="button" className="min-h-11 rounded-lg border border-[#41454c] bg-[#15171b] px-3 text-xs" onClick={()=>reset.current()}>Reset view</button><button type="button" className="min-h-11 rounded-lg border border-[#41454c] bg-[#15171b] px-3 text-xs" onClick={()=>{paused.current=motion;setMotion(!motion)}}>{motion?'Pause motion':'Resume motion'}</button></div>
  </div>
  <div className="px-4 pb-4"><div className="flex justify-between text-sm"><span>{Math.round(calories)} kcal logged</span><span>{Math.max(0,Math.round(goal-calories))} remaining</span></div><div className="mt-3 h-2 rounded-full bg-[#30333a]"><div className="h-2 rounded-full bg-[#ef4058] transition-all" style={{width:percent+'%'}}/></div><p className="mt-3 text-xs text-[#a5b0b8]">Drag to rotate · pinch to zoom. Circulation is a calorie-progress visual, not measured blood flow.</p><p className="mt-2 text-[10px] text-[#a5b0b8]">{ATTRIBUTION} · Materials and animation modified for JACKED · <a href="https://creativecommons.org/licenses/by/4.0/" className="underline">CC BY 4.0</a></p></div>
 </section>
}
