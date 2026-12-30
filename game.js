(() => {
"use strict";
const $ = id => document.getElementById(id);
const canvas = $("gameCanvas"), ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const SAVE_KEY = "sheru_dream_mall_save_v1";
const floorNames = ["", "Fashion World", "Diamond Palace", "Food Paradise", "Gaming Zone", "Entertainment World", "Billionaire VIP World"];
const floorColors = ["", "#8057a1", "#72549b", "#9c6744", "#416e76", "#69508e", "#94713b"];
const shopCatalog = [
  ["Fashion Boutique","👗",1,200,50],["Shoe Studio","👟",1,250,55],["Handbag House","👜",1,300,65],
  ["Accessories Hub","💍",1,250,55],["Diamond Jewels","💎",2,600,100],["Golden Watches","⌚",2,650,110],
  ["Gift Palace","🎁",2,400,80],["Pizza Planet","🍕",3,450,65],["Burger House","🍔",3,450,65],
  ["Ice Cream Bar","🍦",3,350,55],["Royal Bakery","🥐",3,400,60],["Juice Corner","🥤",3,300,50],
  ["Arcade Arena","🕹️",4,700,120],["Racing Zone","🏎️",4,800,130],["Kids Playland","🎠",4,600,100],
  ["Grand Cinema","🎬",5,1000,150],["Music Lounge","🎵",5,800,130],["Photo Studio","📸",5,650,110],
  ["VIP Lounge","👑",6,1500,250],["Royal Restaurant","🍽️",6,1300,220],["Golden Event Hall","🏆",6,1800,300]
];
const missions = [
  ["Welcome 5 customers",5,"customers"],["Earn 500 coins",500,"earned"],["Open 2 shops",2,"shops"],
  ["Build 3 shops",3,"shops"],["Serve 10 customers",10,"customers"],["Reach 75% happiness",75,"happiness"],
  ["Welcome Hathi Bhai",1,"elephant"],["Unlock Diamond Palace",2,"floor"],["Complete 5 purchases",5,"purchases"],
  ["Earn 2,000 coins",2000,"earned"],["Welcome a VIP customer",1,"vip"],["Build a food shop",1,"food"],
  ["Unlock Gaming Zone",4,"floor"],["Upgrade shops 5 times",5,"upgrades"],["Reach 80% happiness",80,"happiness"],
  ["Open Cinema Hall",1,"cinema"],["Unlock VIP World",6,"floor"],["Earn 5,000 coins",5000,"earned"],
  ["Build 20 shops",20,"shops"],["Become Billionaire Mall King",1,"victory"]
];
const initial = () => ({
  coins:500, earned:0, spent:0, customers:0, purchases:0, happiness:65,
  floor:1, unlocked:1, shops:[{type:0,level:1,profit:0}], completed:[],
  upgrades:0, vip:0, elephant:0, decorations:0, dailyDay:"", dailyStreak:0,
  sound:true, lastEventDay:"", eventCount:0, gameStarted:false
});
let state = initial();
let player = {x:500,y:490,dir:0,walk:0};
let visitors = [], particles = [], keys = {}, moveState = {x:0,y:0};
let lastTime = 0, spawnClock = 0, incomeClock = 0, toastClock = 0, zoom = 1, overview = false;
let audioCtx = null;

function toast(msg) {
  $("toast").textContent = msg;
  toastClock = 3.2;
}
function money(n){return Math.floor(n).toLocaleString("en-IN");}
function sound(freq=540,duration=.08,type="sine") {
  if(!state.sound) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o=audioCtx.createOscillator(), g=audioCtx.createGain();
    o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.06,audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);
    o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration);
  } catch(e) {}
}
function saveGame(show=true) {
  try {
    localStorage.setItem(SAVE_KEY,JSON.stringify(state));
    if(show) toast("💾 Mall progress saved on this device!");
  } catch(e) { toast("Could not save: browser storage is unavailable."); }
}
function loadGame() {
  try {
    const raw=localStorage.getItem(SAVE_KEY);
    if(!raw) return false;
    const data=JSON.parse(raw);
    if(!data || !Array.isArray(data.shops)) return false;
    state={...initial(),...data};
    return true;
  } catch(e) { return false; }
}
function spend(amount) {
  if(state.coins<amount){toast("Not enough coins! Serve customers to earn more.");sound(170,.15,"square");return false;}
  state.coins-=amount;state.spent+=amount;return true;
}
function earn(amount,reason="") {
  state.coins+=amount;state.earned+=amount;
  if(reason) toast(reason+" +"+money(amount)+" coins");
  checkMissions();updateUI();
}
function shopByType(type){return state.shops.find(s=>s.type===type);}
function countFloorShops(f){return state.shops.filter(s=>shopCatalog[s.type][2]===f).length;}
function getMissionValue(index) {
  const [name,target,kind]=missions[index];
  switch(kind){
    case "customers": return state.customers;
    case "earned": return state.earned;
    case "shops": return state.shops.length;
    case "happiness": return state.happiness;
    case "floor": return state.unlocked;
    case "purchases": return state.purchases;
    case "elephant": return state.elephant;
    case "vip": return state.vip;
    case "food": return state.shops.some(s=>shopCatalog[s.type][2]===3)?1:0;
    case "upgrades": return state.upgrades;
    case "cinema": return shopByType(15)?1:0;
    case "victory": return victoryReady()?1:0;
    default:return 0;
  }
}
function victoryReady(){
  return state.unlocked===6 && state.shops.length>=20 && state.earned>=10000 &&
    state.happiness>=90 && state.completed.filter(i=>i!==19).length>=19;
}
function checkMissions(){
  missions.forEach((m,i)=>{
    if(state.completed.includes(i)) return;
    if(getMissionValue(i)>=m[1]){
      state.completed.push(i);state.coins+=100;state.earned+=100;
      toast("🎯 Mission complete: "+m[0]+" · +100 coins!");
      sound(880,.2);
    }
  });
  if(victoryReady() && !state.completed.includes(19)){
    state.completed.push(19);state.coins+=2000;state.earned+=2000;
    showVictory();sound(950,.5,"triangle");
  }
}
function updateUI(){
  $("coins").textContent=money(state.coins);
  $("happiness").textContent=state.happiness+"%";
  $("happyText").textContent=state.happiness+"%";
  $("happyBar").style.width=state.happiness+"%";
  $("served").textContent=state.customers;
  $("shopCount").textContent=state.shops.length+" / 20";
  $("earned").textContent=money(state.earned);
  $("dailyIncome").textContent=money(state.shops.reduce((a,s)=>a+shopCatalog[s.type][4]*s.level*2,0));
  $("customerCount").textContent="Customers: "+visitors.length;
  $("floorLabel").textContent="FLOOR "+state.floor+" · "+floorNames[state.floor].toUpperCase();
  $("ownerLevel").textContent=1+Math.floor(state.earned/1000);
  renderFloorNav();
  if($("tabContent")) renderTab();
}
function renderFloorNav(){
  const nav=$("floorNav");nav.innerHTML="";
  for(let f=1;f<=6;f++){
    const b=document.createElement("button");
    b.textContent=(f<=state.unlocked?"":"🔒 ")+ "F"+f+" · "+["","Fashion","Diamonds","Food","Gaming","Cinema","VIP"][f];
    b.className=(f===state.floor?"active ":"")+(f>state.unlocked?"locked":"");
    b.disabled=f>state.unlocked;b.addEventListener("click",()=>changeFloor(f));nav.appendChild(b);
  }
}
function changeFloor(f){
  if(f>state.unlocked){const cost=f*1000;if(!spend(cost))return;state.unlocked=f;toast("🎉 "+floorNames[f]+" unlocked!");sound(720,.2);}
  state.floor=f;player.x=500;player.y=490;updateUI();render();
  saveGame(false);
}
function renderTab(){
  const area=$("tabContent"),active=document.querySelector(".tab.active")?.dataset.tab||"shops";
  if(active==="shops"){
    let html='<div class="subhead">YOUR BUSINESSES · '+state.shops.length+' OWNED</div>';
    state.shops.forEach((s,i)=>{
      const d=shopCatalog[s.type],upgradeCost=s.level*300;
      html+=`<div class="item"><div><strong>${d[1]} ${d[0]}</strong><small>Level ${s.level}/5 · Profit bank: ${money(s.profit)} 🪙</small></div><div><button data-collect="${i}">Collect</button> <button data-upgrade="${i}" ${s.level>=5?"disabled":""}>⬆ ${money(upgradeCost)}</button></div></div>`;
    });
    html+='<div class="subhead" style="margin-top:14px">SHOP CATALOGUE</div>';
    shopCatalog.forEach((d,i)=>{
      const owned=!!shopByType(i),locked=d[2]>state.unlocked;
      html+=`<div class="item"><div><strong>${d[1]} ${d[0]}</strong><small>Floor ${d[2]} · ${money(d[3])} coins · Level 1</small></div><button data-buy="${i}" ${owned||locked?"disabled":""}>${owned?"OWNED":locked?"LOCKED":"BUILD"}</button></div>`;
    });
    area.innerHTML=html;
    area.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>buildShop(+b.dataset.buy));
    area.querySelectorAll("[data-upgrade]").forEach(b=>b.onclick=()=>upgradeShop(+b.dataset.upgrade));
    area.querySelectorAll("[data-collect]").forEach(b=>b.onclick=()=>collectProfit(+b.dataset.collect));
  } else if(active==="missions"){
    area.innerHTML='<div class="subhead">20 TYCOON CHALLENGES · +100 COINS EACH</div>'+missions.map((m,i)=>{
      const val=Math.min(getMissionValue(i),m[1]),done=state.completed.includes(i);
      return `<div class="mission"><div class="mission-line"><b>${done?"✅":(i+1)+". "} ${m[0]}</b><span>${done?"DONE":Math.floor(val)+" / "+m[1]}</span></div><div class="mini-progress"><i style="width:${done?100:Math.min(100,val/m[1]*100)}%"></i></div></div>`;
    }).join("");
  } else if(active==="wallet"){
    area.innerHTML=`<div class="subhead">💰 ROYAL TREASURY</div><div class="overview-grid">
      <div><small>Current balance</small><b>${money(state.coins)}</b></div>
      <div><small>Lifetime earnings</small><b>${money(state.earned)}</b></div>
      <div><small>Total expenses</small><b>${money(state.spent)}</b></div>
      <div><small>Shop profit bank</small><b>${money(state.shops.reduce((a,s)=>a+s.profit,0))}</b></div>
    </div><p class="hint">Income is generated by open shops while customers visit. Collect each shop's profit to transfer it to your wallet.</p>
    <button id="collectAll">💰 Collect all shop profits</button>`;
    $("collectAll").onclick=()=>{let total=state.shops.reduce((a,s)=>a+s.profit,0);if(!total){toast("No banked shop profit yet.");return;}state.shops.forEach(s=>s.profit=0);earn(total,"All profits collected!");};
  } else if(active==="events"){
    const events=[["⭐ VIP Billionaire Visit","Welcome an exclusive guest",200],["👗 Fashion Festival","Celebrate your fashion floor",150],["🍔 Food Festival","Make the food court famous",150],["🕹️ Gaming Championship","Host a mall gaming event",200],["🎊 Grand Opening","Celebrate your growing mall",250]];
    area.innerHTML='<div class="subhead">SPECIAL MALL EVENTS</div><p class="hint">Events refresh each calendar day. Complete one for a bonus.</p>'+events.map((e,i)=>`<div class="item"><div><strong>${e[0]}</strong><small>${e[1]}</small></div><button data-event="${i}" ${state.eventCount>=1?"disabled":""}>JOIN · +${e[2]}</button></div>`).join("");
    area.querySelectorAll("[data-event]").forEach(b=>b.onclick=()=>startEvent(+b.dataset.event));
  }
}
function setTab(name){
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));
  renderTab();
}
function buildShop(i){
  const d=shopCatalog[i];
  if(d[2]>state.unlocked){toast("Unlock Floor "+d[2]+" first.");return;}
  if(shopByType(i)){toast("You already own this shop.");return;}
  if(!spend(d[3]))return;
  state.shops.push({type:i,level:1,profit:0});
  toast("🏬 "+d[0]+" opened!");sound(680,.16);
  checkMissions();updateUI();saveGame(false);
}
function upgradeShop(i){
  const s=state.shops[i],cost=s.level*300;
  if(s.level>=5){toast("This shop is already at maximum level.");return;}
  if(!spend(cost))return;
  s.level++;state.upgrades++;
  toast("✨ "+shopCatalog[s.type][0]+" upgraded to Level "+s.level+"!");
  checkMissions();updateUI();saveGame(false);sound(740,.13);
}
function collectProfit(i){
  const s=state.shops[i];if(!s.profit){toast("No profit to collect yet.");return;}
  const n=s.profit;s.profit=0;earn(n,"Profit collected!");saveGame(false);sound(850,.1);
}
function addParticle(x,y,text,color="#ffe18b"){particles.push({x,y,text,color,life:1});}
function serveCustomer(c){
  if(c.served)return;c.served=true;
  state.customers++;state.purchases++;
  const bonus=c.vip?200:50;
  const shop=state.shops.find(s=>shopCatalog[s.type][2]===state.floor);
  if(shop)shop.profit+=bonus;
  state.happiness=Math.min(100,state.happiness+1);
  if(c.type===0)state.elephant=1;
  if(c.vip)state.vip++;
  earn(bonus,c.vip?"VIP customer served!":"Customer served!");
  addParticle(player.x,player.y-35,"+"+bonus+" 🪙");
  visitors=visitors.filter(v=>v!==c);
  checkMissions();updateUI();sound(c.vip?900:620,.1);
}
function interact(){
  let nearest=null,dist=125;
  for(const c of visitors){const d=Math.hypot(c.x-player.x,c.y-player.y);if(d<dist){nearest=c;dist=d;}}
  if(nearest){serveCustomer(nearest);return;}
  const shop=state.shops.find(s=>shopCatalog[s.type][2]===state.floor);
  if(shop){shop.profit+=shopCatalog[shop.type][4]*shop.level;earn(10,"Shop inspection bonus!");toast("Sheru checked "+shopCatalog[shop.type][0]+". Profit added to its bank.");return;}
  toast("Move closer to a customer or an open shop to interact.");
}
function startEvent(i){
  const day=new Date().toDateString();
  if(state.lastEventDay!==day){state.lastEventDay=day;state.eventCount=0;}
  if(state.eventCount>=1){toast("Today's event has already been completed.");return;}
  const events=[["VIP Billionaire Visit",200],["Fashion Festival",150],["Food Festival",150],["Gaming Championship",200],["Grand Opening",250]];
  const [name,reward]=events[i];state.eventCount++;
  state.happiness=Math.min(100,state.happiness+3);earn(reward,name+" completed!");
  if(i===0)state.vip++;
  updateUI();saveGame(false);sound(900,.25,"triangle");
}
function dailyReward(){
  const today=new Date().toDateString();
  if(state.dailyDay===today){toast("Daily reward already collected. Come back tomorrow!");return;}
  state.dailyStreak=state.dailyStreak%7+1;state.dailyDay=today;
  const rewards=[100,150,200,300,500,750,1000],amount=rewards[state.dailyStreak-1];
  earn(amount,"🎁 Day "+state.dailyStreak+" reward!");
  if(state.dailyStreak===7){state.decorations++;toast("🌟 Day 7 bonus: Golden decoration unlocked!");}
  updateUI();saveGame(false);
}
function showModal(title,body,buttonText="GOT IT"){
  $("modalContent").innerHTML=`<h2>${title}</h2>${body}<button id="modalOK" class="primary" style="margin-top:12px">${buttonText}</button>`;
  $("modal").classList.remove("hidden");$("modalOK").onclick=()=>$("modal").classList.add("hidden");
}
function showVictory(){
  showModal("🏆 CONGRATULATIONS SHERU BHAI!",'<div style="font-size:48px;text-align:center">🦁👑🎆</div><p style="text-align:center;font-weight:900;color:#ffe6a4">YOU ARE NOW THE WORLD’S BILLIONAIRE MALL KING!</p><p>Your mall empire is complete. You built the dream!</p>');
}
function decorate(){
  if(!spend(100))return;
  state.decorations++;state.happiness=Math.min(100,state.happiness+3);
  toast("✨ Luxury decoration added! Happiness +3%");checkMissions();updateUI();saveGame(false);
}
function drawDiamond(x,y,size,color){ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle=color;ctx.fillRect(-size/2,-size/2,size,size);ctx.restore();}
function iso(x,y,z=0){return {x:500+(x-y)*.78,y:285+(x+y)*.38-z};}
function polygon(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}}
function drawMall(){
  ctx.clearRect(0,0,W,H);
  const floor=state.floor,base=floorColors[floor];
  const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,"#45345b");grad.addColorStop(1,"#171426");ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  // Isometric floor plane
  const a=iso(-390,-210),b=iso(390,-210),c=iso(390,210),d=iso(-390,210);
  polygon([a,b,c,d],"#bda8c5","#e8d8e9");
  // Tile pattern
  for(let i=-8;i<=8;i++){const p1=iso(i*48,-210),p2=iso(i*48,210);ctx.strokeStyle="#8f7e9b66";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();}
  for(let j=-4;j<=4;j++){const p1=iso(-390,j*48),p2=iso(390,j*48);ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();}
  // Back wall and glass panels
  polygon([iso(-390,-210,0),iso(390,-210,0),iso(390,-210,115),iso(-390,-210,115)],"#443052","#b99b68");
  for(let i=-330;i<=330;i+=110){const p=iso(i,-210,70);ctx.fillStyle="#8bc8d866";ctx.fillRect(p.x-38,p.y-45,76,42);ctx.strokeStyle="#d8c8e5";ctx.strokeRect(p.x-38,p.y-45,76,42);}
  // Hanging lights
  for(let i=-3;i<=3;i++){const p=iso(i*95,-145,135);ctx.strokeStyle="#d9c18a";ctx.beginPath();ctx.moveTo(p.x,p.y-40);ctx.lineTo(p.x,p.y-7);ctx.stroke();ctx.fillStyle="#ffe9ad";ctx.beginPath();ctx.arc(p.x,p.y-3,7,0,Math.PI*2);ctx.fill();}
  // Mall shop counters
  const floorShops=state.shops.filter(s=>shopCatalog[s.type][2]===floor);
  floorShops.forEach((shop,i)=>{
    const x=-250+(i%4)*165,y=-85+Math.floor(i/4)*105,p=iso(x,y);
    const d=shopCatalog[shop.type],w=92,h=46;
    // counter shadow and 2.5D counter
    polygon([{x:p.x-w/2,y:p.y},{x:p.x,y:p.y+19},{x:p.x+w/2,y:p.y},{x:p.x,y:p.y-19}],"#36243d","#24182d");
    polygon([{x:p.x-w/2,y:p.y},{x:p.x,y:p.y+19},{x:p.x,y:p.y+47},{x:p.x-w/2,y:p.y+28}],base,"#3b2948");
    polygon([{x:p.x,y:p.y+19},{x:p.x+w/2,y:p.y},{x:p.x+w/2,y:p.y+28},{x:p.x,y:p.y+47}],"#624477","#3b2948");
    polygon([{x:p.x-w/2,y:p.y-30},{x:p.x,y:p.y-49},{x:p.x+w/2,y:p.y-30},{x:p.x,y:p.y-11}],"#f1d18a","#fff0bd");
    ctx.fillStyle="#271b36";ctx.font="bold 11px Nunito";ctx.textAlign="center";ctx.fillText(d[0].length>15?d[0].slice(0,14)+"…":d[0],p.x,p.y-55);
    ctx.font="22px serif";ctx.fillText(d[1],p.x,p.y-17);
    ctx.fillStyle="#fff1c4";ctx.font="bold 9px Nunito";ctx.fillText("LV "+shop.level,p.x,p.y+40);
    if(shop.level>=5){ctx.strokeStyle="#ffe18b";ctx.lineWidth=2;ctx.strokeRect(p.x-49,p.y-35,98,27);}
  });
  // Fountains and plants
  const fountain=iso(0,135,0);
  ctx.fillStyle="#b6a0c1";ctx.beginPath();ctx.ellipse(fountain.x,fountain.y+8,58,22,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#61b8d4";ctx.beginPath();ctx.ellipse(fountain.x,fountain.y+3,49,15,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#e9c96f";ctx.fillRect(fountain.x-4,fountain.y-28,8,31);
  ctx.fillStyle="#b7eaff";ctx.beginPath();ctx.arc(fountain.x,fountain.y-31,9,0,Math.PI*2);ctx.fill();
  [-320,320].forEach(x=>{const p=iso(x,130);ctx.fillStyle="#805c3c";ctx.fillRect(p.x-5,p.y-30,10,35);ctx.fillStyle="#54a978";ctx.beginPath();ctx.arc(p.x,p.y-38,23,0,Math.PI*2);ctx.fill();ctx.fillStyle="#9dd58c";ctx.beginPath();ctx.arc(p.x-9,p.y-47,10,0,Math.PI*2);ctx.fill();});
  // Decorative golden rails
  ctx.strokeStyle="#d6b56e";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(130,460);ctx.lineTo(870,460);ctx.stroke();
  // Characters sorted by depth
  const actors=[...visitors.map(v=>({...v,isPlayer:false})),{...player,isPlayer:true}].sort((a,b)=>a.y-b.y);
  actors.forEach(actor=>drawCharacter(actor));
  // Particles
  particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.font="bold 17px Nunito";ctx.textAlign="center";ctx.fillText(p.text,p.x,p.y);ctx.globalAlpha=1;});
  // Event banner
  if(state.decorations>0){ctx.fillStyle="#ffe6a4";ctx.font="bold 12px Nunito";ctx.textAlign="right";ctx.fillText("✨ GOLDEN DECOR ×"+state.decorations,960,620);}
}
function drawCharacter(a){
  const p=iso(a.x-500,a.y-400,0),scale=a.isPlayer?1.05:.88;
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale,scale);
  // shadow
  ctx.fillStyle="#24152d66";ctx.beginPath();ctx.ellipse(0,7,20,8,0,0,Math.PI*2);ctx.fill();
  if(a.isPlayer){
    // white lion businessman mascot
    ctx.font="43px serif";ctx.textAlign="center";ctx.fillText("🦁",0,-13);
    ctx.fillStyle="#f8f3ec";ctx.beginPath();ctx.moveTo(-13,8);ctx.lineTo(13,8);ctx.lineTo(17,35);ctx.lineTo(-17,35);ctx.closePath();ctx.fill();
    ctx.fillStyle="#d8b35e";ctx.fillRect(-3,9,6,22);ctx.fillStyle="#1a1423";ctx.fillRect(-15,35,12,5);ctx.fillRect(4,35,12,5);
    ctx.fillStyle="#17131e";ctx.fillRect(-12,-18,10,4);ctx.fillRect(2,-18,10,4);
    ctx.fillStyle="#eac96e";ctx.beginPath();ctx.arc(16,12,4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#fff0b6";ctx.font="bold 10px Nunito";ctx.fillText("SHERU",0,52);
  }else{
    const faces=["🐘","🦒","🐼","🐯","🐰","🐊","🐻","🐵","🦌","🦊"];
    ctx.font="38px serif";ctx.textAlign="center";ctx.fillText(faces[a.type],0,4);
    ctx.fillStyle=a.vip?"#f1d17e":"#5b4771";ctx.fillRect(-10,7,20,16);
    if(a.vip){ctx.fillStyle="#ffe7a3";ctx.font="bold 9px Nunito";ctx.fillText("VIP",0,-30);}
  }
  ctx.restore();
}
function spawnCustomer(){
  if(visitors.length>=9)return;
  const type=Math.floor(Math.random()*10),vip=Math.random()<.13;
  const x=260+Math.random()*480,y=320+Math.random()*220;
  visitors.push({x,y,type,vip,phase:Math.random()*6.28,life:45+Math.random()*35});
  if(type===0)state.elephant=1;
  updateUI();
}
function update(dt){
  let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0)+moveState.x;
  let dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0)+moveState.y;
  const mag=Math.hypot(dx,dy);if(mag>1){dx/=mag;dy/=mag;}
  if(mag>0){
    const speed=(keys.Shift||keys.shift?260:175)*dt;
    player.x=Math.max(100,Math.min(900,player.x+dx*speed));
    player.y=Math.max(300,Math.min(620,player.y+dy*speed));
    player.dir=Math.atan2(dy,dx);player.walk+=dt*10;
  }
  visitors.forEach(v=>{
    v.phase+=dt*2.2;v.x+=Math.sin(v.phase)*12*dt;v.y+=Math.cos(v.phase*.7)*7*dt;v.life-=dt;
  });
  visitors=visitors.filter(v=>v.life>0);
  spawnClock+=dt;incomeClock+=dt;
  if(spawnClock>3.5){spawnClock=0;spawnCustomer();}
  if(incomeClock>8){
    incomeClock=0;
    const open=state.shops.filter(s=>shopCatalog[s.type][2]===state.floor);
    if(open.length && visitors.length){
      const shop=open[Math.floor(Math.random()*open.length)];
      const amount=Math.max(5,Math.round(shopCatalog[shop.type][4]*shop.level*.35));
      shop.profit+=amount;
      state.purchases++;
      state.happiness=Math.min(100,state.happiness+(Math.random()<.6?1:0));
      checkMissions();updateUI();
    }
    // Slight natural happiness drift
    if(!visitors.length)state.happiness=Math.max(40,state.happiness-0.1);
  }
  particles.forEach(p=>{p.life-=dt*1.4;p.y-=dt*22;});
  particles=particles.filter(p=>p.life>0);
  toastClock=Math.max(0,toastClock-dt);
}
function frame(t){
  const dt=Math.min(.04,(t-lastTime)/1000||.016);lastTime=t;
  if(state.gameStarted)update(dt);
  drawMall();
  requestAnimationFrame(frame);
}
function beginGame(){
  state.gameStarted=true;spawnCustomer();spawnCustomer();$("modal").classList.add("hidden");
  toast("Welcome to your mall empire, Sheru Bhai!");saveGame(false);
}
function bindHold(button,dx,dy){
  const start=e=>{e.preventDefault();moveState.x=dx;moveState.y=dy;button.setPointerCapture?.(e.pointerId);};
  const stop=()=>{moveState.x=0;moveState.y=0;};
  button.addEventListener("pointerdown",start);button.addEventListener("pointerup",stop);
  button.addEventListener("pointercancel",stop);button.addEventListener("lostpointercapture",stop);
}
document.querySelectorAll("[data-move]").forEach(b=>{
  const dir=b.dataset.move;bindHold(b,dir==="left"?-1:dir==="right"?1:0,dir==="up"?-1:dir==="down"?1:0);
});
document.addEventListener("keydown",e=>{
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();
  keys[e.key]=true;if(e.code==="Space"&&!e.repeat)interact();
});
document.addEventListener("keyup",e=>{keys[e.key]=false;});
$("interactBtn").onclick=interact;
$("runBtn").onclick=()=>{keys.Shift=!keys.Shift;$("runBtn").textContent="🏃 RUN: "+(keys.Shift?"ON":"OFF");};
$("soundBtn").onclick=()=>{state.sound=!state.sound;$("soundBtn").textContent=state.sound?"🔊":"🔇";toast("Sound "+(state.sound?"ON":"OFF"));saveGame(false);};
$("saveBtn").onclick=()=>saveGame(true);
$("dailyBtn").onclick=dailyReward;
$("decorateBtn").onclick=decorate;
$("helpBtn").onclick=()=>showModal("HOW TO PLAY",'<p>🦁 Move Sheru with WASD, arrow keys or mobile direction buttons.</p><p>🤝 Walk close to animal customers and tap INTERACT (or Space) to serve them and earn coins.</p><p>🏬 Use the Shops tab to build new businesses and upgrade existing shops.</p><p>💰 Shops generate profit over time. Collect it from the Shops or Wallet tab.</p><p>🔒 Unlock floors, finish missions, claim daily rewards and grow your mall into a billionaire empire.</p>');
$("zoomBtn").onclick=()=>{zoom=zoom===1?1.12:1;toast(zoom>1?"Zoomed view":"Normal view");};
$("overviewBtn").onclick=()=>{overview=!overview;toast(overview?"Mall overview mode":"Character view mode");};
$("modalClose").onclick=()=>$("modal").classList.add("hidden");
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.tab)));
$("modal").addEventListener("click",e=>{if(e.target===$("modal"))$("modal").classList.add("hidden");});
const originalDraw=drawMall;
// Apply camera framing without changing game-world coordinates
const baseDraw=drawMall;
drawMall=function(){
  ctx.save();
  if(zoom!==1){ctx.translate(W/2,H/2);ctx.scale(zoom,zoom);ctx.translate(-W/2,-H/2);}
  baseDraw();
  if(overview){ctx.fillStyle="#fff1c5";ctx.font="bold 13px Nunito";ctx.textAlign="left";ctx.fillText("MALL OVERVIEW · FLOOR "+state.floor,20,620);}
  ctx.restore();
};
function start(){
  const had=loadGame();
  updateUI();setTab("shops");
  $("soundBtn").textContent=state.sound?"🔊":"🔇";
  if(!had){
    showModal("👑 WELCOME, SHERU BHAI!",'<div style="font-size:54px;text-align:center">🦁</div><p>You have inherited an empty luxury mall, 500 coins and one fashion boutique.</p><p>Build your dream shopping empire, welcome animal customers, unlock six floors and become the Billionaire Mall King!</p><p><b>Tip:</b> Serve customers to earn coins. Shops also build up profit over time.</p>',"START MY MALL");
    $("modalOK").onclick=beginGame;
  }else{
    showModal("WELCOME BACK, CEO!",'<p>Your saved mall empire has been restored.</p><p>Coins: <b style="color:#ffe6a4">'+money(state.coins)+'</b> · Shops: <b>'+state.shops.length+'</b> · Unlocked floors: <b>'+state.unlocked+'</b></p>',"CONTINUE");
    $("modalOK").onclick=()=>{state.gameStarted=true;spawnCustomer();$("modal").classList.add("hidden");toast("Your mall is open again!");};
  }
  requestAnimationFrame(frame);
}
window.addEventListener("beforeunload",()=>saveGame(false));
start();
})();