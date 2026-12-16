/* ---------- rider list + picker ---------- */
Object.assign(T.it,{chooseRider:"Scegli il corridore",changeRider:"Cambia corridore",searchR:"Cerca corridore o squadra",usedIn:"già usato in T{n}",
  noList:"L'elenco ufficiale dei partenti non è ancora disponibile: qui vedi i corridori già noti. Puoi anche scrivere un nome.",useName:"Usa «{n}»",
  noMatch:"Nessun corridore trovato.",ridersT:"Elenco corridori",ridersSub:"Una riga per corridore: Nome; Squadra; Dorsale. Sostituisce l'elenco attuale di {r}.",
  ridersSave:"Salva elenco",ridersSaved:"Elenco salvato: {n} corridori.",ridersN:"{n} corridori in elenco",notInList:"Questo corridore non è nell'elenco dei partenti.",
  ridersPh:"Tadej Pogačar; UAE Team Emirates; 1\nJonas Vingegaard; Visma | Lease a Bike; 11",ridersEmpty:"Incolla almeno un corridore."});
Object.assign(T.es,{chooseRider:"Elegir corredor",changeRider:"Cambiar corredor",searchR:"Buscar corredor o equipo",usedIn:"ya usado en E{n}",
  noList:"La lista oficial de inscritos todavía no está disponible: acá ves los corredores conocidos. También puedes escribir un nombre.",useName:"Usar «{n}»",
  noMatch:"No se encontró ningún corredor.",ridersT:"Lista de corredores",ridersSub:"Una línea por corredor: Nombre; Equipo; Dorsal. Reemplaza la lista actual de {r}.",
  ridersSave:"Guardar lista",ridersSaved:"Lista guardada: {n} corredores.",ridersN:"{n} corredores en la lista",notInList:"Ese corredor no está en la lista de inscritos.",
  ridersPh:"Tadej Pogačar; UAE Team Emirates; 1\nJonas Vingegaard; Visma | Lease a Bike; 11",ridersEmpty:"Pega al menos un corredor."});

let RIDERS={vuelta:[],tour:[]};
async function loadRiders(race){if(!SB)return;const {data,error}=await SB.from("riders").select("name,team,bib").eq("race",race).order("team").order("bib",{nullsFirst:false});
  if(!error)RIDERS[race]=data||[]}
const hasList=race=>(RIDERS[race]||[]).length>0;
function riderPool(race){
  if(hasList(race))return RIDERS[race];
  return riderNames().map(n=>({name:n,team:"",bib:null}));
}
const teamColor=team=>{let h=0;for(const c of team)h=(h*31+c.charCodeAt(0))%360;return `hsl(${h} 55% 45%)`};
const initials=team=>team.split(/[\s|\-]+/).filter(w=>w&&/[A-Za-zÀ-ÿ]/.test(w[0])).slice(0,2).map(w=>w[0].toUpperCase()).join("")||"·";

function pickerList(q){
  const R=RACES[RID],me=myDt(),used={};usedList(R,me,PSEL).forEach(u=>used[norm(u.rd)]=u.n);
  const cur=dbPick(R,me,PSEL),nq=norm(q);const list=riderPool(R.id).filter(r=>!nq||norm(r.name).includes(nq)||norm(r.team).includes(nq));
  let html="",lastTeam=null;
  list.slice(0,400).forEach(r=>{
    if(hasList(R.id)&&r.team!==lastTeam){lastTeam=r.team;html+=`<div class="tmh"><i style="background:${teamColor(r.team)}">${esc(initials(r.team))}</i>${esc(r.team||"—")}</div>`}
    const u=used[norm(r.name)],isCur=cur&&norm(cur)===norm(r.name);
    html+=`<button class="rrow press ${isCur?"on":""}" data-rpick="${esc(r.name)}" ${u?"disabled":""}><span class="bib">${r.bib??""}</span><span class="rn"><b>${esc(r.name)}</b>${u?`<small>${t("usedIn").replace("{n}",u)}</small>`:(!hasList(R.id)&&r.team?`<small>${esc(r.team)}</small>`:"")}</span>${isCur?'<span class="ck">✓</span>':""}</button>`});
  if(!list.length)html+=`<p class="note" style="margin:8px 0">${t("noMatch")}</p>`;
  if(!hasList(R.id)&&q.trim().length>=2&&!list.some(r=>norm(r.name)===nq))html+=`<button class="rrow press free" data-rpick="${esc(q.trim())}"><span class="bib">+</span><span class="rn"><b>${t("useName").replace("{n}",esc(q.trim()))}</b></span></button>`;
  return html;
}
function openPicker(){
  const R=RACES[RID],s=R.stages[PSEL];
  openSheet(`<div class="pk-hd"><div class="eb">${t("stage")} ${s.n} · ${esc(s.a)}${s.a!==s.b?" › "+esc(s.b):""}</div><h2>${t("chooseRider")}</h2>
   <div class="fld"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="rq" type="search" placeholder="${t("searchR")}" autocomplete="off" enterkeyhint="search"></div>
   ${hasList(R.id)?`<div class="eb" style="margin-top:8px">${t("ridersN").replace("{n}",RIDERS[R.id].length)}</div>`:`<p class="note" style="margin-top:10px">${t("noList")}</p>`}</div>
   <div class="rlist" id="rlist">${pickerList("")}</div>`);
  const i=$("#rq");i.addEventListener("input",()=>{$("#rlist").innerHTML=pickerList(i.value)});
}
async function pickRider(name){closeSheet();await savePick(name)}

/* ---------- organiser: load the start list ---------- */
function ridersSheet(){
  const R=RACES[RID];const cur=(RIDERS[R.id]||[]).map(r=>[r.name,r.team,r.bib??""].join("; ")).join("\n");
  openSheet(`<form id="rlf" class="pk-hd" style="display:grid;gap:10px"><h2>${t("ridersT")} · ${esc(R.name)}</h2><p class="muted" style="margin:0;font-size:13.5px">${t("ridersSub").replace("{r}",esc(R.name))}</p>
   <textarea id="rlt" rows="12" placeholder="${esc(t("ridersPh"))}" style="width:100%;font:500 13px/1.5 var(--mono);padding:12px;border-radius:14px;border:1.5px solid var(--line);background:var(--surface2);color:var(--ink)">${esc(cur)}</textarea>
   <div class="eb">${t("ridersN").replace("{n}",(RIDERS[R.id]||[]).length)}</div><button class="cta press">${t("ridersSave")}</button></form>`);
}
async function saveRiders(f){
  const R=RACES[RID];const rows=f.rlt.value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const p=l.split(/\s*[;\t]\s*/);return{race:R.id,name:p[0].replace(/\s+/g," ").trim(),team:(p[1]||"").trim(),bib:/^\d+$/.test(p[2]||"")?+p[2]:null}}).filter(r=>r.name.length>=2);
  if(!rows.length){toast(t("ridersEmpty"));return}
  const seen=new Set(),uniq=rows.filter(r=>{const k=norm(r.name);if(seen.has(k))return false;seen.add(k);return true});
  let r=await SB.from("riders").delete().eq("race",R.id);if(r.error){toast(t("saveErr"));return}
  for(let i=0;i<uniq.length;i+=500){r=await SB.from("riders").insert(uniq.slice(i,i+500));if(r.error){toast(t("saveErr"));return}}
  closeSheet();await loadRiders(R.id);render();toast("✓ "+t("ridersSaved").replace("{n}",uniq.length));
}
