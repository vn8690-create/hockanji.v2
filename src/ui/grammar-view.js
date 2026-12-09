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
    const { grammarAdapter, audioService, showToast } = ctx;

    let currentLevel = 'N5';
    let searchTerm = '';

    async function render(container, level) {
      if (!container) return;
      if (level) {
        const nextLvl = String(level).toUpperCase();
        if (nextLvl !== currentLevel) {
          currentLevel = nextLvl;
          searchTerm = '';
        }
      }

      container.innerHTML = `<div class="kq-card"><p style="margin:0;color:var(--ink-secondary);">Đang nạp kho Ngữ pháp ${currentLevel}...</p></div>`;

      const data = await grammarAdapter.getByLevel(currentLevel);
      const filtered = data.items.filter(g => {
        if (!searchTerm) return true;
        const q = searchTerm.toLowerCase();
        return g.pattern.includes(searchTerm) ||
          g.meaningVi.toLowerCase().includes(q) ||
          g.explanationVi.toLowerCase().includes(q);
      });

      const levelTabs = ['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => `
        <button class="kq-level-tab ${lvl === currentLevel ? 'active' : ''}" data-gram-lvl="${lvl}">${lvl}</button>
      `).join('');

      const gameModes = [
        { icon: '🧱', title: 'Sentence Builder', badge: `${data.stats.cleanGameEligible} mẫu sạch`, cls: 'jade', desc: 'Kéo thả / chạm mảnh câu tiếng Nhật xếp đúng cấu trúc ngữ pháp.' },
        { icon: '⚡', title: 'Particle Challenge', badge: 'Trợ từ chuẩn', cls: 'indigo', desc: 'Chọn đúng trợ từ は, が, を, に, で... kèm giải thích sắc thái.' },
        { icon: '📝', title: 'Grammar Quiz', badge: `${data.stats.uniqueCount} mẫu câu`, cls: 'indigo', desc: 'Trắc nghiệm chọn cấu trúc đúng ngữ cảnh + giải thích mỗi lượt.' },
        { icon: '🔍', title: 'Find the Mistake', badge: 'Phát hiện lỗi', cls: 'amber', desc: 'Tìm đoạn sai ngữ pháp trong câu và xem cách sửa chuẩn.' },
        { icon: '💬', title: 'Conversation Challenge', badge: 'Hội thoại + TTS', cls: 'vermilion', desc: 'Chọn lời đáp tự nhiên đúng ngữ pháp và kính ngữ trong hội thoại.' }
      ];

      const modeCardsHtml = gameModes.map(m => `
        <button class="kq-mode-card" data-gram-mode="${esc(m.title)}">
          <div class="kq-mode-head">
            <div class="kq-mode-icon" aria-hidden="true">${m.icon}</div>
            <span class="kq-badge ${m.cls}">${esc(m.badge)}</span>
          </div>
          <h3 class="kq-mode-title">${esc(m.title)}</h3>
          <p class="kq-mode-desc">${esc(m.desc)}</p>
        </button>
      `).join('');

      const grammarCardsHtml = filtered.slice(0, 36).map(g => {
        const cleanEx = g.cleanExamples[0];
        return `
          <article class="kq-grammar-card">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="kq-grammar-pattern">${esc(g.pattern)}</span>
                  <span class="kq-badge indigo">${g.level}</span>
                </div>
                <div class="kq-grammar-meaning">${esc(g.meaningVi)}</div>
              </div>
              ${cleanEx ? `<button class="kq-icon-btn" style="width:34px;height:34px;flex-shrink:0;" data-gram-speak="${esc(cleanEx.jaPlain)}" title="Nghe câu ví dụ" aria-label="Nghe ví dụ ${esc(g.pattern)}">🔊</button>` : ''}
            </div>
            <div class="kq-grammar-exp">${esc(g.explanationVi)}</div>
            ${cleanEx
              ? `<div class="kq-grammar-ex">
                   <div class="kq-grammar-ex-ja">${cleanEx.jaHtml}</div>
                   <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:4px;">${esc(cleanEx.vi)}</div>
                 </div>`
              : `<div class="kq-feedback hint" style="margin-top:4px;padding:8px 10px;font-size:12px;">Ví dụ gốc của mẫu này đang trong danh sách chờ xác minh chất lượng (đã tự động cô lập khỏi mini-game).</div>`
            }
          </article>
        `;
      }).join('');

      container.innerHTML = `
        <div class="kq-area-header">
          <div class="kq-area-title-wrap">
            <span class="kq-area-eyebrow">GRAMMAR ARENA · 文法アリーナ</span>
            <h1 class="kq-area-title">Đấu trường Ngữ pháp ${currentLevel}</h1>
          </div>
          <div class="kq-level-tabs" role="tablist" aria-label="Chọn cấp độ Ngữ pháp">${levelTabs}</div>
        </div>

        <div class="kq-card-soft" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:16px;font-size:13px;">
          <div>
            <strong>${data.stats.uniqueCount} mẫu ngữ pháp duy nhất</strong> (${data.stats.cleanGameEligible} mẫu đủ ví dụ sạch cho game)
            ${data.stats.duplicateCount > 0 ? `· đã gộp ${data.stats.duplicateCount} mẫu trùng` : ''}
            ${data.stats.isolatedExamples > 0 ? `· <span style="color:var(--state-hint);font-weight:800;">đã cô lập ${data.stats.isolatedExamples} câu ví dụ lỗi chờ duyệt</span>` : ''}
          </div>
        </div>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">🎮 5 Chế độ chơi Grammar Arena</h2>
            <p class="kq-section-sub">Mỗi lượt chơi đều giải thích rõ cấu trúc ngữ pháp và đáp án tiếng Việt</p>
          </div>
        </div>
        <div class="kq-mode-grid">${modeCardsHtml}</div>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">📖 Thư viện Ngữ pháp ${currentLevel} (${filtered.length}/${data.stats.uniqueCount})</h2>
          </div>
          <input class="kq-input" id="kq-gram-search" style="max-width:260px;" type="search" placeholder="Tìm mẫu câu, nghĩa tiếng Việt..." value="${esc(searchTerm)}" />
        </div>

        <div class="kq-grammar-list">${grammarCardsHtml || '<div class="kq-card">Không tìm thấy mẫu ngữ pháp phù hợp.</div>'}</div>
      `;

      container.querySelectorAll('[data-gram-lvl]').forEach(btn => {
        btn.addEventListener('click', () => render(container, btn.getAttribute('data-gram-lvl')));
      });

      container.querySelectorAll('[data-gram-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          showToast(`${btn.getAttribute('data-gram-mode')} sẽ mở chơi đầy đủ ở Milestone 4!`);
        });
      });

      container.querySelectorAll('[data-gram-speak]').forEach(btn => {
        btn.addEventListener('click', () => audioService.speakJapanese(btn.getAttribute('data-gram-speak')));
      });

      const sEl = container.querySelector('#kq-gram-search');
      if (sEl) sEl.addEventListener('input', e => { searchTerm = e.target.value; render(container, currentLevel); });
    }

    return { render };
  }

  return { createGrammarView };
});
