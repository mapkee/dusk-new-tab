"use strict";

const $ = (selector) => document.querySelector(selector);
const root = document.documentElement;
const controls = new Map(Array.from(document.querySelectorAll("[data-setting]"), (control) => [control.dataset.setting, control]));
const storageKey = "sumrak.settings.v1";
const formatName = "dusk";
const maxLinks = 36;
const maxWallpaperLength = 2_500_000;

const brands = [
  { id: "youtube", original: "assets/sites/youtube.png", host: "youtube.com", color: "#ed373e", label: "YouTube", url: "https://www.youtube.com/" },
  { id: "github", original: "assets/sites/github.png", host: "github.com", color: "#7562a9", label: "GitHub", url: "https://github.com/" },
  { id: "chatgpt", original: "assets/sites/chatgpt.png", host: "chatgpt.com", color: "#218977", label: "ChatGPT", url: "https://chatgpt.com/" },
  { id: "twitch", host: "twitch.tv", color: "#985df0", label: "Twitch", url: "https://www.twitch.tv/" },
  { id: "yandex", host: "music.yandex.ru", color: "#c5a00c", label: "Ямузыка", url: "https://music.yandex.ru/" },
  { id: "soundcloud", original: "assets/sites/soundcloud.png", host: "soundcloud.com", color: "#f17a3e", label: "SoundCloud", url: "https://soundcloud.com/" },
  { id: "vk", host: "vk.com", color: "#4398ed", label: "ВК", url: "https://vk.com/im" },
  { id: "mail", host: "mail.ru", color: "#5795e0", label: "mail", url: "https://mail.ru/" },
];
const fonts = {
  soft: '"Avenir Next", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif',
  clean: '"Century Gothic", "Trebuchet MS", system-ui, sans-serif',
  mono: '"SF Mono", Consolas, ui-monospace, monospace',
  serif: 'Georgia, "Liberation Serif", serif',
};
for (const item of FONT_CATALOG) fonts[item.id] = `"${item.family}", system-ui, sans-serif`;
for (const key of ['clockFont','dateFont','labelFont','searchFont','uiFont']) {
  const select=document.querySelector(`[data-setting="${key}"]`);
  for (const item of FONT_CATALOG) select.add(new Option(item.name,item.id));
}
const engines = {
  google: "https://www.google.com/search?q=",
  yandex: "https://yandex.ru/search/?text=",
  duckduckgo: "https://duckduckgo.com/?q=",
  brave: "https://search.brave.com/search?q=",
  bing: "https://www.bing.com/search?q=",
};
if (Intl.supportedValuesOf) {
  const zones = document.querySelector('[data-setting="zone"]');
  const known = new Set(Array.from(zones.options, o => o.value));
  for (const zone of Intl.supportedValuesOf("timeZone")) {
    if (!known.has(zone)) zones.add(new Option(zone.replaceAll("_", " "), zone));
  }
}
const defaults = {
  wallpaper: "graphite", customWallpaper: "", backgroundColor: "#19191b", dim: 14, blur: 0, fit: "cover",
  showClock: true, showDate: true, clockFormat: "12", period: false, seconds: false, zone: "local",
  dateStyle: "long", clockFont: "soft", clockWeight: "600", clockColor: "#d7d7da", clockSize: 143, clockOpacity: 90,
  showSearch: true, engine: "google", searchHint: "", searchWidth: 470,
  showLinks: true, linkLabels: true, newTabLinks: false, iconStyle: "glass", iconSize: 62, iconRadius: 27, glyphSize: 65, columns: 4,
  align: "center", order: "time-search-links", vertical: -5, spacing: 24, accent: "#cbbce9",
  tabTitle:"Dusk · Новая вкладка", tabTime:false, tabIcon:"dusk",
  dateFont:"soft", labelFont:"soft", searchFont:"soft", uiFont:"soft",
  dateColor: "#e0dfe4", clockShadow: 40, dateIcon: true,
  glyphColor: "#e0dee6", labelColor: "#e6e5e9", labelOpacity: 100, tileBorder: 32, tileShadow: 35,
  searchColor: "#eeedf0", searchOpacity: 12, searchFontSize: 16,
  horizontal: 0, mobileColumns: "2", showQuickAdd: false, quickAddDefaultVersion: 1,
  wallX: 50, wallY: 50, saturation: 100,
  colonSize: 7, colonGap: 38, clockTracking: -5, dateSize: 13, dateOpacity: 90, dateGap: 13, dateBadge: true,
  linkGap: 9, labelSize: 12, glassOpacity: 12, glassBlur: 14,
  searchHeight: 54, searchRadius: 28, searchNewTab: false, reduceMotion: false,
  links: ["youtube", "github", "soundcloud", "chatgpt"].map(key => {
    const {id,label,url}=brands.find(brand=>brand.id===key);
    return {id,label,url,icon:"auto"};
  }),
};

const dialog = $("#settings");
const dashboard = $("#dashboard");
const search = $("#search-input");
const linkGrid = $("#shortcut-grid");
const linkList = $("#link-list");
const wallpaperGrid = $("#wallpaper-grid");
const clock = $("#clock");
const clockValue = document.createElement("span");
clockValue.className = "clock-value";
const clockPeriod = document.createElement("span");
clockPeriod.className = "period";
clock.replaceChildren(clockValue, clockPeriod);
const blocks = { time: $("#time-block"), search: $("#search-form"), links: linkGrid };
const linkEditor = $("#link-editor");
const wallpaperById = new Map(WALLPAPERS.map((wallpaper) => [wallpaper.id, wallpaper]));
const allowedIcons = new Set(["auto", "favicon", "initial", "bookmark", ...brands.map(({ id }) => id)]);
const validImage = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const knownId = /^[a-zA-Z0-9_-]{1,60}$/;

function webAddress(text) {
  const value = typeof text === "string" ? text.trim() : "";
  if (!value || value.length > 2048) return "";
  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
    const address = new URL(withScheme);
    if (!["http:", "https:"].includes(address.protocol) || address.username || address.password) return "";
    return address.href;
  } catch {
    return "";
  }
}

