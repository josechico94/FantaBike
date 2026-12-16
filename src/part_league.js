/* ---------- leagues ---------- */
Object.assign(T.it,{leagues:"Le mie leghe",histLeague:"Lega storica · Vuelta 2026",histNote:"Questa è la lega storica del file Excel: si può solo consultare. Crea o entra in una lega per scegliere i corridori.",
  newLeague:"Crea una lega",joinLeague:"Entra con un codice",leagueName:"Nome della lega",raceL:"Corsa",yourTeam:"La tua squadra",teamName:"Nome della squadra",
  kitT:"Maglia",base:"Colore principale",accent:"Secondo colore",pattern:"Disegno",create:"Crea lega",join:"Entra nella lega",invite:"Invita amici",
  inviteTxt:"Manda questo link ai tuoi amici: si registrano, scelgono nome e maglia ed entrano nella lega.",copy:"Copia link",copied:"Link copiato",share:"Condividi",
  code:"Codice",settings:"Impostazioni lega",myTeam:"La mia squadra",kick:"Espelli",kickQ:"Espellere {n}? Le sue scelte in questa lega verranno cancellate.",
  confirm:"Conferma",cancel:"Annulla",leave:"Esci dalla lega",leaveQ:"Vuoi uscire dalla lega? Le tue scelte in questa lega verranno cancellate.",
  deleteL:"Elimina lega",deleteQ:"Eliminare la lega per tutti? Non si può annullare.",members:"Partecipanti",owner:"creatore",raceClosed:"chiusa",
  codePh:"Es. BC7A047D",badCode:"Codice non valido: controlla il link o il codice.",teamTaken:"Questo nome squadra è già usato in questa lega.",
  raceLocked:"Non puoi cambiare corsa: qualcuno ha già fatto delle scelte.",noLeagues:"Gioca con i tuoi amici",noLeaguesTxt:"Crea una lega e manda il link, oppure entra in quella di un amico.",
  teams_n:"{n} squadre",saveTeam:"Salva squadra",saveL:"Salva",joinT:"Ti hanno invitato",joinBy:"creata da {o}",already:"Sei già in questa lega.",
  sub_teams:"{n} squadre in gara",inviteMsg:"Entra nella mia lega di FantaBike: {l}",full:"La lega è piena."});
Object.assign(T.es,{leagues:"Mis ligas",histLeague:"Liga histórica · Vuelta 2026",histNote:"Esta es la liga histórica del Excel: solo se puede consultar. Crea o únete a una liga para elegir corredores.",
  newLeague:"Crear una liga",joinLeague:"Unirme con un código",leagueName:"Nombre de la liga",raceL:"Carrera",yourTeam:"Tu equipo",teamName:"Nombre del equipo",
  kitT:"Camiseta",base:"Color principal",accent:"Segundo color",pattern:"Diseño",create:"Crear liga",join:"Unirme a la liga",invite:"Invitar amigos",
  inviteTxt:"Mándales este link a tus amigos: se registran, eligen nombre y camiseta y entran a la liga.",copy:"Copiar link",copied:"Link copiado",share:"Compartir",
  code:"Código",settings:"Ajustes de la liga",myTeam:"Mi equipo",kick:"Expulsar",kickQ:"¿Expulsar a {n}? Se borrarán sus elecciones en esta liga.",
  confirm:"Confirmar",cancel:"Cancelar",leave:"Salir de la liga",leaveQ:"¿Quieres salir de la liga? Se borrarán tus elecciones en esta liga.",
  deleteL:"Eliminar liga",deleteQ:"¿Eliminar la liga para todos? No se puede deshacer.",members:"Participantes",owner:"creador",raceClosed:"cerrada",
  codePh:"Ej. BC7A047D",badCode:"Código no válido: revisa el link o el código.",teamTaken:"Ese nombre de equipo ya está en uso en esta liga.",
  raceLocked:"No puedes cambiar la carrera: alguien ya hizo elecciones.",noLeagues:"Juega con tus amigos",noLeaguesTxt:"Crea una liga y manda el link, o únete a la de un amigo.",
  teams_n:"{n} equipos",saveTeam:"Guardar equipo",saveL:"Guardar",joinT:"Te invitaron",joinBy:"creada por {o}",already:"Ya estás en esta liga.",
  sub_teams:"{n} equipos en carrera",inviteMsg:"Únete a mi liga de FantaBike: {l}",full:"La liga está llena."});

