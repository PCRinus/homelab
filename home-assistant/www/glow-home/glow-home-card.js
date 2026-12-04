/**
 * Glow: a home dashboard. Phones get one page per room; wider screens show all
 * the rooms side by side.
 *
 * The background takes the colour and brightness of the lamps that are on.
 * Rooms and entities are configured in ROOMS; see home-assistant/README.md.
 */

const TV = "media_player.lg_webos_tv_oled55g43ls_deuqljp";
const APPLE_TV = "media_player.living_room_living_room";
const APPLE_REMOTE = "remote.living_room_living_room";
// The TV's name for each input, and ours.
const APPLE_INPUT = "Apple OTT";
const TV_INPUTS = { [APPLE_INPUT]: "Apple TV", "PlayStation 5": "PS5", "XBOX Game Console": "Xbox" };
const CLIMATE = "climate.birou_clima_briou_room_temperature";
const DEHUMIDIFIER = "humidifier.dezumidificator";
const DEHUMIDIFIER_PLUG = "switch.masuta_de_toaleta";
const VACUUM = "vacuum.saros_20";
const ROBOT = "saros_20"; // prefix of the vacuum's other entities
const ROBOT_MAP = "image.saros_20_apartament_semenic_7a";
const PRINTER = "binary_sensor.hl_l2442dw_";

const ROOMS = {
  living: {
    name: "Living",
    icon: "M5 11V7h14v4M3 11h3v4h12v-4h3v7H3zM6 18v2M18 18v2",
    lights: [
      ["light.candelabru_geam", "Geam"],
      ["light.candelabru_dulap", "Dulap"],
      ["light.candelabru_mijloc", "Mijloc"],
      ["light.hue_lightguide_bulb_1", "Lampă"],
    ],
    scenes: [
      ["scene.living_relax", "Relaxare", "#ffc27a", "#f08a4b"],
      ["scene.living_read", "Citit", "#ffe0b0", "#ffc98a"],
      ["scene.living_rio", "Rio", "#ff9a8b", "#b58cff"],
      ["scene.living_lovebirds", "Romantic", "#ff9fb2", "#ffb27a"],
      ["scene.living_nightlight", "Noapte", "#ffa055", "#c4562c"],
      ["scene.living_energize", "Energie", "#e6eeff", "#b9d0ff"],
    ],
    cards: ["tv", "sockets"],
  },
  birou: {
    name: "Birou",
    icon: "M3 8h18M5 8v11M19 8v11M13 8v6h6",
    lights: [
      ["light.birou_bec_geam", "Geam"],
      ["light.candelabru_birou_mijloc_geam", "Mijloc 1"],
      ["light.candelabru_birou_mijloc_usa", "Mijloc 2"],
      ["light.candelabru_birou_intrare", "Ușă"],
    ],
    scenes: [
      ["scene.birou_concentrate", "Concentrare", "#e6eeff", "#b9d0ff"],
      ["scene.birou_golden_hours", "Apus", "#ffc46b", "#f0854b"],
      ["scene.birou_read", "Citit", "#ffe0b0", "#ffc98a"],
      ["scene.birou_relax", "Relaxare", "#ffc27a", "#f08a4b"],
      ["scene.birou_bahrain", "Bahrain", "#ff9a8b", "#9d8cff"],
    ],
    cards: ["vacuum", "climate", "printer"],
  },
  dormitor: {
    name: "Dormitor",
    icon: "M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3H9v5",
    lights: [],
    scenes: [],
    cards: ["dehumidifier", "laundry"],
    // No smart lights here, so the glow stays calm and fixed.
    glow: [[70, 96, 150, 0.5], [96, 78, 140, 0.42]],
  },
  casa: {
    name: "Casă",
    icon: "M4 11l8-7 8 7v9H4z",
    lights: [],
    scenes: [],
    cards: ["overview"],
  },
  // Opened from the vacuum card, so it has no tab.
  aspirator: {
    name: "Aspirator",
    details: true,
    lights: [],
    scenes: [],
    cards: ["vacuumRooms", "vacuumSettings", "vacuumDock", "vacuumParts"],
    glow: [[74, 136, 150, 0.5], [70, 92, 150, 0.42]],
  },
};
const TABS = Object.entries(ROOMS).filter(([, room]) => !room.details);

// The robot's rooms, listed top to bottom as on its map: [segment id, name,
// colour on the map image]. The ids change if the rooms are redrawn in the
// Roborock app; the action roborock.get_maps lists the new ones.
const SEGMENTS = [
  [6, "Baie", [243, 156, 18]],
  [7, "Dormitor", [88, 214, 141]],
  [2, "Hol dormitor", [133, 193, 233]],
  [5, "Living", [205, 97, 85]],
  [4, "Hol", [52, 152, 219]],
  [3, "Bucătărie", [217, 136, 128]],
  [1, "Birou", [240, 178, 122]],
];
// Drawn over the rooms on the map image: cleaning path, obstacles, robot.
const MAP_OVERLAYS = [[147, 194, 238], [0, 0, 0], [255, 255, 255]];
const MAP_SCALE = 4; // image pixels per map cell

// Home Assistant can't set or read the robot's other water levels.
const WATER_LEVELS = [["slight", "Puțină"], ["gentle", "Medie"], ["moderate", "Multă"]];

const MODES = [["vacuum", "Aspiră"], ["vac_and_mop", "Aspiră și mop"], ["mop", "Doar mop"]];

// One-tap cleans: [what, how, cleaning mode, segment ids or none for everything].
const PRESETS = [
  ["Toată casa", "Aspiră", "vacuum", []],
  ["Toată casa", "Aspiră și mop", "vac_and_mop", []],
  ["Bucătărie", "Aspiră și mop", "vac_and_mop", [3]],
  ["Birou", "Aspiră", "vacuum", [1]],
];

const ROBOT_STATUS = {
  charging: "La bază", charging_complete: "La bază", cleaning: "Curăță", segment_cleaning: "Curăță", zoned_cleaning: "Curăță", spot_cleaning: "Curăță",
  returning_home: "Se întoarce la bază", docking: "Se întoarce la bază", paused: "Pauză", idle: "Așteaptă", error: "Eroare",
  emptying_the_bin: "Golește praful", washing_the_mop: "Spală mopul", going_to_wash_the_mop: "Merge să spele mopul",
};
const ROBOT_ALERTS = [
  ["dock_clean_water_box", "Rezervorul de apă curată e gol"],
  ["dock_dirty_water_box", "Rezervorul de apă murdară e plin"],
  ["dock_cleaning_fluid", "Detergentul s-a terminat"],
  ["water_shortage", "Robotul nu are apă"],
];

const SOCKETS = [
  ["switch.unnamed_p300_lampa_living", "USB"],
  ["switch.unnamed_p300_smart_plug_2", "Mijloc"],
  ["switch.unnamed_p300_smart_plug_1", "Buton"],
];

// [power sensor, name, text while running, plug]
const LAUNDRY = [
  ["sensor.masina_de_spalat_current_consumption", "Mașină de spălat", "mașina de spălat merge", "switch.masina_de_spalat"],
  ["sensor.uscator_rufe_current_consumption", "Uscător rufe", "uscătorul merge", "switch.uscator_rufe"],
];
const RUNNING_WATTS = 5;

const BULB =
  "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.900c.9.7 1.500 1.300 1.500 2.100h4c0-.8.6-1.400 1.500-2.100A6 6 0 0 0 12 3z";
const WARM = [255, 190, 120];
const ROOM_KEY = "glow-home-room";
const NIGHT = [[92, 104, 150, 0.3], [110, 84, 130, 0.24]];
const GLOW_SPOTS = ["88% 6%", "4% 34%", "62% 30%", "14% 2%"];
const WIDE = 760; // from this width, all the rooms are shown at once
const THREE_COLUMNS = 1060; // keep in step with the @container rule in STYLE

