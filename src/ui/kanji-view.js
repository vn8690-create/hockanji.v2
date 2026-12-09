/**
 * KANJI QUEST — Area 2: KANJI WORKSHOP View Controller (M3.1 Integrated)
 * - Integrates the full M3.1 Kanji Combination Puzzle (N5–N1, 3 difficulties, breakdown, stats, resume)
 * - Keeps the remaining 5 Kanji game modes queued cleanly for M3.2+ (not started yet)
 * - Displays real deduplicated, None-cleaned Kanji library for N5–N1 with TTS playback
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
      kanjiCombinationView,
      storage,
      audioService,
      showToast
    } = ctx;

    let currentLevel = 'N5';
    let searchTerm = '';
    let combinationOpen = false;
    let currentContainer = null;

    function openCombination(level) {
      if (level) currentLevel = String(level).toUpperCase();
      combinationOpen = true;
      if (currentContainer) render(currentContainer, currentLevel);
    }

    function saveIfLeaving() {
      if (kanjiCombinationView) kanjiCombinationView.savePausedIfActive();
    }

    async function render(container, level, opts = {}) {
      if (!container) return;
      currentContainer = container;
      if (level) currentLevel = String(level).toUpperCase();
      if (opts.openMode === 'combination') combinationOpen = true;

      if (combinationOpen && kanjiCombinationView) {
        container.innerHTML = `<div id="kq-comb-host"></div>`;
        await kanjiCombinationView.render(container.querySelector('#kq-comb-host'), {
          level: currentLevel,
          onExit: () => {
            combinationOpen = false;
            render(container, currentLevel);
          }
        });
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

      const levelTabs = ['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => `
        <button class="kq-level-tab ${lvl === currentLevel ? 'active' : ''}" data-kanji-lvl="${lvl}">${lvl}</button>
      `).join('');

      const gameModes = [
        {
          id: 'combination',
          icon: '🧩',
          title: '1. Kanji Combination',
          badge: `M3.1 SẴN SÀNG · ${combMastered}/${compounds.length} từ`,
          badgeCls: 'jade',
          desc: 'Ghép ô Kanji vuông thành từ có nghĩa (3 độ khó N5–N1, giải thích & phân tích chữ).',
          ready: true
        },
        { id: 'radical', icon: '🧱', title: '2. Radical Puzzle', badge: 'Chờ M3.2 · KanjiVG', badgeCls: 'indigo', desc: 'Ghép bộ thủ đã xác minh theo bố cục trái–phải, trên–dưới.', ready: false },
        { id: 'reading', icon: '🔊', title: '3. Kanji Reading', badge: `Chờ M3.3 · ${withOnOrKun} chữ`, badgeCls: 'indigo', desc: 'Phân biệt âm Onyomi / Kunyomi kèm phát âm tiếng Nhật.', ready: false },
        { id: 'memory', icon: '🃏', title: '4. Kanji Memory', badge: `Chờ M3.4 · ${withHv} cặp`, badgeCls: 'indigo', desc: 'Ghép cặp Kanji với Hán Việt, nghĩa tiếng Việt hoặc cách đọc.', ready: false },
        { id: 'writing', icon: '✍️', title: '5. Kanji Writing', badge: 'Chờ M3.5 · KanjiVG', badgeCls: 'amber', desc: 'Viết tay trên canvas, xem thứ tự nét và chấm điểm tự động.', ready: false },
        { id: 'battle', icon: '⚔️', title: '6. Kanji Battle', badge: 'Chờ M3.6 · Boss RPG', badgeCls: 'vermilion', desc: 'Đấu trùm vùng JLPT bằng chuỗi trả lời Kanji gây sát thương.', ready: false }
      ];

      const modeCardsHtml = gameModes.map(m => `
        <button class="kq-mode-card ${m.ready ? 'active-demo' : ''}" data-kanji-mode="${m.id}">
          <div class="kq-mode-head">
            <div class="kq-mode-icon" aria-hidden="true">${m.icon}</div>
            <span class="kq-badge ${m.badgeCls}">${esc(m.badge)}</span>
          </div>
          <h3 class="kq-mode-title">${esc(m.title)}</h3>
          <p class="kq-mode-desc">${esc(m.desc)}</p>
        </button>
      `).join('');

      const kanjiCardsHtml = filtered.slice(0, 48).map(k => `
        <article class="kq-kanji-card">
          <div class="kq-kanji-top">
            <div class="kq-kanji-glyph">${esc(k.char)}</div>
            <button class="kq-icon-btn" style="width:32px;height:32px;font-size:13px;" data-speak-ja="${esc(k.examples[0]?.word || k.char)}" title="Nghe phát âm" aria-label="Nghe ${esc(k.char)}">🔊</button>
          </div>
          <div class="kq-kanji-hv">${k.hanViet ? esc(k.hanViet) : (k.isKokuji ? 'QUỐC TỰ NHẬT' : '—')}</div>
          <div class="kq-kanji-meaning">${esc(k.meaningVi)}</div>
          <div class="kq-kanji-readings">
            <span><strong>On:</strong> ${k.onyomi.length ? esc(k.onyomi.join(', ')) : '—'}</span>
            <span><strong>Kun:</strong> ${k.kunyomi.length ? esc(k.kunyomi.join(', ')) : '—'}</span>
          </div>
          ${k.examples[0] ? `<div style="font-size:11.5px;color:var(--ink-muted);margin-top:auto;padding-top:4px;border-top:1px solid var(--border-subtle);">${esc(k.examples[0].word)} (${esc(k.examples[0].meaningVi)})</div>` : ''}
        </article>
      `).join('');

      container.innerHTML = `
        <div class="kq-area-header">
          <div class="kq-area-title-wrap">
            <span class="kq-area-eyebrow">KANJI WORKSHOP · 漢字工房</span>
            <h1 class="kq-area-title">Xưởng Kanji ${currentLevel}</h1>
          </div>
          <div class="kq-level-tabs" role="tablist" aria-label="Chọn cấp độ Kanji">${levelTabs}</div>
        </div>

        <div class="kq-card-soft" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
          <div style="font-size:13px;font-weight:700;">
            Dữ liệu chuẩn hóa từ <code>${currentLevel.toLowerCase()}.json</code>:
            <strong>${kanjiRes.stats.uniqueCount} chữ duy nhất</strong>
            ${kanjiRes.stats.duplicateCount > 0 ? `· đã gộp ${kanjiRes.stats.duplicateCount} bản trùng` : ''}
            ${kanjiRes.stats.noneFilteredCount > 0 ? `· đã lọc ${kanjiRes.stats.noneFilteredCount} chuỗi "None"` : ''}
          </div>
          <button class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-launch-comb-btn">
            ${pausedComb ? `▶ Tiếp tục Kanji Combination (${esc(pausedComb.level)})` : `▶ Chơi Kanji Combination (${currentLevel})`}
          </button>
        </div>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">🎮 6 Chế độ chơi Kanji Workshop</h2>
            <p class="kq-section-sub">M3.1 đã mở hoàn chỉnh Kanji Combination Puzzle (N5–N1) · Các game còn lại triển khai từng bước theo phê duyệt</p>
          </div>
        </div>
        <div class="kq-mode-grid">${modeCardsHtml}</div>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">📖 Kho Kanji ${currentLevel} (${filtered.length}/${kanjiRes.stats.uniqueCount} chữ)</h2>
            <p class="kq-section-sub">Mỗi chữ gắn ID ổn định (kanji:U+XXXX), ánh xạ Hán Việt và ví dụ thực tế</p>
          </div>
          <input class="kq-input" id="kq-kanji-search" style="max-width:260px;" type="search" placeholder="Tìm chữ, âm Hán Việt, nghĩa..." value="${esc(searchTerm)}" />
        </div>

        <div class="kq-kanji-grid">${kanjiCardsHtml}</div>
      `;

      container.querySelectorAll('[data-kanji-lvl]').forEach(btn => {
        btn.addEventListener('click', () => {
          searchTerm = '';
          render(container, btn.getAttribute('data-kanji-lvl'));
        });
      });

      const searchEl = container.querySelector('#kq-kanji-search');
      if (searchEl) {
        searchEl.addEventListener('input', e => {
          searchTerm = e.target.value;
          render(container, currentLevel);
        });
      }

      container.querySelector('#kq-launch-comb-btn')?.addEventListener('click', () => openCombination(currentLevel));

      container.querySelectorAll('[data-kanji-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-kanji-mode');
          if (mode === 'combination') {
            openCombination(currentLevel);
          } else {
            showToast('Chế độ này sẽ được triển khai ở giai đoạn tiếp theo sau khi Owner nghiệm thu M3.1!');
          }
        });
      });

      container.querySelectorAll('[data-speak-ja]').forEach(btn => {
        btn.addEventListener('click', () => audioService.speakJapanese(btn.getAttribute('data-speak-ja')));
      });
    }

    return { render, openCombination, saveIfLeaving };
  }

  return { createKanjiView };
});
