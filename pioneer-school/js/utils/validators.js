// validators.js

const Validators = {
  required(value, fieldLabel) {
    if (value === undefined || value === null || String(value).trim() === '') {
      return T('ps.val.field_required', { field: fieldLabel });
    }
    return null;
  },
  showErrors(errors) {
    if (!errors || !errors.length) return;
    /* Общий диалог (аудит 09 U5, срез 5); нет CWDialog — сообщение пропускается. */
    if (self.CWDialog) self.CWDialog.alert(errors.join('\n'));
  }
};

window.Validators = Validators;