function normalizeSetting(key, value, control) {
  const fallback = defaults[key];
  if (control.type === "checkbox") return typeof value === "boolean" ? value : fallback;
  if (control.type === "range") {
    return typeof value === "number" && Number.isFinite(value)
      ? Math.min(Number(control.max), Math.max(Number(control.min), Math.round(value)))
      : fallback;
  }
  if (control.type === "color") return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  if (control instanceof HTMLSelectElement) return Array.from(control.options).some((option) => option.value === value) ? value : fallback;
  return typeof value === "string" ? value.trim().slice(0, control.maxLength) : fallback;
}

function legacyStarterLinks(items) {
  const legacyIds = ["youtube", "twitch", "yandex", "soundcloud", "vk", "mail"];
  return Array.isArray(items) && items.length===6 && items.every((link,index)=>{
    const brand=brands.find(b=>b.id===legacyIds[index]);
    return link && link.id===brand.id && link.label===brand.label && link.url===brand.url && (!link.icon || link.icon==='auto') && !link.image && !link.tint && !link.ink;
  });
}
function normalizeLinks(items) {
  if (legacyStarterLinks(items)) items=defaults.links;
  const ids = new Set();
  return (Array.isArray(items) ? items : defaults.links).slice(0, maxLinks).flatMap((link, index) => {
    const url = webAddress(link?.url);
    if (!url) return [];
    const label = typeof link.label === "string" && link.label.trim() ? link.label.trim().slice(0, 44) : new URL(url).hostname;
    let id = typeof link.id === "string" && knownId.test(link.id) ? link.id : `link-${index}`;
    let suffix = 0;
    while (ids.has(id)) id = `link-${index}-${++suffix}`;
    ids.add(id);
    const tint = /^#[a-f0-9]{6}$/i.test(link.tint) ? link.tint : "";
    const image = typeof link.image === "string" && link.image.length <= 110000 && /^data:image\/png;base64,[a-z0-9+/]+=*$/i.test(link.image) ? link.image : "";
    const style = ["inherit","browser","native","glass","color","bare","outline","contrast"].includes(link.style) ? link.style : "inherit";
    const tone = ['inherit', 'mono', 'color'].includes(link.tone) ? link.tone : 'inherit';
    const scale = [45, 65, 85, 94].includes(link.scale) ? link.scale : 0;
    const ink = /^#[a-f0-9]{6}$/i.test(link.ink) ? link.ink : "";
    const radius = [-1,0,15,27,40,50].includes(link.radius) ? link.radius : -1;
    const opacity = [45,65,85,100].includes(link.opacity) ? link.opacity : 100;
    return [{ id, label, url, tint, image, style, tone, scale, ink, radius, opacity, icon: allowedIcons.has(link.icon) ? link.icon : "auto" }];
  });
}

function normalize(input) {
  const raw = input && typeof input === "object" ? input : {};
  const output = {};
  for (const [key, control] of controls) output[key] = normalizeSetting(key, raw[key], control);
  if (legacyStarterLinks(raw.links)) {
    if (raw.columns === 6) output.columns = 4;
    if (raw.mobileColumns === '3') output.mobileColumns = '2';
  }
  output.quickAddDefaultVersion = 1;
  if (raw.quickAddDefaultVersion !== 1) output.showQuickAdd = false;
  output.tabIconImage = typeof raw.tabIconImage === 'string' && raw.tabIconImage.length <= 100000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(raw.tabIconImage) ? raw.tabIconImage : '';
  output.links = normalizeLinks(raw.links);
  output.customWallpaper = typeof raw.customWallpaper === "string" && raw.customWallpaper.length <= maxWallpaperLength && validImage.test(raw.customWallpaper)
    ? raw.customWallpaper : "";
  output.wallpaper = wallpaperById.has(raw.wallpaper) || (raw.wallpaper === "custom" && output.customWallpaper)
    ? raw.wallpaper : defaults.wallpaper;
  return output;
}

function readSettings() {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored ? normalize(JSON.parse(stored)) : null;
  } catch {
    return null;
  }
}

let settings = readSettings() ?? normalize(defaults);
let statusTimer;
let editingLink = null;
let formatterKey;
let clockFitKey = '';
let timeFormatter;
let dateFormatter;
let lastDateText;
let galleryKey;
let wallpaperRequest = 0;

function showStatus(message, error = false) {
  const status = $("#panel-status");
  status.dataset.error = String(error);
  status.textContent = message;
  status.hidden = false;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { status.hidden = true; }, 4200);
}

function setState(next) {
  const previous = settings;
  if (next.wallpaper !== previous.wallpaper) wallpaperRequest++;
  settings = next;
  renderControls();
  paint(settings);
  const needsLinks = ["newTabLinks", "linkLabels", "iconStyle"].some((key) => previous[key] !== next[key])
    || JSON.stringify(previous.links) !== JSON.stringify(next.links);
  if (needsLinks) renderLinks();
  if (previous.wallpaper !== next.wallpaper || previous.customWallpaper !== next.customWallpaper) renderGallery();
}

function commit(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    renderControls();
    paint(settings);
    showStatus("Не удалось сохранить. Проверь доступ к хранилищу браузера или выбери файл поменьше.", true);
    return false;
  }
  setState(next);
  return true;
}

function update(patch) {
  return commit(normalize({ ...(readSettings() ?? settings), ...patch }));
}

function renderControls() {
  for (const [key, control] of controls) {
    const value = settings[key];
    if (control.type === "checkbox") control.checked = value;
    else control.value = value;
    if (control.type === "range") renderRangeValue(control);
  }
  controls.get("period").disabled = settings.clockFormat === "24";
}

function renderRangeValue(control) {
  const output = control.closest(".field").querySelector("output");
  output.value = `${control.value}${control.dataset.unit ?? ""}`;
  const exact = control.closest(".field").querySelector(".exact-value");
  if (exact) exact.value = control.value;
}

function setFormatters(current) {
  const { zone, clockFormat, seconds, dateStyle } = current;
  const key = `${zone}/${clockFormat}/${seconds}/${dateStyle}`;
  if (key === formatterKey) return;
  const timeZone = zone === "local" ? undefined : zone;
  timeFormatter = new Intl.DateTimeFormat("en-US", {
    hour: clockFormat === "24" ? "2-digit" : "numeric", minute: "2-digit",
    second: seconds ? "2-digit" : undefined,
    hourCycle: clockFormat === "24" ? "h23" : "h12", timeZone,
  });
  const dateFormats = {
    long: { weekday: "long", day: "numeric", month: "long" },
    short: { day: "numeric", month: "short" },
    numeric: { day: "2-digit", month: "2-digit", year: "numeric" }
  };
  dateFormatter = new Intl.DateTimeFormat("ru-RU", { ...dateFormats[dateStyle], timeZone });
  formatterKey = key;
}