const HISTDTS=DTS.slice(),HISTKIT=JSON.parse(JSON.stringify(KIT));
let LEAGUES=[],LID=ls.get("fb-lg")||"hist",MEMBERS=[],UIDN={},KITD=null,JOIN=null,JOINP=null,CONFIRM=null,ADMINR={},MYPROFILE=null;
const isHist=()=>LID==="hist";
const curLeague=()=>LEAGUES.find(l=>l.id===LID)||null;
const PALETTE=["#d90a1e","#ff6b00","#ffd000","#16a34a","#0ea5e9","#1f6feb","#4338ca","#7c3aed","#db2777","#111827","#6b7280","#f5f5f4"];
const PATTERNS=["sash","band","split","hoops","chev","stripes","sleeves","dots"];
const raceOpen=r=>RACES[r].stages.some(s=>Date.now()<lockAt(s));

function setKit(obj){Object.keys(KIT).forEach(k=>delete KIT[k]);Object.assign(KIT,obj)}
function applyLeague(){
  if(isHist()){RID="vuelta";RACES.vuelta.res=VUELTA_DATA.res;DTS=HISTDTS.slice();setKit(HISTKIT);return}
  const lg=curLeague();if(!lg){if(DBS!=="on")return;LID="hist";return applyLeague()}
  RID=lg.race;RACES.vuelta.res=[];
  const seen={},kits={},dts=[];UIDN={};
  MEMBERS.slice().sort((a,b)=>Date.parse(a.joined_at)-Date.parse(b.joined_at)).forEach(m=>{
    let n=((m.profiles&&m.profiles.display_name)||m.team_name||"?").trim().slice(0,24);if(seen[n]){let k=2;while(seen[n+" "+k])k++;n=n+" "+k}seen[n]=1;
    const k=m.kit||{};kits[n]=[k.b||"#1f6feb",k.a||"#ffffff",PATTERNS.includes(k.p)?k.p:"band"];dts.push({n,t:m.team_name,uid:m.user_id});UIDN[m.user_id]=n});
  DTS=dts;setKit(kits);
}
function switchLeague(id){LID=id;ls.set("fb-lg",id);SEL=null;HL=null;PSEL=null;MSG=null;LASTTAB=null;closeSheet();window.scrollTo(0,0);
  if(isHist()){applyLeague();render()}else{DBS="loading";render();loadAll()}}

/* ---------- kit editor ---------- */
function kitEditor(){const k=KITD;KIT.__draft=[k.b,k.a,k.p];
  const sw=(attr,cur)=>PALETTE.map(c=>`<button type="button" class="sw press" data-${attr}="${c}" aria-pressed="${cur===c}" aria-label="${c}" style="--c:${c}"></button>`).join("");
  return `<div class="kited"><div class="kprev" id="kprev">${jersey("__draft")}</div><div class="kctl">
   <div class="eb">${t("base")}</div><div class="sws">${sw("kb",k.b)}</div>
   <div class="eb">${t("accent")}</div><div class="sws">${sw("ka",k.a)}</div>
   <div class="eb">${t("pattern")}</div><div class="pats">${PATTERNS.map(p=>{KIT.__p=[k.b,k.a,p];return `<button type="button" class="press" data-kp="${p}" aria-pressed="${k.p===p}">${jersey("__p",{noshadow:1})}</button>`}).join("")}</div></div></div>`}
function refreshKit(){const e=document.querySelector(".kited");if(e)e.outerHTML=kitEditor()}
function randomKit(){const r=Math.random;const b=PALETTE[Math.floor(r()*PALETTE.length)];let a=PALETTE[Math.floor(r()*PALETTE.length)];if(a===b)a=b==="#f5f5f4"?"#111827":"#f5f5f4";return{b,a,p:PATTERNS[Math.floor(r()*PATTERNS.length)]}}