const STYLE = `
:host { display: block; }
* { box-sizing: border-box; }
.root {
  position: relative; isolation: isolate; overflow: clip; container-type: inline-size;
  min-height: calc(100vh - var(--header-height, 56px) - var(--safe-area-inset-top, 0px));
  min-height: calc(100dvh - var(--header-height, 56px) - var(--safe-area-inset-top, 0px));
  background: #14110f; color: #f7f2ea;
  font-family: "Figtree Variable", Roboto, system-ui, sans-serif; line-height: 1.25;
  -webkit-tap-highlight-color: transparent;
}
.glow { position: absolute; inset: 0; z-index: -2; transition: opacity .5s; }
.scrim { position: absolute; inset: 0; z-index: -1; background: linear-gradient(#14110f00 60px, #14110fa6 300px, #14110f 560px); }
.page {
  display: flex; flex-direction: column; gap: 10px; max-width: 480px; margin: 0 auto;
  min-height: inherit; padding: 16px 16px 0;
}
header { margin-top: auto; padding: 0 4px; text-shadow: 0 1px 14px #0008; }
h1 { margin: 0; font-size: 46px; line-height: 50px; font-weight: 700; letter-spacing: -.025em; }
header p { margin: 2px 0 4px; font-size: 15px; line-height: 20px; font-weight: 500; }
h2 { margin: 0; font-size: 16px; line-height: 20px; font-weight: 600; }
.sub { margin: 0; font-size: 14px; line-height: 18px; color: #d8cec1; }
.alert { color: #ffb9a3; }
button { font: inherit; color: inherit; border: 0; background: none; padding: 0; cursor: pointer; touch-action: manipulation; }
button:disabled { opacity: .45; cursor: default; }
button:focus-visible, [role=slider]:focus-visible, input:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.card { padding: 14px; border: 1px solid #ffffff1c; border-radius: 28px; background: #1c1713b8; min-width: 0; }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.stack { display: flex; flex-direction: column; justify-content: space-between; gap: 8px; }
.grow { flex: 1; min-width: 0; }
.scenes { display: flex; gap: 8px; margin: 0 -16px; padding: 0 16px; overflow-x: auto; scrollbar-width: none; }
.scenes::-webkit-scrollbar { display: none; }
.scene { flex: none; display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px 0 8px; border: 1px solid #ffffff1c; border-radius: 22px; background: #1c1713c4; font-size: 14px; font-weight: 600; }
.scene i { width: 28px; height: 28px; border-radius: 50%; }
.scene:active { border-color: #fff; }
.text { height: 44px; padding: 0 4px; font-size: 14px; font-weight: 600; }
.bars { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.barbox { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; font-size: 12px; line-height: 16px; font-weight: 500; white-space: nowrap; }
.bar { position: relative; width: 100%; height: 112px; overflow: hidden; border-radius: 20px; background: #ffffff1a; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; }
.bar b { position: absolute; left: 0; right: 0; bottom: 0; transition: height .25s, background .25s; }
.bar.drag b { transition: none; }
.bar svg { position: absolute; left: 50%; bottom: 12px; margin-left: -12px; }
.bar.off { opacity: .4; }
.seg { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 4px; padding: 3px; border-radius: 18px; background: #00000059; }
.seg button { height: 44px; border-radius: 15px; font-size: 13px; font-weight: 600; }
.seg button[aria-pressed=true] { background: #f7f2ea; color: #1c1713; }
input[type=range] { width: 100%; height: 44px; margin: 0; accent-color: #f7f2ea; }
.pill { min-width: 76px; height: 48px; padding: 0 16px; border-radius: 24px; background: #f7f2ea; color: #1c1713; font-size: 15px; font-weight: 600; }
.round { flex: none; width: 48px; height: 48px; border-radius: 50%; background: #ffffff1f; font-size: 24px; font-weight: 500; }
.small { width: 44px; height: 44px; font-size: 0; }
.big { margin: 0; font-size: 38px; line-height: 48px; font-weight: 600; letter-spacing: -.03em; text-align: center; min-width: 92px; white-space: nowrap; }
.sockets { padding-block: 10px; }
.sockets button { display: flex; flex-direction: column-reverse; align-items: center; gap: 2px; min-width: 60px; font-size: 12px; line-height: 16px; font-weight: 500; }
.tv { position: relative; isolation: isolate; overflow: clip; justify-content: flex-start; }
.tv .wash { position: absolute; inset: -40px; z-index: -1; background: center / cover; filter: blur(36px) saturate(1.5) brightness(.5); opacity: .75; }
.tv .volume { flex: 0 1 190px; display: flex; align-items: center; gap: 8px; }
.tv .volume svg { flex: none; }
.playing { display: grid; gap: 4px; padding-bottom: 4px; }
.playing .row { justify-content: flex-start; gap: 12px; }
.playing img { flex: none; max-width: 112px; height: 63px; border-radius: 12px; object-fit: cover; }
.playing b { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 15px; line-height: 20px; font-weight: 600; overflow-wrap: anywhere; }
.playing .sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.playing .time { flex: none; font-size: 13px; font-variant-numeric: tabular-nums; color: #d8cec1; }
.keys { display: flex; align-items: center; justify-content: center; gap: 10px; }
.keys button { display: grid; place-items: center; }
.keys .play { width: 56px; height: 56px; background: #f7f2ea; color: #1c1713; }
.plug { flex: none; display: grid; place-items: center; width: 44px; height: 44px; }
.drum { position: relative; display: flex; flex-direction: column; gap: 12px; padding: 14px; }
.drum .art svg { width: 84px; height: 84px; }
.drum .plug { position: absolute; top: 11px; right: 11px; }
.drum.on { background: #ece7df; color: #1c1713; border-color: transparent; }
.drum.on .sub { color: #3f382f; }
.rooms { display: flex; flex-direction: column; }
.rooms > div { display: flex; align-items: center; min-height: 60px; gap: 8px; }
.rooms > div + div { border-top: 1px solid #ffffff1c; }
.rooms .go { flex: 1; min-height: 44px; text-align: left; font-size: 16px; font-weight: 600; }
.rooms .text:only-child { padding: 0; }
.rooms .go span { display: block; font-size: 14px; font-weight: 400; color: #d8cec1; }
.plan { display: flex; gap: 14px; }
.map { position: relative; flex: none; align-self: center; }
.map canvas { display: block; height: 324px; cursor: pointer; }
.map i { position: absolute; width: 14px; height: 14px; margin: -7px; border-radius: 50%; background: #fff; border: 3px solid #2b6f86; pointer-events: none; }
.list { display: flex; flex-direction: column; gap: 3px; }
.list button { flex: 1; min-height: 44px; padding: 0 12px; border-radius: 15px; background: #ffffff12; text-align: left; font-size: 14px; font-weight: 600; }
.list button[aria-pressed=true] { background: #ffc27a; color: #2a1a08; }
.set { display: grid; gap: 6px; }
.actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.actions button { min-height: 48px; padding: 4px 8px; border-radius: 18px; background: #ffffff1a; font-size: 14px; font-weight: 600; }
.actions button[aria-pressed=true] { background: #f7f2ea; color: #1c1713; }
.start { display: flex; gap: 8px; }
.start .pill { height: 56px; background: #ffc27a; color: #2a1a08; }
.start .plain { background: #3a342f; color: #f7f2ea; }
[hidden] { display: none !important; }
footer { position: sticky; bottom: 0; z-index: 2; margin: -10px -16px 0; padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px)); background: linear-gradient(#14110f00, #14110f 14px); }
.back { display: flex; align-items: center; gap: 12px; }
.back .round { width: 44px; height: 44px; display: grid; place-items: center; }
.more { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; }
.more b { display: block; font-size: 18px; line-height: 24px; }
.more .go-on { display: flex; align-items: center; gap: 2px; font-size: 14px; font-weight: 600; }
.actions span { display: block; font-size: 13px; font-weight: 400; color: #d8cec1; }
nav { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; padding: 5px; border: 1px solid #ffffff1c; border-radius: 32px; background: #120f0d; }
nav button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; height: 52px; border-radius: 26px; font-size: 12px; font-weight: 600; color: #e3dacd; }
nav button[aria-pressed=true] { background: #f7f2ea; color: #1c1713; }
button:active:not(:disabled) { filter: brightness(.88); }
@media (hover: hover) {
  .scene:hover, .actions button:hover:not(:disabled), .list button:hover, .round:hover:not(:disabled), .more:hover .go-on, .text:hover, .seg button:hover:not([aria-pressed=true]) { filter: brightness(1.5); }
  .pill:hover:not(:disabled) { filter: brightness(.94); }
}

/* All the rooms at once */
.wide { max-width: 1640px; padding: 12px 24px 12px; gap: 8px; }
.wide .top { display: flex; align-items: center; justify-content: space-between; min-height: 44px; }
.wide .top p { margin: 0; font-size: 15px; font-weight: 500; }
.cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 20px; }
.col { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.side { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; }
.wide header { margin: 0; padding: 0; }
.wide h1 { margin: 0; font-size: 34px; line-height: 40px; font-weight: 700; letter-spacing: -.02em; }
.wide .scenes { flex-wrap: wrap; margin: 0; padding: 0; overflow: visible; }
.wide .scene { height: 36px; padding: 0 13px 0 6px; font-size: 13px; gap: 7px; }
.wide .scene i { width: 24px; height: 24px; }
.wide .lights { display: flex; flex-direction: column; flex: 1; }
.wide .bars { flex: 1; }
.wide .bar { flex: 1 0 84px; height: auto; }
.wide .sockets { padding-block: 6px; }
.wide .sockets button { flex-direction: row-reverse; gap: 6px; min-height: 44px; font-size: 13px; }
.wide .playing input { height: 26px; }
.wide .keys .play { width: 48px; height: 48px; }
.wide .two:has(.drum) { grid-template-columns: minmax(0, 1fr); }
.wide .drum { flex-direction: row; align-items: center; padding: 8px 14px; border-radius: 24px; }
.wide .drum > div { flex: 1; }
.wide .drum > .art { flex: none; }
.wide .drum .art svg { width: 44px; height: 44px; }
.wide .drum .plug { position: static; }
.vacuum .map canvas { height: 212px; }
.vacuum .plan .grow { display: flex; flex-direction: column; justify-content: center; gap: 10px; }
.vacuum .plan .actions { flex: 1; gap: 6px; grid-template-columns: minmax(0, 1fr); }
.wide .vacuum .actions button { min-height: 44px; }
@container (min-width: 1060px) {
  .cols { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .cols.vacuum-page { grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr) minmax(0, 1fr); }
  .vacuum-page .map canvas { height: 420px; }
  .side { grid-column: auto; display: flex; flex-direction: column; gap: 10px; }
}
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;

const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (v !== undefined && v !== null) el.setAttribute(k, v);
  }
  el.append(...kids.filter((k) => k !== null));
  return el;
};

const svg = (size, box, inner) => {
  const t = document.createElement("template");
  t.innerHTML = `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 ${box} ${box}">${inner}</svg>`;
  return t.content.firstChild;
};
const icon = (d, size = 22) =>
  svg(size, 24, `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`);

