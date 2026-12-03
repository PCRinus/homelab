/**
 * Glow: a phone dashboard with one page per room.
 *
 * The background takes the colour and brightness of the lamps that are on.
 * Rooms and entities are configured in ROOMS; see home-assistant/README.md.
 */

const TV = "media_player.lg_webos_tv_oled55g43ls_deuqljp";
const APPLE_TV = "media_player.living_room_living_room";
const CLIMATE = "climate.birou_clima_briou_room_temperature";
const DEHUMIDIFIER = "humidifier.dezumidificator";
const VACUUM = "vacuum.saros_20";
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
    cards: ["tv+sockets"],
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
    cards: ["climate", "printer"],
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
    cards: ["overview", "vacuum"],
  },
};

const SOCKETS = [
  ["switch.unnamed_p300_lampa_living", "USB"],
  ["switch.unnamed_p300_smart_plug_2", "Mijloc"],
  ["switch.unnamed_p300_smart_plug_1", "Buton"],
];

// Status only: a tap must never cut the power in the middle of a cycle.
const LAUNDRY = [
  ["sensor.masina_de_spalat_current_consumption", "Mașină de spălat"],
  ["sensor.uscator_rufe_current_consumption", "Uscător rufe"],
];
const RUNNING_WATTS = 5;

const BULB =
  "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.900c.9.7 1.500 1.300 1.500 2.100h4c0-.8.6-1.400 1.500-2.100A6 6 0 0 0 12 3z";
const WARM = [255, 190, 120];
const ROOM_KEY = "glow-home-room";
const NIGHT = [[92, 104, 150, 0.3], [110, 84, 130, 0.24]];
const GLOW_SPOTS = ["88% 6%", "4% 34%", "62% 30%", "14% 2%"];

