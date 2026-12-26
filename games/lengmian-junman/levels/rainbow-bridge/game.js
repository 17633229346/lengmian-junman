// 彩虹桥：蛋白粉、锻炼值、腹肌弱点和红桥联姻。数值按第三章与公共首领接口。
const canvas=document.createElement('canvas')
canvas.width=1280;canvas.height=720
const canvasStyle=document.createElement('style')
canvasStyle.textContent='canvas{display:block;position:absolute;left:50%;top:50%;width:min(100vw,177.7778dvh);aspect-ratio:16/9;transform:translate(-50%,-50%);outline:none}@media(orientation:portrait){canvas{width:min(100dvh,177.7778vw);transform:translate(-50%,-50%) rotate(90deg)}}'
document.head.append(canvasStyle)
document.body.style.cssText='margin:0;overflow:hidden;background:#17112a;touch-action:none;user-select:none'
document.body.append(canvas)
const ctx=canvas.getContext('2d')

const {abs,min,max,cos,sin,PI,hypot,round}=Math
const clamp=(x,a,b)=>max(a,min(x,b))
const sign=x=>x<0?-1:1
const W=1280,H=720,FLOOR=560
const CHAPTER=3
const HP_SCALE=1.45
const ATK_BONUS=CHAPTER-1
const MINION_HP=round(54*HP_SCALE)
const MINION_ATK=9+ATK_BONUS
const MINION_SPEED=116
const HEAVY_ATK=18+ATK_BONUS
const DASH_ATK=16+ATK_BONUS
const SHOT_ATK=8+ATK_BONUS
const PROTEIN_HEAL=25
const MARRY_HEAL=5
const BARS=[480,600,600]
const FORM_NAME=['蓝桥','红桥','紫桥']
const FORM_COLOR=['#3d7dff','#e23b4a','#9b4dff']
const FORM_DARK=['#1d3f99','#8d1d2c','#5a2499']

