/* ---------- Supabase: auth + shared data ---------- */
Object.assign(T.it,{login:"Accedi",signup:"Registrati",email:"Email",password:"Password",name:"Nome",forgot:"Password dimenticata?",
  sendReset:"Invia link",resetSent:"Ti abbiamo mandato un'email con il link per cambiare password.",newPw:"Nuova password",savePw:"Salva password",
  pwSaved:"Password aggiornata.",checkEmail:"Registrazione fatta! Apri l'email che ti abbiamo mandato per confermare l'account, poi accedi.",
  badLogin:"Email o password non corretti.",notConfirmed:"Devi prima confermare l'email: controlla la tua casella di posta.",pwShort:"La password deve avere almeno 6 caratteri.",
  authErr:"Qualcosa è andato storto. Riprova tra poco.",welcome:"La lega di fanta-ciclismo",back:"Torna all'accesso",account:"Account",logout:"Esci",
  admin:"Organizzatore",dsLocked:"Hai già fatto delle scelte: per cambiare DS chiedi all'organizzatore.",closedErr:"Questa tappa è chiusa: non puoi più cambiare la scelta.",
  nocfg:"Manca la configurazione di Supabase (config.js).",google:"Continua con Google",or:"oppure",googleErr:"Accesso con Google non riuscito. Riprova o usa email e password.",exists:"Esiste già un account con questa email: accedi."});
Object.assign(T.es,{login:"Entrar",signup:"Registrarse",email:"Email",password:"Contraseña",name:"Nombre",forgot:"¿Olvidaste la contraseña?",
  sendReset:"Enviar enlace",resetSent:"Te enviamos un email con el enlace para cambiar la contraseña.",newPw:"Nueva contraseña",savePw:"Guardar contraseña",
  pwSaved:"Contraseña actualizada.",checkEmail:"¡Registro hecho! Abre el email que te enviamos para confirmar la cuenta y después entra.",
  badLogin:"Email o contraseña incorrectos.",notConfirmed:"Primero tienes que confirmar el email: revisa tu bandeja de entrada.",pwShort:"La contraseña debe tener al menos 6 caracteres.",
  authErr:"Algo salió mal. Inténtalo de nuevo en un momento.",welcome:"La liga de fanta-ciclismo",back:"Volver a entrar",account:"Cuenta",logout:"Salir",
  admin:"Organizador",dsLocked:"Ya hiciste elecciones: para cambiar de DD pídeselo al organizador.",closedErr:"Esta etapa está cerrada: ya no puedes cambiar la elección.",
  nocfg:"Falta la configuración de Supabase (config.js).",google:"Continuar con Google",or:"o",googleErr:"No se pudo entrar con Google. Inténtalo de nuevo o usa email y contraseña.",exists:"Ya existe una cuenta con este email: entra."});

let SB=null,AUTH={state:"loading",mode:"login",msg:null},SESSION=null,PROFILES=[],PICKCOUNT={},AUTHBUSY=false;
const SITE=()=>location.origin+location.pathname;