/* ---------- screens ---------- */
function vNewLeague(){
  if(!KITD)KITD=randomKit();const err=MSG&&MSG[2]==="lg"?`<div class="msg ${MSG[0]}">${MSG[1]}</div>`:"";
  const rc=r=>{const R=RACES[r],open=raceOpen(r);return `<label class="rcard ${open?"":"off"}"><input type="radio" name="race" value="${r}" ${open?"":"disabled"} ${r==="tour"?"checked":""}>${jersey(R.lead,{noshadow:1})}<span><b>${esc(R.name)}</b><small>${R.sub}${open?"":" · "+t("raceClosed")}</small></span></label>`};
  return `${largeTitle(t("newLeague"))}<form id="lf" class="card pf" autocomplete="off">
   <label class="af"><span>${t("leagueName")}</span><input id="lname" name="lname" maxlength="40" required placeholder="Es. Lega del Lunedì"></label>
   <div class="eb">${t("raceL")}</div><div class="rcs">${rc("tour")}${rc("vuelta")}</div>
   <div class="eb" style="margin-top:6px">${t("yourTeam")}</div>
   <label class="af"><span>${t("teamName")}</span><input id="tname" name="tname" maxlength="30" required></label>
   ${kitEditor()}${err}<button class="cta press" ${BUSY?"disabled":""}>${t("create")}</button></form>`;
}
function vJoin(){
  if(!KITD)KITD=randomKit();const err=MSG&&MSG[2]==="lg"?`<div class="msg ${MSG[0]}">${MSG[1]}</div>`:"";
  if(!JOIN)return `${largeTitle(t("joinLeague"))}<form id="cf" class="card pf" autocomplete="off"><label class="af"><span>${t("code")}</span><input id="jcode" name="jcode" maxlength="12" required placeholder="${t("codePh")}" style="text-transform:uppercase"></label>${err}<button class="cta press">${t("join")}</button></form>`;
  if(!JOINP)return `${largeTitle(t("joinT"))}<p class="note">${t("loading")}</p>`;
  if(JOINP.bad)return `${largeTitle(t("joinT"))}<p class="msg err">${t("badCode")}</p><button class="cta sec press" data-jreset="1">${t("joinLeague")}</button>`;
  const R=RACES[JOINP.race];
  return `${largeTitle(t("joinT"))}<section class="card me">${jersey(R.lead)}<div class="t"><div class="eb">${esc(R.name)} · ${t("teams_n").replace("{n}",JOINP.members)}</div><b>${esc(JOINP.name)}</b><small class="muted">${t("joinBy").replace("{o}",esc(JOINP.owner_name||""))}</small></div></section>
  ${JOINP.already?`<p class="note">${t("already")}</p><button class="cta press" data-lg="${JOINP.id}">${esc(JOINP.name)}</button>`:
  `<form id="jf" class="card pf" autocomplete="off"><div class="eb">${t("yourTeam")}</div><label class="af"><span>${t("teamName")}</span><input id="tname" name="tname" maxlength="30" required></label>${kitEditor()}${err}<button class="cta press" ${BUSY?"disabled":""}>${t("join")}</button></form>`}`;
}
function leagueCard(R,C){
  if(isHist())return `<section class="card lgc"><div class="t"><div class="eb">${t("leagues")}</div><b>${t("histLeague")}</b><small class="muted">${t("histNote")}</small></div></section>${noLeaguesCta()}`;
  const lg=curLeague();if(!lg)return "";
  return `<section class="card lgc"><div class="t"><div class="eb">${esc(RACES[lg.race].name)} · ${t("teams_n").replace("{n}",DTS.length)}</div><b>${esc(lg.name)}</b></div>
   <div class="lgb"><button class="cta press" data-invite="1">${t("invite")}</button><button class="cta sec press" data-lset="1">${lg.owner===ME?t("settings"):t("myTeam")}</button></div></section>`;
}
function noLeaguesCta(){if(LEAGUES.length)return "";return `<section class="card cta-card"><h2>${t("noLeagues")}</h2><p class="muted">${t("noLeaguesTxt")}</p><div class="lgb"><button class="cta press" data-tab="newl">${t("newLeague")}</button><button class="cta sec press" data-tab="join">${t("joinLeague")}</button></div></section>`}
function leagueSheet(){
  const row=(id,name,sub,kind)=>`<button class="opt press" data-lg="${id}">${jersey(kind,{noshadow:1})}<span><b>${esc(name)}</b><small>${sub}</small></span>${LID===id?'<span class="ck">✓</span>':""}</button>`;
  openSheet(`<div style="padding:4px 16px 0"><h2 style="font-size:26px;margin:4px 0 12px">${t("leagues")}</h2>
  <div class="card">${LEAGUES.map(l=>row(l.id,l.name,`${RACES[l.race].name} · ${t("teams_n").replace("{n}",l.count||1)}`,RACES[l.race].lead)).join("")}${row("hist",t("histLeague"),"Excel · 10","rossa")}</div>
  <div style="display:grid;gap:10px;margin-top:14px"><button class="cta press" data-tab="newl" data-close="1">${t("newLeague")}</button><button class="cta sec press" data-tab="join" data-close="1">${t("joinLeague")}</button></div></div>`);
}
function inviteSheet(){const lg=curLeague();if(!lg)return;const link=SITE()+"?join="+lg.invite_code;
  openSheet(`<div style="padding:4px 16px 0"><h2 style="font-size:26px;margin:4px 0 6px">${t("invite")}</h2><p class="muted" style="margin:0 0 12px">${t("inviteTxt")}</p>
  <div class="card" style="padding:14px;display:grid;gap:10px"><div class="eb">${t("code")}: <span class="mono" style="color:var(--ink);font-size:15px">${lg.invite_code}</span></div>
  <input id="ilink" class="mono" readonly value="${esc(link)}" style="width:100%;font-size:13px;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--surface2);color:var(--ink)">
  <div class="lgb"><button class="cta press" id="icopy">${t("copy")}</button>${navigator.share?`<button class="cta sec press" id="ishare">${t("share")}</button>`:""}</div></div></div>`);
  $("#icopy").onclick=async()=>{const i=$("#ilink");try{await navigator.clipboard.writeText(link);toast("✓ "+t("copied"))}catch(e){i.focus();i.select()}};
  const sh=$("#ishare");if(sh)sh.onclick=()=>navigator.share({title:"FantaBike",text:t("inviteMsg").replace("{l}",lg.name),url:link}).catch(()=>{});
}
function settingsSheet(){
  const lg=curLeague();if(!lg)return;const own=lg.owner===ME;const me=MEMBERS.find(m=>m.user_id===ME)||{};
  KITD=Object.assign({b:"#1f6feb",a:"#ffffff",p:"band"},me.kit||{});const err=MSG&&MSG[2]==="set"?`<div class="msg ${MSG[0]}">${MSG[1]}</div>`:"";
  const conf=(key,q,btn)=>CONFIRM===key?`<div class="msg err">${q}</div><div class="lgb"><button type="button" class="cta press" style="background:var(--kom);color:#fff" data-do="${key}">${t("confirm")}</button><button type="button" class="cta sec press" data-cf="">${t("cancel")}</button></div>`:btn;
  openSheet(`<div style="padding:4px 16px 0;display:grid;gap:14px">
   ${own?`<form id="sf" class="card pf"><h2 style="font-size:24px">${t("settings")}</h2><label class="af"><span>${t("leagueName")}</span><input id="lname" maxlength="40" required value="${esc(lg.name)}"></label>
     <div class="eb">${t("raceL")}</div><div class="rcs">${["tour","vuelta"].map(r=>`<label class="rcard ${raceOpen(r)?"":"off"}"><input type="radio" name="race" value="${r}" ${lg.race===r?"checked":""} ${raceOpen(r)||lg.race===r?"":"disabled"}>${jersey(RACES[r].lead,{noshadow:1})}<span><b>${esc(RACES[r].name)}</b><small>${RACES[r].sub}</small></span></label>`).join("")}</div>
     ${err}<button class="cta press">${t("saveL")}</button></form>`:""}
   <form id="tf" class="card pf"><h2 style="font-size:24px">${t("myTeam")}</h2><label class="af"><span>${t("teamName")}</span><input id="tname" maxlength="30" required value="${esc(me.team_name||"")}"></label>${kitEditor()}<button class="cta press">${t("saveTeam")}</button></form>
   <section class="card"><div class="eb" style="padding:14px 14px 4px">${t("members")} · ${MEMBERS.length}</div>${MEMBERS.map(m=>{const n=UIDN[m.user_id];const k="kick:"+m.user_id;
     return `<div class="mrow">${jersey(n,{noshadow:1})}<span><b>${esc(m.team_name)}</b><small>${esc(n)}${m.user_id===lg.owner?" · "+t("owner"):""}</small></span>${own&&m.user_id!==ME?(CONFIRM===k?"":`<button class="lnk" style="color:var(--kom)" data-cf="${k}">${t("kick")}</button>`):""}</div>${CONFIRM===k?`<div style="padding:0 14px 12px;display:grid;gap:8px">${conf(k,t("kickQ").replace("{n}",esc(n)),"")}</div>`:""}`}).join("")}</section>
   <div style="display:grid;gap:8px">${own?conf("delete",t("deleteQ"),`<button class="cta sec press" style="color:var(--kom)" data-cf="delete">${t("deleteL")}</button>`):conf("leave",t("leaveQ"),`<button class="cta sec press" style="color:var(--kom)" data-cf="leave">${t("leave")}</button>`)}</div></div>`);
}