const STYLE = `
:host { display: block; }
* { box-sizing: border-box; }
.root {
  position: relative; isolation: isolate; overflow: clip;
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
  min-height: inherit; padding: 16px 16px calc(12px + env(safe-area-inset-bottom, 0px));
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
.big { margin: 0; font-size: 44px; line-height: 48px; font-weight: 600; letter-spacing: -.03em; text-align: center; min-width: 96px; }
.sockets { display: flex; flex-direction: column; justify-content: space-between; flex: 1; }
.sockets button { display: flex; align-items: center; justify-content: space-between; min-height: 44px; font-size: 14px; font-weight: 500; }
.drum { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 16px 12px; text-align: center; }
.drum.on { background: #ece7df; color: #1c1713; border-color: transparent; }
.drum.on .sub { color: #3f382f; }
.rooms { display: flex; flex-direction: column; }
.rooms > div { display: flex; align-items: center; min-height: 60px; gap: 8px; }
.rooms > div + div { border-top: 1px solid #ffffff1c; }
.rooms .go { flex: 1; min-height: 44px; text-align: left; font-size: 16px; font-weight: 600; }
.rooms .go span { display: block; font-size: 14px; font-weight: 400; color: #d8cec1; }
nav { position: sticky; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); z-index: 2; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; padding: 5px; border: 1px solid #ffffff1c; border-radius: 32px; background: #120f0df2; }
nav button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; height: 52px; border-radius: 26px; font-size: 12px; font-weight: 600; color: #e3dacd; }
nav button[aria-pressed=true] { background: #f7f2ea; color: #1c1713; }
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
    this._room = this._config?.room ?? (ROOMS[saved] ? saved : "living");
    this._glow = h("div", { class: "glow" });
    this._page = h("div", { class: "page" });
    this.shadowRoot.append(
      h("style", {}, STYLE),
      h("div", { class: "root" }, this._glow, h("div", { class: "scrim" }), this._page),
    );
    this._show(this._room);
  }

  _show(key) {
    this._room = key;
    try {
      localStorage.setItem(ROOM_KEY, key);
    } catch {
      // See _build.
    }
    const room = ROOMS[key];
    this._updates = [];
    const summary = h("p");
    this._updates.push(() => setText(summary, this._summary(key)));
    const cards = {
      "tv+sockets": () => h("div", { class: "two" }, this._tv(), this._sockets()),
      climate: () => this._climate(),
      printer: () => this._printer(),
      dehumidifier: () => this._dehumidifier(),
      laundry: () => h("div", { class: "two" }, ...LAUNDRY.map((x) => this._drum(...x))),
      overview: () => this._overview(),
      vacuum: () => this._vacuum(),
    };
    this._page.replaceChildren(
      h("header", {}, h("h1", {}, room.name), summary),
      ...(room.scenes.length ? [this._scenes(room)] : []),
      ...(room.lights.length ? [this._lights(key)] : []),
      ...room.cards.map((c) => cards[c]()),
      h(
        "nav",
        { "aria-label": "Camere" },
        ...Object.entries(ROOMS).map(([k, r]) =>
          h("button", { "aria-pressed": String(k === key), onclick: () => this._show(k) }, icon(r.icon), h("span", {}, r.name)),
        ),
      ),
    );
    this._refresh();
  }

  _refresh() {
    if (!this._hass || !this._page) return;
    for (const update of this._updates) update();
    this._paintGlow();
  }

  _paintGlow() {
    const room = ROOMS[this._room];
    const ids = this._room === "casa" ? Object.keys(ROOMS).flatMap((k) => this._lit(k)) : this._lit(this._room);
    // Lamps take turns until every spot is lit, so one lamp still fills the page.
    const lit = ids.length
      ? GLOW_SPOTS.map((_, i) => ids[i % ids.length][0]).map((id) => [...this._rgb(id), 0.16 + 0.44 * (this._level(id) / 100)])
      : NIGHT;
    const spots = room.glow ?? lit;
    const css = spots
      .map(([r, g, b, a], i) => `radial-gradient(420px 380px at ${GLOW_SPOTS[i]}, rgba(${r},${g},${b},${a.toFixed(2)}), transparent 72%)`)
      .join(", ");
    if (css !== this._css) {
      this._css = css;
      this._glow.style.background = css || "none";
    }
  }

  _summary(key) {
    const lights = ROOMS[key].lights;
    if (key === "casa") {
      const n = Object.keys(ROOMS).reduce((sum, k) => sum + this._lit(k).length, 0);
      return n ? `${plural(n, "bec aprins", "becuri aprinse")} în casă` : "Toate luminile sunt stinse";
    }
    if (!lights.length) {
      const hum = this._s(DEHUMIDIFIER)?.attributes.current_humidity;
      return hum ? `Umiditate ${hum}%` : "Dormitor și hol";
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
      { class: "card", style: "padding-top:6px" },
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
    const play = h("button", {
      class: "round small", "aria-label": "Redare sau pauză",
      onclick: () => this._call("media_player", "media_play_pause", { entity_id: APPLE_TV }),
    });
    const volume = h("input", { type: "range", min: "0", max: "50", "aria-label": "Volum TV" });
    volume.addEventListener("change", () => this._call("media_player", "volume_set", { entity_id: TV, volume_level: volume.value / 100 }));
    // The TV can't be woken over the network; the Apple TV wakes it over HDMI.
    const sources = [
      ["Apple", "Apple TV", () => (this._s(TV)?.state === "on" ? this._call("media_player", "select_source", { entity_id: TV, source: "Apple OTT" }) : this._call("media_player", "turn_on", { entity_id: APPLE_TV })), "Apple OTT"],
      ["PS5", "PlayStation 5", () => this._call("media_player", "select_source", { entity_id: TV, source: "PlayStation 5" }), "PlayStation 5"],
      ["Oprit", "Oprește televizorul", () => this._call("media_player", "turn_off", { entity_id: TV }), null],
    ].map(([label, full, onclick, source]) => ({ el: h("button", { "aria-label": full, onclick }, label), source }));
    this._updates.push(() => {
      const tv = this._s(TV);
      const atv = this._s(APPLE_TV);
      const on = tv?.state === "on";
      const onApple = on && tv.attributes.source === "Apple OTT";
      setText(status, !on ? "Oprit" : onApple ? atv?.attributes.app_name || "Apple TV" : tv.attributes.source || "Pornit");
      const playing = atv?.state === "playing";
      play.style.visibility = onApple && (playing || atv?.state === "paused") ? "" : "hidden";
      if (play.dataset.p !== String(playing)) {
        play.dataset.p = String(playing);
        play.replaceChildren(icon(playing ? "M8 5v14M16 5v14" : "M8 5l11 7-11 7z"));
      }
      volume.disabled = !on;
      if (!volume.matches(":active")) volume.value = Math.round((tv?.attributes.volume_level ?? 0) * 100);
      for (const { el, source } of sources) {
        el.setAttribute("aria-pressed", String(source ? on && tv.attributes.source === source : !on));
        el.disabled = !on && source === "PlayStation 5";
      }
    });
    return h(
      "section",
      { class: "card stack" },
      h("div", { class: "row" }, h("div", { class: "grow" }, h("h2", {}, "Televizor"), status), play),
      volume,
      h("div", { class: "seg" }, ...sources.map((s) => s.el)),
    );
  }

  _sockets() {
    return h(
      "section",
      { class: "card stack" },
      h("h2", {}, "Prelungitor"),
      h(
        "div",
        { class: "sockets" },
        ...SOCKETS.map(([id, name]) => {
          const face = svg(38, 46, '<circle class="f" cx="23" cy="23" r="21" stroke-width="3"/><circle cx="23" cy="23" r="14" fill="none" stroke="#0003" stroke-width="1.5"/><circle cx="16.500" cy="23" r="2.400" fill="#1c1713"/><circle cx="29.500" cy="23" r="2.400" fill="#1c1713"/>');
          const rim = face.querySelector(".f");
          const el = h("button", {
            "aria-label": `Priza ${name}`,
            onclick: () => {
              const on = this._on(id);
              this._hold(id, !on);
              this._call("switch", on ? "turn_off" : "turn_on", { entity_id: id });
            },
          }, h("span", {}, name), face);
          this._updates.push(() => {
            const on = this._on(id);
            el.disabled = missing(this._s(id));
            el.setAttribute("aria-pressed", String(on));
            rim.setAttribute("fill", on ? "#f7f2ea" : "#7a7168");
            rim.setAttribute("stroke", on ? "#ffc27a" : "#4d463f");
          });
          return el;
        }),
      ),
    );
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
      setText(value, none ? "–" : `${v}${unit}`);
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
      setText(status, missing(s) ? "Indisponibil" : full ? "Rezervor plin" : on ? `Pornit, acum ${a().current_humidity}%` : `Oprit, acum ${a().current_humidity}%`);
      status.classList.toggle("alert", full);
      setText(power, on ? "Oprește" : "Pornește");
      power.disabled = missing(s);
    });
    return h(
      "section",
      { class: "card stack" },
      h("div", { class: "row" }, h("div", { class: "grow" }, h("h2", {}, "Dezumidificator"), status), power),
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

  _drum(id, name) {
    const status = h("p", { class: "sub" });
    const art = h("div", { style: "line-height:0" });
    const card = h("section", { class: "card drum" }, art, h("div", {}, h("h2", {}, name), status));
    const draw = (on) =>
      on
        ? '<circle cx="56" cy="56" r="52" fill="#c9c3b8"/><circle cx="56" cy="56" r="42" fill="#27323b"/><path d="M16 62c14-10 26 8 40 0s26-8 40-2a42 42 0 0 1-80 2z" fill="#6fb4d8"/><circle cx="44" cy="44" r="4" fill="#d5ecf7"/><circle cx="64" cy="36" r="3" fill="#d5ecf7"/>'
        : '<circle cx="56" cy="56" r="52" fill="#57504a"/><circle cx="56" cy="56" r="42" fill="#1a1613"/><path d="M30 38a32 32 0 0 1 20-13" fill="none" stroke="#8a8178" stroke-width="4" stroke-linecap="round"/>';
    this._updates.push(() => {
      const s = this._s(id);
      const watts = Number(s?.state);
      const on = watts > RUNNING_WATTS;
      setText(status, missing(s) ? "Indisponibil" : on ? `Merge, ${Math.round(watts)} W` : "Oprit");
      if (card.dataset.on !== String(on)) {
        card.dataset.on = String(on);
        card.classList.toggle("on", on);
        art.replaceChildren(svg(104, 112, draw(on)));
      }
    });
    return card;
  }

  _overview() {
    const rooms = Object.entries(ROOMS).filter(([, r]) => r.lights.length);
    return h(
      "section",
      { class: "card rooms", style: "padding:6px 16px" },
      ...rooms.map(([key, room]) => {
        const status = h("span");
        const off = h("button", { class: "text", "aria-label": `Stinge luminile din ${room.name}`, onclick: () => this._lightsOff(room.lights.map(([id]) => id)) }, "Stinge");
        this._updates.push(() => {
          const n = this._lit(key).length;
          setText(status, n ? plural(n, "bec aprins", "becuri aprinse") : "Lumini stinse");
          off.style.visibility = n ? "" : "hidden";
        });
        return h("div", {}, h("button", { class: "go", onclick: () => this._show(key) }, room.name, status), off);
      }),
    );
  }

  _vacuum() {
    const status = h("p", { class: "sub" });
    const art = svg(96, 104, '<circle cx="52" cy="52" r="49" fill="#e9e6e1"/><path d="M8 34a48 48 0 0 1 88 0" fill="none" stroke="#b9b4ab" stroke-width="5"/><circle cx="52" cy="66" r="17" fill="#d3cec5"/><circle cx="52" cy="66" r="10" fill="#f7f5f1"/><path class="led" d="M44 24h16" stroke-width="5" stroke-linecap="round"/>');
    const led = art.querySelector(".led");
    const start = h("button", {
      class: "pill grow",
      onclick: () => this._call("vacuum", this._s(VACUUM)?.state === "cleaning" ? "pause" : "start", { entity_id: VACUUM }),
    });
    const dock = h("button", { class: "pill grow", style: "background:#ffffff1f;color:#f7f2ea", onclick: () => this._call("vacuum", "return_to_base", { entity_id: VACUUM }) }, "La bază");
    const names = { docked: "La bază", cleaning: "Aspiră", returning: "Se întoarce la bază", paused: "Pauză", idle: "Așteaptă", error: "Eroare" };
    this._updates.push(() => {
      const s = this._s(VACUUM);
      const battery = this._s("sensor.saros_20_battery");
      const cleaning = s?.state === "cleaning";
      setText(status, missing(s) ? "Indisponibil" : `${names[s.state] ?? s.state}${missing(battery) ? "" : `, baterie ${battery.state}%`}`);
      status.classList.toggle("alert", s?.state === "error");
      setText(start, cleaning ? "Pauză" : "Aspiră");
      start.disabled = missing(s);
      dock.disabled = missing(s) || s.state === "docked" || s.state === "returning";
      led.setAttribute("stroke", cleaning ? "#3f8fe0" : "#8f897f");
    });
    return h(
      "section",
      { class: "card stack", style: "gap:12px" },
      h("div", { class: "row", style: "justify-content:flex-start;gap:16px" }, art, h("div", { class: "grow" }, h("h2", {}, "Aspirator"), status)),
      h("div", { class: "row" }, start, dock),
    );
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
