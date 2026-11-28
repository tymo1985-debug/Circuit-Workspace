// Auto-generated module: dom.js

export const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));

/* Общий диалог вместо alert/confirm браузера (аудит 09 U5, срез 3; shared/dialog.js).
   Нет CWDialog — сообщение пропускается, на вопрос ответ «нет»: без согласия
   ничего не выполняется. undo — обратимое удаление: сразу и «Отменить» 10 с. */
export const dialog={
  alert:(m)=>self.CWDialog?self.CWDialog.alert(m):Promise.resolve(),
  confirm:(m,o)=>self.CWDialog?self.CWDialog.confirm(m,o):Promise.resolve(false),
  undo:(m,run)=>{if(self.CWDialog)self.CWDialog.toast(m,{onAction:run})},
};
