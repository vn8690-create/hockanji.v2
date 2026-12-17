/**
 * KANJI QUEST — Area 4: GRAMMAR ARENA View Controller
 * Loads real N5–N1 grammar via GrammarAdapter (deduplicated, 14 corrupted VN-in-JA examples isolated from games),
 * shows 5 Grammar Arena game mode cards, and clean grammar library with <ruby> furigana & TTS.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.GrammarView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createGrammarView(ctx) {
    const { grammarAdapter, grammarGamesView, storage, audioService } = ctx;

    let currentLevel = 'N5';
    let searchTerm = '';
    let visibleLimit = 36;
    let activeGameMode = null; // null | 'builder' | 'particle' | 'quiz' | 'mistake' | 'conversation'

    async function render(container, level, opts = {}) {
      if (!container) return;
      if (level) {
        const nextLvl = String(level).toUpperCase();
        if (nextLvl !== currentLevel) {
          currentLevel = nextLvl;
          searchTerm = '';
          visibleLimit = 36;
        }
      }
      if (opts.openMode !== undefined) activeGameMode = opts.openMode;

      const exitToArena = () => {
        activeGameMode = null;
        render(container, currentLevel);
      };

      if (activeGameMode && grammarGamesView) {
        container.innerHTML = `<div id="kq-grammar-game-host"></div>`;
        await grammarGamesView.render(container.querySelector('#kq-grammar-game-host'), {
          mode: activeGameMode,
          level: currentLevel,
          onExit: exitToArena
        });
        return;
      }

      container.innerHTML = `<div class="kq-card"><p style="margin:0;color:var(--ink-secondary);">Đang nạp kho Ngữ pháp ${currentLevel}...</p></div>`;

      const data = await grammarAdapter.getByLevel(currentLevel);
      const snap = storage ? storage.getMergedSnapshot() : {};
      const filtered = data.items.filter(g => {
        if (!searchTerm) return true;
        const q = searchTerm.toLowerCase();
        return g.pattern.includes(searchTerm) ||
          g.meaningVi.toLowerCase().includes(q) ||
          g.explanationVi.toLowerCase().includes(q);
      });

      const shownItems = filtered.slice(0, visibleLimit);
      const remainingCount = Math.max(0, filtered.length - shownItems.length);

      const levelTabs = ['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => `
        <button class="kq-level-tab ${lvl === currentLevel ? 'active' : ''}" data-gram-lvl="${lvl}">${lvl}</button>
      `).join('');

      const gameModes = [
        { id: 'builder', icon: '🧱', title: '1. Sentence Builder', badge: `${data.stats.cleanGameEligible} mẫu sạch ✓`, cls: 'jade', desc: 'Kéo thả / chạm mảnh câu tiếng Nhật xếp đúng cấu trúc ngữ pháp.' },
        { id: 'particle', icon: '⚡', title: '2. Particle Challenge', badge: 'Trợ từ chuẩn', cls: 'jade', desc: 'Chọn đúng trợ từ は, が, を, に, で, から... kèm giải thích sắc thái.' },
        { id: 'quiz', icon: '📝', title: '3. Grammar Quiz', badge: `${data.stats.uniqueCount} mẫu câu`, cls: 'indigo', desc: 'Trắc nghiệm chọn cấu trúc đúng ngữ cảnh + giải thích mỗi lượt.' },
        { id: 'mistake', icon: '🔍', title: '4. Find the Mistake', badge: 'Phát hiện lỗi', cls: 'amber', desc: 'Tìm đoạn sai trợ từ/ngữ pháp trong câu và xem cách sửa chuẩn.' },
        { id: 'conversation', icon: '💬', title: '5. Conversation Challenge', badge: 'Hội thoại + TTS', cls: 'vermilion', desc: 'Chọn lời đáp tiếng Nhật tự nhiên đúng ngữ pháp trong hội thoại.' }
      ];

      const modeCardsHtml = gameModes.map(m => `
        <button class="kq-mode-card" data-gram-mode="${m.id}">
          <div class="kq-mode-head">
            <div class="kq-mode-icon" aria-hidden="true">${m.icon}</div>
            <span class="kq-badge ${m.cls}">${esc(m.badge)}</span>
          </div>
          <h3 class="kq-mode-title">${esc(m.title)}</h3>
          <p class="kq-mode-desc">${esc(m.desc)}</p>
        </button>
      `).join('');

      const n5Furi = currentLevel === 'N5' ? globalThis.KanjiQuest?.N5Furigana : null;
      const grammarCardsHtml = shownItems.map(g => {
        const cleanEx = g.cleanExamples[0];
        return `
          <article class="kq-grammar-card">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="kq-grammar-pattern">${n5Furi ? n5Furi.annotatePlain(g.pattern) : esc(g.pattern)}</span>
                  <span class="kq-badge indigo">${g.level}</span>
                  ${g.isExpansion ? `<span class="kq-badge jade">Mở rộng ${g.level}</span>` : ''}
                </div>
                <div class="kq-grammar-meaning">${esc(g.meaningVi)}</div>
              </div>
              ${cleanEx ? `<button class="kq-icon-btn" style="width:34px;height:34px;flex-shrink:0;" data-gram-speak="${esc(cleanEx.jaPlain)}" title="Nghe câu ví dụ" aria-label="Nghe ví dụ ${esc(g.pattern)}">🔊</button>` : ''}
            </div>
            <div class="kq-grammar-exp">${esc(g.explanationVi)}</div>
            ${cleanEx
              ? `<div class="kq-grammar-ex">
                   <div class="kq-grammar-ex-ja">${n5Furi ? n5Furi.annotateHtml(cleanEx.jaHtml) : cleanEx.jaHtml}</div>
                   <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:4px;">${esc(cleanEx.vi)}</div>
                 </div>`
              : `<div class="kq-feedback hint" style="margin-top:4px;padding:8px 10px;font-size:12px;">Ví dụ gốc của mẫu này đang trong danh sách chờ xác minh chất lượng (đã tự động cô lập khỏi mini-game).</div>`
            }
          </article>
        `;
      }).join('');

      const expansionSub = data.stats.expansionCount > 0
        ? ` (${data.stats.baseUniqueCount} gốc + ${data.stats.expansionCount} mở rộng)`
        : '';

      const paginationHtml = remainingCount > 0
        ? `<div style="display:flex;justify-content:center;gap:10px;margin-top:16px;flex-wrap:wrap;">
             <button class="kq-btn kq-btn-primary kq-btn-sm" id="kq-gram-load-more">Xem thêm (+${Math.min(36, remainingCount)} mẫu · còn ${remainingCount})</button>
             <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-gram-show-all">Hiển thị tất cả (${filtered.length})</button>
           </div>`
        : '';

      container.innerHTML = `
        <div class="kq-area-header">
          <div class="kq-area-title-wrap">
            <span class="kq-area-eyebrow">GRAMMAR ARENA · 文法アリーナ (MILESTONE 4)</span>
            <h1 class="kq-area-title">Đấu trường Ngữ pháp ${currentLevel}</h1>
          </div>
          <div class="kq-level-tabs" role="tablist" aria-label="Chọn cấp độ Ngữ pháp">${levelTabs}</div>
        </div>

        <div class="kq-card-soft" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:16px;font-size:13px;">
          <div>
            <strong>${data.stats.uniqueCount} mẫu ngữ pháp duy nhất</strong>${expansionSub} (${data.stats.cleanGameEligible} mẫu đủ ví dụ sạch · 5/5 game mode đã mở!)
            ${data.stats.isolatedExamples > 0 ? `· <span style="color:var(--state-hint);font-weight:800;">đã cô lập ${data.stats.isolatedExamples} câu ví dụ lỗi chờ duyệt</span>` : ''}
            · Đã chơi ${snap.grammarGamesStats?.sessionsCompleted || 0} vòng
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-gram-quick-builder">🧱 Ghép Câu (${currentLevel})</button>
            <button class="kq-btn kq-btn-primary kq-btn-sm" id="kq-gram-quick-particle">⚡ Trợ Từ</button>
          </div>
        </div>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">🎮 5 Chế độ chơi Grammar Arena</h2>
            <p class="kq-section-sub">Mỗi lượt chơi đều giải thích rõ cấu trúc ngữ pháp và đáp án tiếng Việt + nghe TTS</p>
          </div>
        </div>
        <div class="kq-mode-grid">${modeCardsHtml}</div>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">📖 Thư viện Ngữ pháp ${currentLevel} (hiển thị ${shownItems.length}/${filtered.length})</h2>
          </div>
          <input class="kq-input" id="kq-gram-search" style="max-width:260px;" type="search" placeholder="Tìm mẫu câu, nghĩa tiếng Việt..." value="${esc(searchTerm)}" />
        </div>

        <div class="kq-grammar-list">${grammarCardsHtml || '<div class="kq-card">Không tìm thấy mẫu ngữ pháp phù hợp.</div>'}</div>
        ${paginationHtml}
      `;

      container.querySelectorAll('[data-gram-lvl]').forEach(btn => {
        btn.addEventListener('click', () => render(container, btn.getAttribute('data-gram-lvl')));
      });

      container.querySelectorAll('[data-gram-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeGameMode = btn.getAttribute('data-gram-mode');
          render(container, currentLevel);
        });
      });

      const qBuild = container.querySelector('#kq-gram-quick-builder');
      if (qBuild) qBuild.addEventListener('click', () => { activeGameMode = 'builder'; render(container, currentLevel); });
      const qPart = container.querySelector('#kq-gram-quick-particle');
      if (qPart) qPart.addEventListener('click', () => { activeGameMode = 'particle'; render(container, currentLevel); });

      container.querySelectorAll('[data-gram-speak]').forEach(btn => {
        btn.addEventListener('click', () => audioService.speakJapanese(btn.getAttribute('data-gram-speak')));
      });

      container.querySelector('#kq-gram-load-more')?.addEventListener('click', () => {
        visibleLimit += 36;
        render(container, currentLevel);
      });
      container.querySelector('#kq-gram-show-all')?.addEventListener('click', () => {
        visibleLimit = filtered.length;
        render(container, currentLevel);
      });

      const sEl = container.querySelector('#kq-gram-search');
      if (sEl) sEl.addEventListener('input', e => { searchTerm = e.target.value; visibleLimit = 36; render(container, currentLevel); });
    }

    return { render };
  }

  return { createGrammarView };
});
