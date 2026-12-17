/**
 * KANJI QUEST — Area 2: KANJI WORKSHOP View Controller (FULL MILESTONE 3 — ALL 6 GAMES LIVE)
 *  1. Kanji Combination (404 verified compounds)
 *  2. Radical Puzzle (280 machine-verified KanjiVG@r20240807 + 214 Kangxi decompositions)
 *  3. Kanji Reading (Onyomi / Kunyomi / Mixed, zero "None" leaks)
 *  4. Kanji Memory (Kanji↔HanViet, Kanji↔Meaning, Kanji↔Reading)
 *  5. Kanji Writing (KanjiVG stroke order + DPR canvas + 24-pt scorer across N5–N1)
 *  6. Kanji Battle (5 JLPT Region Bosses RPG)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.KanjiView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createKanjiView(ctx) {
    const {
      kanjiAdapter,
      vocabAdapter,
      verifiedRadicals,
      kanjiCombinationView,
      kanjiGamesView,
      kanjiWritingView,
      storage,
      audioService
    } = ctx;

    let currentLevel = 'N5';
    let searchTerm = '';
    let visibleLimit = 48;
    let activeGameMode = null; // null | 'combination' | 'radical' | 'reading' | 'memory' | 'writing' | 'battle'
    let currentContainer = null;

    function openMode(mode, level) {
      if (level) currentLevel = String(level).toUpperCase();
      activeGameMode = mode;
      if (currentContainer) render(currentContainer, currentLevel);
    }

    function saveIfLeaving() {
      if (kanjiCombinationView) kanjiCombinationView.savePausedIfActive();
      if (kanjiWritingView) kanjiWritingView.stopAnim();
    }

    async function render(container, level, opts = {}) {
      if (!container) return;
      currentContainer = container;
      if (level) {
        const nextLvl = String(level).toUpperCase();
        if (nextLvl !== currentLevel) {
          currentLevel = nextLvl;
          visibleLimit = 48;
        }
      }
      if (opts.openMode) activeGameMode = opts.openMode;

      const exitToWorkshop = () => {
        activeGameMode = null;
        render(container, currentLevel);
      };

      if (activeGameMode === 'combination' && kanjiCombinationView) {
        container.innerHTML = `<div id="kq-comb-host"></div>`;
        await kanjiCombinationView.render(container.querySelector('#kq-comb-host'), { level: currentLevel, onExit: exitToWorkshop });
        return;
      }

      if (activeGameMode === 'writing' && kanjiWritingView) {
        container.innerHTML = `<div id="kq-write-host"></div>`;
        await kanjiWritingView.render(container.querySelector('#kq-write-host'), { level: currentLevel, onExit: exitToWorkshop });
        return;
      }

      if (['radical', 'reading', 'memory', 'battle'].includes(activeGameMode) && kanjiGamesView) {
        container.innerHTML = `<div id="kq-games-host"></div>`;
        await kanjiGamesView.render(container.querySelector('#kq-games-host'), { mode: activeGameMode, level: currentLevel, onExit: exitToWorkshop });
        return;
      }

      container.innerHTML = `<div class="kq-card"><p style="margin:0;color:var(--ink-secondary);">Đang nạp kho Kanji ${currentLevel} qua Content Adapter...</p></div>`;

      const [kanjiRes, compounds] = await Promise.all([
        kanjiAdapter.getByLevel(currentLevel),
        vocabAdapter.getVerifiedCompounds(currentLevel)
      ]);

      const snap = storage.getMergedSnapshot();
      const combStats = snap.combinationStats?.byLevel?.[currentLevel];
      const combMastered = combStats?.masteredIds?.length || 0;
      const pausedComb = snap.pausedCombination;
      const verifiedRadCount = verifiedRadicals
        ? kanjiRes.items.filter(k => Boolean(verifiedRadicals.getForKanji(k.char))).length
        : 0;
      const defeatedBosses = snap.kanjiGamesStats?.defeatedBossLevels || [];
      const bossBeat = defeatedBosses.includes(currentLevel);

      const withOnOrKun = kanjiRes.items.filter(k => k.onyomi.length > 0 || k.kunyomi.length > 0).length;
      const withHv = kanjiRes.items.filter(k => k.hanViet).length;

      const filtered = kanjiRes.items.filter(k => {
        if (!searchTerm) return true;
        const q = searchTerm.toLowerCase();
        return k.char.includes(searchTerm) ||
          k.hanViet.toLowerCase().includes(q) ||
          k.meaningVi.toLowerCase().includes(q) ||
          k.onyomi.join(' ').includes(searchTerm) ||
          k.kunyomi.join(' ').includes(searchTerm);
      });

      const shownItems = filtered.slice(0, visibleLimit);
      const remainingCount = Math.max(0, filtered.length - shownItems.length);

      const levelTabs = ['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => `
        <button class="kq-level-tab ${lvl === currentLevel ? 'active' : ''}" data-kanji-lvl="${lvl}">${lvl}</button>
      `).join('');

      const gameModes = [
        { id: 'combination', icon: '🧩', title: '1. Kanji Combination', badge: `${combMastered}/${compounds.length} từ ghép`, badgeCls: 'jade', desc: 'Ghép ô Kanji vuông thành từ có nghĩa (3 độ khó N5–N1, phân tích chữ & ví dụ).' },
        { id: 'radical', icon: '🧱', title: '2. Radical Puzzle', badge: `${verifiedRadCount} chữ KanjiVG ✓`, badgeCls: 'jade', desc: 'Ghép bộ thủ đã xác minh KanjiVG + 214 bộ Khang Hy theo đúng bố cục.' },
        { id: 'reading', icon: '🔊', title: '3. Kanji Reading', badge: `${withOnOrKun} chữ On/Kun`, badgeCls: 'indigo', desc: 'Phân biệt âm Onyomi / Kunyomi sạch "None" kèm phát âm tiếng Nhật.' },
        { id: 'memory', icon: '🃏', title: '4. Kanji Memory', badge: `${withHv} cặp Hán Việt`, badgeCls: 'indigo', desc: 'Lật thẻ ghép Kanji với Hán Việt, nghĩa tiếng Việt hoặc cách đọc.' },
        { id: 'writing', icon: '✍️', title: '5. Kanji Writing', badge: `N5–N1 · Chấm nét`, badgeCls: 'amber', desc: 'Viết tay trên canvas, hoạt ảnh thứ tự nét KanjiVG & chấm điểm 0–100.' },
        { id: 'battle', icon: '⚔️', title: '6. Kanji Battle', badge: bossBeat ? `🏆 Đã hạ Boss ${currentLevel}` : `Boss ${currentLevel} RPG`, badgeCls: bossBeat ? 'jade' : 'vermilion', desc: 'Đấu Thủ vệ vùng JLPT bằng chuỗi combo chí mạng, khiên 50/50 & hồi phục.' }
      ];

      const modeCardsHtml = gameModes.map(m => `
        <button class="kq-mode-card" data-kanji-mode="${m.id}">
          <div class="kq-mode-head">
            <div class="kq-mode-icon" aria-hidden="true">${m.icon}</div>
            <span class="kq-badge ${m.badgeCls}">${esc(m.badge)}</span>
          </div>
          <h3 class="kq-mode-title">${esc(m.title)}</h3>
          <p class="kq-mode-desc">${esc(m.desc)}</p>
        </button>
      `).join('');

      const n5Furi = currentLevel === 'N5' ? globalThis.KanjiQuest?.N5Furigana : null;
      const kanjiCardsHtml = shownItems.map(k => `
        <article class="kq-kanji-card">
          <div class="kq-kanji-top">
            <div class="kq-kanji-glyph">${esc(k.char)}</div>
            <button class="kq-icon-btn" style="width:32px;height:32px;font-size:13px;" data-speak-ja="${esc(k.examples[0]?.word || k.char)}" title="Nghe phát âm" aria-label="Nghe ${esc(k.char)}">🔊</button>
          </div>
          <div class="kq-kanji-hv">${k.hanViet ? esc(k.hanViet) : (k.isKokuji ? 'QUỐC TỰ NHẬT' : '—')}${k.isExpansion ? ' <span class="kq-badge jade" style="font-size:10px;padding:1px 5px;vertical-align:middle;">Mở rộng N1</span>' : ''}</div>
          <div class="kq-kanji-meaning">${esc(k.meaningVi)}</div>
          <div class="kq-kanji-readings">
            <span><strong>On:</strong> ${k.onyomi.length ? esc(k.onyomi.join(', ')) : '—'}</span>
            <span><strong>Kun:</strong> ${k.kunyomi.length ? esc(k.kunyomi.join(', ')) : '—'}</span>
          </div>
          ${k.examples[0] ? `<div style="font-size:12px;color:var(--ink-secondary);margin-top:auto;padding-top:5px;border-top:1px solid var(--border-subtle);line-height:1.6;">${n5Furi ? n5Furi.annotatePlain(k.examples[0].word) : esc(k.examples[0].word)} (${esc(k.examples[0].meaningVi)})</div>` : ''}
        </article>
      `).join('');

      const expansionNote = kanjiRes.stats.expansionCount > 0
        ? ` (${kanjiRes.stats.baseUniqueCount} gốc + ${kanjiRes.stats.expansionCount} gói mở rộng N1)`
        : '';

      const paginationHtml = remainingCount > 0
        ? `<div style="display:flex;justify-content:center;gap:10px;margin-top:16px;flex-wrap:wrap;">
             <button class="kq-btn kq-btn-primary kq-btn-sm" id="kq-kanji-load-more">Xem thêm (+${Math.min(48, remainingCount)} chữ · còn ${remainingCount})</button>
             <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-kanji-show-all">Hiển thị tất cả (${filtered.length})</button>
           </div>`
        : '';

      container.innerHTML = `
        <div class="kq-area-header">
          <div class="kq-area-title-wrap">
            <span class="kq-area-eyebrow">KANJI WORKSHOP · 漢字工房 (MILESTONE 3 FULL)</span>
            <h1 class="kq-area-title">Xưởng Kanji ${currentLevel}</h1>
          </div>
          <div class="kq-level-tabs" role="tablist" aria-label="Chọn cấp độ Kanji">${levelTabs}</div>
        </div>

        <div class="kq-card-soft" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
          <div style="font-size:13px;font-weight:700;">
            Dữ liệu chuẩn hóa từ <code>${currentLevel.toLowerCase()}.json</code>:
            <strong>${kanjiRes.stats.uniqueCount} chữ duy nhất</strong>${expansionNote}
            ${kanjiRes.stats.noneFilteredCount > 0 ? `· đã lọc ${kanjiRes.stats.noneFilteredCount} chuỗi "None"` : ''}
            · <strong>6/6 game mode đã mở!</strong>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-launch-comb-btn">
              ${pausedComb ? `▶ Tiếp tục Ghép Từ (${esc(pausedComb.level)})` : `▶ Chơi Ghép Từ (${currentLevel})`}
            </button>
            <button class="kq-btn kq-btn-primary kq-btn-sm" id="kq-launch-battle-btn">⚔️ Đấu Boss ${currentLevel}</button>
          </div>
        </div>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">🎮 6 Chế độ chơi Kanji Workshop</h2>
            <p class="kq-section-sub">Chạm bất kỳ chế độ nào để bắt đầu luyện tập & nhận XP RPG</p>
          </div>
        </div>
        <div class="kq-mode-grid">${modeCardsHtml}</div>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">📖 Kho Kanji ${currentLevel} (hiển thị ${shownItems.length}/${filtered.length} chữ)</h2>
            <p class="kq-section-sub">Mỗi chữ gắn ID ổn định (kanji:U+XXXX), ánh xạ Hán Việt và ví dụ thực tế</p>
          </div>
          <input class="kq-input" id="kq-kanji-search" style="max-width:260px;" type="search" placeholder="Tìm chữ, âm Hán Việt, nghĩa..." value="${esc(searchTerm)}" />
        </div>

        <div class="kq-kanji-grid">${kanjiCardsHtml}</div>
        ${paginationHtml}
      `;

      container.querySelectorAll('[data-kanji-lvl]').forEach(btn => {
        btn.addEventListener('click', () => {
          searchTerm = '';
          visibleLimit = 48;
          render(container, btn.getAttribute('data-kanji-lvl'));
        });
      });

      const searchEl = container.querySelector('#kq-kanji-search');
      if (searchEl) {
        searchEl.addEventListener('input', e => {
          searchTerm = e.target.value;
          visibleLimit = 48;
          render(container, currentLevel);
        });
      }

      container.querySelector('#kq-kanji-load-more')?.addEventListener('click', () => {
        visibleLimit += 48;
        render(container, currentLevel);
      });
      container.querySelector('#kq-kanji-show-all')?.addEventListener('click', () => {
        visibleLimit = filtered.length;
        render(container, currentLevel);
      });

      container.querySelector('#kq-launch-comb-btn')?.addEventListener('click', () => openMode('combination', currentLevel));
      container.querySelector('#kq-launch-battle-btn')?.addEventListener('click', () => openMode('battle', currentLevel));
      container.querySelectorAll('[data-kanji-mode]').forEach(btn => {
        btn.addEventListener('click', () => openMode(btn.getAttribute('data-kanji-mode'), currentLevel));
      });
      container.querySelectorAll('[data-speak-ja]').forEach(btn => {
        btn.addEventListener('click', () => audioService.speakJapanese(btn.getAttribute('data-speak-ja')));
      });
    }

    return { render, openMode, saveIfLeaving };
  }

  return { createKanjiView };
});
