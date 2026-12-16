/* ---------- shell ---------- */
const TABS=["home","pick","cls","stg","teams","rules","newl","join"];
const TITLES={home:null,pick:"pick",cls:"cls",stg:"stg",teams:"teams",rules:"rulesT",newl:"newLeague",join:"joinLeague"};
let LASTTAB=null;
function render(){
  document.documentElement.dataset.race=RID;document.documentElement.lang=L;
  const R=RACES[RID];
  if(AUTH.state!=="in"){document.body.classList.add("out");$("#rc").innerHTML=`${jersey(R.lead,{noshadow:1})}<b>${esc(R.short)}</b><i>▼</i>`;$("#lb").textContent=L.toUpperCase();$("#tb").innerHTML="";$("#abt").textContent="TriCrown";
    const f=document.getElementById("af"),keep=f?[...f.querySelectorAll("input")].map(x=>[x.id,x.value]):[];$("#m").innerHTML=vAuth();keep.forEach(([id,v])=>{const x=document.getElementById(id);if(x)x.value=v});return}
  document.body.classList.remove("out");const C=compute(R);
  const lg=curLeague();$("#rc").innerHTML=`${jersey(R.lead,{noshadow:1})}<b>${esc(isHist()?R.short:(lg?lg.name:"…"))}</b><i>▼</i>`;
  $("#lb").textContent=L.toUpperCase();
  $("#qb").setAttribute("aria-pressed",TAB==="rules");
  $("#abt").textContent=TITLES[TAB]?t(TITLES[TAB]):"TriCrown";
  $("#riders").innerHTML=riderNames().map(n=>`<option value="${esc(n)}">`).join("");
  const inp=document.getElementById("rin"),keep=inp?{v:inp.value,f:document.activeElement===inp,st:PSEL,r:RID}:null;
  const open=R.stages.some((s,i)=>isOpen(R,i)&&myDt()&&!dbPick(R,myDt(),i));
  $("#tb").innerHTML=["home","pick","cls","stg","teams"].map(k=>`<button class="press" data-tab="${k}" ${TAB===k?'aria-current="page"':""}><span class="pl"><svg viewBox="0 0 24 24" aria-hidden="true">${icon(k)}</svg></span>${t(k)}${k==="pick"&&open?'<span class="bd">!</span>':""}</button>`).join("");
  const m=$("#m");const anim=LASTTAB!==TAB;LASTTAB=TAB;
  const V={home:vHome,pick:vPick,cls:vCls,stg:vStg,teams:vTeams,rules:vRules,newl:vNewLeague,join:vJoin};
  m.innerHTML=`<div class="scr ${anim?"in":""}">${DBS==="loading"&&!isHist()&&!["newl","join","rules"].includes(TAB)?`<p class="note">${t("loading")}</p>`:V[TAB](R,C)}</div>`;
  const ni=document.getElementById("rin");if(ni&&keep&&keep.st===PSEL&&keep.r===RID){ni.value=keep.v;if(keep.f)ni.focus()}
  const b=document.querySelector('#strip [aria-pressed="true"]');if(b)b.scrollIntoView({inline:"center",block:"nearest"});
  onScroll();
}
function go(tab){TAB=tab;if(location.hash!=="#"+tab)history.replaceState(null,"","#"+tab);window.scrollTo(0,0)}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-picker],[data-rpick],[data-rsheet],[data-google],[data-am],[data-acct],[data-l],[data-race],[data-tab],[data-j],[data-s],[data-dt],[data-hl],[data-go],[data-claim],[data-unclaim],[data-ps],[data-clear],[data-gopick],[data-sheet],[data-lg],[data-invite],[data-lset],[data-kb],[data-ka],[data-kp],[data-cf],[data-do],[data-jreset]");
  if(!b||b===document.documentElement)return;vib();
  if(b.dataset.picker){openPicker();return}
  if(b.dataset.rpick){if(!b.disabled)pickRider(b.dataset.rpick);return}
  if(b.dataset.rsheet){ridersSheet();return}
  if(b.dataset.google){googleLogin();return}
  if(b.dataset.am){AUTH.mode=b.dataset.am;AUTH.msg=null;render();return}
  if(b.dataset.acct){accountSheet();return}
  if(b.dataset.close)closeSheet();
  if(b.dataset.sheet){if(b.dataset.sheet==="lang")langSheet();else if(AUTH.state==="in")leagueSheet();return}
  if(b.dataset.lg){switchLeague(b.dataset.lg);TAB="home";render();return}
  if(b.dataset.invite){inviteSheet();return}
  if(b.dataset.lset){CONFIRM=null;MSG=null;settingsSheet();return}
  if(b.dataset.kb||b.dataset.ka||b.dataset.kp){if(b.dataset.kb)KITD.b=b.dataset.kb;if(b.dataset.ka)KITD.a=b.dataset.ka;if(b.dataset.kp)KITD.p=b.dataset.kp;refreshKit();return}
  if(b.dataset.cf!==undefined&&b.dataset.cf!==null&&b.hasAttribute("data-cf")){const sc=$("#sh").scrollTop;CONFIRM=b.dataset.cf||null;settingsSheet();$("#sh").scrollTop=sc;return}
  if(b.dataset.do){doConfirm(b.dataset.do);return}
  if(b.dataset.jreset){JOIN=null;JOINP=null;try{localStorage.removeItem("fb-join")}catch(e){}render();return}
  if(b.dataset.claim){if(!b.disabled)claim(b.dataset.claim);return}
  if(b.dataset.unclaim){unclaim();return}
  if(b.dataset.clear){clearPick();return}
  if(b.dataset.ps){PSEL=+b.dataset.ps;MSG=null;render();return}
  if(b.dataset.gopick){PSEL=+b.dataset.gopick;MSG=null;go("pick");render();return}
  MSG=null;
  if(b.dataset.l){L=b.dataset.l;ls.set("fb-l",L);closeSheet()}
  else if(b.dataset.race){RID=b.dataset.race;ls.set("fb-r",RID);SEL=null;HL=null;PSEL=null;closeSheet();LASTTAB=null;window.scrollTo(0,0)}
  else if(b.dataset.s&&b.dataset.tab){SEL=+b.dataset.s;go(b.dataset.tab)}
  else if(b.dataset.tab){if(b.dataset.tab==="join"){JOIN=null;JOINP=null}if(b.dataset.tab==="newl"||b.dataset.tab==="join"){KITD=null}go(b.dataset.tab)}
  else if(b.dataset.go){if(b.dataset.j)CJ=b.dataset.j;go(b.dataset.go)}
  else if(b.dataset.j){CJ=b.dataset.j}
  else if(b.dataset.s){SEL=+b.dataset.s}
  else if(b.dataset.hl){HL=HL===b.dataset.hl?null:b.dataset.hl}
  else if(b.dataset.dt){openDT(b.dataset.dt);return}
  render();
});
document.addEventListener("submit",e=>{const id=e.target.id;
  if(id==="rlf"){e.preventDefault();saveRiders(e.target);return}
  if(["lf","jf","cf","sf","tf"].includes(id)){e.preventDefault();const f=e.target;
    if(id==="lf")createLeague(f);else if(id==="jf")joinLeague(f);else if(id==="sf")saveLeague(f);else if(id==="tf")saveTeam(f);
    else{JOIN=f.jcode.value.trim().toUpperCase();loadPreview()}return}if(e.target.id==="pf"){e.preventDefault();savePick(e.target.rin.value)}else if(e.target.id==="rf"){e.preventDefault();saveRes(e.target)}else if(e.target.id==="af"){e.preventDefault();submitAuth(e.target)}});
