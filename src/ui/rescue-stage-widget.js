/**
 * KANJI QUEST — Classic MMO "Dragon & Caged Princess" Rescue Stage Widget
 * Lightweight pure SVG + CSS keyframe arena mounted above all 16 mini-games
 * across Kanji Workshop (6), Vocabulary World (5), and Grammar Arena (5).
 * Zero external assets, zero inline event handlers, 60fps GPU transforms,
 * and respects prefers-reduced-motion + user collapse toggle.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.RescueStageWidget = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const PREF_KEY = 'kq_rescue_stage_collapsed';

  const REGION_THEMES = Object.freeze({
    N5: {
      code: 'N5',
      region: 'Rừng Anh Đào',
      dragonName: 'Thanh Long Rừng',
      sky: 'linear-gradient(180deg, #1d2b4f 0%, #3a4a7a 54%, #6a4c78 100%)',
      ground: '#3c5e42',
      road: '#5c4b3c',
      dragonMain: '#2EA866',
      dragonWing: '#1B6E43',
      dragonBelly: '#C9F2A7',
      accent: '#F7A8B8'
    },
    N4: {
      code: 'N4',
      region: 'Thung Lũng Tre',
      dragonName: 'Phong Long Xanh',
      sky: 'linear-gradient(180deg, #122c38 0%, #1e525f 56%, #2f7268 100%)',
      ground: '#2d5948',
      road: '#584e41',
      dragonMain: '#1E9E95',
      dragonWing: '#0F6261',
      dragonBelly: '#B8F3E8',
      accent: '#7CE8C5'
    },
    N3: {
      code: 'N3',
      region: 'Cổng Torii Hoàng Hôn',
      dragonName: 'Hỏa Long Đỏ',
      sky: 'linear-gradient(180deg, #2b1636 0%, #6e283b 54%, #b54d38 100%)',
      ground: '#4a2f2e',
      road: '#61423a',
      dragonMain: '#DC3B2D',
      dragonWing: '#8A1C16',
      dragonBelly: '#FFD38A',
      accent: '#FFB55A'
    },
    N2: {
      code: 'N2',
      region: 'Đỉnh Tuyết Phú Sĩ',
      dragonName: 'Băng Long Tuyết',
      sky: 'linear-gradient(180deg, #0f1b38 0%, #1e3b70 54%, #3c699c 100%)',
      ground: '#364d6e',
      road: '#54647a',
      dragonMain: '#3885E0',
      dragonWing: '#1D4B8F',
      dragonBelly: '#CFE9FF',
      accent: '#9AE0FF'
    },
    N1: {
      code: 'N1',
      region: 'Thành Cổ Ánh Trăng',
      dragonName: 'Hắc Kim Cổ Long',
      sky: 'linear-gradient(180deg, #100c24 0%, #26184a 54%, #452463 100%)',
      ground: '#2d233d',
      road: '#493c57',
      dragonMain: '#7C3AED',
      dragonWing: '#4C1D95',
      dragonBelly: '#FDE047',
      accent: '#FACC15'
    }
  });

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isCollapsed() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(PREF_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function setCollapsed(val) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PREF_KEY, val ? '1' : '0');
      }
    } catch (_) { /* ignore */ }
  }

  function getRegionTheme(level) {
    const key = String(level || 'N5').toUpperCase();
    return REGION_THEMES[key] || REGION_THEMES.N5;
  }

  function buildHeroSvg() {
    return `
      <svg class="kq-mmo-sprite kq-mmo-hero-svg" viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
        <!-- Red flowing cape -->
        <path d="M12 20 L4 35 L14 37 L19 24 Z" fill="#D93829"/>
        <path d="M10 24 L6 34 L12 35 Z" fill="#A62317"/>
        <!-- Boots -->
        <rect x="16" y="37" width="6" height="7" rx="1.5" fill="#2A344B"/>
        <rect x="24" y="37" width="6" height="7" rx="1.5" fill="#2A344B"/>
        <!-- Armor body -->
        <rect x="15" y="21" width="16" height="17" rx="3" fill="#3B5B92" stroke="#182238" stroke-width="1.5"/>
        <rect x="18" y="24" width="10" height="5" rx="1" fill="#F5B841"/>
        <rect x="15" y="32" width="16" height="3" fill="#1E293B"/>
        <!-- Helmet & Samurai crest -->
        <rect x="15" y="8" width="16" height="14" rx="4" fill="#4E73B5" stroke="#182238" stroke-width="1.5"/>
        <path d="M17 9 L23 2 L29 9 L23 7 Z" fill="#FACC15" stroke="#92400E" stroke-width="1"/>
        <!-- Face visor -->
        <rect x="19" y="13" width="10" height="6" rx="2" fill="#FFE0BD"/>
        <rect x="21" y="15" width="2" height="2.5" rx="0.5" fill="#111827"/>
        <rect x="26" y="15" width="2" height="2.5" rx="0.5" fill="#111827"/>
        <!-- Shield -->
        <ellipse cx="15" cy="30" rx="5" ry="6.5" fill="#F59E0B" stroke="#78350F" stroke-width="1.5"/>
        <ellipse cx="15" cy="30" rx="2.5" ry="3.5" fill="#FEF3C7"/>
        <!-- Shining Sword -->
        <g class="kq-mmo-sword">
          <rect x="31" y="26" width="5" height="3" rx="1" fill="#92400E"/>
          <rect x="33" y="22" width="3" height="10" rx="1" fill="#FACC15"/>
          <polygon points="36,24 46,16 44,21 36,27" fill="#E2E8F0" stroke="#475569" stroke-width="1"/>
          <line x1="37" y1="25" x2="44" y2="18" stroke="#FFFFFF" stroke-width="1.2"/>
        </g>
      </svg>
    `;
  }

  function buildDragonSvg(theme) {
    return `
      <svg class="kq-mmo-sprite kq-mmo-dragon-svg" viewBox="0 0 68 58" width="60" height="52" aria-hidden="true">
        <!-- Back wing -->
        <g class="kq-mmo-wing-back">
          <path d="M36 22 L54 4 L60 15 L52 17 L56 25 L42 26 Z" fill="${theme.dragonWing}" stroke="#12121F" stroke-width="1.5"/>
        </g>
        <!-- Spiked tail -->
        <path d="M46 40 Q60 42 64 32 L61 30 Q57 37 47 36 Z" fill="${theme.dragonMain}" stroke="#12121F" stroke-width="1.4"/>
        <polygon points="62,31 67,27 65,34" fill="#FACC15"/>
        <!-- Legs & claws -->
        <rect x="28" y="42" width="8" height="10" rx="2" fill="${theme.dragonWing}" stroke="#12121F" stroke-width="1.4"/>
        <rect x="40" y="42" width="8" height="10" rx="2" fill="${theme.dragonMain}" stroke="#12121F" stroke-width="1.4"/>
        <!-- Body & scaly belly -->
        <ellipse cx="38" cy="34" rx="15" ry="12" fill="${theme.dragonMain}" stroke="#12121F" stroke-width="1.6"/>
        <ellipse cx="33" cy="36" rx="8" ry="8.5" fill="${theme.dragonBelly}"/>
        <path d="M27 33 H38 M27 37 H38 M29 41 H37" stroke="${theme.dragonWing}" stroke-width="1.2" opacity="0.65"/>
        <!-- Front wing -->
        <g class="kq-mmo-wing-front">
          <path d="M38 25 L56 10 L65 22 L56 24 L59 31 L44 30 Z" fill="${theme.dragonMain}" stroke="#12121F" stroke-width="1.5"/>
          <path d="M41 25 L55 14 M42 27 L58 22" stroke="${theme.dragonBelly}" stroke-width="1" opacity="0.5"/>
        </g>
        <!-- Neck & horned head facing LEFT -->
        <path d="M22 14 L34 14 L35 28 L24 29 Z" fill="${theme.dragonMain}"/>
        <!-- Horns -->
        <polygon points="27,13 33,4 31,14" fill="#FDE68A" stroke="#12121F" stroke-width="1.2"/>
        <polygon points="22,14 26,6 26,15" fill="#FACC15" stroke="#12121F" stroke-width="1.2"/>
        <!-- Snout & jaw -->
        <path d="M7 18 Q10 12 24 13 L30 22 L11 24 Z" fill="${theme.dragonMain}" stroke="#12121F" stroke-width="1.6"/>
        <path d="M10 23 L26 23 L24 29 L11 28 Z" fill="${theme.dragonWing}" stroke="#12121F" stroke-width="1.4"/>
        <!-- Fangs & fire glow -->
        <polygon points="12,23 14,26 16,23" fill="#FFFFFF"/>
        <polygon points="18,23 20,26 22,23" fill="#FFFFFF"/>
        <circle cx="10" cy="24.5" r="2.6" fill="#FF7A1A" class="kq-mmo-jaw-glow"/>
        <!-- Fierce eye -->
        <polygon points="16,16 23,15 21,20 17,19" fill="#FEF08A" stroke="#12121F" stroke-width="1"/>
        <rect x="17.5" y="16.5" width="2.2" height="2.6" fill="#B91C1C"/>
      </svg>
    `;
  }

  function buildPrincessCageSvg(isRescued) {
    return `
      <svg class="kq-mmo-sprite kq-mmo-cage-svg ${isRescued ? 'is-rescued' : ''}" viewBox="0 0 54 60" width="48" height="54" aria-hidden="true">
        <!-- Hanging chain & top bracket -->
        <line x1="27" y1="0" x2="27" y2="8" stroke="#94A3B8" stroke-width="2.5" stroke-dasharray="2.5 1.5" class="kq-cage-bars"/>
        <!-- Cage back shadow -->
        <rect x="7" y="12" width="40" height="42" rx="4" fill="rgba(15,23,42,0.42)" class="kq-cage-bars"/>

        <!-- Princess sprite inside -->
        <g class="kq-mmo-princess">
          <!-- Long dark hair -->
          <path d="M17 24 Q27 14 37 24 L38 40 L16 40 Z" fill="#2A1D38"/>
          <!-- Pink kimono / princess dress -->
          <path d="M17 34 L37 34 L41 51 L13 51 Z" fill="#F472B6" stroke="#831843" stroke-width="1.3"/>
          <!-- Gold obi sash -->
          <rect x="19" y="38" width="16" height="4.5" rx="1" fill="#FACC15"/>
          <!-- Waving arms -->
          <path d="M18 35 L11 28" stroke="#FFE0BD" stroke-width="3.2" stroke-linecap="round" class="kq-princess-arm-l"/>
          <path d="M36 35 L43 28" stroke="#FFE0BD" stroke-width="3.2" stroke-linecap="round" class="kq-princess-arm-r"/>
          <!-- Face -->
          <circle cx="27" cy="26" r="7.5" fill="#FFE4C4" stroke="#7C2D12" stroke-width="1"/>
          <!-- Bangs -->
          <path d="M19.5 24 Q27 18 34.5 24 Q30 21 27 23 Q24 21 19.5 24 Z" fill="#2A1D38"/>
          <!-- Eyes & blush -->
          <circle cx="24.2" cy="26.5" r="1.2" fill="#1E1B4B"/>
          <circle cx="29.8" cy="26.5" r="1.2" fill="#1E1B4B"/>
          <circle cx="22.3" cy="28.3" r="1.2" fill="#FB7185" opacity="0.65"/>
          <circle cx="31.7" cy="28.3" r="1.2" fill="#FB7185" opacity="0.65"/>
          <path d="${isRescued ? 'M24.5 29.5 Q27 32 29.5 29.5' : 'M25 30 Q27 28.8 29 30'}" fill="none" stroke="#9F1239" stroke-width="1.2" stroke-linecap="round"/>
          <!-- Golden tiara crown -->
          <polygon points="21,19 23,14 27,17 31,14 33,19" fill="#FACC15" stroke="#92400E" stroke-width="1"/>
          <circle cx="27" cy="17.2" r="1.2" fill="#F43F5E"/>
        </g>

        <!-- Foreground Iron Cage Bars & Lock (slides up and disappears on rescue!) -->
        <g class="kq-cage-bars">
          <path d="M6 14 Q27 5 48 14 L48 17 L6 17 Z" fill="#475569" stroke="#0F172A" stroke-width="1.4"/>
          <rect x="6" y="51" width="42" height="5" rx="1.5" fill="#475569" stroke="#0F172A" stroke-width="1.4"/>
          <rect x="8" y="16" width="3" height="36" fill="#64748B" stroke="#0F172A" stroke-width="0.9"/>
          <rect x="17" y="16" width="2.6" height="36" fill="#94A3B8" stroke="#0F172A" stroke-width="0.9"/>
          <rect x="26" y="16" width="2.6" height="36" fill="#94A3B8" stroke="#0F172A" stroke-width="0.9"/>
          <rect x="35" y="16" width="2.6" height="36" fill="#94A3B8" stroke="#0F172A" stroke-width="0.9"/>
          <rect x="43" y="16" width="3" height="36" fill="#64748B" stroke="#0F172A" stroke-width="0.9"/>
          <!-- Padlock -->
          <rect x="23.5" y="34" width="7" height="6.5" rx="1.2" fill="#F59E0B" stroke="#451A03" stroke-width="1.1"/>
          <path d="M25 34 V31.8 A2 2 0 0 1 29 31.8 V34" fill="none" stroke="#FDE68A" stroke-width="1.3"/>
        </g>
      </svg>
    `;
  }

  function buildFireballSvg() {
    return `
      <svg class="kq-mmo-fireball-svg" viewBox="0 0 44 26" width="42" height="24" aria-hidden="true">
        <path d="M18 4 Q32 4 42 13 Q32 22 18 22 Q7 22 4 13 Q7 4 18 4 Z" fill="#F97316"/>
        <path d="M16 7 Q27 7 35 13 Q27 19 16 19 Q9 19 7 13 Q9 7 16 7 Z" fill="#FACC15"/>
        <circle cx="13" cy="13" r="4.5" fill="#FFFBEB"/>
        <circle cx="34" cy="8" r="2" fill="#FB923C"/>
        <circle cx="39" cy="17" r="1.6" fill="#FDE047"/>
      </svg>
    `;
  }

  function getPrincessCallout(event, progress, combo) {
    if (event === 'rescued') return 'Cảm ơn hiệp sĩ! 💖';
    if (event === 'defeat') return 'Đừng bỏ cuộc nhé!';
    if (event === 'fireball') return 'Cẩn thận cầu lửa! 🔥';
    if (event === 'hit') {
      if (combo >= 3) return `Combo ×${combo} đỉnh quá! ✨`;
      if (progress >= 0.7) return 'Rồng sắp gục rồi! ⚔️';
      return 'Đòn hay lắm! ✨';
    }
    if (progress >= 0.65) return 'Gần cứu được ta rồi!';
    return 'Cứu ta với! 👑';
  }

  /**
   * Renders the classic MMO Rescue-the-Princess stage banner HTML.
   * @param {object} opts
   * @param {string} opts.level - 'N5'|'N4'|'N3'|'N2'|'N1'
   * @param {string} [opts.stageName] - Game title label
   * @param {number} [opts.progress] - 0..1 progress across stage
   * @param {number} [opts.bossHpPct] - Optional explicit dragon HP % (0..100)
   * @param {string} [opts.stepLabel] - e.g. 'Ải 3/8'
   * @param {number} [opts.combo] - Active combo count
   * @param {'idle'|'hit'|'fireball'|'rescued'|'defeat'} [opts.event]
   * @param {string|number} [opts.eventKey] - Changes each turn so animations replay
   * @param {string} [opts.damageText] - Optional MMO floating damage text
   */
  function renderStageHtml(opts = {}) {
    const theme = getRegionTheme(opts.level);
    const event = opts.event || 'idle';
    const progress = Math.max(0, Math.min(1, Number(opts.progress) || 0));
    const combo = Number(opts.combo) || 0;
    const bossHpPct = Number.isFinite(opts.bossHpPct)
      ? Math.max(0, Math.min(100, Math.round(opts.bossHpPct)))
      : (event === 'rescued' ? 0 : Math.max(0, Math.round((1 - progress) * 100)));
    const collapsed = isCollapsed() && event !== 'rescued';
    const isRescued = event === 'rescued';

    const heroLeftPct = isRescued
      ? 62
      : Math.round(6 + progress * 34);

    const dmgLabel = opts.damageText || (
      event === 'hit'
        ? (combo >= 3 ? `CRIT! -${25 + combo * 5}` : '-20 DMG!')
        : (event === 'fireball' ? '🔥 -15 HP!' : '')
    );

    const callout = getPrincessCallout(event, progress, combo);
    const stepText = opts.stepLabel || `Tiến độ ${Math.round(progress * 100)}%`;

    if (collapsed) {
      return `
        <div class="kq-rescue-stage is-collapsed" data-rescue-level="${theme.code}">
          <div class="kq-rescue-topbar">
            <span class="kq-rescue-title">🐉 ${esc(theme.dragonName)} · HP ${bossHpPct}% · ${esc(stepText)}</span>
            <button type="button" class="kq-rescue-toggle-btn" data-rescue-toggle aria-expanded="false">🎬 Hiện hoạt ảnh giải cứu</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="kq-rescue-stage is-${esc(event)} ${combo >= 3 ? 'is-combo' : ''}" data-rescue-level="${theme.code}" data-event-key="${esc(opts.eventKey || 0)}" style="--kq-sky:${theme.sky};--kq-ground:${theme.ground};--kq-road:${theme.road};--kq-accent:${theme.accent};">
        <div class="kq-rescue-topbar">
          <div class="kq-rescue-meta">
            <span class="kq-rescue-lvl-chip">${theme.code}</span>
            <span class="kq-rescue-title">${esc(theme.region)}${opts.stageName ? ` · ${esc(opts.stageName)}` : ''}</span>
          </div>
          <div class="kq-rescue-boss-hud" aria-label="Máu Rồng canh giữ">
            <span class="kq-rescue-boss-lbl">🐉 ${esc(theme.dragonName)}</span>
            <div class="kq-rescue-hp-track">
              <div class="kq-rescue-hp-fill" style="transform:scaleX(${bossHpPct / 100});"></div>
            </div>
            <span class="kq-rescue-hp-num">${bossHpPct}%</span>
          </div>
          <button type="button" class="kq-rescue-toggle-btn" data-rescue-toggle aria-expanded="true" title="Thu gọn khung hoạt ảnh">▾ Ẩn</button>
        </div>

        <div class="kq-rescue-arena" role="img" aria-label="Sân khấu RPG Giải cứu Công chúa khỏi ${esc(theme.dragonName)}">
          <!-- Distant retro MMO sky & castle silhouette -->
          <div class="kq-rescue-moon" aria-hidden="true"></div>
          <div class="kq-rescue-castle" aria-hidden="true"></div>
          <div class="kq-rescue-stars" aria-hidden="true">✦ &nbsp; · &nbsp; ✧ &nbsp; · &nbsp; ✦</div>

          <!-- Stone MMO road & ground -->
          <div class="kq-rescue-ground" aria-hidden="true">
            <div class="kq-rescue-road"></div>
          </div>

          <!-- Hero Knight -->
          <div class="kq-rescue-hero" style="left:${heroLeftPct}%;">
            ${combo >= 3 ? `<div class="kq-rescue-combo-tag">🔥×${combo}</div>` : ''}
            ${event === 'fireball' ? `<div class="kq-rescue-float-dmg is-burn">${esc(dmgLabel)}</div>` : ''}
            ${buildHeroSvg()}
            <div class="kq-rescue-shadow"></div>
          </div>

          <!-- Projectiles & VFX -->
          ${event === 'hit' ? `
            <div class="kq-rescue-fx-slash" style="--fx-start:${heroLeftPct + 8}%;" aria-hidden="true">
              <span class="kq-slash-beam"></span>
              <span class="kq-slash-spark">✦</span>
            </div>
          ` : ''}

          ${event === 'fireball' ? `
            <div class="kq-rescue-fx-fireball" style="--fx-end:${heroLeftPct + 4}%;" aria-hidden="true">
              ${buildFireballSvg()}
              <span class="kq-fire-boom">💥</span>
            </div>
          ` : ''}

          <!-- Dragon Boss guarding in front of the cage -->
          <div class="kq-rescue-dragon">
            ${event === 'hit' ? `<div class="kq-rescue-float-dmg is-hit">${esc(dmgLabel)}</div>` : ''}
            ${buildDragonSvg(theme)}
            <div class="kq-rescue-shadow is-wide"></div>
          </div>

          <!-- Princess trapped in iron cage behind the Dragon -->
          <div class="kq-rescue-cage-wrap">
            <div class="kq-rescue-bubble">${esc(callout)}</div>
            ${buildPrincessCageSvg(isRescued)}
          </div>

          ${isRescued ? `
            <div class="kq-rescue-victory-ribbon">✨ GIẢI CỨU CÔNG CHÚA THÀNH CÔNG! ✨</div>
            <div class="kq-rescue-petals" aria-hidden="true"><span>🌸</span><span>💖</span><span>✨</span><span>🌸</span><span>💖</span></div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function bindStageToggle(rootEl, onToggleRender) {
    if (!rootEl) return;
    const btn = rootEl.querySelector('[data-rescue-toggle]');
    if (!btn) return;
    btn.addEventListener('click', () => {
      setCollapsed(!isCollapsed());
      if (typeof onToggleRender === 'function') onToggleRender();
    });
  }

  return {
    renderStageHtml,
    bindStageToggle,
    getRegionTheme,
    isCollapsed,
    setCollapsed
  };
});