function fitClock(current) {
  const width = Math.max(100, dashboard.clientWidth - 4);
  const key = [width,current.clockFont,current.clockWeight,current.seconds,current.period,current.clockTracking,current.colonSize,current.colonGap].join('/');
  if (clockFitKey !== key) {
    const measure = document.createElement('div');
    measure.className = 'clock-demo clock-measure';
    measure.style.fontSize = '200px';
    measure.innerHTML = '<span class="clock-value">88<span class="clock-separator">:</span>88' +
      (current.seconds ? '<span class="clock-separator">:</span>88' : '') + '</span>' +
      (current.period ? '<span class="period">PM</span>' : '');
    document.body.append(measure);
    const measured = measure.getBoundingClientRect().width;
    measure.remove();
    root.style.setProperty('--clock-fit-size', `${Math.min(200, 200 * width / Math.max(1,measured))}px`);
    clockFitKey = key;
  }
  const preview = $('#clock-preview');
  if (preview) preview.replaceChildren(clockValue.cloneNode(true),clockPeriod.cloneNode(true));
  const readout = $('#clock-size-readout');
  if (readout) readout.textContent = `${Math.round(parseFloat(getComputedStyle(clock).fontSize))} px на экране`;
}
function renderBrowserTab(current) {
  let title = current.tabTitle || 'Dusk';
  if (current.tabTime) {
    const time = timeFormatter.formatToParts(new Date()).filter(p=>['hour','minute'].includes(p.type)).map(p=>p.value).join(':');
    title = `${time} · ${title}`;
  }
  if (document.title !== title) document.title = title;
  const shapes = {
    none:'<svg xmlns="http://www.w3.org/2000/svg"/>',
    sun:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#24232b"/><circle cx="16" cy="16" r="8" fill="#f1ba79"/></svg>',
    moon:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#24232b"/><path d="M22 24A12 12 0 0 1 11 5a10 10 0 0 0 11 19" fill="#e2d9ed"/></svg>'
  };
  const icon = current.tabIcon === 'custom' && current.tabIconImage ? current.tabIconImage : shapes[current.tabIcon] ? 'data:image/svg+xml,'+encodeURIComponent(shapes[current.tabIcon]) : 'assets/icon-128.png';
  const link = document.querySelector('link[rel="icon"]');
  if (link.getAttribute('href') !== icon) link.setAttribute('href',icon);
  const preview = $('#tab-preview-icon');
  if (preview && preview.getAttribute('src') !== icon) preview.src=icon;
  const previewTitle=$('#tab-preview-title');if(previewTitle)previewTitle.textContent=title;
  const clearIcon=$('#clear-tab-icon');if(clearIcon)clearIcon.hidden=!current.tabIconImage;
}
function tick(current = settings) {
  setFormatters(current);
  renderBrowserTab(current);
  if (!current.showClock && !current.showDate && !dialog.open) return;
  const now = new Date();
  if (current.showClock || dialog.open) {
    const parts = timeFormatter.formatToParts(now);
    const time = parts.filter((part) => ["hour", "minute", "second"].includes(part.type)).map((part) => part.value).join(":");
    if (clockValue.textContent !== time) {
      const digits = time.split(":");
      const contents = [document.createTextNode(digits[0])];
      for (const digitGroup of digits.slice(1)) {
        const separator = document.createElement("span");
        separator.className = "clock-separator";
        separator.textContent = ":";
        contents.push(separator, document.createTextNode(digitGroup));
      }
      clockValue.replaceChildren(...contents);
      clock.dateTime = now.toISOString();
    }
    const suffix = current.period ? parts.find((part) => part.type === "dayPeriod")?.value ?? "" : "";
    clockPeriod.hidden = !suffix;
    if (clockPeriod.textContent !== suffix) clockPeriod.textContent = suffix;
  }
  if (current.showDate) {
    const date = dateFormatter.format(now);
    if (date !== lastDateText) {
      $("#date").textContent = date.charAt(0).toUpperCase() + date.slice(1);
      lastDateText = date;
    }
  }
  fitClock(current);
}

