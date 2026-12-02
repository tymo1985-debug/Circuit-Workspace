// Auto-generated module: render.js
import { openLinkSeries, openNew } from "./congress.js";
import { applyDegradedUI } from "./degraded.js";
import { archiveRender } from "./archive-congress.js";
import { $, $$, dialog } from "./dom.js";
import { icon } from "./icons.js";
import { openLetter } from "./letters.js";
import { refreshScreen } from "./screens.js";
import { A, S, docLang, linkCount, propagateStatus, sender, STATUSES, row, save, store } from "./state.js";
import { openEdit, removeTask } from "./tasks.js";
import { clean, dt, esc, fmt, id, isSection, noAssignmentNeeded, tableHeading } from "./utils.js";
import { t, tStatus } from "./i18n.js";
// Внутри renderTasks переменная задачи называется t и перекрывает импорт —
// поэтому там используется псевдоним tr_.
const tr_ = t;

/**
 * Названия собраний из общего справочника (фаза 5, шаг 5).
 *
 * ⚠️ Только ДЛЯ ВЫВОДА. `settings.congregations` не трогается ни здесь, ни
 * где-либо ещё: это история автодополнения самого модуля, и подмешивать в неё
 * чужие записи значило бы завести обратную запись, которая по умолчанию
 * выключена (аудит §3) — опечатки из свободного поля потекли бы в общий слой.
 *
 * **Номер приклеивается к названию в скобках** — «Название (19588)». В
 * Конгрессах он вшит в строку именно так, и без склейки одно и то же собрание
 * висело бы в списке дважды: своей строкой с номером и справочной без. Это
 * ОБРАТНАЯ операция к `CWDirectory.parseName()` и, в отличие от него, не
 * догадка: номер лежит отдельным полем, мы его не угадываем, а форматируем.
 *
 * Справочник не приехал или ещё не прочитан — список ровно прежний.
 */
export function directoryCongregations(){
  try{
    let D=self.CWDirectory;
    if(!D||!D.ready)return[];
    return D.all().map(r=>{
      let name=String(r.name||"").trim();
      if(!name)return"";
      let num=String(r.congNumber||"").trim();
      if(!num||name.endsWith("("+num+")"))return name;
      return name+" ("+num+")";
    }).filter(Boolean);
  }catch(e){console.warn("Конгрессы: справочник собраний недоступен",e);return[]}
}
export function renderLists(){
  let s=S();
  s.congregations=clean(s.congregations);
  s.speakers=clean(s.speakers.concat((s.speakerProfiles||[]).map(p=>p.name)));
  s.assignmentTypes=clean(s.assignmentTypes);
  s.assignmentKinds=clean(s.assignmentKinds);
  $("#congregationDatalist").innerHTML=clean(s.congregations.concat(directoryCongregations())).map(x=>`<option value="${esc(x)}"></option>`).join("");
  $("#speakerDatalist").innerHTML=s.speakers.map(x=>`<option value="${esc(x)}"></option>`).join("");
  $("#typeDatalist").innerHTML=s.assignmentTypes.map(x=>`<option value="${esc(x)}"></option>`).join("");
  $("#kindDatalist").innerHTML=s.assignmentKinds.map(x=>`<option value="${esc(x)}"></option>`).join("")
}
export function render(){
  archiveRender();
  renderCongresses();
  renderLists();
  renderSettings();
  refreshScreen();
  let c=A();
  document.body.classList.toggle("cong-empty",!c);
  let ce=$("#congressEmpty");
  if(ce)ce.hidden=!!c;
  if(!c){/* Раньше после удаления последнего конгресса на экране оставалась таблица заданий уже несуществующего конгресса. */let b=$("#tasksBody");
    if(b)b.innerHTML="";
    let t=$("#tableTitle");
    if(t)t.textContent="";
    ["congressName","congressPlace","congressDate"].forEach(id=>{
      let el=$("#"+id);
      if(el)el.value=""
    });
    let mn=$("#congressMetaName");
    if(mn)mn.textContent="";
    let ml=$("#congressMetaLine");
    if(ml)ml.textContent="";
    return
  }
  $("#congressName").value=c.name;
  $("#congressPlace").value=c.place||"";
  $("#congressDate").value=c.date||"";
  $("#tableTitle").textContent=tableHeading(c);/* Компактная шапка (фаза UI-упрощения): то же имя/дата/место, что и в
скрытых по умолчанию input-полях выше, но как читаемый текст без входа в
настройки. Поля не удалены — редактирование через #congressSettingsBtn
по-прежнему меняет ту же модель. */let mn=$("#congressMetaName");
if(mn)mn.textContent=c.name;
let ml=$("#congressMetaLine");
if(ml){
  let parts=[];
  if(c.date)parts.push("📅 "+fmt(c.date));
  if(c.place)parts.push("📍 "+esc(c.place));
  ml.innerHTML=parts.join(" · ")
}
renderTasks()
  /* Блокировка доменных контролов ставится ПОСЛЕ перерисовки: строки заданий
     пересоздаются через innerHTML, и без повторного вызова новые элементы
     остались бы редактируемыми, а UI выглядел бы рабочим. */
  applyDegradedUI();}
