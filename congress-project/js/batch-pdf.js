import { A } from "./state.js";
import { dialog } from "./dom.js";
import { isLetterable } from "./utils.js";
import { letterHTML, snapshotLetter } from "./letters.js";
import { t } from "./i18n.js";

/* PDF собирается ТЕКСТОМ (решение Алекса 21.10.2026, п.26 аудита): раньше лист
   растрировался через html2canvas — текст не выделялся, файлы были тяжёлыми, а
   граница страницы могла разрезать строку пополам. Шрифт — общий шрифт PDF
   Noto Sans, настоящими начертаниями (Ф6 визуального аудита 24.10.2026;
   прежде — DejaVu одним начертанием, жирный рисовался обводкой контура). */
const STACK={tag:"Конгрессы",FONTS:[],SETS: {batch:['../shared/vendor/jspdf.umd.min.js','../shared/fonts/noto-sans-pdf-regular.js','../shared/fonts/noto-sans-pdf-bold.js','../shared/fonts/noto-sans-pdf-italic.js','../shared/fonts/noto-sans-pdf-bolditalic.js']},onError(){
  dialog.alert(t("cong.batch.pdf_failed"))
}
};
/* Геометрия .letter-page (794×1123 px, поля 92/100/70) в пунктах A4: 1 px = 0,75 pt. */
const PT=0.75,PAGE={width:595.28,height:841.89},PAD={top:92*PT,side:100*PT,bottom:70*PT};
/* Тот же набор глифов, что в субсете шрифта: символ вне набора jsPDF молча
   обрезает вместе с остатком строки (см. pioneer-school/js/export/pdfExport.js). */
