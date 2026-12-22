// Auto-generated module: main.js
import { exportAllData, openBackup } from "./backup.js";
import { applyLinkSeries, createNew, createSeries, openCongressSettings, openNew, openNewSeries, saveCongressSettings } from "./congress.js";
import { collectList, collectProfiles, openList, openProfiles, renderListPreview, saveList, saveProfiles, toggleTextView } from "./directories.js";
import { bindListView, collectIntoList } from "./dir-list.js";
import { registerCombos } from "./combo.js";
import { saveSpeakerCard } from "./speaker-card.js";
import { $, $$, dialog } from "./dom.js";
import { init as initI18n, t } from "./i18n.js";
import { allLetters, copyComposerText, editComposerTemplate, openLetter, openLettersMode, printLetter, renderLetters, saveComposerToArchive, toggleComposerEdit, openDocsArchive } from "./letters.js";
import { initScreens, onScreen } from "./screens.js";
import { initDocLangChips } from "./doclang-chip.js";
import { openPrintColumns, planFitReduce, planFitRotate, planFitTwoPages, planFitZoom, printSelectedPlan } from "./plan.js";
import { exportSeparatePdfs, installBatchPdfActions } from "./batch-pdf.js";
import { printWithOrientation } from "./printing.js";
import { render, renderLists, renderSettings, renderTasks } from "./render.js";
import { A, KEY, S, adoptTemplates, announceParked, baseSettings, demo, flushNow, initState, isValidState, load, makeBackup, migrate, subscribeForeign, newC, save, store } from "./state.js";
import { addTask, checkProgram, drawParts, duplicateCurrent, getParts, initEtToggles, saveEdit } from "./tasks.js";
import { openMatchReport } from "./matching.js";
import { initMobile } from "./mobile.js";
import { initPdfImport } from "./pdf-import.js";
import { initJwSearch, openJwSearch } from "./jw-search.js";
import { initMenu } from "./topbar-menu.js";
import { addMin, clean, clone, id, isLetterable, isSection, today, tv } from "./utils.js";

/* Заметное, но НЕ блокирующее сообщение. Место то же, что у ошибки запуска:
   заводить второй компонент ради одного случая незачем, а alert посреди
   загрузки пришлось бы закрывать до того, как человек поймёт, о чём речь.
   Заведено под перенос шаблонов: до 26.08.2026 его отказ уходил только в
   консоль, то есть не существовал для пользователя вовсе. */
export function showStartupNotice(text){let b=$("#errorBox");if(!b)return;b.textContent=text;b.classList.remove("hidden")}
/* Сбой показывается понятным текстом и короткой строкой причины; стек и
   окружение — по кнопке «Скопировать диагностику» (shared/errors.js), а не
   сырым текстом на экране (аудит 08, п.15). */