$("#scrim").onclick=closeSheet;document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});
function onScroll(){$("#ab").classList.toggle("scrolled",window.scrollY>(TAB==="home"?160:50))}
window.addEventListener("scroll",onScroll,{passive:true});
function fromHash(){const h=location.hash.slice(1);if(TABS.includes(h))TAB=h}
window.addEventListener("hashchange",()=>{fromHash();render()});
/* ---------- intro presentation ---------- */
(function intro(){
  const today=new Date().toLocaleDateString("en-CA");if(ls.get("fb-intro")===today)return;ls.set("fb-intro",today);
  const el=document.createElement("div");el.id="intro";el.setAttribute("role","img");el.setAttribute("aria-label","TriCrown · The Grand Tour Game");
  el.innerHTML=`<i class="stk s1"></i><i class="stk s2"></i><i class="stk s3"></i><i class="stk s4"></i><i class="stk s5"></i>
   <svg class="road" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path class="r1" d="M0 70 C250 40 400 100 620 60 S900 40 1000 55" stroke-width="7"/><path class="r2" d="M0 84 C260 54 420 112 640 74 S900 56 1000 70" stroke-width="5"/><path class="r3" d="M0 96 C270 68 440 122 660 88 S910 70 1000 84" stroke-width="3.5"/></svg>
   <svg class="bike" viewBox="-50 -62 100 82" aria-hidden="true">${rider(RACES.tour.lead,0)}</svg>
   <div class="stage"><img class="logo" src="assets/logo.png" alt="" width="900" height="565"><div class="shine"></div>
    <div class="tours"><span class="g">GIRO</span><i>·</i><span class="t">TOUR</span><i>·</i><span class="v">VUELTA</span></div><div class="bar"><i></i></div></div>
   <span class="skip">${L==="it"?"Tocca per entrare":"Toca para entrar"}</span>`;
  document.body.appendChild(el);document.body.style.overflow="hidden";
  const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;let done=false;
  const end=()=>{if(done)return;done=true;el.classList.add("leave");setTimeout(()=>{el.classList.add("out");document.body.style.overflow="";LASTTAB=null;render();setTimeout(()=>el.remove(),650)},rm?0:750)};
  el.addEventListener("click",end);setTimeout(end,rm?900:5200);
})();
fromHash();render();
