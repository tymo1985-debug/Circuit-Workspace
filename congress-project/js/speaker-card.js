/**
 * Circuit Workspace — congress-project/js/speaker-card.js
 * Карточка докладчика (пункт 3 «Справочники», 02.12.2026): контакты и
 * история заданий по всем конгрессам модуля. Докладчики живут только в
 * Конгрессах (решение Алекса 02.12.2026) — общий слой `people` не трогается.
 *
 * Данные — прежние `settings.speakerProfiles` ({name, congregation, email,
 * phone, whatsapp, notes}); схема не меняется. Имя в карточке не правится:
 * переименование — в списке, оно меняет и задания (dir-logic.js).
 */
import { $ } from "./dom.js";
import { S, save, store } from "./state.js";
import { renderLists } from "./render.js";
import { t } from "./i18n.js";
import { fmt } from "./utils.js";
import { normValue } from "./dir-logic.js";
import { listChangedOutside } from "./dir-list.js";

const FIELDS = ["congregation", "email", "phone", "whatsapp", "notes"];
let current = "";

function profileOf(name) {
  let k = normValue(name);
  return (S().speakerProfiles || []).find((p) => normValue(p.name) === k) || null;
}

function initials(name) {
  return String(name || "").trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();
}

/* Задания, где докладчик — участник; новые сверху. */
export function speakerHistory(st, name) {
  let k = normValue(name), out = [];
  ((st && st.congresses) || []).forEach((c) => {
    (c.tasks || []).forEach((tk) => {
      let p = (tk.participants || []).find((x) => normValue(x.name) === k);
      if (p) out.push({ congress: c.name || "", date: c.date || "", number: tk.number || "", type: tk.type || "", title: tk.title || "", phone: p.phone || "" });
    });
  });
  out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return out;
}

function historyRow(h) {
  let row = document.createElement("div");
  row.className = "sc-hist__row";
  let main = document.createElement("span");
  main.className = "sc-hist__main";
  main.textContent = h.congress;
  let meta = document.createElement("span");
  meta.className = "sc-hist__meta";
  meta.textContent = [h.type, h.number ? "№" + h.number : "", h.title].filter(Boolean).join(" · ");
  let date = document.createElement("span");
  date.className = "sc-hist__date";
  date.textContent = fmt(h.date);
  row.append(main, meta, date);
  return row;
}

export function openSpeakerCard(name) {
  current = name;
  let p = profileOf(name) || {};
  let hist = speakerHistory(store.st, name);
  $("#scAvatar").textContent = initials(name);
  $("#scName").textContent = name;
  $("#scSub").textContent = p.congregation || "";
  FIELDS.forEach((f) => {
    $("#sc_" + f).value = p[f] || "";
  });
  /* Телефон из последнего задания — подсказка, а не запись в профиль. */
  let lastPhone = (hist.find((h) => h.phone) || {}).phone || "";
  $("#sc_phone").placeholder = lastPhone || t("cong.ph.participant_phone");
  let box = $("#scHistory");
  box.textContent = "";
  if (hist.length) hist.forEach((h) => box.appendChild(historyRow(h)));
  else {
    let e = document.createElement("p");
    e.className = "hint";
    e.textContent = t("cong.sc.no_history");
    box.appendChild(e);
  }
  $("#scHistTitle").textContent = t("cong.sc.history", { n: hist.length });
  $("#speakerCardDialog").showModal();
}

export function saveSpeakerCard() {
  let s = S();
  s.speakerProfiles = s.speakerProfiles || [];
  let p = profileOf(current);
  let vals = {};
  FIELDS.forEach((f) => {
    vals[f] = $("#sc_" + f).value.trim();
  });
  let empty = FIELDS.every((f) => !vals[f]);
  if (!p && empty) {
    $("#speakerCardDialog").close();
    return;
  }
  if (!p) {
    p = { name: current, congregation: "", email: "", phone: "", whatsapp: "", notes: "" };
    s.speakerProfiles.push(p);
  }
  FIELDS.forEach((f) => {
    p[f] = vals[f];
  });
  save();
  renderLists();
  $("#speakerCardDialog").close();
  if ($("#listDialog").open) listChangedOutside();
}
