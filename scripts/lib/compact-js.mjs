/**
 * Circuit Workspace — scripts/lib/compact-js.mjs
 *
 * Канонический «сжатый» вид JS для текстовых проверок гейта: токены исходника
 * подряд, без комментариев и переводов строк; пробел — только между двумя
 * словами (`export function f`, `return x`). Строки, шаблоны и регулярные
 * выражения переносятся как есть.
 *
 * Зачем: часть проверок сверяет код Конгрессов регулярным выражением,
 * написанным под прежнюю сгенерированную однострочную запись
 * (`.then(taken=>{if(taken){`). После форматирования кода (аудит 09, Ф5 п.4)
 * те же выражения применяются к compactJs(src) — проверка не зависит от
 * переносов и отступов, а смысл её не меняется.
 */
import * as acorn from 'acorn';

const WORD = /^[\p{L}\p{N}_$]/u;
const WORD_END = /[\p{L}\p{N}_$]$/u;

export function compactJs(src, { sourceType = 'module' } = {}) {
  let out = '';
  for (const tok of acorn.tokenizer(src, { ecmaVersion: 'latest', sourceType })) {
    const text = src.slice(tok.start, tok.end);
    if (out && WORD_END.test(out) && WORD.test(text)) out += ' ';
    out += text;
  }
  return out;
}