function wallpaperImage(item, current = settings) {
  const phone = matchMedia('(max-width:600px) and (orientation:portrait)').matches;
  return phone && current.fit === 'cover' && current.wallX === 50 && current.wallY === 50 && item?.portrait ? item.portrait : item?.image;
}
function paint(current) {
  const background = current.wallpaper === "custom" ? current.customWallpaper : wallpaperImage(wallpaperById.get(current.wallpaper),current);
  const tileWidth = Math.max(79, current.iconSize + 2);
  const css = {
    "--date-font":fonts[current.dateFont], "--label-font":fonts[current.labelFont],
    "--search-font":fonts[current.searchFont], "--ui-font":fonts[current.uiFont],
    "--date-color": current.dateColor, "--clock-shadow": current.clockShadow / 100,
    "--glyph-color": current.glyphColor, "--label-color": current.labelColor, "--label-opacity": current.labelOpacity / 100,
    "--tile-border": current.tileBorder / 100, "--tile-shadow": current.tileShadow / 100,
    "--search-color": current.searchColor, "--search-opacity": current.searchOpacity / 100, "--search-font-size": `${current.searchFontSize}px`,
    "--horizontal": `${current.horizontal}vw`, "--mobile-columns": current.mobileColumns,
    "--wall-position": `${current.wallX}% ${current.wallY}%`,
    "--wall-saturation": current.saturation / 100,
    "--colon-size": `${current.colonSize / 100}em`,
    "--colon-top": `${50 - current.colonGap / 2}%`,
    "--colon-bottom": `${50 + current.colonGap / 2}%`,
    "--clock-tracking": `${current.clockTracking / 100}em`,
    "--date-size": `${current.dateSize}px`, "--date-opacity": current.dateOpacity / 100,
    "--date-gap": `${current.dateGap}px`,
    "--link-gap": `${current.linkGap}px`, "--label-size": `${current.labelSize}px`,
    "--glass-opacity": current.glassOpacity / 100, "--glass-blur": `${current.glassBlur}px`,
    "--search-height": `${current.searchHeight}px`, "--search-radius": `${current.searchRadius}px`,
    "--wall-color": current.backgroundColor,
    "--wall-image": background ? `url("${background}")` : "none",
    "--wall-fit": current.fit,
    "--wall-dim": current.dim / 100,
    "--wall-blur": `${current.blur}px`,
    "--wall-scale": current.blur ? 1 + current.blur / 200 : 1,
    "--clock-font": fonts[current.clockFont],
    "--clock-weight": current.clockWeight,
    "--clock-factor": current.clockSize / 200,
    "--clock-size": `${current.clockSize}px`,
    "--clock-color": current.clockColor,
    "--clock-opacity": current.clockOpacity / 100,
    "--search-factor": current.searchWidth / 700,
    "--icon-factor": current.iconSize / 92,
    "--search-width": `${current.searchWidth}px`,
    "--lift": `${current.vertical}vh`,
    "--gap": `${current.spacing}px`,
    "--accent": current.accent,
    "--icon-size": `${current.iconSize}px`,
    "--icon-radius": `${current.iconRadius}%`,
    "--glyph-size": `${current.glyphSize}%`,
    "--glyph-scale": current.glyphSize / 65,
    "--tile-width": `${tileWidth}px`,
    "--grid-width": `${tileWidth * current.columns + (current.columns - 1) * current.linkGap}px`,
  };
  for (const [key, value] of Object.entries(css)) {
    if (root.style.getPropertyValue(key) !== String(value)) root.style.setProperty(key, value);
  }
  root.dataset.quickAdd = String(current.showQuickAdd);
  root.dataset.mobileColumns = current.mobileColumns;
  $("#date-row svg").style.display = current.dateIcon ? "" : "none";
  root.dataset.motion = current.reduceMotion ? "reduced" : "full";
  $("#date-row").dataset.badge = String(current.dateBadge);
  dashboard.dataset.align = current.align;
  dashboard.dataset.iconStyle = current.iconStyle;
  if (dashboard.dataset.order !== current.order) {
    dashboard.append(...current.order.split("-").map((key) => blocks[key]));
    dashboard.dataset.order = current.order;
  }
  clock.hidden = !current.showClock;
  clock.dataset.seconds = String(current.seconds);
  $("#date-row").hidden = !current.showDate;
  blocks.time.hidden = !current.showClock && !current.showDate;
  blocks.search.hidden = !current.showSearch;
  blocks.links.hidden = !current.showLinks || (!current.links.length && !current.showQuickAdd);
  search.placeholder = current.searchHint;
  tick(current);
}

function wallpaperQuality(item) {
  if (item?.vector) return 'Вектор';
  if (item?.original) return 'Оригинал';
  const edge = Math.max(item?.width || 0,item?.height || 0);
  return edge >= 5800 ? '6K' : edge >= 4800 ? '5K' : edge >= 3800 ? '4K' : '';
}
function currentWallpaperCard() {
  const item = settings.wallpaper === 'custom' ? {id:'custom',name:'Своя фотография',thumb:settings.customWallpaper} : wallpaperById.get(settings.wallpaper);
  const image = $('#current-wallpaper-thumb');
  if (item?.thumb) { image.src = item.thumb; image.hidden = false; } else image.hidden = true;
  $('#current-wallpaper-name').textContent = item?.name || 'Однотонный фон';
  $('#current-wallpaper-quality').textContent = item?.vector ? 'Вектор · чёткие линии на любом экране' : item?.width ? `${wallpaperQuality(item)} · ${item.width} × ${item.height}` : settings.wallpaper === 'custom' ? 'Изображение сохранено на устройстве' : '';
}
function renderGallery() {
  currentWallpaperCard();
  const query = $("#wallpaper-search").value.trim().toLowerCase();
  const group = $("#gallery-filter").value;
  const key = [settings.customWallpaper, query, group].join("|");
  if (galleryKey !== key) {
    const all = settings.customWallpaper
      ? [{ id: "custom", name: "Мои обои", collection:'mine', thumb: settings.customWallpaper }, ...WALLPAPERS]
      : WALLPAPERS;
    const cards = all.filter(item =>
      (group === "all" || (item.collection || "local") === group) &&
      item.name.toLowerCase().includes(query));
    $("#gallery-empty").hidden = cards.length > 0;
    $('#gallery-empty').textContent = group === 'mine' && !query ? 'Добавь фотографию кнопкой «Свои обои».' : 'Обои с таким названием не найдены.';
    $('#gallery-count').textContent = `В разделе: ${cards.length}`;

    const tpl = $("#wallpaper-card");
    const makeCard = (wallpaper) => {
      const button = document.importNode(tpl.content.firstElementChild, true);
      button.dataset.id = wallpaper.id;
      const quality = wallpaperQuality(wallpaper);
      button.title = `${wallpaper.name}${wallpaper.width ? ` · ${wallpaper.width} × ${wallpaper.height}` : ''}${wallpaper.portrait ? ` · Телефон: ${wallpaper.portraitWidth} × ${wallpaper.portraitHeight}` : ''}`;
      button.querySelector('.wallpaper-quality').textContent = quality;
      button.querySelector('.wallpaper-quality').hidden = !quality;
      const img = button.querySelector("img");
      if (wallpaper.thumb) {
        img.src = wallpaper.thumb;
        img.addEventListener("error", () => { img.hidden = true; button.title = `${wallpaper.name} — изображение недоступно`; }, { once: true });
      } else img.hidden = true;
      button.querySelector(".wallpaper-label").textContent = wallpaper.name;
      return button;
    };
    const nodes = [];
    const sections = {local:'Dusk · Волны и абстракции',retro:'Ретро · Macintosh и MacPaint',mac:'macOS · 4K–6K',classic:'Mac OS 9 · 5K',mine:'Свои фотографии'};
    if (group === 'all') {
      for (const [id,label] of Object.entries(sections)) {
        const section = cards.filter(item => (item.collection || 'local') === id);
        if (!section.length) continue;
        const heading = document.createElement('h3');heading.className='gallery-section-heading';heading.textContent=`${label} · ${section.length}`;
        nodes.push(heading,...section.map(makeCard));
      }
    } else nodes.push(...cards.map(makeCard));
    wallpaperGrid.replaceChildren(...nodes);
    galleryKey = key;
  }
  $("#random-wallpaper").disabled = !Array.from(wallpaperGrid.querySelectorAll('.wallpaper-card')).some(b => b.dataset.id !== settings.wallpaper);
  for (const button of wallpaperGrid.querySelectorAll('.wallpaper-card')) button.setAttribute("aria-pressed", String(button.dataset.id === settings.wallpaper));
}