/* ---------- actions ---------- */
const errMsg=e=>{const m=(e&&(e.message||""))+"";return e&&e.code==="23505"?t("teamTaken"):/bad_code/.test(m)?t("badCode"):/race_locked/.test(m)?t("raceLocked"):/league_full/.test(m)?t("full"):t("saveErr")};
async function createLeague(f){const name=f.lname.value.trim(),race=(f.querySelector("input[name=race]:checked")||{}).value,team=f.tname.value.trim();
  if(!name||!team||!race)return;BUSY=true;MSG=null;render();
  const {data,error}=await SB.rpc("create_league",{p_name:name,p_race:race,p_team:team,p_kit:KITD});BUSY=false;
  if(error){MSG=["err",errMsg(error),"lg"];render();return}
  KITD=null;LID=data;ls.set("fb-lg",data);TAB="home";await loadAll();inviteSheet()}
async function loadPreview(){JOINP=null;render();const {data,error}=await SB.rpc("league_preview",{p_code:JOIN});
  JOINP=error||!data||!data.length?{bad:1}:data[0];render()}
async function joinLeague(f){const team=f.tname.value.trim();if(!team)return;BUSY=true;MSG=null;render();
  const {data,error}=await SB.rpc("join_league",{p_code:JOIN,p_team:team,p_kit:KITD});BUSY=false;
  if(error){MSG=["err",errMsg(error),"lg"];render();return}
  KITD=null;JOIN=null;JOINP=null;try{localStorage.removeItem("fb-join")}catch(e){}LID=data;ls.set("fb-lg",data);TAB="home";await loadAll();toast("✓ "+t("join"))}
