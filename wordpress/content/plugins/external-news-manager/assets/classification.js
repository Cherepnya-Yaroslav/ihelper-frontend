/* Supports classic editor and Gutenberg. Native categories stay the single source of truth. */
(function () {
  function init() {
    var root = document.getElementById('enm-classification-fields');
    if (!root || root.dataset.ready) return;
    root.dataset.ready = '1';
    var general = root.querySelector('[name="enm_classification[general]"]');
    var platforms = Array.from(root.querySelectorAll('[name="enm_classification[platforms][]"]'));
    var config = window.enmClassification || {map: {}};
    var editor = window.wp && wp.data && wp.data.select('core/editor');
    var managed = Object.values(config.map).flatMap(function (group) { return Object.values(group); });
    var lastCategories = '';
    function message() {
      var missing = [];
      if (!root.querySelector('[name="enm_classification[directions][]"]:checked')) missing.push('направление');
      if (!root.querySelector('[name="enm_classification[types][]"]:checked')) missing.push('тип публикации');
      if (!general.checked && !platforms.some(function (el) { return el.checked; })) missing.push('площадки или вариант «Общий материал»');
      var status = root.querySelector('[data-enm-status]');
      status.textContent = missing.length ? 'Перед публикацией заполните: ' + missing.join(', ') + '.' : 'Поля для фильтров сайта заполнены. Сохраните запись, чтобы применить изменения.';
      status.style.color = missing.length ? '#996800' : '#006b32';
    }
    function selectedTerms() {
      return Object.entries(config.map).flatMap(function (entry) {
        return Array.from(root.querySelectorAll('[name="enm_classification[' + entry[0] + '][]"]:checked')).map(function (box) { return entry[1][box.value]; });
      });
    }
    root.addEventListener('change', function (event) {
      if (event.target === general && general.checked) platforms.forEach(function (el) { el.checked = false; });
      if (platforms.includes(event.target) && event.target.checked) general.checked = false;
      if (editor) {
        var chosen = selectedTerms();
        var categories = (editor.getEditedPostAttribute('categories') || []).filter(function (id) { return !managed.includes(id) && (!chosen.length || id !== config.defaultCategory); }).concat(chosen);
        lastCategories = JSON.stringify(categories);
        wp.data.dispatch('core/editor').editPost({categories: categories});
      }
      message();
    });
    if (editor) {
      function syncFromEditor() {
        var categories = editor.getEditedPostAttribute('categories') || [];
        var signature = JSON.stringify(categories);
        if (signature === lastCategories) return;
        lastCategories = signature;
        Object.entries(config.map).forEach(function (entry) {
          root.querySelectorAll('[name="enm_classification[' + entry[0] + '][]"]').forEach(function (box) { box.checked = categories.includes(entry[1][box.value]); });
        });
        if (platforms.some(function (el) { return el.checked; })) general.checked = false;
        message();
      }
      syncFromEditor();
      var unsubscribe = wp.data.subscribe(syncFromEditor);
      window.addEventListener('pagehide', unsubscribe, {once: true});
    }
    message();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  new MutationObserver(init).observe(document.body, {childList: true, subtree: true});
})();