function brandFor(link) {
  const hostname = new URL(link.url).hostname;
  return brands.find((brand) => link.icon === "auto"
    ? hostname === brand.host || hostname.endsWith(`.${brand.host}`) : brand.id === link.icon);
}

function inkFilter(ink = '') {
  const id = `dusk-ink-${ink ? ink.slice(1).toLowerCase() : 'default'}`;
  if (!document.getElementById(id)) {
    const ns = 'http://www.w3.org/2000/svg';
    const filter = document.createElementNS(ns, 'filter');
    filter.id = id;
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    const luminance = document.createElementNS(ns, 'feColorMatrix');
    luminance.setAttribute('type', 'saturate'); luminance.setAttribute('values', '0'); luminance.setAttribute('result', 'gray');
    const flood = document.createElementNS(ns, 'feFlood');
    flood.setAttribute('result', 'ink');
    if (ink) flood.setAttribute('flood-color', ink);
    else flood.style.floodColor = 'var(--glyph-color, #e0dee6)';
    const blend = document.createElementNS(ns, 'feBlend');
    blend.setAttribute('in', 'gray'); blend.setAttribute('in2', 'ink'); blend.setAttribute('mode', 'multiply'); blend.setAttribute('result', 'colored');
    const composite = document.createElementNS(ns, 'feComposite');
    composite.setAttribute('in', 'colored');
    composite.setAttribute('in2', 'SourceAlpha'); composite.setAttribute('operator', 'in');
    filter.append(luminance, flood, blend, composite);
    document.querySelector('.sprite').append(filter);
  }
  return `url("#${id}")`;
}
inkFilter();
function drawIcon(container, link) {
  const revision = (container.iconRevision || 0) + 1;
  container.iconRevision = revision;
  container.replaceChildren();
  const style = link.style && link.style !== 'inherit' ? link.style : settings.iconStyle;
  const native = style === 'native' || style === 'browser';
  container.dataset.style = style;
  container.style.removeProperty("--brand-color");
  container.style.removeProperty("--icon-tint");
  container.style.removeProperty("--glyph-size");
  container.style.removeProperty("--glyph-scale");
  if (link.scale) container.style.setProperty("--glyph-scale", link.scale / 65);
  container.style.removeProperty("--glyph-color");
  container.style.removeProperty("--icon-radius");
  if (link.ink) container.style.setProperty("--glyph-color", link.ink);
  if (link.radius >= 0) container.style.setProperty("--icon-radius", `${link.radius}%`);
  container.dataset.customInk = String(Boolean(link.ink));
  container.style.setProperty("--glyph-opacity", (link.opacity ?? 100) / 100);
  if (link.scale) container.style.setProperty("--glyph-size", `${link.scale}%`);
  container.dataset.tone = link.tone || 'inherit';
  container.classList.toggle("tinted", Boolean(link.tint));
  if (link.tint) container.style.setProperty("--icon-tint", link.tint);
  if (link.image) {
    const img = document.createElement("img");
    img.alt = "";
    if (link.ink && !native) img.style.filter = inkFilter(link.ink);
    img.src = link.image;
    container.append(img);
    return;
  }
  const brand = brandFor(link);
  if ((!brand || native) && link.icon !== "bookmark") {
    const monogram = document.createElement('span');
    monogram.className = 'monogram';
    monogram.textContent = Array.from(link.label)[0]?.toLocaleUpperCase("ru") ?? "•";
    container.replaceChildren(monogram);
    const hue = Array.from(new URL(link.url).hostname).reduce((n,c)=>(n*31+c.charCodeAt(0))%360,0);
    container.style.setProperty('--brand-color', `hsl(${hue} 48% 48%)`);
    if (link.icon === 'auto' || link.icon === 'favicon' || (native && brand)) {
      const img = document.createElement('img');
      img.className = 'site-icon'; img.alt = ''; img.referrerPolicy = 'no-referrer';
      if (link.ink && !native) img.style.filter = inkFilter(link.ink);
      img.hidden = true;
      img.addEventListener('load', () => {
        if (container.iconRevision === revision) { img.hidden = false; container.replaceChildren(img); }
      }, {once:true});
      img.addEventListener('error', () => img.remove(), {once:true});
      container.append(img);
      img.src = native && brand?.original ? brand.original : new URL('/favicon.ico?dusk=1', link.url).href;
      // Keep the monogram if a site has no favicon or cannot be reached.
    }
    return;
  }
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", `#glyph-${brand?.id ?? "bookmark"}`);
  svg.setAttribute("aria-hidden", "true");
  svg.append(use);
  container.replaceChildren(svg);
  if (brand) container.style.setProperty("--brand-color", brand.color);
}

function renderLinks() {
  const cardTpl = $("#shortcut-card");
  const rowTpl = $("#link-list-item");
  linkGrid.replaceChildren(...settings.links.map((link) => {
    const card = document.importNode(cardTpl.content.firstElementChild, true);
    card.href = link.url;
    card.title = link.label;
    card.setAttribute("aria-label", link.label);
    if (settings.newTabLinks) {
      card.target = "_blank";
      card.rel = "noopener noreferrer";
    }
    drawIcon(card.querySelector(".shortcut-icon"), link);
    const label = card.querySelector(".shortcut-label");
    label.textContent = link.label;
    label.hidden = !settings.linkLabels;
    return card;
  }));
  const add = document.createElement("button");
  add.type = "button"; add.className = "quick-add"; add.textContent = "+ Добавить сайт";
  add.addEventListener("click", () => { dialog.showModal(); selectTab($("#tab-links")); openEditor(null); });
  if (settings.links.length < maxLinks) linkGrid.append(add);
  linkList.replaceChildren(...settings.links.map((link, index) => {
    const row = document.importNode(rowTpl.content.firstElementChild, true);
    row.dataset.id = link.id;
    drawIcon(row.querySelector(".link-row-icon"), link);
    row.querySelector("strong").textContent = link.label;
    row.querySelector("small").textContent = new URL(link.url).hostname;
    row.querySelector('[data-action="up"]').disabled = index === 0;
    row.querySelector('[data-action="down"]').disabled = index === settings.links.length - 1;
    return row;
  }));
  $("#add-link").disabled = settings.links.length >= maxLinks;
}