async function loadAll(){
  if(!SB||!SESSION)return;
  try{
    const [me,ml]=await Promise.all([SB.from("profiles").select("id,display_name,is_admin").eq("id",ME).maybeSingle(),
      SB.from("members").select("league_id,kit,leagues(id,name,race,owner,invite_code)").eq("user_id",ME)]);
    if(ml.error)throw ml.error;
    MYPROFILE=me.data;ADMIN=!!(me.data&&me.data.is_admin);PROFILES=me.data?[me.data]:[];
    LEAGUES=(ml.data||[]).filter(x=>x.leagues).map(x=>({...x.leagues,kit:x.kit}));
    if(!isHist()&&!curLeague()){LID=LEAGUES.length?LEAGUES[0].id:"hist";ls.set("fb-lg",LID)}
    if(LEAGUES.length){const {data:cnt}=await SB.from("members").select("league_id").in("league_id",LEAGUES.map(l=>l.id));
      LEAGUES.forEach(l=>l.count=(cnt||[]).filter(c=>c.league_id===l.id).length)}
    if(!isHist()){const lg=curLeague();
      const [mm,pk,rs,pc]=await Promise.all([
        SB.from("members").select("user_id,team_name,kit,joined_at,profiles(display_name)").eq("league_id",LID),
        SB.from("picks").select("user_id,stage,rider").eq("league_id",LID),
        SB.from("results").select("race,stage,riders").eq("race",lg.race),
        SB.rpc("pick_counts",{p_league:LID})]);
      if(mm.error||pk.error||rs.error)throw mm.error||pk.error||rs.error;
      MEMBERS=mm.data;await loadRiders(lg.race);applyLeague();
      const o={};MEMBERS.forEach(m=>o[m.user_id]={dt:UIDN[m.user_id],since:Date.parse(m.joined_at)||0,vuelta:{},tour:{}});
      pk.data.forEach(r=>{if(o[r.user_id])o[r.user_id][lg.race][String(r.stage)]=r.rider});PK=o;
      const rr={};rs.data.forEach(r=>rr[r.race+"_"+r.stage]={riders:r.riders});RESDB=rr;
      PICKCOUNT={[lg.race]:Object.fromEntries((pc.data||[]).map(x=>[x.stage,x.n]))};
    }else{MEMBERS=[];PK={};RESDB={};PICKCOUNT={};applyLeague()}
    DBS="on";CANW=true;
  }catch(e){console.error(e);if(DBS!=="on")DBS="off"}
  render();
}
let reloadT=null;const reload=()=>{clearTimeout(reloadT);reloadT=setTimeout(loadAll,400)};

async function savePick(val){
  const R=RACES[RID],me=myDt(),s=R.stages[PSEL];val=String(val||"").replace(/\s+/g," ").trim();
  if(isHist())return;
  if(!val){MSG=["err",t("empty")];render();return}
  if(!isOpen(R,PSEL)){MSG=["err",t("closedErr")];render();return}
  const dup=usedList(R,me,PSEL).find(u=>norm(u.rd)===norm(val));
  if(dup){MSG=["err",t("usedErr").replace("{r}",esc(dup.rd)).replace("{n}",dup.n)];render();return}
  const known=riderNames().find(n=>norm(n)===norm(val));if(known)val=known;
  BUSY=true;render();
  const {error}=await SB.from("picks").upsert({league_id:LID,user_id:ME,stage:s.n,rider:val,updated_at:new Date().toISOString()},{onConflict:"league_id,user_id,stage"});
  BUSY=false;
  if(error){MSG=["err",/rider_not_in_list/.test(error.message||"")?t("notInList"):error.code==="23505"?t("usedErr").replace("{r}",esc(val)).replace(" {n}","").replace("{n}",""):error.code==="42501"?t("closedErr"):t("saveErr")];render();return}
  MSG=null;await loadAll();toast("✓ "+t("saved")+" · "+esc(val));
}
async function clearPick(){const R=RACES[RID];if(isHist()||!isOpen(R,PSEL))return;
  const {error}=await SB.from("picks").delete().match({league_id:LID,user_id:ME,stage:R.stages[PSEL].n});if(error){toast(t("saveErr"));return}MSG=null;await loadAll()}
async function saveRes(f){
  const R=RACES[RID],i=+f.dataset.i,s=R.stages[i];const names=[...f.querySelectorAll("[data-rn]")].map(b=>b.dataset.rn);const riders={};
  for(let k=0;k<names.length;k++){const tv=parseT(f.querySelector("#rt"+k).value),out=f.querySelector("#ro"+k).checked;
    if(isNaN(tv)||(!out&&!tv)){MSG=["err",t("fmtErr").replace("{r}",esc(names[k])),"res"];render();return}
    const n=id=>Math.max(0,parseInt(f.querySelector("#"+id+k).value)||0);
    riders[names[k]]={t:tv,b:n("rb"),p:n("rp"),g:n("rg"),k:n("rk"),out}}
  BUSY=true;render();
  const {error}=await SB.from("results").upsert({race:R.id,stage:s.n,riders,updated_at:new Date().toISOString()},{onConflict:"race,stage"});
  BUSY=false;if(error){MSG=["err",t("saveErr"),"res"];render();return}
  MSG=null;await loadAll();toast("✓ "+t("resSaved"));
}