async function saveLeague(f){const lg=curLeague();const race=(f.querySelector("input[name=race]:checked")||{}).value||lg.race;
  const {error}=await SB.from("leagues").update({name:f.lname.value.trim(),race}).eq("id",lg.id);
  if(error){MSG=["err",errMsg(error),"set"];settingsSheet();return}MSG=null;closeSheet();await loadAll();toast("✓ "+t("saveL"))}
async function saveTeam(f){const {error}=await SB.from("members").update({team_name:f.tname.value.trim(),kit:KITD}).match({league_id:LID,user_id:ME});
  if(error){toast(errMsg(error));return}closeSheet();await loadAll();toast("✓ "+t("saveTeam"))}
async function doConfirm(key){CONFIRM=null;let r;
  if(key.startsWith("kick:"))r=await SB.from("members").delete().match({league_id:LID,user_id:key.slice(5)});
  else if(key==="leave")r=await SB.from("members").delete().match({league_id:LID,user_id:ME});
  else if(key==="delete")r=await SB.from("leagues").delete().eq("id",LID);
  if(r&&r.error){toast(t("saveErr"));return}
  if(key==="leave"||key==="delete"){closeSheet();LID="hist";ls.set("fb-lg","hist")}
  await loadAll();if(key.startsWith("kick:"))settingsSheet()}
async function loadAdminRiders(race,stage){const k=race+"_"+stage;if(ADMINR[k])return;ADMINR[k]=[];
  const {data}=await SB.rpc("riders_picked",{p_race:race,p_stage:stage});ADMINR[k]=(data||[]).map(x=>x.rider);render()}