const FONT_SAFE=/[^\x20-\x7E\u00A0-\u017F\u0400-\u04FF\u2013\u2014\u2018-\u201E\u2026\u2116]/g;
const ILLEGAL=/[\\/:*?"<>|\u0000-\u001f]/g;
const RESERVED=/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

export function sanitizePdfName(value,fallback="Письмо"){
  let name=String(value==null?"":value).replace(ILLEGAL,"-").replace(/\s+/g," ").trim().replace(/[. ]+$/g,"");
  if(!name||RESERVED.test(name))name=fallback;
  if(name.length>140)name=name.slice(0,140).replace(/[. ]+$/g,"");
  return(name||fallback)+".pdf";
}

export function batchPdfNames(tasks){
  let used=new Map();
  return(tasks||[]).map((task,index)=>{
    let participant=((task.participants||[])[0]||{}).name||"";
    let parts=[task.number?"№"+String(task.number).trim():"",participant,task.title||""].map(x=>String(x).trim()).filter(Boolean);
    let stem=sanitizePdfName(parts.join(" — ")||("Письмо "+(index+1))).slice(0,-4);
    let key=stem.toLocaleLowerCase(),count=(used.get(key)||0)+1;used.set(key,count);
    return stem+(count>1?" ("+count+")":"")+".pdf";
  });
}

export function installBatchPdfActions(){
  let add=(sourceId,id,labelKey,titleKey)=>{
    let source=document.getElementById(sourceId);if(!source||document.getElementById(id))return;
    let button=source.cloneNode(true);button.id=id;button.removeAttribute("data-i18n");
    button.setAttribute("data-i18n-title",titleKey);button.title=t(titleKey);
    let label=button.querySelector("span");if(label){label.setAttribute("data-i18n",labelKey);label.textContent=t(labelKey)}
    source.insertAdjacentElement("afterend",button);
  };
  add("allLettersBtn","separatePdfsBtn","cong.btn.separate_pdfs","cong.title.separate_pdfs");
  add("lettersPrintAllBtn","lettersExportSeparateBtn","cong.btn.separate_pdfs","cong.title.separate_pdfs");
}

/* Начертания: в файл попадает только то, что понадобилось письму. */
const FACES={
  normal:["NotoSans.ttf","PDF_FONT_NOTO_SANS"],
  bold:["NotoSans-Bold.ttf","PDF_FONT_NOTO_SANS_BOLD"],
  italic:["NotoSans-Italic.ttf","PDF_FONT_NOTO_SANS_ITALIC"],
  bolditalic:["NotoSans-BoldItalic.ttf","PDF_FONT_NOTO_SANS_BOLDITALIC"]
};
const LIST_INDENT=24;

/** Письмо → абзацы и пункты списков: куски текста с начертанием, выравнивание,
    отбивка снизу. <br> — принудительный перенос. */
function letterBlocks(article){
  let blocks=[];
  let read=(el,more)=>{
    let runs=[];
    let walk=(node,on)=>{
      node.childNodes.forEach(ch=>{
        if(ch.nodeType===3)runs.push({text:ch.nodeValue,...on});
        else if(ch.nodeType===1){
          let tag=ch.tagName;
          if(tag==="BR")runs.push({br:true});
          else walk(ch,{b:on.b||tag==="STRONG"||tag==="B",i:on.i||tag==="EM"||tag==="I",u:on.u||tag==="U"});
        }
      });
    };
    walk(el,{b:false,i:false,u:false});
    blocks.push({runs,align:el.style.textAlign,...more});
  };
  [...article.children].forEach(el=>{
    let gap=el.style.marginBottom==="0px"?0:el.classList.contains("letter-header")?8*PT:14*PT;
    if(el.tagName!=="UL"&&el.tagName!=="OL"){read(el,{gap,indent:0});return}
    let items=[...el.children],n=el.start||1;
    items.forEach((li,i)=>read(li,{gap:i<items.length-1?0:gap,indent:LIST_INDENT,mark:el.tagName==="UL"?"•":(n+i)+"."}));
  });
  return blocks;
}

async function renderLetterPdf(html){
  if(!self.CWPdfStack||!await self.CWPdfStack.ensure(STACK,"batch")||!self.jspdf||Object.values(FACES).some(f=>!self[f[1]]))throw new Error("PDF stack unavailable");
  let host=document.createElement("div");
  host.style.cssText="position:fixed;left:-10000px;top:0;width:794px;pointer-events:none";
  host.innerHTML=html;document.body.appendChild(host);
  try{
    let article=host.querySelector(".letter-page");
    if(!article)throw new Error("Letter HTML unavailable");
    let px=parseFloat(article.style.fontSize)||17,size=px*PT,lineH=size*1.32;
    let doc=new self.jspdf.jsPDF({unit:"pt",format:"a4",orientation:"portrait"}),added={};
    let face=run=>{
      let style=(run.b?"bold":"")+(run.i?"italic":"")||"normal";
      if(!added[style]){
        let[file,name]=FACES[style];
        doc.addFileToVFS(file,self[name]);doc.addFont(file,"NotoSans",style);added[style]=true;
      }
      doc.setFont("NotoSans",style);
    };
    face({});doc.setFontSize(size);doc.setTextColor(0);doc.setDrawColor(0);doc.setFillColor(0);doc.setLineWidth(size*0.05);
    let bottom=PAGE.height-PAD.bottom,y=PAD.top;
    /* Ширина — тем начертанием, которым токен будет нарисован. */
    let w=tok=>{face(tok);return doc.getTextWidth(tok.text)};
    let isSpace=tok=>/^\s+$/.test(tok.text);
    letterBlocks(article).forEach(block=>{
      let left=PAD.side+block.indent,width=PAGE.width-PAD.side-left;
      /* Слова с начертанием; пробелы остаются отдельными токенами, чтобы
         ширина строки совпадала с тем, что рисуется. */
      let lines=[[]],lineW=0,wrapped=new Set();
      let push=(tok)=>{
        let tw=w(tok);
        if(isSpace(tok)){if(!lines[lines.length-1].length)return;lines[lines.length-1].push(tok);lineW+=tw;return}
        if(lineW+tw>width&&lines[lines.length-1].length){
          wrapped.add(lines.length-1);lines.push([]);lineW=0;
        }
        lines[lines.length-1].push(tok);lineW+=tw;
      };
      block.runs.forEach(run=>{
        if(run.br){lines.push([]);lineW=0;return}
        String(run.text||"").replace(/\s+/g," ").replace(FONT_SAFE,"-").split(/( )/).forEach(part=>{
          if(part)push({text:part,b:run.b,i:run.i,u:run.u})
        });
      });
      lines.forEach((line,at)=>{
        while(line.length&&isSpace(line[line.length-1]))line.pop();
        if(y+lineH>bottom){doc.addPage("a4","portrait");y=PAD.top}
        if(block.mark&&!at){
          if(block.mark==="•")doc.circle(left-12,y+size*0.62,size*0.13,"F");
          else{face({});doc.text(block.mark,left-6,y,{baseline:"top",align:"right"})}
        }
        let free=width-line.reduce((n,tok)=>n+w(tok),0),gaps=line.filter(isSpace).length;
        /* По ширине — кроме последней строки абзаца. */
        let extra=block.align==="justify"&&gaps&&wrapped.has(at)?free/gaps:0;
        let x=left+(block.align==="right"?free:block.align==="center"?free/2:0);
        line.forEach(tok=>{
          let tw=w(tok)+(isSpace(tok)?extra:0);
          if(!isSpace(tok))doc.text(tok.text,x,y,{baseline:"top"});
          if(tok.u)doc.line(x,y+size*1.02,x+tw,y+size*1.02);
          x+=tw;
        });
        y+=lineH;
      });
      y+=block.gap;
    });
    return new Uint8Array(doc.output("arraybuffer"));
  }finally{host.remove()}
}

function crc32(bytes){
  let crc=-1;
  for(let i=0;i<bytes.length;i++){
    crc^=bytes[i];
    for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  return(crc^-1)>>>0
}
function u16(n){return[n&255,(n>>>8)&255]}
function u32(n){return[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255]}
function zipBlob(files){
  let encoder=new TextEncoder(),local=[],central=[],offset=0;
  files.forEach(file=>{
    let name=encoder.encode(file.name),data=file.data,crc=crc32(data);
    let head=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0),...name]);
    local.push(head,data);
    central.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset),...name]));
    offset+=head.length+data.length;
  });
  let centralSize=central.reduce((sum,x)=>sum+x.length,0);
  return new Blob([...local,...central,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(centralSize),...u32(offset),...u16(0)])],{type:"application/zip"});
}
function download(blob,name){
  let url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;
  a.download=name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function zipName(){
  let base=String(A()?.name||"Конгресс").replace(ILLEGAL,"-").replace(/\s+/g," ").trim()||"Конгресс";
  return sanitizePdfName(base+" — отдельные письма").replace(/\.pdf$/i,".zip")
}

async function exportToDirectory(tasks,names,handle){
  let done=0;
  for(let i=0;i<tasks.length;i++){
    let bytes=await renderLetterPdf(letterHTML(tasks[i],A())),writable;
    try{
      writable=await(await handle.getFileHandle(names[i],{create:true})).createWritable();
      await writable.write(bytes);
      await writable.close();
      writable=null
    }
    catch(err){if(writable)await writable.abort().catch(()=>{});throw err}
    await snapshotLetter(tasks[i],"batch-pdf",A());done++;
  }
  return done;
}
async function exportToZip(tasks,names){
  let files=[];
  for(let i=0;i<tasks.length;i++)files.push({name:names[i],data:await renderLetterPdf(letterHTML(tasks[i],A()))});
  download(zipBlob(files),zipName());
  for(let i=0;i<tasks.length;i++)await snapshotLetter(tasks[i],"batch-pdf",A());
  return files.length;
}
export async function exportSeparatePdfs(){
  let tasks=(A()?.tasks||[]).filter(isLetterable);
  if(!tasks.length){dialog.alert(t("cong.batch.no_letters"));return 0}
  let names=batchPdfNames(tasks),handle=null,picker=typeof self.showDirectoryPicker==="function";
  if(picker){
    try{
      handle=await self.showDirectoryPicker({mode:"readwrite",id:"congress-letter-pdfs"})
    }catch(err){
      if(err&&err.name==="AbortError")return 0;
      console.error("Конгрессы: папка для PDF не выбрана",err);
      dialog.alert(t("cong.batch.export_failed"));
      return 0
    }
  }
  try{
    let count=handle?await exportToDirectory(tasks,names,handle):await exportToZip(tasks,names);
    dialog.alert(t(handle?"cong.batch.saved_folder":"cong.batch.saved_zip",{n:count}));return count;
  }catch(err){console.error("Конгрессы: пакетный PDF не создан",err);dialog.alert(t("cong.batch.export_failed"));return 0}
}
export const _batchPdfTest={zipBlob,renderLetterPdf,exportToDirectory,exportToZip};
