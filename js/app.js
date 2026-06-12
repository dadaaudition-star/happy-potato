/**
 * Happy Potato — gratitude journal
 * Saves to localStorage. JS is required for that; layout is Presently-inspired.
 */
(function () {
  "use strict";

  var STORAGE_ENTRIES = "happyPotato_entries";
  var STORAGE_THEME = "happyPotato_theme";
  var STORAGE_FONT = "happyPotato_font";
  var STORAGE_TEXT_SIZE = "happyPotato_textSize";

  var THEMES = [
    { id: "potato", name: "Parchment", icon: "🌿" },
    { id: "tomato", name: "Tomato", icon: "🍅" },
    { id: "warm-cream", name: "Terracotta", icon: "🍂" },
    { id: "forest", name: "Forest Floor", icon: "🌲" },
    { id: "night", name: "True Black", icon: "🌙" },
    { id: "cobalt", name: "Royal Cobalt", icon: "✦" },
    { id: "lavender", name: "Deep Plum", icon: "💜" },
    { id: "dusty-rose", name: "Dusty Rose", icon: "🎀" },
    { id: "risograph", name: "Risograph", icon: "🌸" },
    { id: "honey", name: "Honeycomb", icon: "🍯" },
    { id: "snow", name: "First Snow", icon: "❄️" },
    { id: "rainy", name: "Rainy Day", icon: "🌧️" },
    { id: "coral-ink", name: "Coral Ink", icon: "◆" },
    { id: "soft-sage", name: "Soft Sage", icon: "🍃" }
  ];

  var MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  var screens = {
    today: document.getElementById("screen-today"),
    history: document.getElementById("screen-history"),
    "on-this-day": document.getElementById("screen-on-this-day"),
    settings: document.getElementById("screen-settings")
  };

  var homeTimeline = document.getElementById("home-timeline");
  var homeToast = document.getElementById("home-toast");
  var historySearch = document.getElementById("history-search");
  var historyList = document.getElementById("history-list");
  var historyNoResults = document.getElementById("history-no-results");
  var pickMonth = document.getElementById("pick-month");
  var pickDay = document.getElementById("pick-day");
  var onThisDayList = document.getElementById("on-this-day-list");
  var onThisDayEmpty = document.getElementById("on-this-day-empty");
  var themeGrid = document.getElementById("theme-grid");
  var themeIllustration = document.getElementById("theme-illustration");
  var entryDialog = document.getElementById("entry-dialog");
  var dialogDate = document.getElementById("dialog-date");
  var dialogText = document.getElementById("dialog-text");
  var dialogToast = document.getElementById("dialog-toast");
  var statsDialog = document.getElementById("stats-dialog");
  var statsList = document.getElementById("stats-list");
  var weatherLayer = document.getElementById("weather-layer");
  var navButtons = document.querySelectorAll(".nav-btn");

  var editingEntryId = null;
  var toastTimer = null;
  var saveTimer = null;

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function getTodayParts() {
    var now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      date: now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()),
      monthDay: pad(now.getMonth() + 1) + "-" + pad(now.getDate())
    };
  }

  function parseDateStr(dateStr) {
    var p = dateStr.split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function addDays(dateStr, delta) {
    var d = parseDateStr(dateStr);
    d.setDate(d.getDate() + delta);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function formatLongDate(dateStr) {
    return parseDateStr(dateStr).toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  function loadEntries() {
    try {
      var raw = localStorage.getItem(STORAGE_ENTRIES);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveEntries(entries) {
    localStorage.setItem(STORAGE_ENTRIES, JSON.stringify(entries));
  }

  function loadSetting(key, fallback) {
    return localStorage.getItem(key) || fallback;
  }

  function saveSetting(key, value) {
    localStorage.setItem(key, value);
  }

  function findEntryByDate(entries, date) {
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].date === date) return entries[i];
    }
    return null;
  }

  function findEntryById(entries, id) {
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].id === id) return entries[i];
    }
    return null;
  }

  function datePartsFromStr(dateStr) {
    var p = dateStr.split("-");
    return {
      date: dateStr,
      year: Number(p[0]),
      monthDay: p[1] + "-" + p[2]
    };
  }

  function upsertEntry(text, dateStr) {
    var trimmed = text.trim();
    if (!trimmed) return false;

    var entries = loadEntries();
    var parts = datePartsFromStr(dateStr);
    var existing = findEntryByDate(entries, dateStr);
    var now = new Date().toISOString();

    if (existing) {
      existing.text = trimmed;
      existing.updatedAt = now;
    } else {
      entries.push({
        id: crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now(),
        date: parts.date,
        monthDay: parts.monthDay,
        year: parts.year,
        text: trimmed,
        createdAt: now,
        updatedAt: now
      });
    }

    saveEntries(entries);
    return true;
  }

  function sortNewestFirst(entries) {
    return entries.slice().sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    });
  }

  function showToast(el, msg) {
    if (toastTimer) clearTimeout(toastTimer);
    el.textContent = msg;
    el.classList.add("visible");
    toastTimer = setTimeout(function () {
      el.textContent = "";
      el.classList.remove("visible");
    }, 2200);
  }

  function scheduleSave(text, dateStr, toastEl) {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      if (upsertEntry(text, dateStr)) {
        showToast(toastEl, "Saved.");
      }
    }, 600);
  }

  function promptForDate(dateStr, todayDate) {
    if (dateStr === todayDate) {
      return "What are you grateful for today?";
    }
    if (dateStr === addDays(todayDate, -1)) {
      return "What were you grateful for yesterday?";
    }
    return "";
  }

  function buildTimelineSlots() {
    var today = getTodayParts().date;
    var yesterday = addDays(today, -1);
    var entries = sortNewestFirst(loadEntries());
    var byDate = {};
    entries.forEach(function (e) { byDate[e.date] = e; });

    var slots = [{ date: today, type: "current" }, { date: yesterday, type: "yesterday" }];

    entries.forEach(function (e) {
      if (e.date !== today && e.date !== yesterday) {
        slots.push({ date: e.date, type: "past", entry: e });
      }
    });

    return slots.map(function (slot) {
      slot.entry = slot.entry || byDate[slot.date] || null;
      slot.prompt = promptForDate(slot.date, today);
      return slot;
    });
  }

  function renderHomeTimeline() {
    var slots = buildTimelineSlots();
    homeTimeline.innerHTML = "";

    slots.forEach(function (slot) {
      var item = document.createElement("article");
      item.className = "timeline-item timeline-item--" + (slot.type === "current" ? "current" : "past");

      var dot = document.createElement("span");
      dot.className = "timeline-dot";
      dot.setAttribute("aria-hidden", "true");

      var dateEl = document.createElement("p");
      dateEl.className = "timeline-date";
      dateEl.textContent = formatLongDate(slot.date);

      item.appendChild(dot);
      item.appendChild(dateEl);

      if (slot.type === "current" || (slot.type === "yesterday" && !slot.entry)) {
        var input = document.createElement("textarea");
        input.className = "timeline-entry-input";
        input.rows = 2;
        input.placeholder = slot.prompt;
        input.value = slot.entry ? slot.entry.text : "";
        input.dataset.date = slot.date;

        input.addEventListener("input", function () {
          scheduleSave(input.value, slot.date, homeToast);
        });
        input.addEventListener("blur", function () {
          if (saveTimer) clearTimeout(saveTimer);
          if (input.value.trim()) {
            upsertEntry(input.value, slot.date);
            showToast(homeToast, "Saved.");
          }
        });

        item.appendChild(input);
      } else if (slot.entry) {
        var preview = document.createElement("p");
        preview.className = "timeline-preview";
        preview.textContent = slot.entry.text;
        item.style.cursor = "pointer";
        item.addEventListener("click", function () {
          openEntryDialog(slot.entry.id);
        });
        item.appendChild(preview);
      } else {
        var prompt = document.createElement("p");
        prompt.className = "timeline-prompt";
        prompt.textContent = slot.prompt;
        item.appendChild(prompt);
      }

      homeTimeline.appendChild(item);
    });
  }

  function renderSearchResults() {
    var q = historySearch.value.toLowerCase().trim();
    var entries = sortNewestFirst(loadEntries());
    var today = getTodayParts().date;

    if (q) {
      entries = entries.filter(function (e) {
        return e.text.toLowerCase().indexOf(q) !== -1 ||
          e.date.indexOf(q) !== -1 ||
          formatLongDate(e.date).toLowerCase().indexOf(q) !== -1;
      });
    }

    historyList.innerHTML = "";
    historyNoResults.hidden = entries.length > 0;

    entries.forEach(function (entry) {
      var item = document.createElement("button");
      item.type = "button";
      item.className = "timeline-item timeline-item--" + (entry.date === today ? "current" : "past");

      var dot = document.createElement("span");
      dot.className = "timeline-dot";

      var dateEl = document.createElement("p");
      dateEl.className = "timeline-date";
      dateEl.textContent = formatLongDate(entry.date);

      var preview = document.createElement("p");
      preview.className = "timeline-preview";
      preview.textContent = entry.text;

      item.appendChild(dot);
      item.appendChild(dateEl);
      item.appendChild(preview);

      item.addEventListener("click", function () {
        openEntryDialog(entry.id);
      });

      historyList.appendChild(item);
    });
  }

  function openEntryDialog(id) {
    var entry = findEntryById(loadEntries(), id);
    if (!entry) return;
    editingEntryId = id;
    dialogDate.textContent = formatLongDate(entry.date);
    dialogText.value = entry.text;
    dialogToast.textContent = "";
    entryDialog.showModal();
    dialogText.focus();
  }

  function closeEntryDialog() {
    editingEntryId = null;
    entryDialog.close();
  }

  function renderOnThisDay() {
    var monthDay = pickMonth.value + "-" + pickDay.value;
    var entries = loadEntries()
      .filter(function (e) { return e.monthDay === monthDay; })
      .sort(function (a, b) { return b.year - a.year; });

    onThisDayList.innerHTML = "";
    onThisDayEmpty.hidden = entries.length > 0;

    entries.forEach(function (entry) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "on-this-day-card";

      var yearEl = document.createElement("p");
      yearEl.className = "on-this-day-year";
      yearEl.textContent = String(entry.year);

      var textEl = document.createElement("p");
      textEl.className = "on-this-day-text";
      textEl.textContent = entry.text;

      card.appendChild(yearEl);
      card.appendChild(textEl);

      card.addEventListener("click", function () {
        openEntryDialog(entry.id);
      });

      onThisDayList.appendChild(card);
    });
  }

  function populateDatePickers() {
    pickMonth.innerHTML = "";
    MONTH_NAMES.forEach(function (name, i) {
      var opt = document.createElement("option");
      opt.value = pad(i + 1);
      opt.textContent = name;
      pickMonth.appendChild(opt);
    });
    updateDayOptions();
  }

  function updateDayOptions() {
    var month = Number(pickMonth.value);
    var daysInMonth = new Date(2024, month, 0).getDate();
    var prev = pickDay.value;
    pickDay.innerHTML = "";
    for (var d = 1; d <= daysInMonth; d++) {
      var opt = document.createElement("option");
      opt.value = pad(d);
      opt.textContent = d;
      pickDay.appendChild(opt);
    }
    if (prev && Number(prev) <= daysInMonth) pickDay.value = prev;
  }

  function setOnThisDayToToday() {
    var t = getTodayParts();
    pickMonth.value = pad(t.month);
    updateDayOptions();
    pickDay.value = pad(t.day);
    renderOnThisDay();
  }

  function applyTheme(themeId) {
    if (themeId === "ocean") themeId = "cobalt";
    var theme = THEMES.find(function (t) { return t.id === themeId; }) || THEMES[0];
    document.body.className = document.body.className.replace(/theme-\S+/g, "").trim();
    document.body.classList.add("theme-" + theme.id);
    themeIllustration.textContent = theme.icon;
    saveSetting(STORAGE_THEME, theme.id);
    updateWeatherEffect(theme.id);
    renderThemeGrid(theme.id);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.body).getPropertyValue("--header-bg").trim();
  }

  function renderThemeGrid(selectedId) {
    themeGrid.innerHTML = "";
    THEMES.forEach(function (theme) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-card" + (theme.id === selectedId ? " selected" : "");
      btn.innerHTML = '<span class="theme-card-icon">' + theme.icon + '</span><span class="theme-card-name">' + theme.name + '</span>';
      btn.addEventListener("click", function () { applyTheme(theme.id); });
      themeGrid.appendChild(btn);
    });
  }

  var FONT_CLASSES = ["font-system", "font-arial", "font-calibri", "font-franklin", "font-serif"];
  var SIZE_CLASSES = ["size-small", "size-cozy", "size-comfortable", "size-large", "size-extra-large"];

  function normalizeFont(stored) {
    if (stored === "sans" || stored === "rounded" || stored === "literary") return "system";
    return stored;
  }

  function applyFont(font) {
    FONT_CLASSES.forEach(function (c) { document.body.classList.remove(c); });
    document.body.classList.add("font-" + font);
    saveSetting(STORAGE_FONT, font);
    var radio = document.querySelector('input[name="font-family"][value="' + font + '"]');
    if (radio) radio.checked = true;
  }

  function applyTextSize(size) {
    SIZE_CLASSES.forEach(function (c) { document.body.classList.remove(c); });
    document.body.classList.add("size-" + size);
    saveSetting(STORAGE_TEXT_SIZE, size);
    var radio = document.querySelector('input[name="text-size"][value="' + size + '"]');
    if (radio) radio.checked = true;
  }

  function updateWeatherEffect(themeId) {
    weatherLayer.classList.remove("active");
    weatherLayer.innerHTML = "";
    if (themeId !== "rainy" && themeId !== "snow") return;
    weatherLayer.classList.add("active");
    if (themeId === "snow" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (var i = 0; i < 28; i++) {
        var flake = document.createElement("span");
        flake.className = "snowflake";
        flake.textContent = "❄";
        flake.style.left = Math.random() * 100 + "%";
        flake.style.fontSize = 6 + Math.random() * 10 + "px";
        flake.style.animationDuration = 6 + Math.random() * 8 + "s";
        flake.style.animationDelay = Math.random() * 8 + "s";
        weatherLayer.appendChild(flake);
      }
    }
  }

  function computeStats() {
    var entries = loadEntries();
    if (!entries.length) return null;
    var sorted = entries.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var dateSet = {};
    entries.forEach(function (e) { dateSet[e.date] = true; });
    var latest = sorted[sorted.length - 1].date;
    var run = 0;
    var d = latest;
    while (dateSet[d]) { run++; d = addDays(d, -1); }
    return {
      total: entries.length,
      first: formatLongDate(sorted[0].date),
      latest: formatLongDate(latest),
      run: run
    };
  }

  function renderStats() {
    var s = computeStats();
    statsList.innerHTML = "";
    if (!s) {
      statsList.innerHTML = "<p class=\"stats-lead\">No entries yet.</p>";
      return;
    }
    var rows = [
      ["Entries written", String(s.total)],
      ["First entry", s.first],
      ["Most recent", s.latest],
      ["Recent run", s.run === 1 ? "1 day" : s.run + " days in a row"]
    ];
    rows.forEach(function (row) {
      var dt = document.createElement("dt");
      dt.textContent = row[0];
      var dd = document.createElement("dd");
      dd.textContent = row[1];
      statsList.appendChild(dt);
      statsList.appendChild(dd);
    });
  }

  function showScreen(name) {
    Object.keys(screens).forEach(function (key) {
      screens[key].hidden = key !== name;
      screens[key].classList.toggle("active", key === name);
    });
    navButtons.forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.screen === name);
    });
    document.body.classList.toggle("hide-illustration", name === "settings");
    document.getElementById("fab-on-this-day").classList.toggle("hidden", name === "settings");

    if (name === "today") renderHomeTimeline();
    if (name === "history") renderSearchResults();
    if (name === "on-this-day") renderOnThisDay();

    location.hash = name;
  }

  function exportEntries() {
    var data = { version: 1, app: "Happy Potato", exportedAt: new Date().toISOString(), entries: loadEntries() };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "happy-potato-backup-" + getTodayParts().date + ".json";
    a.click();
    showToast(document.getElementById("backup-toast"), "Backup downloaded.");
  }

  function importEntries(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var incoming = Array.isArray(data) ? data : data.entries;
        if (!Array.isArray(incoming)) throw new Error("bad format");
        var existing = loadEntries();
        var byId = {};
        var byDate = {};
        existing.forEach(function (e) { byId[e.id] = true; byDate[e.date] = true; });
        var added = 0;
        var skipped = 0;
        incoming.forEach(function (item) {
          if (!item || !item.date || !item.text) { skipped++; return; }
          if ((item.id && byId[item.id]) || byDate[item.date]) { skipped++; return; }
          var p = item.date.split("-");
          existing.push({
            id: item.id || "id-" + Date.now() + "-" + Math.random(),
            date: item.date,
            monthDay: item.monthDay || p[1] + "-" + p[2],
            year: item.year || Number(p[0]),
            text: item.text.trim(),
            createdAt: item.createdAt || new Date().toISOString(),
            updatedAt: item.updatedAt || new Date().toISOString()
          });
          added++;
        });
        saveEntries(existing);
        renderHomeTimeline();
        renderOnThisDay();
        showToast(document.getElementById("backup-toast"), "Added " + added + ". Skipped " + skipped + ".");
      } catch (e) {
        showToast(document.getElementById("backup-toast"), "Could not read that file.");
      }
    };
    reader.readAsText(file);
  }

  function init() {
    populateDatePickers();
    setOnThisDayToToday();

    applyTheme(loadSetting(STORAGE_THEME, "potato"));
    applyFont(normalizeFont(loadSetting(STORAGE_FONT, "system")));
    applyTextSize(loadSetting(STORAGE_TEXT_SIZE, "comfortable"));

    document.getElementById("btn-home").addEventListener("click", function () { showScreen("today"); });
    document.getElementById("btn-search").addEventListener("click", function () {
      showScreen("history");
      historySearch.focus();
    });
    document.getElementById("btn-stats").addEventListener("click", function () {
      renderStats();
      statsDialog.showModal();
    });
    document.getElementById("stats-close").addEventListener("click", function () { statsDialog.close(); });
    document.getElementById("stats-dismiss").addEventListener("click", function () { statsDialog.close(); });
    statsDialog.addEventListener("cancel", function (e) { e.preventDefault(); statsDialog.close(); });

    navButtons.forEach(function (btn) {
      btn.addEventListener("click", function () { showScreen(btn.dataset.screen); });
    });

    historySearch.addEventListener("input", renderSearchResults);

    pickMonth.addEventListener("change", function () { updateDayOptions(); renderOnThisDay(); });
    pickDay.addEventListener("change", renderOnThisDay);

    document.getElementById("dialog-close").addEventListener("click", closeEntryDialog);
    document.getElementById("entry-dialog-form").addEventListener("submit", function (e) {
      e.preventDefault();
      if (!editingEntryId) return;
      var result = upsertEntry(dialogText.value, findEntryById(loadEntries(), editingEntryId).date);
      if (result) {
        showToast(dialogToast, "Saved.");
        renderHomeTimeline();
        renderSearchResults();
        setTimeout(closeEntryDialog, 500);
      } else {
        showToast(dialogToast, "Please write something.");
      }
    });
    entryDialog.addEventListener("cancel", function (e) { e.preventDefault(); closeEntryDialog(); });

    document.getElementById("fab-on-this-day").addEventListener("click", function () { showScreen("on-this-day"); });
    document.getElementById("export-btn").addEventListener("click", exportEntries);
    document.getElementById("import-btn").addEventListener("click", function () { document.getElementById("import-file").click(); });
    document.getElementById("import-file").addEventListener("change", function (ev) {
      if (ev.target.files[0]) { importEntries(ev.target.files[0]); ev.target.value = ""; }
    });

    document.querySelectorAll('input[name="font-family"]').forEach(function (r) {
      r.addEventListener("change", function () { if (r.checked) applyFont(r.value); });
    });
    document.querySelectorAll('input[name="text-size"]').forEach(function (r) {
      r.addEventListener("change", function () { if (r.checked) applyTextSize(r.value); });
    });

    var hash = location.hash.replace("#", "");
    showScreen(screens[hash] ? hash : "today");
  }

  init();
})();