let draftImage = "";
let iconRevision = 0;
function previewIcon() {
  const selectedStyle = ($("#link-style").value === 'inherit' ? settings.iconStyle : $("#link-style").value);
  const native = ['native','browser'].includes(selectedStyle);
  $("#native-icon-note").hidden = !native;
  for (const id of ['use-icon-tint','use-icon-ink','link-tone','link-radius','link-opacity']) document.getElementById(id).disabled = native;
  $("#icon-tint").disabled = native || !$("#use-icon-tint").checked;
  $("#clear-icon").hidden = !draftImage;
  $("#icon-ink").disabled = native || !$("#use-icon-ink").checked;
  const address = webAddress($("#link-url").value);
  drawIcon($("#icon-preview"), { url: address || "https://example.com",
    label: $("#link-title").value || "D", icon: address ? $("#link-icon").value : "initial",
    tint: $("#use-icon-tint").checked ? $("#icon-tint").value : "", image: draftImage,
    style: $("#link-style").value, tone: $("#link-tone").value, scale: Number($("#link-scale").value),
    ink: $("#use-icon-ink").checked ? $("#icon-ink").value : "", radius: Number($("#link-radius").value), opacity: Number($("#link-opacity").value) });
}
linkEditor.addEventListener("input", previewIcon);
$("#link-icon").addEventListener("change", () => { iconRevision++; linkEditor.querySelector('[type="submit"]').disabled = false; draftImage = ""; previewIcon(); });
$("#clear-icon").addEventListener("click", () => { iconRevision++; linkEditor.querySelector('[type="submit"]').disabled = false; draftImage = ""; previewIcon(); });
$("#custom-icon-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  if (file.size > 8 * 1024 * 1024 || !["image/png","image/webp","image/jpeg"].includes(file.type)) {
    showStatus("Выбери PNG, WebP или JPG размером до 8 МБ.", true);
    return;
  }
  const revision = ++iconRevision;
  const saveButton = linkEditor.querySelector('[type="submit"]');
  saveButton.disabled = true;
  try {
    const source = URL.createObjectURL(file);
    const bitmap = new Image();
    bitmap.src = source;
    try {
      await bitmap.decode();
      if (revision !== iconRevision) return;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 128;
      const scale = 128 / Math.max(bitmap.naturalWidth, bitmap.naturalHeight);
      const w = bitmap.naturalWidth * scale, h = bitmap.naturalHeight * scale;
      canvas.getContext("2d").drawImage(bitmap, (128-w)/2, (128-h)/2, w, h);
      draftImage = canvas.toDataURL("image/png");
      previewIcon();
    } finally { URL.revokeObjectURL(source); }
  } catch { if (revision === iconRevision) showStatus("Не удалось открыть значок.", true); }
  finally { if (revision === iconRevision) saveButton.disabled = false; }
});
function openEditor(link) {
  iconRevision++;
  linkEditor.querySelector('[type="submit"]').disabled = false;
  draftImage = link?.image || "";
  $("#icon-tint").value = link?.tint || "#9f92aa";
  $("#use-icon-tint").checked = Boolean(link?.tint);
  editingLink = link?.id ?? null;
  $("#link-title").value = link?.label ?? "";
  $("#link-url").value = link?.url ?? "";
  $("#link-icon").value = link?.icon ?? "auto";
  $("#use-icon-ink").checked = Boolean(link?.ink);
  $("#icon-ink").value = link?.ink || "#e0dee6";
  $("#link-radius").value = link?.radius ?? -1;
  $("#link-opacity").value = link?.opacity ?? 100;
  $("#link-style").value = link?.style ?? "inherit";
  $("#link-tone").value = link?.tone ?? "inherit";
  $("#link-scale").value = link?.scale ?? 0;
  linkEditor.hidden = false;
  previewIcon();
  $("#link-title").focus();
}

function closeEditor(restoreFocus = false) {
  const previous = editingLink;
  iconRevision++;
  linkEditor.hidden = true;
  editingLink = null;
  if (!restoreFocus) return;
  const row = previous && linkList.querySelector(`[data-id="${previous}"] [data-action="edit"]`);
  (row || $("#add-link")).focus();
}

function restoreBonjourr(raw) {
  const keys = Object.keys(raw).filter((key) => /^links/i.test(key) && raw[key] && typeof raw[key].url === "string");
  if (!keys.length && !(raw.about && raw.clock && raw.backgrounds)) return null;
  const patch = {
    showClock: raw.time ?? settings.showClock,
    showDate: typeof raw.hide?.date === "boolean" ? !raw.hide.date : settings.showDate,
    clockFormat: typeof raw.clock?.ampm === "boolean" ? (raw.clock.ampm ? "12" : "24") : settings.clockFormat,
    seconds: raw.clock?.seconds ?? settings.seconds,
    period: raw.clock?.ampmlabel ?? settings.period,
    showSearch: raw.searchbar?.on ?? settings.showSearch,
    showLinks: raw.quicklinks ?? settings.showLinks,
    linkLabels: raw.linktitles ?? settings.linkLabels,
    columns: typeof raw.linksrow === "number" ? raw.linksrow : settings.columns,
  };
  if (keys.length) {
    patch.links = keys.sort((a, b) => (Number(raw[a].order) || 0) - (Number(raw[b].order) || 0))
      .map((key) => ({ label: raw[key].title, url: raw[key].url, icon: "auto" }));
  }
  return normalize({ ...settings, ...patch });
}

async function importSettings(file) {
  try {
    if (file.size > 16_000_000) throw new Error("Файл настроек слишком большой.");
    const data = JSON.parse(await file.text());
    const ownFormat = [formatName, "sumrak"].includes(data?.format) && data.version === 1 && data.settings && typeof data.settings === "object";
    const next = ownFormat ? normalize(data.settings) : data && typeof data === "object" ? restoreBonjourr(data) : null;
    if (!next) throw new Error("Выбери JSON из Dusk или Bonjourr.");
    if (commit(next)) {
      closeEditor();
      showStatus(ownFormat ? "Настройки импортированы" : "Ярлыки и основные настройки Bonjourr перенесены");
    }
  } catch (error) {
    showStatus(error instanceof SyntaxError ? "Не удалось прочитать JSON." : error.message, true);
  }
}