const setText = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const missing = (s) => !s || s.state === "unavailable" || s.state === "unknown";

class GlowHomeCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._updates = [];
    this._held = {};
    this._timers = {};
    this._segments = new Set();
    this._passes = 1;
  }

  connectedCallback() {
    // The phone's back button closes the details page.
    this._onBack = () => ROOMS[this._room]?.details && this._show(this._from);
    window.addEventListener("popstate", this._onBack);
    this._sizes = new ResizeObserver(() => {
      if (!this._page || this._columns() === this._shown) return;
      this._show(this._room);
    });
    this._sizes.observe(this);
    this._clock = setInterval(() => this._hass && this._s(APPLE_TV)?.state === "playing" && this._showTime?.(), 1000);
  }

  disconnectedCallback() {
    window.removeEventListener("popstate", this._onBack);
    this._sizes.disconnect();
    clearInterval(this._clock);
  }

  setConfig(config) {
    this._config = config;
  }

  getCardSize() {
    return 12;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._page) this._build();
    this._refresh();
  }

  // --- state helpers ---------------------------------------------------

  _s(id) {
    return this._hass.states[id];
  }

  _call(domain, service, data) {
    window.dispatchEvent(new CustomEvent("haptic", { detail: "light" }));
    return this._hass.callService(domain, service, data);
  }

  /** Show `value` until Home Assistant has caught up with what was tapped. */
  _hold(key, value, ms = 4000) {
    this._held[key] = value;
    clearTimeout(this._timers[key]);
    this._timers[key] = setTimeout(() => {
      delete this._held[key];
      this._refresh();
    }, ms);
    this._refresh();
  }

  _level(id) {
    if (id in this._held) return this._held[id];
    const s = this._s(id);
    if (!s || s.state !== "on") return 0;
    return Math.max(1, Math.round(((s.attributes.brightness ?? 255) / 255) * 100));
  }

  _rgb(id) {
    return this._s(id)?.attributes.rgb_color ?? WARM;
  }

  _lit(room) {
    return ROOMS[room].lights.filter(([id]) => this._level(id) > 0);
  }

  _setLevel(id, level) {
    this._hold(id, level);
    if (level > 0) this._call("light", "turn_on", { entity_id: id, brightness_pct: level });
    else this._call("light", "turn_off", { entity_id: id });
  }

  _lightsOff(ids) {
    for (const id of ids) this._hold(id, 0);
    this._call("light", "turn_off", { entity_id: ids });
  }

  // --- page ------------------------------------------------------------

  _build() {
    let saved;
    try {
      saved = localStorage.getItem(ROOM_KEY);
    } catch {
      // Storage can be blocked; the first room is a fine default.
    }
    this._room = this._config?.room ?? (TABS.some(([key]) => key === saved) ? saved : "living");
    this._glow = h("div", { class: "glow" });
    this._page = h("div", { class: "page" });
    this.shadowRoot.append(
      h("style", {}, STYLE),
      h("div", { class: "root" }, this._glow, h("div", { class: "scrim" }), this._page),
    );
    this._show(this._room);
  }

  _columns() {
    const width = this.clientWidth || window.innerWidth;
    if (width < WIDE) return 1;
    return width < THREE_COLUMNS ? 2 : 3;
  }

  _openDetails(key) {
    this._from = this._room;
    history.pushState({ ...history.state, glowHome: key }, "");
    this._show(key);
  }

  _show(key) {
    const room = ROOMS[key];
    this._room = key;
    try {
      if (!room.details) localStorage.setItem(ROOM_KEY, key);
    } catch {
      // See _build.
    }
    window.scrollTo(0, 0);
    this._updates = [];
    this._shown = this._columns();
    const wide = this._shown > 1;
    this._page.className = wide ? "page wide" : "page";
    if (wide) this._page.replaceChildren(...(room.details ? this._wideDetails(key) : this._allRooms()));
    else this._page.replaceChildren(...this._roomParts(key), h("footer", {}, room.details ? this._vacuumStart() : this._nav(key)));
    this._refresh();
  }

  _roomParts(key, cards = ROOMS[key].cards) {
    const room = ROOMS[key];
    return [
      this._header(key),
      ...(room.scenes.length ? [this._scenes(room)] : []),
      ...(room.lights.length ? [this._lights(key)] : []),
      ...cards.map((card) => this._card(card)),
    ];
  }

  _header(key) {
    const room = ROOMS[key];
    const summary = h("p");
    this._updates.push(() => setText(summary, this._summary(key)));
    const back = () => h("button", { class: "round", "aria-label": "Înapoi", onclick: () => history.back() }, icon("M15 5l-7 7 7 7"));
    return h("header", {}, room.details ? h("div", { class: "back" }, back(), h("h1", {}, room.name)) : h("h1", {}, room.name), summary);
  }

  _card(name) {
    const cards = {
      tv: () => this._tv(),
      sockets: () => this._sockets(),
      climate: () => this._climate(),
      printer: () => this._printer(),
      dehumidifier: () => this._dehumidifier(),
      laundry: () => h("div", { class: "two" }, ...LAUNDRY.map((x) => this._drum(...x))),
      overview: () => this._overview(),
      vacuum: () => this._vacuum(),
      vacuumRooms: () => this._vacuumRooms(),
      vacuumSettings: () => this._vacuumSettings(),
      vacuumDock: () => this._vacuumDock(),
      vacuumParts: () => this._vacuumParts(),
    };
    return cards[name]();
  }

  /** Every room at once. The vacuum sits beside the rooms, not inside one. */
  _allRooms() {
    const column = (key) => h("section", { class: "col" }, ...this._roomParts(key, ROOMS[key].cards.filter((card) => card !== "vacuum")));
    const summary = h("p");
    this._updates.push(() => setText(summary, this._summary("casa")));
    return [
      h("div", { class: "top" }, summary, this._allOff()),
      h("div", { class: "cols" }, column("living"), column("birou"), h("div", { class: "side" }, column("dormitor"), this._vacuum())),
    ];
  }

  _wideDetails(key) {
    const [rooms, settings, ...rest] = ROOMS[key].cards.map((card) => this._card(card));
    return [
      this._header(key),
      h(
        "div",
        { class: "cols vacuum-page" },
        h("div", { class: "col" }, rooms, this._vacuumStart()),
        h("div", { class: "col" }, settings),
        h("div", { class: "col" }, ...rest),
      ),
    ];
  }

  _allOff() {
    const lit = () => TABS.flatMap(([key]) => this._lit(key)).map(([id]) => id);
    const button = h("button", { class: "text", onclick: () => this._lightsOff(lit()) }, "Stinge toate luminile");
    this._updates.push(() => (button.style.visibility = lit().length ? "" : "hidden"));
    return button;
  }

  _nav(current) {
    return h(
      "nav",
      { "aria-label": "Camere" },
      ...TABS.map(([key, room]) =>
        h("button", { "aria-pressed": String(key === current), onclick: () => this._show(key) }, icon(room.icon), h("span", {}, room.name)),
      ),
    );
  }

  _refresh() {
    if (!this._hass || !this._page) return;
    for (const update of this._updates) update();
    this._paintGlow();
  }

  /** The colours of a room's lamps, as [red, green, blue, strength]. */
  _glowColours(key) {
    if (ROOMS[key].glow) return ROOMS[key].glow;
    const lit = key === "casa" ? TABS.flatMap(([k]) => this._lit(k)) : this._lit(key);
    if (!lit.length) return NIGHT;
    // Lamps take turns until every spot is lit, so one lamp still fills the page.
    return GLOW_SPOTS.map((_, i) => lit[i % lit.length][0]).map((id) => [...this._rgb(id), 0.16 + 0.44 * (this._level(id) / 100)]);
  }

  _paintGlow() {
    const spot = ([r, g, b, a], size, at) => `radial-gradient(${size} at ${at}, rgba(${r},${g},${b},${a.toFixed(2)}), transparent 72%)`;
    let spots;
    if (this._shown > 1 && !ROOMS[this._room].details) {
      // Each room's light falls on its own column.
      const columns = ["living", "birou", "dormitor"].slice(0, this._shown);
      spots = columns.flatMap((key, i) =>
        this._glowColours(key).slice(0, 2).map((colour, j) => spot(colour, "34% 460px", `${((i + 0.3 + j * 0.4) / columns.length) * 100}% ${j * 70}px`)),
      );
    } else {
      spots = this._glowColours(this._room).map((colour, i) => spot(colour, this._shown > 1 ? "60% 520px" : "420px 380px", GLOW_SPOTS[i]));
    }
    const css = spots.join(", ");
    if (css !== this._css) {
      this._css = css;
      this._glow.style.background = css;
    }
  }

  _summary(key) {
    const lights = ROOMS[key].lights;
    if (key === "casa") {
      const n = Object.keys(ROOMS).reduce((sum, k) => sum + this._lit(k).length, 0);
      return n ? `${plural(n, "bec aprins", "becuri aprinse")} în casă` : "Toate luminile sunt stinse";
    }
    if (key === "aspirator") return this._robotSummary();
    if (!lights.length) {
      const hum = this._s(DEHUMIDIFIER)?.attributes.current_humidity;
      const running = LAUNDRY.find(([id]) => Number(this._s(id)?.state) > RUNNING_WATTS);
      const text = [hum && `umiditate ${hum}%`, running && running[2]].filter(Boolean).join(", ") || (this._on(DEHUMIDIFIER_PLUG) ? "fără date" : "nimic pornit");
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
    const lit = this._lit(key).length;
    const text = lit ? `${lit} din ${lights.length} becuri aprinse` : "Lumini stinse";
    if (key === "living" && this._s(TV)?.state === "on") return `${text}, TV pornit`;
    if (key === "birou") {
      const temp = this._s(CLIMATE)?.attributes.current_temperature;
      return temp ? `${text}, ${temp}°` : text;
    }
    return text;
  }

  // --- cards -----------------------------------------------------------

  _scenes(room) {
    return h(
      "div",
      { class: "scenes" },
      ...room.scenes.map(([id, name, a, b]) =>
        h(
          "button",
          { class: "scene", onclick: () => this._call("scene", "turn_on", { entity_id: id }) },
          h("i", { style: `background:linear-gradient(135deg, ${a} 50%, ${b} 50%)` }),
          name,
        ),
      ),
    );
  }

  _lights(key) {
    const { lights } = ROOMS[key];
    const ids = lights.map(([id]) => id);
    const all = h("button", {
      class: "text",
      onclick: () => {
        if (this._lit(key).length) this._lightsOff(ids);
        else this._call("light", "turn_on", { entity_id: ids });
      },
    });
    this._updates.push(() => setText(all, this._lit(key).length ? "Stinge tot" : "Aprinde tot"));
    return h(
      "section",
      { class: "card lights", style: "padding-top:6px" },
      h("div", { class: "row" }, h("h2", {}, "Lumini"), all),
      h("div", { class: "bars" }, ...lights.map(([id, name]) => this._bar(id, name))),
    );
  }

  /** A vertical dimmer: drag to dim, tap to switch. */
  _bar(id, name) {
    const fill = h("b");
    const bulb = icon(BULB, 24);
    const label = h("span", {}, name);
    const bar = h("div", {
      class: "bar", role: "slider", tabindex: "0", "aria-label": name, "aria-orientation": "vertical",
      "aria-valuemin": "0", "aria-valuemax": "100",
    }, fill, bulb);
    let drag = null;

    const at = (e) => {
      const r = bar.getBoundingClientRect();
      return Math.round(Math.min(1, Math.max(0, (r.bottom - e.clientY) / r.height)) * 100);
    };
    const toggle = () => {
      if (this._level(id)) this._setLevel(id, 0);
      else {
        this._hold(id, 100, 1500);
        this._call("light", "turn_on", { entity_id: id });
      }
    };
    const end = (e) => {
      if (!drag) return;
      const { moved, level } = drag;
      drag = null;
      bar.classList.remove("drag");
      if (e.type === "pointercancel") this._refresh();
      else if (moved) this._setLevel(id, level);
      else toggle();
    };
    bar.addEventListener("pointerdown", (e) => {
      if (missing(this._s(id))) return;
      bar.setPointerCapture(e.pointerId);
      drag = { y: e.clientY, moved: false, level: this._level(id) };
    });
    bar.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (!drag.moved && Math.abs(e.clientY - drag.y) < 6) return;
      drag.moved = true;
      drag.level = at(e);
      bar.classList.add("drag");
      paint();
    });
    bar.addEventListener("pointerup", end);
    bar.addEventListener("pointercancel", end);
    bar.addEventListener("keydown", (e) => {
      const step = { ArrowUp: 10, ArrowRight: 10, ArrowDown: -10, ArrowLeft: -10 }[e.key];
      if (missing(this._s(id)) || (!step && e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      if (step) this._setLevel(id, Math.min(100, Math.max(0, this._level(id) + step)));
      else toggle();
    });

    const paint = () => {
      const off = missing(this._s(id));
      const level = drag?.moved ? drag.level : this._level(id);
      const [r, g, b] = this._rgb(id);
      // Lift the lamp's colour towards white so the bar reads as light.
      const c = [r, g, b].map((v) => Math.round(v + (255 - v) * 0.25));
      fill.style.height = `${level}%`;
      fill.style.background = `rgb(${c})`;
      bulb.style.color = level > 28 ? "#2a1a08" : "#f7f2ea";
      bar.classList.toggle("off", off);
      bar.setAttribute("aria-valuenow", level);
      bar.setAttribute("aria-valuetext", off ? "Indisponibil" : level ? `${level}%` : "Stins");
      setText(label, drag?.moved ? `${level}%` : name);
    };
    this._updates.push(paint);
    return h("div", { class: "barbox" }, bar, label);
  }

  _tv() {
    const status = h("p", { class: "sub" });
    const volume = h("input", { type: "range", min: "0", max: "50", "aria-label": "Volum TV" });
    volume.addEventListener("change", () => this._call("media_player", "volume_set", { entity_id: TV, volume_level: volume.value / 100 }));
    const loudness = h("div", { class: "volume" }, icon("M4 9.500v5h3.500L12 18V6L7.500 9.500zM16 9a4.500 4.500 0 0 1 0 6"), volume);
    const wash = h("i", { class: "wash" });
    const playing = this._nowPlaying();

    // The TV can't be woken over the network; the Apple TV wakes it over HDMI.
    const pick = (source) => {
      if (this._s(TV)?.state === "on") this._call("media_player", "select_source", { entity_id: TV, source });
      else this._call("media_player", "turn_on", { entity_id: APPLE_TV });
    };
    const inputs = Object.entries(TV_INPUTS).map(([source, name]) => ({ source, el: h("button", { onclick: () => pick(source) }, name) }));
    const off = h("button", { "aria-label": "Oprește televizorul", onclick: () => this._call("media_player", "turn_off", { entity_id: TV }) }, "Oprit");

    this._updates.push(() => {
      const tv = this._s(TV);
      const atv = this._s(APPLE_TV);
      const on = tv?.state === "on";
      const source = on ? tv.attributes.source : null;
      const media = source === APPLE_INPUT && ["playing", "paused"].includes(atv?.state);
      setText(status, !on ? "Oprit" : (source === APPLE_INPUT && atv?.attributes.app_name) || TV_INPUTS[source] || source || "Pornit");
      loudness.hidden = !on;
      if (!volume.matches(":active")) volume.value = Math.round((tv?.attributes.volume_level ?? 0) * 100);
      for (const { source: input, el } of inputs) {
        el.setAttribute("aria-pressed", String(input === source));
        el.disabled = !on && input !== APPLE_INPUT;
      }
      off.setAttribute("aria-pressed", String(!on));
      playing.hidden = !media;
      const art = media ? atv.attributes.entity_picture : null;
      wash.hidden = !art;
      if (art && wash.dataset.art !== art) {
        wash.dataset.art = art;
        wash.style.backgroundImage = `url(${JSON.stringify(this._hass.hassUrl(art))})`;
      }
    });
    return h(
      "section",
      { class: "card stack tv" },
      wash,
      h("div", { class: "row" }, h("div", { class: "grow" }, h("h2", {}, "Televizor"), status), loudness),
      playing,
      h("div", { class: "seg" }, ...inputs.map(({ el }) => el), off),
    );
  }

  /** What the Apple TV is playing, with the controls for it. */
  _nowPlaying() {
    const media = (service, data) => this._call("media_player", service, { entity_id: APPLE_TV, ...data });
    // The app on the Apple TV decides how many seconds a skip is.
    const skip = (command) => () => this._call("remote", "send_command", { entity_id: APPLE_REMOTE, command });
    const key = (label, d, onclick, cls = "") => h("button", { class: `round small ${cls}`, "aria-label": label, onclick }, icon(d));
    const previous = key("Anteriorul", "M18 6l-9 6 9 6zM6 6v12", () => media("media_previous_track"));
    const next = key("Următorul", "M6 6l9 6-9 6zM18 6v12", () => media("media_next_track"));
    const play = key("Redare sau pauză", "", () => media("media_play_pause"), "play");

    const art = h("img", { alt: "", onerror: () => (art.hidden = true) });
    const title = h("b");
    const by = h("p", { class: "sub" });
    const about = h("div", { class: "row" }, art, h("div", { class: "grow" }, title, by));
    const seek = h("input", { type: "range", min: "0", step: "1", "aria-label": "Poziția în video" });
    seek.addEventListener("change", () => {
      this._hold("seek", Number(seek.value));
      media("media_seek", { seek_position: Number(seek.value) });
    });
    const time = h("span", { class: "time" });
    const progress = h("div", { class: "row" }, seek, time);

    const clock = (seconds) => {
      const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.floor(seconds) % 60];
      if (!parts[0]) parts.shift();
      return parts.map((n, i) => (i ? String(n).padStart(2, "0") : n)).join(":");
    };
    this._showTime = () => {
      const { state, attributes: a } = this._s(APPLE_TV) ?? { attributes: {} };
      progress.hidden = !a.media_duration || a.media_position === undefined;
      if (progress.hidden) return;
      const since = state === "playing" ? (Date.now() - Date.parse(a.media_position_updated_at)) / 1000 : 0;
      const at = this._held.seek ?? Math.min(a.media_duration, Math.max(0, a.media_position + (since || 0)));
      seek.max = a.media_duration;
      if (!seek.matches(":active")) seek.value = at;
      setText(time, `${clock(at)} / ${clock(a.media_duration)}`);
    };
    this._updates.push(() => {
      const { state, attributes: a } = this._s(APPLE_TV) ?? { attributes: {} };
      const episode = a.media_season && a.media_episode ? `S${a.media_season} E${a.media_episode}` : "";
      setText(title, a.media_title || a.media_series_title || "");
      setText(by, [a.media_title && a.media_series_title, episode, a.media_artist].filter(Boolean).join(", "));
      about.hidden = !title.textContent && !a.entity_picture;
      if (art.dataset.src !== String(a.entity_picture)) {
        art.dataset.src = String(a.entity_picture);
        art.hidden = !a.entity_picture;
        if (a.entity_picture) art.src = this._hass.hassUrl(a.entity_picture);
      }
      previous.hidden = !(a.supported_features & 16);
      next.hidden = !(a.supported_features & 32);
      if (play.dataset.state !== state) {
        play.dataset.state = state;
        play.replaceChildren(icon(state === "playing" ? "M8 5v14M16 5v14" : "M8 5l11 7-11 7z", 26));
      }
      this._showTime();
    });
    return h(
      "div",
      { class: "playing" },
      about,
      progress,
      h(
        "div",
        { class: "keys" },
        previous,
        key("Derulează înapoi", "M18 6l-6 6 6 6M11 6l-6 6 6 6", skip("skip_backward")),
        play,
        key("Derulează înainte", "M6 6l6 6-6 6M13 6l6 6-6 6", skip("skip_forward")),
        next,
      ),
    );
  }

  _sockets() {
    return h("section", { class: "card row sockets" }, h("h2", {}, "Prelungitor"), ...SOCKETS.map(([id, name]) => this._socket(id, name, { label: true })));
  }

  /** A socket that switches a smart plug. While `busy`, off needs a second tap. */
  _socket(id, name, { label = false, busy = () => false } = {}) {
    const face = svg(38, 46, '<circle class="f" cx="23" cy="23" r="21" stroke-width="3"/><circle cx="23" cy="23" r="14" fill="none" stroke="#0003" stroke-width="1.5"/><circle cx="16.500" cy="23" r="2.400" fill="#1c1713"/><circle cx="29.500" cy="23" r="2.400" fill="#1c1713"/>');
    const rim = face.querySelector(".f");
    const el = h("button", {
      class: label ? "" : "plug",
      "aria-label": `Priza ${name}`,
      onclick: () => {
        const on = this._on(id);
        if (on && busy() && !this._held[`${id}:sure`]) return this._hold(`${id}:sure`, true, 5000);
        this._hold(id, !on);
        this._call("switch", on ? "turn_off" : "turn_on", { entity_id: id });
      },
    }, ...(label ? [h("span", {}, name)] : []), face);
    this._updates.push(() => {
      const on = this._on(id);
      el.disabled = missing(this._s(id));
      el.setAttribute("aria-pressed", String(on));
      rim.setAttribute("fill", on ? "#f7f2ea" : "#7a7168");
      rim.setAttribute("stroke", on ? "#ffc27a" : "#4d463f");
    });
    return el;
  }

  _on(id) {
    return id in this._held ? this._held[id] : this._s(id)?.state === "on";
  }

  /** Minus, value and plus. Taps are collected so a device gets one command. */
  _stepper(id, { get, send, unit, min, max, step, label }) {
    const value = h("p", { class: "big" });
    const key = `${id}:target`;
    const now = () => this._held[key] ?? get();
    const change = (by) => () => {
      const from = now();
      if (from === undefined || from === null) return;
      const next = Math.min(max(), Math.max(min(), from + by * step()));
      this._hold(key, next, 8000);
      clearTimeout(this._timers[`${key}:send`]);
      this._timers[`${key}:send`] = setTimeout(() => send(next), 900);
    };
    const less = h("button", { class: "round", "aria-label": `${label}: mai puțin`, onclick: change(-1) }, "−");
    const more = h("button", { class: "round", "aria-label": `${label}: mai mult`, onclick: change(1) }, "+");
    this._updates.push(() => {
      const v = now();
      const none = v === undefined || v === null || missing(this._s(id));
      setText(value, none ? "–" : `${String(v).replace(".", ",")}${unit}`);
      less.disabled = more.disabled = none;
    });
    return h("div", { class: "row", style: "gap:4px" }, less, value, more);
  }

  _segment(options, current) {
    const els = options.map(([value, label, onclick]) => ({ value, el: h("button", { onclick }, label) }));
    this._updates.push(() => {
      for (const { value, el } of els) el.setAttribute("aria-pressed", String(current() === value));
    });
    return h("div", { class: "seg" }, ...els.map((e) => e.el));
  }

  _climate() {
    const status = h("p", { class: "sub" });
    const key = `${CLIMATE}:mode`;
    const mode = () => this._held[key] ?? this._s(CLIMATE)?.state;
    const names = { dry: "Dezumidificare", fan_only: "Ventilație" };
    this._updates.push(() => {
      const s = this._s(CLIMATE);
      const temp = s?.attributes.current_temperature;
      // The buttons below already show the other modes.
      setText(status, missing(s) ? "Indisponibil" : names[mode()] ?? (temp ? `Acum ${temp}°` : ""));
    });
    const set = (value) => () => {
      this._hold(key, value, 15000);
      this._call("climate", "set_hvac_mode", { entity_id: CLIMATE, hvac_mode: value });
    };
    const a = () => this._s(CLIMATE)?.attributes ?? {};
    return h(
      "section",
      { class: "card stack" },
      h(
        "div",
        { class: "row" },
        h("div", { class: "grow" }, h("h2", {}, "Aer condiționat"), status),
        this._stepper(CLIMATE, {
          label: "Temperatură", unit: "°",
          get: () => a().temperature, min: () => a().min_temp ?? 16, max: () => a().max_temp ?? 30, step: () => a().target_temp_step ?? 1,
          send: (v) => this._call("climate", "set_temperature", { entity_id: CLIMATE, temperature: v }),
        }),
      ),
      this._segment([["off", "Oprit", set("off")], ["heat", "Căldură", set("heat")], ["cool", "Răcire", set("cool")], ["heat_cool", "Auto", set("heat_cool")]], mode),
    );
  }

  _printer() {
    const status = h("p", { class: "sub" });
    const checks = [["no_toner", "Fără toner"], ["paper_jam", "Hârtie blocată"], ["no_paper", "Fără hârtie"], ["door_open", "Capac deschis"], ["low_toner", "Toner puțin"]];
    this._updates.push(() => {
      const problem = checks.find(([k]) => this._s(PRINTER + k)?.state === "on");
      setText(status, missing(this._s(`${PRINTER}no_toner`)) ? "Oprită" : problem ? problem[1] : "Pregătită");
      status.classList.toggle("alert", Boolean(problem));
    });
    return h("section", { class: "card row", style: "padding:12px 16px" }, h("h2", {}, "Imprimantă"), status);
  }

  _dehumidifier() {
    const status = h("p", { class: "sub" });
    const power = h("button", {
      class: "pill",
      onclick: () => {
        if (!this._on(DEHUMIDIFIER_PLUG)) {
          this._hold(DEHUMIDIFIER_PLUG, true);
          return this._call("switch", "turn_on", { entity_id: DEHUMIDIFIER_PLUG });
        }
        const on = this._on(DEHUMIDIFIER);
        this._hold(DEHUMIDIFIER, !on);
        this._call("humidifier", on ? "turn_off" : "turn_on", { entity_id: DEHUMIDIFIER });
      },
    });
    const a = () => this._s(DEHUMIDIFIER)?.attributes ?? {};
    this._updates.push(() => {
      const s = this._s(DEHUMIDIFIER);
      const full = this._s("binary_sensor.dezumidificator_tank")?.state === "on";
      const on = this._on(DEHUMIDIFIER);
      const plug = this._on(DEHUMIDIFIER_PLUG);
      setText(status, !plug ? "Priza e oprită" : missing(s) ? "Fără conexiune" : full ? "Rezervor plin" : on ? `Pornit, acum ${a().current_humidity}%` : `Oprit, acum ${a().current_humidity}%`);
      status.classList.toggle("alert", full);
      setText(power, on && plug ? "Oprește" : "Pornește");
      power.disabled = plug && missing(s);
    });
    return h(
      "section",
      { class: "card stack" },
      h("div", { class: "row" }, h("div", { class: "grow" }, h("h2", {}, "Dezumidificator"), status), this._socket(DEHUMIDIFIER_PLUG, "Dezumidificator"), power),
      h(
        "div",
        { class: "row" },
        h("p", { class: "sub" }, "Umiditate dorită"),
        this._stepper(DEHUMIDIFIER, {
          label: "Umiditate dorită", unit: "%",
          get: () => a().humidity, min: () => a().min_humidity ?? 25, max: () => a().max_humidity ?? 80, step: () => 5,
          send: (v) => this._call("humidifier", "set_humidity", { entity_id: DEHUMIDIFIER, humidity: v }),
        }),
      ),
    );
  }

  _drum(id, name, _, plug) {
    const status = h("p", { class: "sub" });
    const art = h("div", { class: "art", style: "line-height:0" });
    const running = () => Number(this._s(id)?.state) > RUNNING_WATTS;
    const card = h("section", { class: "card drum" }, art, h("div", {}, h("h2", {}, name), status), this._socket(plug, name, { busy: running }));
    const draw = (on) =>
      on
        ? '<circle cx="56" cy="56" r="52" fill="#c9c3b8"/><circle cx="56" cy="56" r="42" fill="#27323b"/><path d="M16 62c14-10 26 8 40 0s26-8 40-2a42 42 0 0 1-80 2z" fill="#6fb4d8"/><circle cx="44" cy="44" r="4" fill="#d5ecf7"/><circle cx="64" cy="36" r="3" fill="#d5ecf7"/>'
        : '<circle cx="56" cy="56" r="52" fill="#57504a"/><circle cx="56" cy="56" r="42" fill="#1a1613"/><path d="M30 38a32 32 0 0 1 20-13" fill="none" stroke="#8a8178" stroke-width="4" stroke-linecap="round"/>';
    this._updates.push(() => {
      const s = this._s(id);
      const on = running();
      const sure = on && this._on(plug) && this._held[`${plug}:sure`];
      const idle = this._on(plug) ? "Oprit" : "Priza e oprită";
      setText(status, missing(s) ? "Indisponibil" : sure ? "Merge! Apasă iar" : on ? `Merge, ${Math.round(s.state)} W` : idle);
      if (card.dataset.on !== String(on)) {
        card.dataset.on = String(on);
        card.classList.toggle("on", on);
        art.replaceChildren(svg(104, 112, draw(on)));
      }
    });
    return card;
  }

  _overview() {
    const row = (key, open, extra) => {
      const status = h("span");
      this._updates.push(() => setText(status, this._summary(key)));
      return h("div", {}, h("button", { class: "go", onclick: () => open(key) }, ROOMS[key].name, status), ...extra);
    };
    const off = ({ name, lights }, key) => {
      const button = h("button", { class: "text", "aria-label": `Stinge luminile din ${name}`, onclick: () => this._lightsOff(lights.map(([id]) => id)) }, "Stinge");
      this._updates.push(() => (button.hidden = !this._lit(key).length));
      return button;
    };
    return h(
      "section",
      { class: "card rooms", style: "padding:6px 16px" },
      ...["living", "birou", "dormitor"].map((key) => row(key, (k) => this._show(k), ROOMS[key].lights.length ? [off(ROOMS[key], key)] : [])),
      row("aspirator", (k) => this._openDetails(k), []),
      h("div", {}, this._allOff()),
    );
  }

  // --- vacuum ------------------------------------------------------------

  _robot(domain, name) {
    return this._s(`${domain}.${ROBOT}_${name}`);
  }

  /** "idle", "cleaning", "paused" or "returning". */
  _robotPhase() {
    const s = this._s(VACUUM)?.state;
    if (s === "paused" || s === "returning") {
      // On the way to wash the mop, the cleaning isn't over.
      return s === "returning" && this._robot("binary_sensor", "cleaning")?.state === "on" ? "cleaning" : s;
    }
    if (s === "cleaning" || this._robot("binary_sensor", "cleaning")?.state === "on") return "cleaning";
    return "idle";
  }

  _robotSummary() {
    if (missing(this._s(VACUUM))) return "Indisponibil";
    const status = this._robot("sensor", "status")?.state;
    const text = ROBOT_STATUS[status] ?? (this._hass.formatEntityState?.(this._robot("sensor", "status")) || status);
    const progress = Number(this._robot("sensor", "cleaning_progress")?.state);
    const battery = this._robot("sensor", "battery");
    const extra = this._robotPhase() !== "idle" && progress > 0 ? `${progress}% gata` : missing(battery) ? "" : `baterie ${battery.state}%`;
    return extra ? `${text}, ${extra}` : text;
  }

  _robotAlert() {
    const found = ROBOT_ALERTS.find(([k]) => this._robot("binary_sensor", k)?.state === "on");
    if (found) return found[1];
    for (const [k, ok] of [["vacuum_error", "none"], ["dock_dock_error", "ok"]]) {
      const s = this._robot("sensor", k);
      if (!missing(s) && s.state !== ok) return this._hass.formatEntityState?.(s) ?? s.state;
    }
    return "";
  }

  _toggleSegment(id) {
    if (!this._segments.delete(id)) this._segments.add(id);
    this._refresh();
  }

  _cleaningMode() {
    return this._held.mode ?? this._robot("select", "cleaning_mode")?.state;
  }

  async _setCleaningMode(mode) {
    const speed = this._s(VACUUM).attributes.fan_speed;
    const water = this._water();
    const route = this._robot("select", "mop_mode")?.state;
    this._hold("mode", mode, 8000);
    await this._setRobot("cleaning_mode", mode);
    // Changing the mode resets everything else, so put it back.
    if (["quiet", "turbo", "max"].includes(speed) && mode !== "mop") {
      await this._call("vacuum", "set_fan_speed", { entity_id: VACUUM, fan_speed: speed });
    }
    if (mode === "vacuum") return;
    await this._setWater(water ?? "gentle");
    if (["fast", "deep_plus"].includes(route)) await this._setRobot("mop_mode", route);
  }

  _setRobot(name, option) {
    return this._call("select", "select_option", { entity_id: `select.${ROBOT}_${name}`, option });
  }

  /** The water level, or undefined for one that Home Assistant can't read. */
  _water() {
    const level = this._held.water ?? this._robot("select", "mop_intensity")?.state;
    return WATER_LEVELS.some(([v]) => v === level) ? level : undefined;
  }

  _setWater(level) {
    // The robot reports a new water level only at the next poll.
    this._hold("water", level, 45000);
    return this._setRobot("mop_intensity", level);
  }

  _vacuumRooms() {
    const map = h("div", { class: "map", hidden: "", "aria-hidden": "true" });
    const alert = h("p", { class: "sub alert" });
    this._updates.push(() => {
      const text = this._robotAlert();
      setText(alert, text);
      alert.hidden = !text;
    });
    this._updates.push(() => this._drawMap(map));
    return h(
      "section",
      { class: "card stack", style: "gap:12px" },
      alert,
      this._segment(MODES.map(([m, label]) => [m, label, () => this._setCleaningMode(m)]), () => this._cleaningMode()),
      h(
        "div",
        { class: "plan" },
        map,
        h(
          "div",
          { class: "list grow" },
          ...SEGMENTS.map(([id, name]) => {
            const el = h("button", { onclick: () => this._toggleSegment(id) }, name);
            this._updates.push(() => el.setAttribute("aria-pressed", String(this._segments.has(id))));
            return el;
          }),
        ),
      ),
    );
  }

  async _loadMap(stamp, url) {
    const image = await createImageBitmap(await (await fetch(url)).blob());
    const w = Math.floor(image.width / MAP_SCALE);
    const height = Math.floor(image.height / MAP_SCALE);
    const ctx = h("canvas", { width: w, height }).getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0, w, height);
    const px = ctx.getImageData(0, 0, w, height).data;
    const is = (i, c) => Math.abs(px[i] - c[0]) + Math.abs(px[i + 1] - c[1]) + Math.abs(px[i + 2] - c[2]) < 8;

    // Find each cell's room, then let the rooms grow under the overlays.
    const cells = new Uint8Array(w * height);
    const covered = new Uint8Array(w * height);
    let edge = [];
    let robot = [0, 0, 0];
    for (let c = 0; c < cells.length; c++) {
      if (px[c * 4 + 3] < 255) continue;
      const room = SEGMENTS.find((s) => is(c * 4, s[2]));
      if (room) {
        cells[c] = room[0];
        edge.push(c);
      } else if (MAP_OVERLAYS.some((o) => is(c * 4, o))) {
        covered[c] = 1;
        if (is(c * 4, [255, 255, 255])) robot = [robot[0] + (c % w), robot[1] + Math.floor(c / w), robot[2] + 1];
      }
    }
    while (edge.length) {
      const next = [];
      for (const c of edge) {
        for (const n of [c - 1, c + 1, c - w, c + w]) {
          if (!covered[n] || cells[n]) continue;
          cells[n] = cells[c];
          next.push(n);
        }
      }
      edge = next;
    }

    let [x0, y0, x1, y1] = [w, height, 0, 0];
    cells.forEach((room, c) => {
      if (!room) return;
      x0 = Math.min(x0, c % w);
      x1 = Math.max(x1, c % w);
      y0 = Math.min(y0, Math.floor(c / w));
      y1 = Math.max(y1, Math.floor(c / w));
    });
    if (x1 < x0) return;
    this._map = {
      stamp, cells, stride: w, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1,
      robot: robot[2] ? [robot[0] / robot[2] - x0, robot[1] / robot[2] - y0] : null,
    };
    this._refresh();
  }

  _drawMap(box) {
    const entity = this._s(ROBOT_MAP);
    if (!missing(entity) && entity.attributes.entity_picture && this._mapStamp !== entity.state) {
      this._mapStamp = entity.state;
      // Without a map, the list of rooms still works.
      this._loadMap(entity.state, entity.attributes.entity_picture).catch((e) => console.warn("glow-home: no vacuum map", e));
    }
    const map = this._map;
    if (!map) return;
    const drawn = [map.stamp, ...this._segments].join();
    if (box.dataset.drawn === drawn) return;
    box.dataset.drawn = drawn;

    const at = (x, y) => (x < 0 || y < 0 || x >= map.w || y >= map.h ? 0 : map.cells[(y + map.y0) * map.stride + x + map.x0]);
    const canvas = h("canvas", { width: map.w, height: map.h });
    const ctx = canvas.getContext("2d");
    const out = ctx.createImageData(map.w, map.h);
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        const room = at(x, y);
        const right = at(x + 1, y);
        const below = at(x, y + 1);
        // Leave a thin gap where two rooms meet without a wall.
        if (!room || (right && right !== room) || (below && below !== room)) continue;
        out.data.set(this._segments.has(room) ? [255, 194, 122, 255] : [247, 242, 234, 70], (y * map.w + x) * 4);
      }
    }
    ctx.putImageData(out, 0, 0);
    canvas.addEventListener("click", (e) => {
      const r = canvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * map.w);
      const y = Math.floor(((e.clientY - r.top) / r.height) * map.h);
      for (let d = 0; d < 10; d++) {
        const room = at(x, y) || at(x - d, y) || at(x + d, y) || at(x, y - d) || at(x, y + d);
        if (room) return this._toggleSegment(room);
      }
    });
    const dot = map.robot && h("i", { style: `left:${(map.robot[0] / map.w) * 100}%;top:${(map.robot[1] / map.h) * 100}%` });
    box.replaceChildren(canvas, ...(dot ? [dot] : []));
    box.hidden = false;
  }

  _vacuumSettings() {
    const setting = (label, options, current, send, visible = () => true) => {
      const row = h(
        "div",
        { class: "set" },
        h("p", { class: "sub" }, label),
        this._segment(options.map(([value, text]) => [value, text, () => send(value)]), current),
      );
      this._updates.push(() => (row.hidden = !visible()));
      return row;
    };
    const fan = () => this._held.fan ?? this._s(VACUUM)?.attributes.fan_speed;
    const setFan = (v) => {
      this._hold("fan", v, 8000);
      this._call("vacuum", "set_fan_speed", { entity_id: VACUUM, fan_speed: v });
    };
    const route = () => this._held.route ?? this._robot("select", "mop_mode")?.state;
    const setRoute = (v) => {
      this._hold("route", v, 8000);
      this._setRobot("mop_mode", v);
    };
    const setPasses = (n) => {
      this._passes = n;
      this._refresh();
    };
    const speeds = [["quiet", "Silențios"], ["balanced", "Normal"], ["turbo", "Turbo"], ["max", "Max"]];
    const mopping = () => this._cleaningMode() !== "vacuum";
    return h(
      "section",
      { class: "card stack", style: "gap:12px" },
      setting("Putere de aspirare", speeds, fan, setFan, () => this._cleaningMode() !== "mop"),
      setting("Apă pentru mop", WATER_LEVELS, () => this._water(), (v) => this._setWater(v), mopping),
      setting("Traseu", [["fast", "Rapid"], ["standard", "Standard"], ["deep_plus", "Profund"]], route, setRoute, mopping),
      setting("Treceri", [[1, "O dată"], [2, "De două ori"]], () => this._passes, setPasses),
    );
  }

  _vacuumDock() {
    const action = (name, label, busy) => {
      const id = `switch.${ROBOT}_dock_${name}`;
      const el = h("button", {
        onclick: () => {
          const on = this._on(id);
          this._hold(id, !on, 15000);
          this._call("switch", on ? "turn_off" : "turn_on", { entity_id: id });
        },
      });
      this._updates.push(() => {
        setText(el, this._on(id) ? busy : label);
        el.setAttribute("aria-pressed", String(this._on(id)));
        el.disabled = missing(this._s(id)) || (this._robotPhase() !== "idle" && !this._on(id));
      });
      return el;
    };
    return h(
      "section",
      { class: "card stack", style: "gap:12px" },
      h("h2", {}, "Stație"),
      h(
        "div",
        { class: "actions" },
        action("dust_emptying", "Golește praful", "Oprește golirea"),
        action("mop_washing", "Spală mopul", "Oprește spălarea"),
        action("mop_drying", "Usucă mopul", "Oprește uscarea"),
        h("button", { onclick: () => this._call("vacuum", "locate", { entity_id: VACUUM }) }, "Găsește robotul"),
      ),
    );
  }

  _vacuumParts() {
    const parts = [["main_brush_time_left", "Perie principală"], ["side_brush_time_left", "Perie laterală"], ["filter_time_left", "Filtru"], ["sensor_time_left", "Curățare senzori"]];
    return h(
      "section",
      { class: "card stack" },
      h("h2", {}, "Întreținere"),
      ...parts.map(([name, label]) => {
        const left = h("p", { class: "sub" });
        this._updates.push(() => {
          const s = this._robot("sensor", name);
          const hours = Math.round(Number(s?.state));
          setText(left, missing(s) ? "–" : hours > 0 ? `${hours} h rămase` : "Acum");
          left.classList.toggle("alert", hours <= 0);
        });
        return h("div", { class: "row" }, h("p", { class: "sub" }, label), left);
      }),
    );
  }

  /** Clean these rooms, or everything when there are none. */
  _clean(rooms, repeat = 1) {
    this._hold("starting", true, 15000);
    if (!rooms.length && repeat === 1) return this._call("vacuum", "start", { entity_id: VACUUM });
    const segments = rooms.length ? rooms : SEGMENTS.map(([id]) => id);
    return this._call("vacuum", "send_command", { entity_id: VACUUM, command: "app_segment_clean", params: [{ segments, repeat }] });
  }

  async _runPreset(mode, rooms) {
    this._hold("starting", true, 15000);
    if (this._cleaningMode() !== mode) await this._setCleaningMode(mode);
    return this._clean(rooms);
  }

  _canStart() {
    return !missing(this._s(VACUUM)) && !this._held.starting;
  }

  /** Pause, continue and dock, shown only while the robot is out. */
  _robotControls() {
    const services = { cleaning: "pause", paused: "start", returning: "stop" };
    const main = h("button", { class: "pill grow", onclick: () => this._call("vacuum", services[this._robotPhase()], { entity_id: VACUUM }) });
    const dock = h("button", { class: "pill plain grow", onclick: () => this._call("vacuum", "return_to_base", { entity_id: VACUUM }) }, "La bază");
    const row = h("div", { class: "start" }, main, dock);
    this._updates.push(() => {
      const phase = this._robotPhase();
      row.hidden = phase === "idle";
      setText(main, { cleaning: "Pauză", paused: "Continuă", returning: "Oprește" }[phase] ?? "");
      dock.hidden = phase === "returning";
    });
    return row;
  }

  _vacuum() {
    const art = svg(72, 104, '<circle cx="52" cy="52" r="49" fill="#e9e6e1"/><path d="M8 34a48 48 0 0 1 88 0" fill="none" stroke="#b9b4ab" stroke-width="5"/><circle cx="52" cy="66" r="17" fill="#d3cec5"/><circle cx="52" cy="66" r="10" fill="#f7f5f1"/><path class="led" d="M44 24h16" stroke-width="5" stroke-linecap="round"/>');
    const led = art.querySelector(".led");
    const status = h("span", { class: "sub" });
    const presets = h(
      "div",
      { class: "actions" },
      ...PRESETS.map(([what, how, mode, rooms]) => {
        const el = h("button", { onclick: () => this._runPreset(mode, rooms) }, what, h("span", {}, how));
        this._updates.push(() => (el.disabled = !this._canStart()));
        return el;
      }),
    );
    this._updates.push(() => {
      const idle = this._robotPhase() === "idle";
      const alert = this._robotAlert();
      setText(status, alert || (idle && this._held.starting ? "Pornește…" : this._robotSummary()));
      status.classList.toggle("alert", Boolean(alert));
      presets.hidden = !idle;
      led.setAttribute("stroke", idle ? "#8f897f" : "#3f8fe0");
    });
    return h(
      "section",
      { class: "card stack vacuum", style: "gap:12px" },
      h(
        "button",
        { class: "more", onclick: () => this._openDetails("aspirator") },
        art,
        h("span", { class: "grow" }, h("b", {}, "Aspirator"), status),
        h("span", { class: "go-on" }, "Opțiuni", icon("M9 5l7 7-7 7", 18)),
      ),
      ...(this._shown > 1 ? [this._vacuumPlan(presets)] : [presets, this._robotControls()]),
    );
  }

  /** On wide screens, rooms can be picked on the map right in the widget. */
  _vacuumPlan(presets) {
    const map = h("div", { class: "map", hidden: "", "aria-hidden": "true" });
    const names = h("p", { class: "sub" });
    const picked = h("div", { class: "stack" }, names, this._startButton());
    this._updates.push(() => {
      this._drawMap(map);
      const rooms = SEGMENTS.filter(([id]) => this._segments.has(id)).map(([, name]) => name);
      const idle = this._robotPhase() === "idle";
      presets.hidden = !idle || rooms.length > 0;
      picked.hidden = !idle || !rooms.length;
      const how = MODES.find(([mode]) => mode === this._cleaningMode());
      setText(names, `${rooms.join(", ")}${how ? ` (${how[1].toLowerCase()})` : ""}`);
    });
    return h("div", { class: "plan" }, map, h("div", { class: "grow" }, presets, picked, this._robotControls()));
  }

  _startButton() {
    const start = h("button", {
      class: "pill grow",
      onclick: () => {
        const rooms = [...this._segments];
        const passes = this._passes;
        this._segments.clear();
        this._passes = 1;
        this._clean(rooms, passes);
      },
    });
    const row = h("div", { class: "start" }, start);
    this._updates.push(() => {
      const n = this._segments.size;
      row.hidden = this._robotPhase() !== "idle";
      start.disabled = !this._canStart();
      setText(start, this._held.starting ? "Pornește…" : n ? `Curăță ${plural(n, "cameră", "camere")}` : "Curăță toată casa");
    });
    return row;
  }

  _vacuumStart() {
    return h("div", {}, this._startButton(), this._robotControls());
  }
}

// Fonts can't be declared inside a shadow root.
const base = new URL(".", import.meta.url);
for (const [file, range] of [
  ["figtree-latin.woff2", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212"],
  ["figtree-latin-ext.woff2", "U+0100-02BA, U+1E00-1E9F, U+20A0-20AB"],
]) {
  document.fonts.add(new FontFace("Figtree Variable", `url(${new URL(file, base)})`, { weight: "300 900", display: "swap", unicodeRange: range }));
}

customElements.define("glow-home-card", GlowHomeCard);