const art={}
const assets=Object.entries({...Object.fromEntries(Object.entries(level.assets).map(([name,src])=>[name.replace(/\.(png|webp|jpg)$/,''),src])),portrait:fighter.image}).map(async([name,src])=>{
  const im=art[name]=new Image()
  im.src=src
  await im.decode()
})
const heroFrames=[
  [94,7,155,306],[370,20,205,293],[667,80,226,233],[988,6,212,300],
  [21,325,270,290],[378,330,196,285],[652,332,261,283],[1016,329,189,286],
  [43,639,256,291],[370,642,224,288],[647,636,269,294],[997,622,185,308],
  [34,946,263,249],[318,955,305,243],[650,950,273,295],[987,941,218,304]
]
const touch=navigator.maxTouchPoints>0
const keys={ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',Space:'jump',KeyW:'jump',ArrowUp:'jump',KeyJ:'jab',KeyU:'punch',KeyI:'kick',KeyO:'step',KeyK:'field',KeyF:kit.counter==='lasso'?'lasso':'tooth',Escape:'pause',KeyP:'pause',Enter:'accept'}
const heldKeys=new Set(),pointers=new Map(),down=new Map()
let buttons=[]

let me,boss,foes,cans,shots,waves,bits,fx,labels
let mode,paused,clock,shake,banner,bannerT,intro
let skills,marriage,train,strong,poseT,openT,spawned,bride

function solid(x){
  if(x<70||x>1210)return false
  const cracks=boss?boss.bar-1:0
  if(cracks>=1&&x>430&&x<530)return false
  if(cracks>=2&&x>760&&x<870)return false
  return true
}
function nearestSolid(x){
  if(solid(x))return x
  for(let d=8;d<700;d+=8){
    if(solid(x-d))return x-d
    if(solid(x+d))return x+d
  }
  return 200
}
function say(who,text,life=1.6){
  who.line=text;who.lineT=life
}
function pop(x,y,text,color='#fff9e8'){
  labels.push({x,y,text,color,life:.8})
}
function burst(x,y,color,n=18){
  for(let i=0;i<n;i++)fx.push({x,y,vx:(Math.random()-.5)*280,vy:-Math.random()*220,life:.35+Math.random()*.25,color})
}
function note(text,life=2.2){
  banner=text;bannerT=life
}

function makeMinion(x,female){
  return {kind:'minion',x,z:0,h:103,hp:MINION_HP,max:MINION_HP,dir:-1,stun:0,flash:0,female:!!female,carry:true,cool:.4,line:'',lineT:0,elite:false}
}
function makeCan(x,z=0,fall=false){
  return {kind:'can',x,z,h:36,hp:1,vy:fall?-40:0,fall,held:false}
}
function resetFight(){
  me={x:180,z:0,dir:1,vz:0,dx:0,jumps:0,immune:0,stun:0}
  boss=level.boss(...BARS)
  Object.assign(boss,{kind:'boss',x:980,z:0,h:220,max:BARS[0],dir:-1,stun:0,flash:0,phase:'intro',t:0,speed:72,rate:1,elite:true,line:'protein',lineT:2,pose:false,open:false,drink:0,scale:1.08,combo:0,cycle:0})
  foes=[]
  cans=[]
  shots=[]
  waves=[]
  bits=[]
  fx=[]
  labels=[]
  marriage=null
  bride=null
  train=0
  strong=false
  poseT=3.2
  openT=0
  spawned=0
  clock=0
  shake=0
  intro=2.4
  paused=false
  mode='play'
  banner='彩虹桥 · 蓝桥'
  bannerT=2.4
  spawnOpening()
  bindSkills()
}
function spawnOpening(){
  foes.push(makeMinion(420,false),makeMinion(560,true),makeMinion(700,false))
  spawned=3
  cans.push(makeCan(500),makeCan(640))
}
function spawnHelpers(){
  if(spawned>=8)return
  const female=boss.bar===2||spawned%2===1
  foes.push(makeMinion(boss.x-140,female))
  spawned++
  if(spawned<8&&boss.bar>=2){
    foes.push(makeMinion(boss.x-220,boss.bar===2))
    spawned++
  }
}
function bindSkills(){
  skills=level.skills.realtime({
    level,me,
    axis:()=>+heldKeys.has('right')-+heldKeys.has('left'),
    held:key=>heldKeys.has(key),
    lift,hit:onHit,stagger:(e,t)=>{e.stun=max(e.stun||0,t)},
    alive:()=>living(),
    floor:FLOOR,width:W,
    get foes(){return living()},
    get boss(){return boss},
    eligible:e=>e.hp>0,
    events:{
      pop,burst,effect(){},sound(){},ripple(){},quake:n=>{shake=max(shake,n)},
      field(){note('动漫力场')},
      phase(){}
    },
    colors:{mint:'#63ffcb',gold:'#ffe047',cream:'#fff9e8'}
  })
}
function living(){
  const list=foes.filter(e=>e.hp>0)
  if(boss&&boss.hp>0&&boss.phase!=='intro'&&boss.phase!=='defeated'&&boss.phase!=='transform')list.push(boss)
  if(bride&&bride.hp>0)list.push(bride)
  for(const can of cans)if(can.hp>0&&!can.held)list.push(can)
  return list
}
function lift(body,dt){
  body.vz=(body.vz||0)-2200*dt
  body.z=(body.z||0)+body.vz*dt
  if(body.z<=0&&solid(body.x)){
    body.z=0;body.vz=0;body.jumps=0
  }
  if(body.z<-220){
    body.x=nearestSolid(body.x)
    body.z=0;body.vz=0;body.jumps=0
    if(body===me)hurt(MINION_ATK,1,null)
  }
  body.x=clamp(body.x,80,1200)
}
function onHit(enemy,move){
  if(!enemy||enemy.hp<=0)return
  if(enemy.kind==='can'){
    smashCan(enemy)
    return
  }
  if(enemy===boss){
    hitBoss(move)
    return
  }
  if(!skills.connect(move,enemy))return
  enemy.flash=.12
  if(enemy.hp<=0){
    burst(enemy.x,FLOOR-40,'#f2c14e',22)
    if(enemy===bride)endMarriage(false)
    foes=foes.filter(e=>e.hp>0)
  }
}
function hitBoss(move){
  if(marriage&&bride&&bride.hp>0){
    if(!skills.connect(move,bride))return
    bride.flash=.12
    pop(bride.x,FLOOR-150,'挡住了','#ffd0dc')
    if(bride.hp<=0)endMarriage(false)
    return
  }
  const nearAbs=me.z<150&&abs(me.x-boss.x)<150
  const weak=(boss.pose||boss.open)&&nearAbs
  if(!weak){
    if(move.attack.hit.has(boss))return
    move.attack.hit.add(boss)
    train=min(100,train+12)
    boss.flash=.1
    say(boss,'yeah',1.1)
    pop(boss.x,FLOOR-boss.h-20,'锻炼 +12','#ffd36a')
    if(train>=100)earlyForm()
    return
  }
  if(!skills.connect(move,boss))return
  boss.flash=.12
  say(boss,'yeah',1.2)
  shake=max(shake,move.heavy?7:3)
  if(boss.hp<=0){
    boss.phase='defeated';boss.t=0;boss.pose=false
    note('紫桥崩解')
    return
  }
  if(boss.bar>1&&boss.hp===BARS[boss.bar-1]&&boss.phase!=='transform')beginForm(false)
}
function earlyForm(){
  train=0
  strong=true
  if(boss.bar>=BARS.length){
    boss.rate=1.35;boss.speed=150
    note('锻炼值涨满 · 紫桥狂暴')
    say(boss,'yeah',1.6)
    return
  }
  boss.hp=0
  const bars=BARS
  boss.hp=bars[boss.bar]
  boss.bar++
  beginForm(true)
}
function beginForm(early){
  const i=boss.bar-1
  boss.max=BARS[i]
  boss.phase='transform';boss.t=0
  boss.pose=false;boss.open=false
  boss.scale=i===0?1.08:i===1?1.12:1.28
  boss.h=i===2?250:220
  boss.cycle=0
  boss.speed=(i===0?72:i===1?148:120)*(strong?1.2:1)
  boss.rate=(i===0?1:i===1?1.25:1.15)*(strong?1.2:1)
  train=0
  marriage=null
  if(bride){bride.hp=0;bride=null}
  note((early?'锻炼值涨满 · ':'')+FORM_NAME[i]+(strong?' · 强化':''))
  say(boss,'yeah',1.5)
  burst(boss.x,FLOOR-80,FORM_COLOR[i],40)
  spawnHelpers()
  if(i===1){
    if(!foes.some(e=>e.hp>0&&e.female)){
      foes.push(makeMinion(boss.x-160,true))
      spawned=min(8,spawned+1)
    }
    marriage={wait:2.4,active:false,tried:false}
  }
}
function smashCan(can){
  if(can.hp<=0)return
  can.hp=0
  burst(can.x,FLOOR-can.z-20,FORM_COLOR[0],16)
  pop(can.x,FLOOR-70,'打碎','#9ad0ff')
  missProtein()
}
function stealCan(can){
  if(can.hp<=0||can.held)return
  can.hp=0;can.held=true
  pop(me.x,FLOOR-150,'抢走蛋白粉','#9ad0ff')
  missProtein()
}
function missProtein(){
  if(!boss||boss.phase==='defeated')return
  boss.open=true
  openT=2.4
  boss.speed=max(40,boss.speed*.55)
  say(boss,'protein',1.4)
  note('没喝到蛋白粉 · 破绽')
}
function drinkCan(can){
  can.hp=0
  boss.hp=min(boss.max,boss.hp+PROTEIN_HEAL)
  boss.drink=4
  boss.speed=(boss.bar===1?72:boss.bar===2?148:120)*(strong?1.2:1)
  say(boss,'protein',1.3)
  pop(boss.x,FLOOR-boss.h-10,'+'+PROTEIN_HEAL,'#63ffcb')
}
function hurt(amount,dir,source){
  if(mode!=='play'||me.immune>0||debug?.invincible)return
  const dealt=skills.defend(amount)
  level.player.hp=max(0,level.player.hp-dealt)
  me.stun=.28;me.immune=.7
  me.x=clamp(me.x-dir*36,80,1200)
  skills.remember(dir)
  if(source)skills.provoke(source)
  pop(me.x,FLOOR-160,'-'+dealt,'#ff4265')
  if(level.player.hp<=0){
    mode='lost'
    level.lose()
  }
}
function startMarriage(){
  if(!marriage||marriage.tried)return
  marriage.tried=true
  const girl=foes.find(e=>e.hp>0&&e.female)
  if(!girl){
    boss.open=true;openT=2.2
    note('联姻失败 · 破绽')
    say(boss,'protein',1.2)
    return
  }
  bride=girl
  foes=foes.filter(e=>e!==girl)
  bride.kind='bride'
  bride.carry=false
  marriage.active=true
  marriage.heal=1.2
  say(bride,'夫君，身体要紧',4.2)
  note('联姻 · 先打倒挡在前面的小兵')
}
function endMarriage(silent){
  if(bride)bride=null
  if(marriage)marriage.active=false
  if(!silent)note('婚约解除')
}

function tickMinion(e,dt){
  e.stun=max(0,e.stun-dt)
  e.flash=max(0,e.flash-dt)
  e.lineT=max(0,e.lineT-dt)
  if(e.stun>0||e.hp<=0)return
  const slow=skills.field>0?.2:1
  if(e.carry&&boss&&boss.phase!=='defeated'){
    e.dir=sign(boss.x-e.x)
    e.x+=e.dir*MINION_SPEED*dt*slow
    if(abs(e.x-boss.x)<70){
      e.carry=false
      cans.push(makeCan(e.x))
    }
  }else{
    e.dir=sign(me.x-e.x)
    e.x+=e.dir*MINION_SPEED*dt*slow
    e.cool-=dt
    if(e.cool<=0&&abs(e.x-me.x)<48&&abs(me.z-e.z)<50){
      hurt(MINION_ATK,e.dir,e)
      e.cool=1.1
    }
  }
  e.x=clamp(e.x,90,1190)
}
function tickBride(dt){
  if(!bride||bride.hp<=0)return
  bride.flash=max(0,bride.flash-dt)
  bride.lineT=max(0,bride.lineT-dt)
  const stand=boss.x+boss.dir*110
  bride.dir=sign(me.x-boss.x)||boss.dir
  bride.x+=(stand-bride.x)*min(1,dt*6)
  if(marriage){
    marriage.heal-=dt
    if(marriage.heal<=0){
      boss.hp=min(boss.max,boss.hp+MARRY_HEAL)
      marriage.heal=2.4
      pop(boss.x,FLOOR-boss.h,'+'+MARRY_HEAL,'#ffd0dc')
    }
  }
}
function tickBoss(dt){
  const b=boss
  if(!b||b.phase==='defeated'){
    if(b&&b.phase==='defeated'){
      b.t+=dt
      if(b.t>.9&&mode==='play'){
        mode='won'
        level.win()
      }
    }
    return
  }
  b.flash=max(0,b.flash-dt)
  b.lineT=max(0,b.lineT-dt)
  b.stun=max(0,b.stun-dt)
  if(b.lineT<=0&&b.phase!=='pose')say(b,'protein',1.5)
  if(b.phase==='intro'){
    b.t+=dt
    if(b.t>1.1){b.phase='stalk';b.t=0}
    return
  }
  if(b.phase==='transform'){
    b.t+=dt
    if(b.t>1){b.phase='stalk';b.t=0;poseT=2.6}
    return
  }
  if(b.stun>0)return
  const slow=skills.field>0?.2:1
  const step=dt*slow
  b.t+=step*b.rate
  if(openT>0){
    openT-=step
    if(openT<=0){
      b.open=false
      b.speed=(b.bar===1?72:b.bar===2?148:120)*(strong?1.2:1)
    }
  }
  poseT-=step
  if(marriage&&!marriage.tried){
    marriage.wait-=step
    if(marriage.wait<=0)startMarriage()
  }
  if(b.phase==='pose'){
    b.pose=true
    if(b.t>2.1){b.pose=false;b.phase='stalk';b.t=0;poseT=3.2}
    return
  }
  if(poseT<=0&&b.phase==='stalk'){
    b.phase='pose';b.t=0;b.pose=true
    say(b,'yeah',1.7)
    return
  }
  const can=cans.find(c=>c.hp>0&&!c.held)
  if(can&&b.phase==='stalk'&&b.drink<=0){
    b.dir=sign(can.x-b.x)
    b.x+=b.dir*b.speed*step
    if(abs(b.x-can.x)<46)drinkCan(can)
    b.x=clamp(b.x,140,1140)
    return
  }
  b.drink=max(0,b.drink-step)
  if(b.phase==='stalk'){
    b.dir=sign(me.x-b.x)||-1
    b.x+=b.dir*b.speed*step
    b.x=clamp(b.x,140,1140)
    if(b.t>1.15/b.rate){
      b.t=0
      chooseAttack()
    }
    return
  }
  if(b.phase==='punch'){
    if(b.t>.45&&!b.struck){
      b.struck=true
      if(abs(me.x-b.x)<130&&me.z<90)hurt(HEAVY_ATK,b.dir,b)
      shake=8
    }
    if(b.t>.85){b.phase='stalk';b.t=0;b.struck=false}
    return
  }
  if(b.phase==='slam'){
    if(b.t>.5&&!b.struck){
      b.struck=true
      waves.push({x:b.x,dir:1,life:.7,hit:false},{x:b.x,dir:-1,life:.7,hit:false})
      shake=10
    }
    if(b.t>1){b.phase='stalk';b.t=0;b.struck=false}
    return
  }
  if(b.phase==='dash'){
    b.x+=b.dir*(b.bar===3?420:380)*step
    b.x=clamp(b.x,140,1140)
    if(!b.struck&&abs(me.x-b.x)<70&&me.z<80){
      b.struck=true
      hurt(DASH_ATK,b.dir,b)
    }
    if(b.t>.42){b.phase=b.bar>=2&&b.combo<2?'combo':'stalk';b.t=0;b.struck=false}
    return
  }
  if(b.phase==='combo'){
    if(b.t>.18&&!b.struck){
      b.struck=true
      b.combo++
      if(abs(me.x-b.x)<110&&me.z<80)hurt(DASH_ATK,b.dir,b)
    }
    if(b.t>.32){
      b.struck=false;b.t=0
      b.phase=b.combo>=3?'stalk':'combo'
      if(b.phase==='stalk')b.combo=0
    }
    return
  }
  if(b.phase==='throw'){
    if(b.t>.35&&!b.struck){
      b.struck=true
      shots.push({x:b.x,z:90,vx:b.dir*340,vz:80,life:2})
    }
    if(b.t>.7){b.phase='stalk';b.t=0;b.struck=false}
    return
  }
}
function chooseAttack(){
  const b=boss
  b.struck=false
  b.combo=0
  b.cycle=(b.cycle||0)+1
  if(b.bar===1)b.phase=b.cycle%2?'slam':'punch'
  else if(b.bar===2)b.phase=['dash','combo','throw'][b.cycle%3]
  else b.phase=['slam','dash','slam'][b.cycle%3]
  if(b.bar===3&&Math.random()<.55)cans.push(makeCan(160+Math.random()*960,280,true))
  b.dir=sign(me.x-b.x)||-1
}
function tickWorld(dt){
  if(mode!=='play'||paused)return
  clock+=dt
  intro=max(0,intro-dt)
  bannerT=max(0,bannerT-dt)
  shake=max(0,shake-dt*18)
  skills.tick(dt)
  if(!solid(me.x)&&me.z<=0)me.vz=min(me.vz,-40)
  for(const can of cans){
    if(can.hp<=0)continue
    if(can.fall){
      can.vy-=900*dt
      can.z+=can.vy*dt
      if(can.z<=0){
        can.z=0;can.fall=false
        if(abs(can.x-me.x)<40&&me.z<40)hurt(SHOT_ATK,sign(me.x-can.x)||1,boss)
      }
    }
    if(!can.fall&&abs(can.x-me.x)<34&&me.z<30)stealCan(can)
  }
  cans=cans.filter(c=>c.hp>0)
  for(const e of foes)tickMinion(e,dt)
  foes=foes.filter(e=>e.hp>0)
  tickBride(dt)
  tickBoss(dt)
  for(const s of shots){
    s.life-=dt
    s.vy=(s.vz||0)-600*dt
    s.x+=s.vx*dt
    s.z+=s.vy*dt
    if(s.z<20&&abs(s.x-me.x)<36&&me.z<50){
      hurt(SHOT_ATK,sign(s.vx),boss)
      s.life=0
    }
  }
  shots=shots.filter(s=>s.life>0&&s.z>-20)
  for(const w of waves){
    w.life-=dt
    w.x+=w.dir*420*dt
    if(!w.hit&&abs(w.x-me.x)<40&&me.z<36){
      w.hit=true
      hurt(HEAVY_ATK,w.dir,boss)
    }
  }
  waves=waves.filter(w=>w.life>0)
  for(const p of fx){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt}
  fx=fx.filter(p=>p.life>0)
  for(const p of labels){p.life-=dt;p.y-=28*dt}
  labels=labels.filter(p=>p.life>0)
}

function paint(fill,stroke,w=3){
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
}
function oval(x,y,a,b,f,s,w){ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,PI*2);paint(f,s,w)}
function rect(x,y,w,h,f){ctx.fillStyle=f;ctx.fillRect(x,y,w,h)}
function text(v,x,y,size,f='#fff9e8',align='center'){
  ctx.font='700 '+size+'px "WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei",sans-serif'
  ctx.textAlign=align;ctx.textBaseline='middle'
  ctx.lineWidth=3;ctx.strokeStyle='#18132b';ctx.strokeText(v,x,y)
  ctx.fillStyle=f;ctx.fillText(v,x,y)
}
function move(x,y,r=0,s=1,v=s){ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(s,v)}
function end(){ctx.restore()}
function poly(pts,f,s,w,closed=true){
  ctx.beginPath();ctx.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1])
  if(closed)ctx.closePath()
  paint(f,s,w)
}
function line(pts,s,w){poly(pts,null,s,w,false)}
function ribbon(x,y,w,h,bg,edge='#18132b'){
  poly([x+10,y,x+w,y,x+w-10,y+h,x,y+h],bg,edge,4)
}
function star(x,y,r,n,f,s,w=2){
  const v=[]
  for(let i=0;i<n*2;i++){
    const a=i*PI/n,l=i%2?r*.37:r
    v.push(x+sin(a)*l,y-cos(a)*l)
  }
  poly(v,f,s,w)
}
function chevron(x,y,color,scale=1){
  move(x,y,0,scale)
  poly([-11,-17,0,-17,14,0,0,17,-11,17,2,0],color,'#18132b',3);end()
}
function hit(x,y,w,h,key){buttons.push({x,y,w,h,key})}
function uiText(v,x,y,size,f='#fff9e8',w=0,limit=900,align='center'){
  ctx.font='1000 '+size+'px "WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei",sans-serif'
  ctx.textAlign=align;ctx.textBaseline='middle'
  if(w){ctx.lineWidth=w;ctx.strokeStyle='#18132b';ctx.strokeText(v,x,y,limit)}
  ctx.fillStyle=f;ctx.fillText(v,x,y,limit)
}
function bubble(who,x,y){
  if(!who||!who.line||who.lineT<=0)return
  ctx.save()
  ctx.font='700 22px "WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei",sans-serif'
  const w=max(78,ctx.measureText(who.line).width+28)
  const h=38
  const bx=clamp(x,w/2+10,W-w/2-10)
  const by=clamp(y,h/2+118,H-h/2-8)
  ctx.fillStyle='#fff9e8'
  ctx.strokeStyle='#18132b'
  ctx.lineWidth=3
  ctx.beginPath()
  ctx.roundRect(bx-w/2,by-h/2,w,h,10)
  ctx.fill();ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(bx-8,by+h/2-1);ctx.lineTo(bx,by+h/2+10);ctx.lineTo(bx+8,by+h/2-1)
  ctx.closePath();ctx.fill();ctx.stroke()
  ctx.fillStyle='#18132b'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(who.line,bx,by)
  ctx.restore()
}
function drawSprite(img,x,y,h,dir=1,flip=false){
  if(!img||!img.width)return
  const w=img.width*h/img.height
  ctx.save()
  ctx.translate(x,y)
  ctx.scale((flip?-dir:dir),1)
  ctx.drawImage(img,-w/2,-h,w,h)
  ctx.restore()
}
function strokeLine(points,color,width){
  ctx.beginPath();ctx.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke()
}
function drawBoss(){
  const b=boss
  if(!b)return
  const img=art[['boss-blue','boss-red','boss-purple'][b.bar-1]]
  const x=b.x,y=FLOOR-b.z
  const h=(b.bar===3?392:348)*b.scale*(b.phase==='transform'?1.04:1)
  ctx.save()
  if(b.flash>0)ctx.globalAlpha=.72
  drawSprite(img,x,y,h,b.dir)
  ctx.restore()
  if(b.pose){
    const top=y-h*0.72
    ctx.strokeStyle='#ffe047';ctx.lineWidth=4
    ctx.strokeRect(x-46,top,92,h*0.22)
    text('腹肌弱点',x,top-16,16,'#ffe047')
  }
}
function drawHero(){
  const x=me.x,y=FLOOR-me.z
  const moving=skills&&skills.running
  const n=moving?4:0
  if(run.hero==='maigei'&&art.maigei){
    const s=.68
    ctx.save();ctx.translate(x,y);ctx.scale(-me.dir*s,s)
    ctx.drawImage(art.maigei,(n%4)*256,Math.floor(n/4)*256,256,256,-128,-250,256,256)
    ctx.restore()
  }else if(run.hero==='lengmian-junman'&&art.hero){
    const [u,v,w,h]=heroFrames[n]
    const s=.546
    ctx.save();ctx.translate(x,y);ctx.scale(me.dir*s,s)
    ctx.drawImage(art.hero,u,v,w,h,-w/2,-h+7,w,h)
    ctx.restore()
  }else{
    const flower=run.hero==='qiao-bu-re',coat=flower?'#30283b':'#576fdc'
    const stride=moving?28:12
    const s=.546
    ctx.save();ctx.translate(x,y);ctx.scale(me.dir*s,s)
    for(const side of [-1,1]){
      const foot=side*(stride+18)
      strokeLine([side*18,-106,foot,-12],'#18132b',39)
      strokeLine([side*18,-106,foot,-12],flower?'#657991':'#38304b',31)
      oval(foot+6,-10,26,12,'#fff9e8','#18132b',4)
    }
    oval(0,-139,51,61,coat,'#18132b',5)
    for(const side of [-1,1]){
      const dx=side>0?58:-48,dy=-128
      strokeLine([side*34,-164,dx,dy],'#18132b',34)
      strokeLine([side*34,-164,dx,dy],coat,25)
      oval(dx,dy,18,18,'#ffdaa6','#18132b',4)
    }
    const [cx,cy,size]=fighter.crop
    ctx.save();oval(0,-229,62,62,'#fff9e8','#18132b',7);ctx.clip()
    if(art.portrait)ctx.drawImage(art.portrait,cx,cy,size,size,-62,-291,124,124)
    ctx.restore();ctx.restore()
  }
  if(skills.tooth){
    oval(skills.tooth.x,FLOOR-skills.tooth.z-40,16,10,'#fff','#18132b',2)
  }
}
function drawMinion(e){
  const y=FLOOR-e.z
  const h=e.kind==='bride'?172:156
  ctx.save()
  if(e.flash>0)ctx.globalAlpha=.65
  if(e.kind==='bride'&&art.bride&&art.bride.width){
    drawSprite(art.bride,e.x,y,h,e.dir)
  }else if(art.minions&&art.minions.width){
    const half=art.minions.width/2
    const sx=e.female?half:0
    const w=half*h/art.minions.height
    ctx.translate(e.x,y)
    ctx.scale(e.dir,1)
    ctx.drawImage(art.minions,sx,0,half,art.minions.height,-w/2,-h,w,h)
  }
  ctx.restore()
}
function drawCan(can){
  const y=FLOOR-can.z
  if(art['protein-can'])drawSprite(art['protein-can'],can.x,y+4,58,1)
  else{
    ctx.fillStyle=FORM_COLOR[boss?boss.bar-1:0]
    ctx.fillRect(can.x-18,y-52,36,52)
  }
  if(can.fall)text('落下的蛋白粉',can.x,y-78,13,'#fff4c8')
}
function drawBubbles(){
  if(boss)bubble(boss,boss.x,FLOOR-boss.z-(boss.bar===3?418:372)*boss.scale)
  for(const e of foes)bubble(e,e.x,FLOOR-e.z-178)
  if(bride&&bride.hp>0)bubble(bride,bride.x,FLOOR-bride.z-198)
}
function drawBridge(){
  const i=(boss?.bar||1)-1
  if(art.bg&&art.bg.width)ctx.drawImage(art.bg,0,0,W,H)
  else rect(0,0,W,H,'#efcb94')
  ctx.fillStyle=FORM_COLOR[i]+'33'
  ctx.fillRect(70,FLOOR-10,1140,28)
  if(boss&&boss.bar>1){
    const gaps=boss.bar>2?[[430,530],[760,870]]:[[430,530]]
    for(const [a,b] of gaps){
      ctx.fillStyle='#1a120ccc'
      ctx.beginPath()
      ctx.moveTo(a,FLOOR-8)
      ctx.lineTo(a+18,FLOOR+18)
      ctx.lineTo((a+b)/2,FLOOR+6)
      ctx.lineTo(b-16,FLOOR+22)
      ctx.lineTo(b,FLOOR-6)
      ctx.lineTo(b-10,FLOOR+36)
      ctx.lineTo(a+12,FLOOR+34)
      ctx.closePath();ctx.fill()
    }
  }
}
function drawHud(){
  const p=level.player
  move(25,22)
  ribbon(45,4,298,84,'#18132b')
  ribbon(61,39,267,22,'#4e3253')
  if(p.hp)ribbon(61,39,267*p.hp/p.maxHp,22,p.hp<30?'#ff4265':'#63ffcb',null)
  ribbon(62,67,242,12,'#4b3852')
  if(skills?.field||p.energy)ribbon(62,67,242*(skills?.field?skills.field/6:p.energy/100),12,skills?.field?'#73eaff':'#ffe047',null)
  uiText(level.character.name+' Lv.'+p.level,110,21,20,'#fff9e8',0,121,'left')
  uiText(p.hp+' / '+p.maxHp,309,21,18,'#fff9e8',0,98,'right')
  star(56,47,66,13,'#ffe047','#18132b',4)
  oval(56,47,50,50,'#ff9a33','#18132b',5);ctx.clip()
  if(art.portrait&&fighter.crop){
    const [x,y,w]=fighter.crop
    ctx.drawImage(art.portrait,x,y,w,w,5,-3,102,102)
  }
  end()
  if(skills?.field)uiText('力场  '+skills.field.toFixed(1)+'s',234,127,22,'#63ffcb',6)
  if(boss){
    move(470,19)
    ribbon(0,0,674,92,'#18132b','#fff9e8')
    ribbon(13,6,128,32,FORM_COLOR[boss.bar-1],null)
    uiText('第'+boss.bar+'形态',77,22,18,'#18132b')
    uiText(FORM_NAME[boss.bar-1],210,22,24,'#fff9e8')
    uiText(boss.hp+' / '+boss.max,586,23,20,'#fff9e8')
    rect(24,46,621,16,'#52334a')
    rect(24,46,621*boss.hp/boss.max,16,FORM_COLOR[boss.bar-1])
    uiText('锻炼值',58,76,16,'#ffd36a')
    rect(108,68,360,14,'#4b3852')
    if(train)rect(108,68,360*train/100,14,'#ff9a33')
    if(marriage?.active)uiText('联姻中',560,76,16,'#ffd0dc')
    end()
  }
  oval(1220,55,30,30,'#18132b','#fff9e8',3)
  for(const x of [1209,1223])rect(x,44,7,22,'#fff9e8')
  hit(1179,16,82,82,'pause')
  if(bannerT>0)text(banner,640,128,28,'#fff9e8')
  if(intro>0){
    text('打碎或抢走蛋白粉，等他喊 yeah 秀腹肌再打',640,168,20,'#fff9e8')
  }
  for(const p of labels)text(p.text,p.x,p.y,18,p.color)
}
function skill(key,x,y,w,binding,name,col){
  const p=level.player
  const pressed=heldKeys.has(key)
  const cd=p.cd[key]||0
  const off=cd>0||key==='field'&&(skills.field||p.energy<100)
  hit(x-w/2,y-(touch?64:46),w,touch?128:92,key)
  move(x,y+(pressed?4:0),0,1,touch?1.32:1)
  ribbon(-w/2+3,-29,w-7,70,'#18132b')
  ribbon(-w/2+3,-36,w-7,70,off?'#5b536c':col)
  const desc=key==='field'?(p.energy===100?'力场就绪':'力场 '+p.energy+'%'):off&&cd?cd.toFixed(1):name
  uiText(desc,0,touch?0:8,touch?23:21,off?'#fff9e8':'#18132b',0,w-26)
  if(!touch){
    ribbon(-26,-46,52,26,'#18132b')
    uiText(binding,0,-33,16,'#fff9e8')
  }
  end()
}
function controls(){
  const g=ctx.createLinearGradient(0,575,0,720)
  g.addColorStop(0,'#0b092000');g.addColorStop(1,'#100822ef')
  rect(0,575,1280,145,g)
  const counter=kit.counter==='lasso'?'lasso':'tooth'
  const counterName=kit.counter==='lasso'?'捆绑':'回牙'
  if(touch){
    for(const [x,key,dir] of [[86,'left',-1],[222,'right',1]]){
      move(x,626,0,dir,1)
      oval(0,0,58,58,heldKeys.has(key)?'#63ffcb':'#171329db','#fff9e8',4)
      chevron(0,0,'#fff9e8',1.45);end();hit(x-68,538,136,182,key)
    }
    skill('jump',1197,638,127,'','跳跃','#63ffcb')
    skill('jab',1059,638,147,'','普攻','#ffe047')
    skill('step',920,638,127,'',kit.step.name,'#79e9ff')
    skill('kick',790,638,127,'',kit.kick.name,'#ffc06a')
    skill('punch',660,638,127,'',kit.punch.name,'#ffe191')
    skill('field',530,638,127,'','力场','#ff86b4')
    if(kit.counter)skill(counter,400,638,127,'',counterName,'#63ffcb')
  }else{
    const opts=[['left','A','←','#fff9e8'],['right','D','→','#fff9e8'],['jump','空格','跳跃','#fff9e8'],['jab','J','普攻','#ffe047'],['punch','U',kit.punch.name,'#ffdd90'],['kick','I',kit.kick.name,'#ffbf69'],['step','O',kit.step.name,'#85edff']]
    if(kit.counter)opts.push([counter,'F',counterName,'#63ffcb'])
    opts.push(['field','K','力场','#ff89ad'])
    const gap=kit.counter?124:140,start=kit.counter?144:160
    opts.forEach(([key,binding,name,col],i)=>skill(key,start+i*gap,657,123,binding,name,col))
  }
}
function modal(){
  rect(0,0,W,H,'#150c2dae')
  ribbon(293,115,694,474,'#fff9e8')
  move(640,126,-.03)
  ribbon(-242,-38,484,86,'#ffe047')
  uiText(paused?'战斗暂停':mode==='won'?'彩虹桥突破！':'这次没守住桥',0,4,40,'#18132b')
  end()
  if(paused){
    ;[
      touch?'左侧移动，点跳跃，按住普攻连击':'A / D 移动　空格跳跃　按住 J 连击',
      'U '+kit.punch.name+'　I '+kit.kick.name+'　O '+kit.step.name+'　K 动漫力场',
      '等 yeah 腹肌弱点再打，乱打会涨锻炼值',
      '打碎或抢走蛋白粉，红桥先处理联姻小兵'
    ].forEach((s,i)=>uiText(s,640,223+i*43,23,'#18132b',0,621))
  }else uiText('击败 '+level.kills+' 个敌人',640,320,24,'#18132b')
  function choice(x,key,title,color){
    ribbon(x-120,493,240,65,color)
    uiText(title,x,526,26,'#18132b')
    hit(x-120,491,240,70,key)
  }
  choice(496,'reset','从头开始','#ddd5f0')
  choice(775,'accept',paused?'继续战斗':'返回','#63ffcb')
}
function frame(){
  ctx.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0)
  buttons=[]
  ctx.lineJoin=ctx.lineCap='round'
  ctx.save()
  if(shake)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)
  drawBridge()
  for(const can of cans)drawCan(can)
  for(const e of foes)drawMinion(e)
  if(boss)drawBoss()
  if(bride&&bride.hp>0)drawMinion(bride)
  drawHero()
  drawBubbles()
  for(const s of shots){
    ctx.fillStyle='#444'
    ctx.fillRect(s.x-16,FLOOR-s.z-10,32,16)
  }
  for(const w of waves){
    ctx.strokeStyle=FORM_COLOR[boss.bar-1]
    ctx.lineWidth=6
    ctx.beginPath();ctx.arc(w.x,FLOOR-8,28,PI,0);ctx.stroke()
  }
  for(const p of fx){
    ctx.globalAlpha=max(0,p.life*2)
    ctx.fillStyle=p.color
    ctx.fillRect(p.x,p.y,6,6)
    ctx.globalAlpha=1
  }
  ctx.restore()
  drawHud()
  if(mode==='play'&&!paused)controls()
  else modal()
}
function point(e){
  const r=canvas.getBoundingClientRect()
  const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height
  const rotated=r.height>r.width
  return [1280*(rotated?v:u),720*(rotated?1-u:v)]
}
function target(e){
  const [x,y]=point(e)
  return buttons.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)?.key
}
function press(key){
  if(key==='pause'&&mode==='play'){paused=!paused;heldKeys.clear();return}
  if(mode!=='play'){
    if(key==='accept'){
      if(paused)paused=false
      else level.exit()
    }
    if(key==='reset')resetFight()
    return
  }
  if(paused)return
  if(key==='kick'){heldKeys.add('kick');skills.press('kick');return}
  if(['jab','punch','step','field','tooth','lasso','jump'].includes(key))skills.press(key)
}
function release(key){
  heldKeys.delete(key)
  if(key==='kick'&&mode==='play'&&!paused)skills.release()
}
canvas.onpointerdown=e=>{
  const k=target(e)
  if(!k)return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,k)
  if(k==='left'||k==='right'||k==='jab')heldKeys.add(k)
  press(k)
}
canvas.onpointerup=canvas.onpointercancel=e=>{
  const k=pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if(!k)return
  if(k==='left'||k==='right'||k==='jab')heldKeys.delete(k)
  release(k)
}
onkeydown=e=>{
  const k=keys[e.code]
  if(!k||e.repeat)return
  e.preventDefault()
  down.set(e.code,k)
  if(k==='left'||k==='right'||k==='jab')heldKeys.add(k)
  press(k)
}
onkeyup=e=>{
  const k=down.get(e.code)
  down.delete(e.code)
  if(!k)return
  if(k==='left'||k==='right'||k==='jab')heldKeys.delete(k)
  release(k)
}
onblur=()=>{if(mode==='play')paused=true;heldKeys.clear()}
document.onvisibilitychange=()=>{if(document.hidden)onblur()}
function resize(){
  const z=clamp(max(innerWidth,innerHeight)*devicePixelRatio/1280,1,2)
  canvas.width=round(1280*z);canvas.height=round(720*z)
}
let previous
function loop(now){
  const dt=min(.067,(now-(previous||now))/1000);previous=now
  const count=Math.ceil(dt*120)
  for(let i=0;i<count;i++)tickWorld(dt/count)
  frame()
  requestAnimationFrame(loop)
}

resetFight()
for(const name of ['me','boss','foes','cans','shots','mode','paused','train','marriage','bride','skills','resetFight','tickWorld','frame','press','living','startMarriage','hitBoss','beginForm','makeMinion','makeCan','endMarriage','clock','MINION_HP','MINION_ATK','BARS','art']){
  Object.defineProperty(window,name,{configurable:true,get:()=>eval(name),set:value=>{eval(name+'=value')}})
}
Promise.all(assets).then(()=>{
  onresize=resize;resize();frame();requestAnimationFrame(loop)
}).catch(err=>{
  console.error(err)
  onresize=resize;resize();frame();requestAnimationFrame(loop)
})