function exportSettings() {
  const file = new Blob([JSON.stringify({ format: formatName, version: 1, settings }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "Dusk-settings.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function readWallpaper(file) {
  if (!/^image\/(?:png|jpeg|webp|avif|bmp)$/.test(file.type) || file.size > 25_000_000) {
    throw new Error("Выбери JPG, PNG, WebP, AVIF или BMP до 25 МБ.");
  }
  const source = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = source;
    await image.decode();
    const factor = Math.min(1, 4096 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * factor));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * factor));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#19191b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.94, 0.87, 0.75]) {
      const webp = canvas.toDataURL("image/webp", quality);
      const data = webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", quality);
      if (data.length <= maxWallpaperLength && validImage.test(data)) return data;
    }
    throw new Error("Обои слишком большие после обработки.");
  } finally {
    URL.revokeObjectURL(source);
  }
}

for (const [key, control] of controls) {
  if (control.type === "range") {
    const number = document.createElement("input");
    number.type = "number"; number.className = "exact-value";
    number.min = control.min; number.max = control.max; number.step = "1";
    number.setAttribute("aria-label", control.closest("label").querySelector("span").firstChild.textContent.trim() + " — точное значение");
    control.closest("label").append(number);
    number.addEventListener("change", () => {
      if (!number.validity.valid || number.value === "") { number.value = control.value; return; }
      update({ [key]: number.valueAsNumber });
    });
  }
  control.addEventListener("change", () => {
    const value = control.type === "checkbox" ? control.checked : control.type === "range" ? control.valueAsNumber : control.value;
    update({ [key]: value });
  });
  if (["range", "color"].includes(control.type)) {
    control.addEventListener("input", () => {
      const value = control.type === "range" ? control.valueAsNumber : control.value;
      if (control.type === "range") renderRangeValue(control);
      paint({ ...settings, [key]: normalizeSetting(key, value, control) });
    });
  }
}

async function selectWallpaper(id) {
  const request = ++wallpaperRequest;
  if (id === settings.wallpaper) return;
  const item = wallpaperById.get(id);
  if (item?.image) {
    const image = new Image();
    image.referrerPolicy = "no-referrer";
    image.src = wallpaperImage(item);
    showStatus("Загрузка обоев…");
    try {
      await image.decode();
    } catch {
      if (request === wallpaperRequest) showStatus("Не удалось загрузить обои. Проверь подключение.", true);
      return;
    }
  }
  if (request === wallpaperRequest && update({ wallpaper: id, dim: item?.dim ?? 20 })) showStatus("Обои установлены");
}

wallpaperGrid.addEventListener("click", event => {
  const button = event.target.closest(".wallpaper-card");
  if (button) selectWallpaper(button.dataset.id);
});
$("#gallery-filter").addEventListener("change", renderGallery);
$("#wallpaper-search").addEventListener("input", renderGallery);
$('#locate-wallpaper').addEventListener('click',()=>{
  $('#gallery-filter').value='all';$('#wallpaper-search').value=settings.wallpaper==='custom'?'Мои обои':wallpaperById.get(settings.wallpaper)?.name || '';
  renderGallery();
  wallpaperGrid.querySelector('.wallpaper-card')?.scrollIntoView({block:'nearest',behavior:settings.reduceMotion?'auto':'smooth'});
});
$("#random-wallpaper").addEventListener("click", () => {
  const choices = Array.from(wallpaperGrid.querySelectorAll('.wallpaper-card')).filter(b => b.dataset.id !== settings.wallpaper);
  if (choices.length) selectWallpaper(choices[Math.floor(Math.random() * choices.length)].dataset.id);
});

$("#wallpaper-file").addEventListener("change", async (event) => {
  const control = event.target;
  const file = control.files[0];
  if (!file) return;
  control.disabled = true;
  try {
    const request = ++wallpaperRequest;
    const customWallpaper = await readWallpaper(file);
    if (request !== wallpaperRequest) return;
    if (update({ customWallpaper, wallpaper: "custom", dim: 20 })) showStatus("Свои обои установлены");
  } catch (error) {
    showStatus(error.message || "Не удалось открыть изображение.", true);
  } finally {
    control.value = "";
    control.disabled = false;
  }
});