export function showError(head,err){
  let b=$("#errorBox");
  if(!b)return;
  let msg=err&&err.message?err.message:String(err||"");
  b.textContent="";
  let p=document.createElement("p");
  p.className="error-box__text";
  p.textContent=t("cong.err.friendly");
  let d=document.createElement("p");
  d.className="error-box__detail";
  d.textContent=head+(msg?": "+msg:"");
  b.append(p,d);
  if(self.CWErrors){
    let btn=document.createElement("button");
    btn.type="button";
    btn.className="light tiny";
    btn.textContent=t("errors.copy");
    btn.onclick=()=>self.CWErrors.copy().then(ok=>{
      btn.textContent=t(ok?"errors.copied":"errors.copy_failed")
    });
    b.append(btn)
  }
  b.classList.remove("hidden")
}
function startupFailed(e){try{self.CWErrors?.note(e,"congress:start")}catch(x){}showError(t("cong.err.start"),e)}
window.onerror=(m,u,l,c,e)=>{showError(t("cong.err.js"),e||m)};
export function clearSelectionIfOutside(e){
  if(!store.sel)return;
  if(e.target.closest('dialog,.program-table,.sidebar,button,input,select,textarea,label,.md-topbar-v2,.md-menu'))return;
  store.sel=null;
  renderTasks()
}
export function bind(){
  onScreen("letters",renderLetters);
  initScreens();
  initDocLangChips();
  initMenu("#congressMoreBtn","#congressMoreMenu");
  initMenu("#printMenuBtn","#printMenu");
  initMenu("#importPdfBtn","#importPdfMenu");
  initMenu("#duplicateMenuBtn","#duplicateMenu");
// Дублирующее меню — первый .md-menu внутри native <dialog>. Escape на
// открытом <dialog> закрывает его нативно как часть действия по умолчанию
// той же клавиши, независимо от stopPropagation в initMenu() — это два
// разных обработчика одной клавиши. preventDefault нужен на этапе capture,
// до того как initMenu() успеет скрыть панель (иначе к моменту проверки в
// обработчике cancel она уже hidden). Локально для editDialog; другие
// initMenu() вызовы (вне диалогов) не затронуты.
$("#editDialog").addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#duplicateMenu").hidden)e.preventDefault()},true);
$("#editDialog").addEventListener("cancel",e=>{if(!$("#duplicateMenu").hidden)e.preventDefault()});
document.addEventListener('click',clearSelectionIfOutside);
$("#newSeriesBtn").onclick=openNewSeries;
$("#createSeriesBtn").onclick=createSeries;
$("#newCongressBtn").onclick=()=>openNew();
$("#emptyNewCongressBtn").onclick=()=>openNew();
$("#lettersEmptyNewBtn").onclick=()=>openNew();
$("#createCongressBtn").onclick=createNew;
$("#lsApplyBtn").onclick=applyLinkSeries;
$("#congressSettingsBtn").onclick=openCongressSettings;
$("#saveCongressSettingsBtn").onclick=saveCongressSettings;
$("#letterSettingsBtn").onclick=()=>{
  renderSettings();
  $("#letterSettingsDialog").showModal()
};
$("#directoryBtn").onclick=()=>openList("groups");
$("#speakersBtn").onclick=()=>openList("speakers");
$("#openProfilesBtn").onclick=openProfiles;
$("#dlModeBtn").onclick=toggleTextView;
$("#dlCollectBtn").onclick=collectIntoList;
$("#dlTabs").onclick=e=>{
  let b=e.target.closest("[data-mode]");
  if(b)openList(b.dataset.mode)
};
bindListView();
registerCombos();
$("#saveSpeakerCardBtn").onclick=saveSpeakerCard;
$("#typesBtn").onclick=()=>openList("types");
$("#saveProfilesBtn").onclick=saveProfiles;
$("#collectProfilesBtn").onclick=collectProfiles;
$("#saveListBtn").onclick=saveList;
$("#collectListBtn").onclick=collectList;
$("#matchDirectoryBtn").onclick=openMatchReport;
$("#sortListBtn").onclick=()=>{
  $("#listEditor").value=clean($("#listEditor").value.split(/\n/)).join("\n");
  renderListPreview()
};
$("#clearListBtn").onclick=async()=>{
  if(await dialog.confirm(t("cong.confirm.clear_list"),{danger:true})){
    $("#listEditor").value="";
    renderListPreview()
  }
};
$("#docsArchiveBtn").onclick=openDocsArchive;
$("#backupBtn").onclick=openBackup;
$("#downloadBackupBtn").onclick=exportAllData;
$("#resetAppBtn").onclick=async()=>{
  if(await dialog.confirm(t("cong.confirm.reset_all"),{danger:true})){
// Единственная копия перед необратимым сбросом — та, что makeBackup() как раз
// пишет. С фазы 4 запись асинхронна, поэтому сброс ЖДЁТ её и не идёт дальше,
// если копия не легла: стереть всё, не сохранив копию, — ровно тот бесшумный
// отказ, ради которого копия и заведена. Это единственное место, где ожидание
// обязательно; остальные вызовы makeBackup() ничего не ждут, потому что после
// них данные остаются на месте.
makeBackup("cong.msg.before_reset").then(ok=>{if(!ok){dialog.alert(t("cong.alert.backup_failed"));return}
localStorage.removeItem(KEY);store.st={congresses:[],activeId:null,settings:baseSettings(),series:[]};
// Сброс обязан дойти до диска сразу: newC() ставит запись в очередь, а
// пользователь после «стереть всё» вполне может тут же закрыть вкладку.
flushNow("reset");
render()
})
}
};
$("#deleteCongressBtn").onclick=async()=>{
let c=A();
if(c&&(await dialog.confirm(t("cong.confirm.delete_congress",{name:c.name}),{danger:true}))&&A()===c){
makeBackup("cong.backup.before_delete_congress");
store.st.congresses=store.st.congresses.filter(x=>x.id!==c.id);
store.st.activeId=store.st.congresses[0]?.id||null;
save();
render()
}
};
$("#addTaskBtn").onclick=()=>addTask(store.sel,false);
$("#addSectionBtn").onclick=()=>addTask(store.sel,true);
$("#checkProgramBtn").onclick=checkProgram;
initPdfImport();
initJwSearch();
$("#importPdfJwBtn").onclick=openJwSearch;
$("#lettersPrintAllBtn").onclick=allLetters;
$("#lettersMarkAllBtn").onclick=()=>{
if(!A())return;
A().tasks.forEach(t=>{
if(isLetterable(t)){
t.letterSent=true;
t.letterSentDate=today();
t.status="Письмо отправлено"
}
});
save();
renderTasks();
openLettersMode()
};
$("#printPlanBtn").onclick=()=>openPrintColumns();
$("#printSelectedPlan").onclick=printSelectedPlan;
$("#planFitZoomBtn").onclick=planFitZoom;
$("#planFitReduceBtn").onclick=planFitReduce;
$("#planFitTwoPagesBtn").onclick=planFitTwoPages;
$("#planFitRotateBtn").onclick=planFitRotate;
$("#orientationPrintBtn").onclick=()=>{
let o=$("#printOrientation").value;
$("#orientationDialog").close();
let after=store.pendingPrintAfter;
store.pendingPrintAfter=null;
printWithOrientation(store.pendingPrintHTML,o,store.pendingPrintFilename,undefined,undefined,after)
};
$("#saveEditBtn").onclick=saveEdit;
$("#duplicateTaskBtn").onclick=()=>duplicateCurrent(false);
$("#duplicateTaskEmptyBtn").onclick=()=>duplicateCurrent(true);
$("#addEditParticipant").onclick=()=>{
let p=getParts();
p.push({name:"",congregation:""});
drawParts(p)
};
initEtToggles();
$("#quickTime").onchange=e=>{
if(e.target.value)$("#eTime").value=tv(e.target.value)
};
$("#timeMinus").onclick=()=>$("#eTime").value=addMin($("#eTime").value,-5);
$("#timePlus").onclick=()=>$("#eTime").value=addMin($("#eTime").value,5);
$("#timeClear").onclick=()=>$("#eTime").value="";
$("#printLetterBtn").onclick=printLetter;
$("#composerEditBtn").onclick=toggleComposerEdit;
$("#composerTemplateBtn").onclick=editComposerTemplate;
$("#composerCopyBtn").onclick=copyComposerText;
$("#composerSaveBtn").onclick=saveComposerToArchive;
$("#allLettersBtn").onclick=allLetters;
$("#previewTemplateBtn").onclick=()=>{
if(!A())return;
let task=A().tasks.find(x=>!isSection(x))||A().tasks[0];
if(task)openLetter(task.id)
};
$("#resetLetterBtn").onclick=async()=>{
if(await dialog.confirm(t("cong.confirm.reset_letter"),{danger:true})){
store.st.settings=baseSettings();
save();
renderSettings();
renderLists()
}
};
["congressName","congressPlace","congressDate"].forEach(id=>$("#"+id).oninput=e=>{
let c=A();
if(!c)return;
let m={congressName:"name",congressPlace:"place",congressDate:"date"};
c[m[id]]=e.target.value;
save();
render()
});
["letterFont","letterFontSize"].forEach(id=>$("#"+id).oninput=e=>{
let m={letterFont:"font",letterFontSize:"fontSize"};
S()[m[id]]=e.target.value;
save()
});
$("#letterLanguage").onchange=e=>{
self.CWDocLang?.set(e.target.value);
renderSettings()
};
$("#exportBtn").onclick=exportAllData;
$("#importInput").onchange=e=>{
let f=e.target.files[0];
if(!f)return;
let r=new FileReader();
r.onerror=()=>dialog.alert(t("cong.alert.file_unreadable"));
r.onload=()=>{
let prev=clone(store.st);
try{
let parsed=JSON.parse(r.result);
if(!isValidState(parsed)){
  dialog.alert(t("cong.alert.not_a_backup"));
  return
}
makeBackup("cong.msg.before_import");
store.st=parsed;
migrate();
store.st.activeId=store.st.activeId||store.st.congresses[0]?.id;
save();
render()
}catch(err){
store.st=prev;
dialog.alert(t("cong.alert.import_failed",{error:err.message}))
}finally{
e.target.value=""
}
};
r.readAsText(f)
};
window.addEventListener("beforeinstallprompt",e=>{
e.preventDefault();
store.deferredPrompt=e;
$("#installBtn").classList.remove("hidden")
});
$("#installBtn").onclick=()=>{
if(store.deferredPrompt){
store.deferredPrompt.prompt();
store.deferredPrompt=null;
$("#installBtn").classList.add("hidden")
}
};
if(typeof CWUpdate!=="undefined")CWUpdate.init({swUrl:"service-worker.js",ui:"silent",hubHref:"../index.html"});
setInterval(save,5*60*1000);
window.addEventListener("beforeunload",e=>{
if($$("dialog[open]").length){
e.preventDefault();
e.returnValue=""
}
})
}
document.addEventListener("DOMContentLoaded",()=>{
  try{
    self.CWDocLang?.init({module:"congress-project",langs:["uk","ru","de"],apply:false});
    installBatchPdfActions();
    bind();
    $("#separatePdfsBtn").onclick=exportSeparatePdfs;
    $("#lettersExportSeparateBtn").onclick=exportSeparatePdfs;
    initI18n(render);
// Данные лежат в общей базе (фаза 3), а чтение IndexedDB асинхронно — значит
// load() должен дождаться. У ожидания есть предел внутри CWState: недоступная
// или заблокированная база означает работу на прежнем ключе, а не «модуль не
// открылся». Сбой на этом пути показывается в том же errorBox, что и сбой
// синхронного запуска: молча белого экрана быть не должно.
// Шаблоны писем живут в общем хранилище (фаза 2). Чтение асинхронное, но
// запуск модуля его НЕ ждёт: чтение стартует ЗДЕСЬ, параллельно с состоянием,
// а до готовности pickTemplate() читает прежний источник.
let templatesReady=self.CWTemplates?.init?.()||Promise.resolve();
/* Фаза C1: sender уже подключён и синхронен, поэтому здесь нет реального
   ожидания — только точка, которую C2 сможет расширить, не трогая остальной
   порядок загрузки. */
/* ЗАЩИТА ОБНОВЛЕНИЯ: `?.ready?.()` уже безопасен к отсутствию метода, но
   оставляем явную форму — старый sender без ready() считается готовым. */
let senderReady=(self.CWSender&&typeof self.CWSender.ready==="function")?self.CWSender.ready():Promise.resolve();
Promise.all([initState(),senderReady]).then(()=>{load();announceParked();initMobile();subscribeForeign();
// ⚠️ Перенос идёт ПОСЛЕ load(), а не по готовности хранилища. Раньше это были
// две несвязанные цепочки, и цепочка шаблонов стабильно приходила первой:
// adoptTemplates() читал ещё дефолтное store.st, не находил правленых
// шаблонов, молча возвращал false и больше не повторялся — то есть перенос
// не выполнялся НИКОГДА. Разбор: docs/documents/02-templates-migration-audit.md.
// Своя ветка ошибок обязательна: сбой переноса не должен уходить в errorBox
// запуска, модуль при нём работает на прежнем источнике.
templatesReady.then(()=>adoptTemplates()).then(res=>{
  if(res==="failed")showStartupNotice(t("cong.alert.templates_move_failed"))
}).catch(e=>console.error("Конгрессы: хранилище шаблонов недоступно",e));
}).catch(startupFailed);
// Общий справочник собраний (фаза 5, шаг 5) подпитывает автодополнение поля
// собрания. Запуск его НЕ ждёт: до готовности datalist ровно прежний, а после
// перерисовывается. Модуль в справочник не пишет — обратная запись выключена
// намеренно, иначе опечатки из свободного поля утекали бы в общий слой.
self.CWDirectory?.init?.().then(ok=>{if(ok)renderLists()}).catch(e=>console.error("Конгрессы: справочник собраний недоступен",e));
// Соседняя вкладка или Клиндарий поправили карточку — список обновляется без
// перезагрузки. Событие приходит через маячок cw-directory-rev.
self.CWDirectory?.onChange?.(()=>renderLists())}catch(e){startupFailed(e)}})