/* Удаление серии обратимо (аудит 09 U5-А): сразу, без вопроса, и «Отменить»
   10 с — серия встаёт на прежнее место, конгрессы, ещё не взявшие другую
   серию, возвращаются в неё. Сами конгрессы удаление не трогает. */
function removeSeries(sid){
  let list=store.st.series||[],si=list.findIndex(s=>s.id===sid);if(si<0)return;
  let ser=list[si],members=[];
  store.st.congresses.forEach(c=>{if(c.seriesId===sid){members.push(c.id);c.seriesId=null}});
  store.st.series=list.filter(s=>s.id!==sid);save();renderCongresses();
  dialog.undo(t("cong.undo.series_deleted"),()=>{
    let cur=store.st.series||(store.st.series=[]);
    if(cur.some(s=>s.id===sid)){dialog.alert(t("cong.undo.failed"));return}
    cur.splice(Math.min(si,cur.length),0,ser);
    store.st.congresses.forEach(c=>{if(members.includes(c.id)&&!c.seriesId)c.seriesId=sid});
    save();renderCongresses()})}
export function renderCongresses(){
  let b=$("#congressList");
  let series=store.st.series||[];
  let bySeries={},none=[];
  store.st.congresses.forEach(c=>{
    if(c.seriesId&&series.some(s=>s.id===c.seriesId))(bySeries[c.seriesId]=bySeries[c.seriesId]||[]).push(c);
    else none.push(c)
  });
  let cardHTML=c=>`<div class="congress ${c.id===store.st.activeId?"active":""}" data-c="${c.id}"><b>${esc(c.name)}</b><br><small>${esc(fmt(c.date))}</small></div>`;
  let html="";
  series.forEach(s=>{
    let items=bySeries[s.id]||[];
    html+=`<div class="series-header"><span>${esc(s.name)}</span><span class="series-actions"><button type="button" class="tiny light icon-text-btn" data-addc="${s.id}" title="${esc(t("cong.title.add_to_series"))}">${icon("plus")}<span>${esc(t("cong.btn.add_congress"))}</span></button>${items.length>1?`<button type="button" class="tiny light icon-btn" data-linkseries="${s.id}" title="${esc(t("cong.title.link_series"))}" aria-label="${esc(t("cong.title.link_series"))}">${icon("link")}</button>`:""}<button type="button" class="tiny danger icon-btn" data-delseries="${s.id}" title="${esc(t("cong.btn.delete_series"))}" aria-label="${esc(t("cong.btn.delete_series"))}">${icon("trash")}</button></span></div>`;
    html+=items.length?items.map(cardHTML).join(""):`<p class="hint series-empty">${esc(t("cong.hint.series_empty"))}</p>`
  });
  if(none.length){
    if(series.length)html+=`<div class="series-header"><span>${esc(t("cong.opt.no_series"))}</span></div>`;
    html+=none.map(cardHTML).join("")
  }
  b.innerHTML=html;
  $$("#congressList .congress").forEach(d=>d.onclick=()=>{
    store.st.activeId=d.dataset.c;
    let c=A();
    store.sel=c?.tasks[0]?.id||null;
    save();
    render()
  });
  $$("#congressList [data-addc]").forEach(btn=>btn.onclick=()=>openNew(btn.dataset.addc));
  $$("#congressList [data-linkseries]").forEach(btn=>btn.onclick=()=>openLinkSeries(btn.dataset.linkseries));
  $$("#congressList [data-delseries]").forEach(btn=>btn.onclick=()=>removeSeries(btn.dataset.delseries))
  /* Частичная перерисовка пересоздаёт динамические доменные контролы
     (.status-sel, .rm, .ed, .le, [data-addc], [data-delseries],
     [data-linkseries]). Вызывается отдельно от render(), поэтому блокировку
     нужно поставить здесь заново — иначе контролы снова кликабельны. */
  applyDegradedUI();
}
export function renderSettings(){
  let s=S(),sd=sender();
  $("#letterLanguage").value=docLang();
  $("#letterFont").value=s.font;
  $("#letterFontSize").value=s.fontSize;/* Отправитель правится только в хабе (фаза 4, 23.10.2026) — здесь сводка. */let sum=$("#senderSummary");
  if(sum)sum.textContent=["name","code","address","phone1","phone2","email"].map(f=>String(sd[f]||"").trim()).filter(Boolean).join(" · ")||t("cong.sender.not_set")
}
export function peopleHTML(t){
  let a=(t.participants||[]).filter(p=>p.name||p.congregation);
  return a.length?a.map(p=>`<div class="participant-line">${esc(p.name||"")}${p.congregation?` <span class="muted">(${esc(p.congregation)})</span>`:""}</div>`).join(""):`<span class="no-part"><span class="muted no-part__dash">—</span><span class="no-part__text">${esc(tr_("cong.msg.no_participant"))}</span></span>`
}
/* Индикатор состояния письма (фаза UI-упрощения, решение по колонке
«Письмо»): `letterSent` НЕ дублирует `status` в модели — это независимое
булево поле (js/state.js `row()`), которое может разойтись со статусом
(ручная смена статуса в селекте не трогает letterSent). Отдельная колонка
убрана из десктоп-таблицы, но сам факт остаётся виден — компактной иконкой
рядом со status-select, а не вторым badge. Показывается только когда письмо
вообще применимо к строке (noAssignmentNeeded=false), иначе — ничего. */
function mailIndicatorHTML(t){
  if(noAssignmentNeeded(t))return"";
  return t.letterSent?`<span class="mail-flag mail-flag--sent" role="img" title="${esc(tr_("cong.status.letter_sent"))}" aria-label="${esc(tr_("cong.status.letter_sent"))}">${icon("mail")}</span>`:`<span class="mail-flag mail-flag--pending" role="img" title="${esc(tr_("cong.status.letter_pending"))}" aria-label="${esc(tr_("cong.status.letter_pending"))}">${icon("mail")}</span>`
}
export function renderTasks(){
  let c=A(),b=$("#tasksBody");
  if(!b)return;
  b.innerHTML="";
  if(!c)return;
  (c.tasks||[]).forEach(t=>{
    let section=isSection(t);
    let statusSel=(section||noAssignmentNeeded(t))?"":`<select class="status status-sel" title="${esc(tr_("cong.title.task_status"))}" aria-label="${esc(tr_("cong.title.task_status"))}" data-s="${esc(t.status||"")}">${STATUSES.map(s=>`<option value="${esc(s)}"${s===(t.status||"")?" selected":""}>${esc(tStatus(s))}</option>`).join("")}</select>`;
    let letterBtn=(section||noAssignmentNeeded(t))?"":`<button type="button" class="tiny icon-btn le" title="${esc(tr_("cong.th.letter"))}" aria-label="${esc(tr_("cong.th.letter"))}">${icon("mail")}</button>`;
    let linkMark=t.linkId?`<span class="link-badge" title="${esc(tr_("cong.link.badge_title"))}">${icon("link")}${linkCount(t.linkId)}</span>`:"";
    let tr=document.createElement("tr");
    tr.className=(section?"section-title ":"")+(t.id===store.sel?"selected":"");
    tr.onclick=e=>{
      if(e.target.closest("button,select,input,textarea,a,label"))return;
      let compact=window.matchMedia("(max-width:680px)").matches;
      if(compact){
        openEdit(t.id);
        return
      }
      store.sel=t.id;
      renderTasks()
    };
    tr.innerHTML=`<td class="time" data-label="${esc(tr_("cong.th.time"))}">${esc(dt(t.time))}</td><td class="num" data-label="№">${esc(t.number)}</td><td class="topic" data-label="${esc(tr_("cong.th.topic"))}">${esc(t.title)}${linkMark}</td><td class="speaker" data-label="${esc(tr_("cong.th.speaker"))}">${section&&!(t.participants||[]).some(p=>p.name||p.congregation)?"":peopleHTML(t)}</td><td class="kind" data-label="${esc(tr_("cong.th.interview"))}">${t.kind?`<span class="pill">${esc(t.kind)}</span>`:""}</td><td class="dur" data-label="${esc(tr_("cong.th.min"))}">${esc(t.duration)}</td><td class="status-cell" data-label="${esc(tr_("cong.th.status"))}"><div class="status-cell__row">${statusSel}${section?"":mailIndicatorHTML(t)}</div></td><td class="reh" data-label="${esc(tr_("cong.th.rehearsal"))}">${t.rehearsal?"✓":""}</td><td class="actions-cell" data-label="${esc(tr_("cong.th.actions"))}"><div class="row-actions"><button type="button" class="tiny icon-btn ed" title="${esc(tr_("cong.btn.edit"))}" aria-label="${esc(tr_("cong.btn.edit"))}">${icon("edit")}</button>${letterBtn}<div class="md-menu row-menu"><button type="button" class="tiny icon-btn row-more" title="${esc(tr_("cong.title.more"))}" aria-label="${esc(tr_("cong.title.more"))}" aria-haspopup="true" aria-expanded="false">${icon("more")}</button><div class="md-menu__panel md-menu__panel-end" role="menu" hidden><button type="button" class="md-menu__item md-menu__item-danger rm" role="menuitem">${icon("trash")}<span>${esc(tr_("cong.btn.delete"))}</span></button></div></div></div></td>`;
    b.appendChild(tr);
    tr.querySelector('.ed').onclick=e=>{
      e.stopPropagation();
      openEdit(t.id)
    };
    let le=tr.querySelector('.le');
    if(le)le.onclick=e=>{
      e.stopPropagation();
      openLetter(t.id)
    };
    tr.querySelector('.rm').onclick=e=>{
      e.stopPropagation();
      removeTask(t.id)
    };
    let ss=tr.querySelector('.status-sel');
    if(ss)ss.onchange=e=>{
      e.stopPropagation();
      t.status=ss.value;
      ss.dataset.s=ss.value;
      propagateStatus(t);
      save()
    }
  });
  bindRowMenus(b)
}
/* Меню «⋮» построчно (delete в overflow). Один делегирующий обработчик на
tbody вместо N слушателей на N кнопок — renderTasks() перерисовывает
содержимое таблицы (innerHTML), но сам узел #tasksBody не пересоздаётся,
поэтому обработчик вешается один раз и переживает все последующие
перерисовки (иначе addEventListener копился бы с каждым render). Поведение
(открыть/закрыть/Esc/клик мимо) сознательно не через initMenu() из
topbar-menu.js: та фабрика на один статичный триггер+панель, а здесь их
много и они появляются/исчезают вместе со строками. */
let rowMenusBound=false;
function closeAllRowMenus(except){
  $$(".row-menu .md-menu__panel").forEach(p=>{
    if(p===except)return;
    if(p.hidden)return;
    p.hidden=true;
    let btn=p.previousElementSibling;
    if(btn)btn.setAttribute("aria-expanded","false")
  })
}
function bindRowMenus(tbody){
  if(rowMenusBound)return;
  rowMenusBound=true;
  tbody.addEventListener("click",e=>{
    let trigger=e.target.closest(".row-more");
    if(trigger){
      e.stopPropagation();
      let panel=trigger.nextElementSibling;
      let willOpen=panel.hidden;
      closeAllRowMenus();
      panel.hidden=!willOpen;
      trigger.setAttribute("aria-expanded",willOpen?"true":"false");
      return
    }
    if(e.target.closest(".row-menu .md-menu__panel"))closeAllRowMenus()
  });
  document.addEventListener("click",e=>{
    if(e.target.closest(".row-menu"))return;
    closeAllRowMenus()
  });
  document.addEventListener("keydown",e=>{
    if(e.key!=="Escape")return;
    let open=document.querySelector(".row-menu .md-menu__panel:not([hidden])");
    if(!open)return;
    e.stopPropagation();
    let btn=open.previousElementSibling;
    closeAllRowMenus();
    if(btn){
      btn.setAttribute("aria-expanded","false");
      btn.focus()
    }
  })
  /* Частичная перерисовка пересоздаёт динамические доменные контролы
     (.status-sel, .rm, .ed, .le, [data-addc], [data-delseries],
     [data-linkseries]). Вызывается отдельно от render(), поэтому блокировку
     нужно поставить здесь заново — иначе контролы снова кликабельны. */
  applyDegradedUI();
}
