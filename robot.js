/* পড়ার টেবিলের রোবট বন্ধু: three.js দিয়ে কোডে বানানো 3D ক্যারেকটার */
import * as T from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";

export function createBuddy(host){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.outputColorSpace=T.SRGBColorSpace;
  const canvas=renderer.domElement;canvas.style.cssText="display:block;width:100%;height:100%";
  host.append(canvas);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,60);
  cam.position.set(0,.5,12);cam.lookAt(0,.22,0);

  /* চকচকে ভাব আনার জন্য ছোট একটা স্টুডিও-পরিবেশ */
  const studio=new T.Scene();
  studio.add(new T.Mesh(new T.SphereGeometry(10,32,16),new T.MeshBasicMaterial({color:0x8d93a8,side:T.BackSide})));
  [[-5,5,6,4],[6,2,3,2.5],[0,8,-2,3]].forEach(([x,y,z,s])=>{const p=new T.Mesh(new T.PlaneGeometry(s,s),new T.MeshBasicMaterial({color:0xffffff}));p.position.set(x,y,z);p.lookAt(0,0,0);studio.add(p)});
  const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(studio,.06).texture;pm.dispose();
  scene.add(new T.HemisphereLight(0xffffff,0x8890b8,.7));
  const sun=new T.DirectionalLight(0xffffff,1.1);sun.position.set(-3,4,6);scene.add(sun);

  const gloss=(color,o={})=>new T.MeshPhysicalMaterial({color,roughness:.28,clearcoat:1,clearcoatRoughness:.12,...o});
  const white=gloss(0xffffff),blue=gloss(0x3441b8),glass=gloss(0x03050d,{roughness:.08,envMapIntensity:.35}),seam=gloss(0xc5cadc);
  const cyan=new T.MeshBasicMaterial({color:0x62e4ff});
  const warm=new T.MeshBasicMaterial({color:0xffd27a});
  const mesh=(g,m,parent,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o};
  const ball=(r,m,p,x,y,z,sx=1,sy=1,sz=1)=>{const o=mesh(new T.SphereGeometry(r,48,32),m,p,x,y,z);o.scale.set(sx,sy,sz);return o};

  const bot=new T.Group();scene.add(bot);

  /* মাথা */
  const head=new T.Group();head.position.y=.78;bot.add(head);
  const R={x:1.16,y:1.04,z:1.02};
  ball(1,white,head,0,0,0,R.x,R.y,R.z);
  const onHead=(x,y,lift)=>{const z=Math.sqrt(Math.max(.02,1-(x/R.x)**2-(y/R.y)**2));return new T.Vector3(x,y,z*R.z+lift)};
  /* স্ক্রিন: মাথার গায়ে লেগে থাকা গোল-চারকোনা কাচ */
  const W=.9,H=.62,CY=-.06,N=72,RINGS=16;
  const edge=a=>{const c=Math.cos(a),s=Math.sin(a),e=2/3.4;return[W*Math.sign(c)*Math.abs(c)**e,H*Math.sign(s)*Math.abs(s)**e]};
  const pos=[],idx=[];
  for(let k=0;k<=RINGS;k++)for(let j=0;j<=N;j++){const [x,y]=edge(j/N*Math.PI*2),v=onHead(x*k/RINGS,y*k/RINGS+CY,.035);pos.push(v.x,v.y,v.z)}
  for(let k=0;k<RINGS;k++)for(let j=0;j<N;j++){const a=k*(N+1)+j,b=a+N+1;idx.push(a,b,b+1,a,b+1,a+1)}
  const sg=new T.BufferGeometry();sg.setAttribute("position",new T.Float32BufferAttribute(pos,3));sg.setIndex(idx);sg.computeVertexNormals();
  mesh(sg,glass,head);
  const rim=new T.CatmullRomCurve3(Array.from({length:N},(_,j)=>{const [x,y]=edge(j/N*Math.PI*2);return onHead(x,y+CY,.035)}),true);
  mesh(new T.TubeGeometry(rim,160,.065,12,true),blue,head);

  /* চোখ: সাধারণ আর খুশির (^ ^) দুই রকম */
  const eyes=[-1,1].map(side=>{
    const g=new T.Group();head.add(g);
    const open=ball(1,cyan,g,0,0,0,.14,.18,.025);
    const happy=mesh(new T.TorusGeometry(.14,.042,10,32,Math.PI),cyan,g,0,-.05,.02);happy.visible=false;
    return{side,g,open,happy};
  });

  /* কান */
  [-1,1].forEach(s=>{
    const ear=new T.Group();ear.position.set(s*1.12,-.02,-.05);ear.rotation.z=-s*Math.PI/2;head.add(ear);
    mesh(new T.CylinderGeometry(.36,.4,.2,48),blue,ear,0,.04,0);
    mesh(new T.CylinderGeometry(.25,.25,.08,48),white,ear,0,.16,0);
  });

  /* অ্যান্টেনার হারিকেন */
  mesh(new T.CylinderGeometry(.07,.17,.26,32),white,head,0,1.12,0);
  mesh(new T.CylinderGeometry(.17,.14,.07,32),blue,head,0,1.27,0);
  const lamp=mesh(new T.CylinderGeometry(.12,.1,.24,24),warm,head,0,1.42,0);
  [0,1,2,3].forEach(i=>{const a=i*Math.PI/2+Math.PI/4;mesh(new T.CylinderGeometry(.013,.013,.25,8),blue,head,Math.cos(a)*.122,1.42,Math.sin(a)*.122)});
  mesh(new T.ConeGeometry(.2,.13,32),blue,head,0,1.6,0);
  ball(.05,blue,head,0,1.68,0);
  const halo=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,"rgba(255,205,110,1)");g.addColorStop(1,"rgba(255,190,80,0)");x.fillStyle=g;x.fillRect(0,0,64,64);
    const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));s.position.set(0,1.42,.15);head.add(s);return s})();

  /* শরীর */
  const body=new T.Group();bot.add(body);
  const egg=[[0,-1.52],[.34,-1.5],[.56,-1.34],[.7,-1.05],[.72,-.78],[.66,-.52],[.52,-.34],[.3,-.26],[0,-.24]].map(([x,y])=>new T.Vector2(x,y));
  mesh(new T.LatheGeometry(new T.SplineCurve(egg).getPoints(48),64),white,body);
  mesh(new T.CylinderGeometry(.3,.36,.2,48),blue,body,0,-.28,0);
  mesh(new T.CylinderGeometry(.4,.52,.18,64,1,true),blue,body,0,-.43,0);
  const ring=(r,t,y,m)=>{const o=mesh(new T.TorusGeometry(r,t,12,64),m,body,0,y,0);o.rotation.x=Math.PI/2};
  ring(.595,.055,-1.28,blue);ring(.722,.008,-.82,seam);
  const thruster=ball(.3,new T.MeshBasicMaterial({color:0xaaf0ff,transparent:true,opacity:.9}),body,0,-1.51,0,1,.45,1);

  /* হাত */
  const arms=[-1,1].map(s=>{
    const a=new T.Group();a.position.set(s*.68,-.55,0);body.add(a);
    ball(.17,blue,a,0,0,0);
    const part=(r,len,m,y)=>mesh(new T.CapsuleGeometry(r,len,8,24),m,a,0,y,0);
    part(.15,.16,white,-.24);
    mesh(new T.CylinderGeometry(.185,.17,.16,32),blue,a,0,-.46,0);
    ball(.18,white,a,0,-.66,0,1,1.15,.9);
    ball(.07,white,a,-s*.15,-.62,.08,1,1.5,1);
    return{s,a};
  });

  /* নিচের ছায়া */
  const shadow=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,"rgba(30,40,90,.35)");g.addColorStop(1,"rgba(30,40,90,0)");x.fillStyle=g;x.fillRect(0,0,64,64);
    const m=mesh(new T.PlaneGeometry(1.8,.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}),scene,0,-2.05,0);return m})();

  /* আচরণ */
  const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
  let mood="idle",until=0,base="idle",glow=.4,lookX=0,lookY=0,lastPoint=0,blink=2,last=0,frame=0,clock=0;
  const onMove=e=>{
    const r=canvas.getBoundingClientRect();if(!r.width)return;
    lookX=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(innerWidth*.4)));
    lookY=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/(innerHeight*.4)));
    lastPoint=clock;
  };
  addEventListener("pointermove",onMove,{passive:true});addEventListener("pointerdown",onMove,{passive:true});
  const size=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;
    cam.position.z=Math.max(11.4,3.6/(2*Math.tan(13*Math.PI/180)*cam.aspect));cam.updateProjectionMatrix()};
  new ResizeObserver(size).observe(host);size();

  const ease=(a,b,k)=>a+(b-a)*k;
  function tick(ms){
    frame=requestAnimationFrame(tick);
    if(ms-last<30||!host.clientWidth)return;
    const dt=Math.min(.06,(ms-last)/1000);last=ms;clock+=dt;const t=still?0:clock,k=Math.min(1,dt*8);
    if(until&&clock>until){mood=base;until=0}
    const idleLook=clock-lastPoint>4;
    const lx=idleLook?Math.sin(t*.5)*.35:lookX,ly=idleLook?0:lookY;
    const sleep=mood==="sleep",joy=mood==="happy"||mood==="party";
    head.rotation.y=ease(head.rotation.y,sleep?0:lx*.55,k);
    head.rotation.x=ease(head.rotation.x,sleep?.25:mood==="sad"?.2:ly*.25,k);
    head.rotation.z=ease(head.rotation.z,mood==="sad"?.14:sleep?-.12:Math.sin(t*.9)*.025,k);
    let y=Math.sin(t*(sleep?1:2))*(sleep?.04:.09),spin=0;
    if(joy&&!still)y+=Math.abs(Math.sin(t*8))*.26;
    if(mood==="party"&&!still)spin=(1-Math.max(0,until-clock)/2.4)*Math.PI*4;
    bot.position.y=y;bot.rotation.y=spin||ease(bot.rotation.y%(Math.PI*2),lx*.18,k);
    shadow.scale.setScalar(1-y*.5);
    blink-=dt;if(blink<-.14)blink=2+Math.random()*3;
    eyes.forEach(({side,g,open,happy})=>{
      const p=onHead(side*.37+head.rotation.y*.1,CY-head.rotation.x*.12+.01,.075);
      g.position.copy(p);g.lookAt(head.localToWorld(new T.Vector3(p.x*1.5,p.y*1.3,p.z*2)));
      happy.visible=joy;open.visible=!joy;
      open.scale.y=sleep?.022:blink<0?.02:mood==="sad"?.12:.18;
    });
    arms.forEach(({s,a})=>{
      let z=s*(.22+Math.sin(t*2)*.05),x=0;
      if(mood==="party")z=s*(2.4+Math.sin(t*12)*.25);
      else if(mood==="happy")z=s*(1.5+Math.sin(t*10)*.3);
      else if(mood==="wave"&&s===1)z=2.3+Math.sin(t*10)*.35;
      else if(mood==="sad"){z=s*.08;x=.15}
      a.rotation.z=ease(a.rotation.z,z,k);a.rotation.x=ease(a.rotation.x,x,k);
    });
    const flame=(sleep?.15:joy?1:glow)*(1+Math.sin(t*9)*.06);
    warm.color.setRGB(1,.62+.28*flame,.25+.4*flame).multiplyScalar(.45+.55*flame);
    halo.scale.setScalar(.25+flame*.95);halo.material.opacity=.25+flame*.65;
    lamp.scale.setScalar(1+flame*.08);
    thruster.material.opacity=.65+Math.sin(t*6)*.2;
    renderer.render(scene,cam);
  }
  frame=requestAnimationFrame(tick);

  return{
    /* mood: idle, wave, happy, sad, party, sleep। seconds দিলে পরে আগের অবস্থায় ফেরে */
    set(name,seconds){if(seconds){mood=name;until=clock+seconds}else{base=mood=name;until=0}},
    /* হারিকেনের আলো 0 থেকে 1 */
    glow(x){glow=.2+.8*Math.max(0,Math.min(1,x))},
    get mood(){return mood}
  };
}
