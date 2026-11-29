// Auto-generated module: utils.js

export const id=()=>crypto?.randomUUID?crypto.randomUUID():String(Date.now())+Math.random();
/* Делегирование в общий слой (28.08.2026), см. shared/escape.js. Своя
   редакция не экранировала апостроф — теперь экранирует. */
export const esc=s=>self.CWEscape.html(s);
export const clone=o=>JSON.parse(JSON.stringify(o));
export function fmt(d){return d?new Date(d+"T00:00:00").toLocaleDateString("uk-UA"):""}
export function today(){return self.CWDates.today()}
export function tv(v){let m=String(v||"").trim().match(/^(\d{1,2}):(\d{2})$/);return m?String(m[1]).padStart(2,"0")+":"+m[2]:""}
export function dt(v){v=tv(v);return v?v.replace(/^0/,""):""}
export function addMin(v,n){
  v=tv(v)||"09:00";
  let p=v.split(":"),t=(+p[0]*60+ +p[1]+n+1440)%1440;
  return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0")
}
export function congressTheme(c){return(c&&String(c.theme||"").trim())||String(c?.name||"").trim()||"Конгресс"}
export function tableHeading(c){
  let h=congressTheme(c),p=[];
  if(c?.date)p.push(fmt(c.date));
  if(c?.place)p.push(c.place);
  return h+(p.length?" ("+p.join(" · ")+")":"")
}
export function isSection(t){
  let s=String(t.type||"").toLowerCase(),title=String(t.title||"").toLowerCase();
  return !!t.section||s.includes("раздел")||title.includes("ранкова програма")||title.includes("пополуднева програма")||title.includes("утренняя программа")||title.includes("послеобеденная программа")||s.includes("розділ")||s.includes("abschnitt")||s.includes("sekcja")||s.includes("section")||title.includes("vormittagsprogramm")||title.includes("nachmittagsprogramm")||title.includes("program poranny")||title.includes("program popołudniowy")||title.includes("morning program")||title.includes("afternoon program")
}
export function hasSpeaker(t){return !!((t.participants||[])[0]||{}).name}
/* «Музыка» на языках интерфейса: у этой строки нет докладчика, письма и статуса. */
const MUSIC_WORDS=new Set(["музика","музыка","musik","muzyka","music"]);
export function noAssignmentNeeded(t){
  let type=String(t.type||"").trim().toLowerCase(),title=String(t.title||"").trim().toLowerCase();
  return MUSIC_WORDS.has(type)||MUSIC_WORDS.has(title)
}
export function isLetterable(t){return (!isSection(t)||hasSpeaker(t))&&!noAssignmentNeeded(t)}
export function clean(a){
  let seen={};
  return(a||[]).map(x=>String(x||"").trim()).filter(x=>{
    let k=x.toLowerCase();
    if(!x||seen[k])return false;
    seen[k]=1;
    return true
  }).sort((a,b)=>a.localeCompare(b,"uk"))
}
