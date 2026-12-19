/* pikabu-mods.js — локальные переключатели модов для Pikabu Games.
 * Рендерит чекбоксы для модов в папке mods/ и синхронизирует массив
 * `enabledMods` в localStorage. После переключения — авто-релоад,
 * чтобы моды применились без ручного нажатия кнопки.
 */
(function () {
  "use strict";

  var MODS = [
    { file: "mods/Gemstones.js", name: "Самоцветы", desc: "Новые драгоценные камни и минералы." },
    { file: "mods/Natural_disasters.js", name: "Природные катастрофы", desc: "Торнадо, землетрясения, метеориты." },
    { file: "mods/Temperature+.js", name: "Температура+", desc: "Расширенные инструменты для температуры." },
    { file: "mods/Science_mod.js", name: "Наука", desc: "Химия: новые элементы и реакции." }
  ];

  var VALID_FILES = MODS.map(function (m) { return m.file; });

  function getEnabled() {
    try {
      var raw = localStorage.getItem("enabledMods");
      var arr = raw ? JSON.parse(raw) : [];
      return arr.filter(function (x) { return VALID_FILES.indexOf(x) !== -1; });
    } catch (e) {
      return [];
    }
  }

  function setEnabled(arr) {
    try {
      localStorage.setItem("enabledMods", JSON.stringify(arr));
    } catch (e) { /* storage blocked */ }
  }

  // При инициализации чистим localStorage от удалённых модов
  try {
    var _raw = localStorage.getItem("enabledMods");
    if (_raw) {
      var _arr = JSON.parse(_raw);
      var _clean = _arr.filter(function (x) { return VALID_FILES.indexOf(x) !== -1; });
      if (_clean.length !== _arr.length) setEnabled(_clean);
    }
  } catch (e) { /* ignore */ }

  function render() {
    var host = document.getElementById("pikabuMods");
    if (!host) return;

    var enabled = getEnabled();
    host.innerHTML = "";

    MODS.forEach(function (m) {
      var row = document.createElement("label");
      row.style.display = "block";
      row.style.margin = "0.6em 0";
      row.style.cursor = "pointer";
      row.style.fontSize = "0.85em";

      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.style.marginRight = "0.6em";
      cb.checked = enabled.indexOf(m.file) !== -1;
      cb.addEventListener("change", function () {
        var cur = getEnabled();
        if (cb.checked) {
          if (cur.indexOf(m.file) === -1) cur.push(m.file);
        } else {
          cur = cur.filter(function (x) { return x !== m.file; });
        }
        setEnabled(cur);
        // Авто-релоад: моды регистрируются при загрузке страницы,
        // поэтому после переключения нужно перезагрузить игру.
        setTimeout(function () { location.reload(); }, 400);
      });

      row.appendChild(cb);

      var title = document.createElement("strong");
      title.textContent = m.name;
      row.appendChild(title);

      var desc = document.createElement("span");
      desc.textContent = " — " + m.desc;
      row.appendChild(desc);

      host.appendChild(row);
    });
  }

  window.pikabuRenderMods = render;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();