/* ---------- auth screens ---------- */
const GLOGO=`<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
async function googleLogin(){AUTHBUSY=true;AUTH.msg=null;render();
  const {error}=await SB.auth.signInWithOAuth({provider:"google",options:{redirectTo:SITE(),queryParams:{prompt:"select_account"}}});
  if(error){AUTHBUSY=false;AUTH.msg=["err",t("googleErr")];render()}else setTimeout(()=>{AUTHBUSY=false;render()},8000)}
function vAuth(){
  const R=RACES[RID],s0=R.stages[0];const m=AUTH.mode,msg=AUTH.msg;
  if(AUTH.state==="nocfg")return `<div class="scr"><p class="note">${t("nocfg")}</p></div>`;
  if(AUTH.state==="loading")return `<div class="scr"><p class="note">${t("loading")}</p></div>`;
  const field=(id,type,label,ac,extra="")=>`<label class="af"><span>${label}</span><input id="${id}" name="${id}" type="${type}" autocomplete="${ac}" required ${extra}></label>`;
  let form;
  if(AUTH.state==="recovery")form=`<form id="af" data-m="recovery" class="authf"><h2>${t("newPw")}</h2>${field("pw","password",t("newPw"),"new-password",'minlength="6"')}<button class="cta press" ${AUTHBUSY?"disabled":""}>${t("savePw")}</button></form>`;
  else if(m==="reset")form=`<form id="af" data-m="reset" class="authf"><h2>${t("forgot")}</h2>${field("em","email",t("email"),"email")}<button class="cta press" ${AUTHBUSY?"disabled":""}>${t("sendReset")}</button><button type="button" class="lnk" data-am="login">${t("back")}</button></form>`;
  else form=`<button type="button" class="gbtn press" data-google="1" ${AUTHBUSY?"disabled":""}>${GLOGO}<span>${t("google")}</span></button><div class="orl"><span>${t("or")}</span></div>
    <div class="lang" role="tablist" style="margin-bottom:14px"><button type="button" data-am="login" aria-pressed="${m==="login"}">${t("login")}</button><button type="button" data-am="signup" aria-pressed="${m==="signup"}">${t("signup")}</button></div>
    <form id="af" data-m="${m}" class="authf">${m==="signup"?field("nm","text",t("name"),"name",'maxlength="40"'):""}${field("em","email",t("email"),"email")}${field("pw","password",t("password"),m==="signup"?"new-password":"current-password",'minlength="6"')}
    <button class="cta press" ${AUTHBUSY?"disabled":""}>${m==="signup"?t("signup"):t("login")}</button>${m==="login"?`<button type="button" class="lnk" data-am="reset">${t("forgot")}</button>`:""}</form>`;
  return `<section class="auth"><div class="aroad" aria-hidden="true"><svg viewBox="0 0 1000 120" preserveAspectRatio="none"><path d="M0 70 C250 40 400 100 620 60 S900 40 1000 55" stroke="#e8308f" stroke-width="7"/><path d="M0 84 C260 54 420 112 640 74 S900 56 1000 70" stroke="#f7b500" stroke-width="5"/><path d="M0 96 C270 68 440 122 660 88 S910 70 1000 84" stroke="#e3241b" stroke-width="3.5"/></svg></div>
   <img class="alogo" src="assets/logo.png" alt="TriCrown · The Grand Tour Game" width="900" height="565">
   <p class="atag"><span style="color:#e8308f">GIRO</span> · <span style="color:#e0a800">TOUR</span> · <span style="color:#e3241b">VUELTA</span></p>
   <div class="acard">${msg?`<div class="msg ${msg[0]}" style="margin-bottom:12px">${msg[1]}</div>`:""}${form}</div></section>`;
}
async function submitAuth(f){
  const m=f.dataset.m,em=f.em?f.em.value.trim():"",pw=f.pw?f.pw.value:"",nm=f.nm?f.nm.value.trim():"";
  if(pw&&pw.length<6){AUTH.msg=["err",t("pwShort")];render();return}
  AUTHBUSY=true;AUTH.msg=null;render();let r;
  try{
    if(m==="login"){r=await SB.auth.signInWithPassword({email:em,password:pw});
      if(r.error)AUTH.msg=["err",/confirm/i.test(r.error.message)?t("notConfirmed"):/invalid/i.test(r.error.message)?t("badLogin"):t("authErr")]}
    else if(m==="signup"){r=await SB.auth.signUp({email:em,password:pw,options:{data:{name:nm},emailRedirectTo:SITE()}});
      if(r.error)AUTH.msg=["err",/registered|exists/i.test(r.error.message)?t("exists"):t("authErr")];
      else if(r.data&&r.data.user&&r.data.user.identities&&r.data.user.identities.length===0){AUTH.msg=["err",t("exists")];AUTH.mode="login"}
      else if(!r.data.session){AUTH.msg=["ok",t("checkEmail")];AUTH.mode="login"}}
    else if(m==="reset"){r=await SB.auth.resetPasswordForEmail(em,{redirectTo:SITE()});AUTH.msg=r.error?["err",t("authErr")]:["ok",t("resetSent")]}
    else if(m==="recovery"){r=await SB.auth.updateUser({password:pw});if(r.error)AUTH.msg=["err",t("authErr")];else{AUTH.state="in";toast("✓ "+t("pwSaved"));await loadAll()}}
  }catch(e){AUTH.msg=["err",t("authErr")]}
  AUTHBUSY=false;render();
}
function accountSheet(){
  const me=MYPROFILE||{};const ds=isHist()?null:myDt();
  openSheet(`<div style="padding:4px 16px 0"><div class="card me" style="margin-top:6px">${ds?jersey(ds):jersey("neutral")}<div class="t"><div class="eb">${t("account")}${ADMIN?" · "+t("admin"):""}</div><b>${esc(me.display_name||"")}</b><small class="muted">${esc((SESSION&&SESSION.user.email)||"")}</small>${ds?`<small class="muted" style="display:block">${t("ds")}: ${esc(ds)}</small>`:""}</div></div>
  <div style="display:grid;gap:10px;margin-top:14px">${ADMIN&&!isHist()?`<button class="cta sec press" data-rsheet="1">${t("ridersT")} · ${esc(RACES[RID].name)}</button>`:""}<button class="cta sec press" data-tab="rules" data-close="1">${t("rulesT")}</button><button class="cta press" id="lo" style="background:var(--kom);color:#fff">${t("logout")}</button></div></div>`);
  $("#lo").onclick=async()=>{closeSheet();await SB.auth.signOut()}}

/* ---------- boot ---------- */
(async()=>{
  await 0; // let the shell finish defining itself
  try{const h=new URLSearchParams(location.hash.slice(1)),q=new URLSearchParams(location.search);
    if(h.get("error")||q.get("error")){AUTH.msg=["err",t("googleErr")];history.replaceState(null,"",location.pathname)}}catch(e){}
  try{const q=new URLSearchParams(location.search).get("join");if(q){localStorage.setItem("fb-join",q.toUpperCase());history.replaceState(null,"",location.pathname)}
    const j=localStorage.getItem("fb-join");if(j){JOIN=j;TAB="join"}}catch(e){}
  if(!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY||!window.supabase){AUTH.state="nocfg";DBS="off";render();return}
  SB=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  SB.auth.onAuthStateChange((ev,session)=>{setTimeout(()=>{
    SESSION=session;ME=session?session.user.id:null;
    if(ev==="PASSWORD_RECOVERY"){AUTH.state="recovery";render();return}
    if(session&&AUTH.state!=="recovery"){const was=AUTH.state;AUTH.state="in";if(was!=="in"){AUTH.msg=null;DBS="loading";loadAll().then(()=>{if(JOIN&&TAB==="join")loadPreview()})}else render()}
    else if(!session){AUTH.state="out";PK={};RESDB={};PROFILES=[];DBS="loading";render()}
  },0)});
  const {data}=await SB.auth.getSession();
  if(!data.session&&AUTH.state==="loading"){AUTH.state="out";render()}
  SB.channel("fb").on("postgres_changes",{event:"*",schema:"public",table:"picks"},reload)
    .on("postgres_changes",{event:"*",schema:"public",table:"results"},reload)
    .on("postgres_changes",{event:"*",schema:"public",table:"members"},reload)
    .on("postgres_changes",{event:"*",schema:"public",table:"leagues"},reload)
    .on("postgres_changes",{event:"*",schema:"public",table:"riders"},reload).subscribe();
  setInterval(()=>{if(AUTH.state==="in"&&!document.hidden)loadAll()},60000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&AUTH.state==="in")loadAll()});
})();
