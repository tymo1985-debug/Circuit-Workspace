/**
 * Circuit Workspace — congress-project/js/combo.js
 * Источники для общего поля выбора (shared/combobox.js) в окне задания
 * (шаг 2 «Справочники», 02.12.2026). Заменяют прежние <datalist>.
 *
 * «Создать «…»» — без вопроса (решение Алекса 02.12.2026): значение сразу
 * ложится в список модуля. В общий справочник собраний не пишет — это
 * отдельный пункт (запись в CWDirectory из модуля).
 *
 * Собрание докладчика подставляет обработчик change поля имени (tasks.js):
 * выбор в списке порождает change, как ручной ввод.
 */
import { S, addList, save } from "./state.js";
import { directoryCongregations, renderLists } from "./render.js";
import { t } from "./i18n.js";

function create(key) {
  return (value) => {
    addList(key, [value]);
    save();
    renderLists();
  };
}

function profileCongregations() {
  let m = new Map();
  (S().speakerProfiles || []).forEach((p) => {
    let k = String(p.name || "").trim().toLowerCase();
    if (k && p.congregation && !m.has(k)) m.set(k, p.congregation);
  });
  return m;
}

export function registerCombos() {
  let C = self.CWCombobox;
  if (!C) return;
  C.register("speakers", {
    items: () => {
      let pc = profileCongregations();
      return (S().speakers || []).map((v) => ({ value: v, hint: pc.get(String(v).trim().toLowerCase()) || "" }));
    },
    onCreate: create("speakers"),
  });
  C.register("groups", {
    items: () => {
      let shared = new Set(directoryCongregations().map((v) => v.toLowerCase()));
      let tag = t("cong.dl.tag_shared");
      let all = (S().congregations || []).concat(directoryCongregations());
      return all.map((v) => ({ value: v, tag: shared.has(String(v).toLowerCase()) ? tag : "" }));
    },
    onCreate: create("congregations"),
  });
  C.register("types", { items: () => S().assignmentTypes || [], onCreate: create("assignmentTypes") });
  C.register("kinds", { items: () => S().assignmentKinds || [], onCreate: create("assignmentKinds") });
}
