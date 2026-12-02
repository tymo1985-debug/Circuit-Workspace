// Auto-generated module: directories.js
import { $, dialog } from "./dom.js";
import { renderLists } from "./render.js";
import { S, addList, save, store } from "./state.js";
import { clean, esc } from "./utils.js";
import { DIR_MODES } from "./dir-logic.js";
import { listChangedOutside, renderListView, resetListView } from "./dir-list.js";
import { t } from "./i18n.js";

export function openList(mode){
  store.listMode=mode;
  let map={groups:"cong.btn.groups",speakers:"cong.btn.speakers",types:"cong.field.type",kinds:"cong.field.interview_show"};
  $("#listTitle").textContent=t(map[mode]);
  $("#listHint").textContent=t("cong.hint.list_values");
  /* Сверка со справочником имеет смысл только для собраний: докладчиков,
     типов и видов заданий общий справочник не знает. */
  $("#matchDirectoryBtn").hidden=mode!=="groups";
  /* «Типы / виды» — одна кнопка раздела, внутри окна переключатель. */
  let tabs=$("#dlTabs");
  tabs.hidden=mode!=="types"&&mode!=="kinds";
  tabs.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
  resetListView();
  showTextView(false);
  renderListView();
  if(!$("#listDialog").open)$("#listDialog").showModal()
}
/* Текстовый режим — прежний редактор: одна строка — одно значение. */
export function showTextView(on){
  $("#dlListView").hidden=on;
  $("#dlTextView").hidden=!on;
  $("#dlModeBtn").textContent=t(on?"cong.dl.list_mode":"cong.dl.text_mode");
  if(on){
    $("#listEditor").value=clean(S()[DIR_MODES[store.listMode].list]).join("\n");
    $("#listEditor").dataset.orig=$("#listEditor").value;
    renderListPreview()
  }
}
export async function toggleTextView(){
  let toText=!$("#dlListView").hidden;
  if(!toText&&$("#listEditor").value!==$("#listEditor").dataset.orig&&!(await dialog.confirm(t("cong.dl.confirm_leave_text"))))return;
  showTextView(toText);
  if(!toText)renderListView()
}
export function renderListPreview(){
  let a=clean($("#listEditor").value.split(/\n/));
  $("#listPreview").innerHTML=a.slice(0,60).map(x=>`<span class="chip">${esc(x)}</span>`).join("")
}
export function saveList(){
  S()[DIR_MODES[store.listMode].list]=clean($("#listEditor").value.split(/\n/));
  save();
  renderLists();
  showTextView(false);
  listChangedOutside()
}
export function collectList(){
  let fld={groups:"group",speakers:"speaker",types:"type",kinds:"kind"}[store.listMode];
  let vals=[];
  store.st.congresses.forEach(c=>(c.tasks||[]).forEach(t=>{
    if(fld==="type"&&t.type)vals.push(t.type);
    if(fld==="kind"&&t.kind)vals.push(t.kind);
    (t.participants||[]).forEach(p=>{
      if(fld==="group"&&p.congregation)vals.push(p.congregation);
      if(fld==="speaker"&&p.name)vals.push(p.name)
    })
  }));
  $("#listEditor").value=clean($("#listEditor").value.split(/\n/).concat(vals)).join("\n");
  renderListPreview()
}
export function profileLine(p){return[p.name,p.congregation,p.email,p.phone,p.whatsapp,p.notes].map(x=>x||"").join(" | ")}
export function parseProfiles(text){
  return text.split(/\n/).map(l=>l.trim()).filter(Boolean).map(l=>{
    let p=l.split("|").map(x=>x.trim());
    return{name:p[0]||"",congregation:p[1]||"",email:p[2]||"",phone:p[3]||"",whatsapp:p[4]||"",notes:p[5]||""}
  }).filter(p=>p.name)
}
export function openProfiles(){
  let s=S();
  $("#speakerProfilesEditor").value=(s.speakerProfiles||[]).map(profileLine).join("\n");
  $("#speakerProfilesDialog").showModal()
}
export function saveProfiles(){
  S().speakerProfiles=parseProfiles($("#speakerProfilesEditor").value);
  addList("speakers",S().speakerProfiles.map(p=>p.name));
  renderLists();
  save();
  $("#speakerProfilesDialog").close();
  if($("#listDialog").open)listChangedOutside()
}
export function collectProfiles(){
  let lines=(S().speakerProfiles||[]).map(profileLine);
  store.st.congresses.forEach(c=>(c.tasks||[]).forEach(t=>(t.participants||[]).forEach(p=>{
    if(p.name)lines.push([p.name,p.congregation||"","","","",""] .join(" | "))
  })));
  $("#speakerProfilesEditor").value=clean(lines).join("\n")
}