$("#add-link").addEventListener("click", () => openEditor(null));
$("#cancel-link").addEventListener("click", () => closeEditor(true));
linkEditor.addEventListener("submit", (event) => {
  event.preventDefault();
  const label = $("#link-title").value.trim();
  const url = webAddress($("#link-url").value);
  if (!label || !url) {
    showStatus("Введи название и обычный адрес сайта.", true);
    return;
  }
  const latest = readSettings() ?? settings;
  const id = editingLink ?? (globalThis.crypto?.randomUUID?.() || `link-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const link = { id, label, url, style: $("#link-style").value, ink: $("#use-icon-ink").checked ? $("#icon-ink").value : "", radius: Number($("#link-radius").value), opacity: Number($("#link-opacity").value), icon: $("#link-icon").value, image: draftImage, style: $("#link-style").value, tone: $("#link-tone").value, scale: Number($("#link-scale").value), tint: $("#use-icon-tint").checked ? $("#icon-tint").value : "" };
  const links = latest.links.slice();
  if (editingLink) {
    const index = links.findIndex((item) => item.id === editingLink);
    if (index < 0) {
      showStatus("Этот ярлык уже был удалён.", true);
      return;
    }
    links[index] = link;
  } else {
    if (links.length >= maxLinks) {
      showStatus(`Можно сохранить до ${maxLinks} ярлыков.`, true);
      return;
    }
    links.push(link);
  }
  if (commit(normalize({ ...latest, links }))) closeEditor(true);
});

linkList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.closest(".link-row").dataset.id;
  const { action } = button.dataset;
  const latest = readSettings() ?? settings;
  const links = latest.links.slice();
  const index = links.findIndex((item) => item.id === id);
  if (index < 0) return;
  if (action === "edit") {
    openEditor(links[index]);
    return;
  }
  if (action === "delete") {
    links.splice(index, 1);
  } else {
    const destination = index + (action === "up" ? -1 : 1);
    if (destination < 0 || destination >= links.length) return;
    [links[index], links[destination]] = [links[destination], links[index]];
  }
  if (commit(normalize({ ...latest, links }))) {
    if (action === "delete" && id === editingLink) closeEditor();
    const moved = linkList.querySelector(`[data-id="${id}"]`);
    const focusTarget = moved?.querySelector(`[data-action="${action}"]:enabled`) ?? moved?.querySelector('[data-action="edit"]') ?? $("#add-link");
    focusTarget.focus();
  }
});

blocks.search.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = search.value.trim();
  if (!query) return;
  const addressLike = /^https?:\/\//i.test(query) || /^[^\s/.]+(?:\.[^\s/.]+)+(?:[/?#][^\s]*)?$/.test(query);
  const destination = (addressLike && webAddress(query)) || `${engines[settings.engine]}${encodeURIComponent(query)}`;
  if (settings.searchNewTab) window.open(destination, "_blank", "noopener,noreferrer");
  else location.assign(destination);
});
search.addEventListener("input", () => { blocks.search.dataset.filled = String(Boolean(search.value.trim())); });

const layouts = {
  classic: { align: "center", order: "time-search-links", clockSize: 143, iconSize: 62, spacing: 24, vertical: -5 },
  compact: { align: "center", order: "time-links-search", clockSize: 96, iconSize: 48, spacing: 14, vertical: -2 },
  side: { align: "left", order: "time-search-links", clockSize: 128, iconSize: 58, spacing: 20, vertical: 2 }
};
const appearances = {
  browser: { iconStyle: 'browser' },
  native: { iconStyle: 'native' },
  smoke: { iconStyle: 'glass', glyphColor: '#e0dee6', labelColor: '#e6e5e9', glassOpacity: 12, glassBlur: 14, iconRadius: 27, tileBorder: 32, tileShadow: 35 },
  color: { iconStyle: 'color', glyphColor: '#ffffff', labelColor: '#ffffff', glassOpacity: 20, iconRadius: 30, tileBorder: 18, tileShadow: 25 },
  minimal: { iconStyle: 'bare', glyphColor: '#e8e4ed', labelColor: '#d8d1df', iconRadius: 15, tileBorder: 0, tileShadow: 0 }
};
const appearanceButtons = document.createElement('div');
appearanceButtons.className = 'style-presets';
appearanceButtons.innerHTML = '<button type="button" class="control-button" data-appearance="browser">Цветные · единый стиль</button><button type="button" class="control-button" data-appearance="native">Оригинальные</button><button type="button" class="control-button" data-appearance="smoke">Дымчатые</button><button type="button" class="control-button" data-appearance="color">Цветные</button><button type="button" class="control-button" data-appearance="minimal">Чистые</button>';
$('#pane-links .appearance-tuning .fields').before(appearanceButtons);
appearanceButtons.addEventListener('click', event => {
  const button = event.target.closest('[data-appearance]');
  if (button && update(appearances[button.dataset.appearance])) showStatus('Стиль ярлыков применён');
});
$("#layout-presets").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-layout]");
  if (button && update(layouts[button.dataset.layout])) showStatus("Макет применён");
});

$("#copy-address").addEventListener("click", async () => {
  const field = $(".connect input");
  try {
    await navigator.clipboard.writeText(field.value);
    showStatus("Адрес скопирован");
  } catch {
    field.focus();
    field.select();
    showStatus("Адрес выделен для копирования");
  }
});

const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
function selectTab(active, focus = false) {
  for (const tab of tabs) {
    const selected = tab === active;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
  }
  $("#settings-body").scrollTop = 0;
  if (focus) active.focus();
}
for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (event) => {
    const destinations = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    selectTab(tabs[destinations[event.key]], true);
  });
}

$("#open-settings").addEventListener("click", () => {
  renderGallery();
  dialog.showModal();
  dialog.querySelector('[aria-selected="true"]').focus();
});
$("#close-settings").addEventListener("click", () => dialog.close());
dialog.addEventListener("cancel", (event) => {
  if (!linkEditor.hidden) {
    event.preventDefault();
    closeEditor(true);
  }
});
dialog.addEventListener("close", () => closeEditor());
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});

$("#settings-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (file) await importSettings(file);
});
$('#tab-icon-file').addEventListener('change',async event=>{
  const file=event.target.files[0];event.target.value='';if(!file)return;
  if(file.size>8*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)){showStatus('Выбери PNG, JPG или WebP до 8 МБ.',true);return;}
  const source=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=source;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
    const factor=96/Math.max(image.naturalWidth,image.naturalHeight),w=image.naturalWidth*factor,h=image.naturalHeight*factor;
    canvas.getContext('2d').drawImage(image,(96-w)/2,(96-h)/2,w,h);
    if(update({tabIconImage:canvas.toDataURL('image/png'),tabIcon:'custom'}))showStatus('Значок вкладки обновлён');
  }catch{showStatus('Не удалось открыть изображение.',true);}finally{URL.revokeObjectURL(source);}
});
$('#clear-tab-icon').addEventListener('click',()=>update({tabIconImage:'',tabIcon:'dusk'}));
$("#export-settings").addEventListener("click", exportSettings);
$("#reset-settings").addEventListener("click", () => {
  if (window.confirm("Сбросить обои, оформление и ярлыки до исходных?")) {
    if (commit(normalize(defaults))) {
      closeEditor();
      showStatus("Исходные настройки восстановлены");
    }
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !dialog.open && settings.showSearch && !event.target.matches("input, textarea, select, [contenteditable]")) {
    event.preventDefault();
    search.focus();
  }
});
window.addEventListener("storage", (event) => {
  if (event.key === storageKey || event.key === null) setState(readSettings() ?? normalize(defaults));
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });

renderControls();
renderLinks();
paint(settings);
const refitClock = () => { clockFitKey = ''; fitClock(settings); };
let clockRefitFrame = 0;
const scheduleClockRefit = () => {
  if (clockRefitFrame) return;
  clockRefitFrame = requestAnimationFrame(() => { clockRefitFrame = 0; refitClock(); });
};
let observedClockWidth = -1;
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(entries => {
  const width = entries[0].contentRect.width;
  if (Math.abs(width - observedClockWidth) > .5) { observedClockWidth = width; scheduleClockRefit(); }
}).observe(dashboard);
window.addEventListener('resize', scheduleClockRefit);
window.addEventListener('resize',()=>paint(settings));
document.fonts?.addEventListener('loadingdone', scheduleClockRefit);
document.fonts?.ready.then(scheduleClockRefit);
setInterval(tick, 500);
