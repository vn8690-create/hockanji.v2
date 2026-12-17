/**
 * KANJI QUEST — Area 3: VOCABULARY WORLD View Controller
 * Loads real N5–N1 vocabulary via VocabAdapter, shows 5 Vocabulary Game Mode cards,
 * topic/status/search filters, TTS pronunciation, and non-destructive mastery toggling.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.VocabView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createVocabView(ctx) {
    const { vocabAdapter, vocabGamesView, storage, audioService, refreshChrome } = ctx;

    let currentLevel = 'N5';
    let searchTerm = '';
    let selectedTopic = 'all';
    let selectedStatus = 'all';
    let visibleLimit = 40;
    let activeGameMode = null; // null | 'match' | 'listen' | 'fill' | 'memory' | 'complete'

    function toggleMastered(levelLower, legacyId) {
      storage.updateShadow(st => {
        const list = new Set(st.extraVocabMastered[levelLower] || []);
        if (list.has(legacyId)) list.delete(legacyId);
        else list.add(legacyId);
        st.extraVocabMastered[levelLower] = [...list];
        return st;
      });
      refreshChrome();
    }

    async function render(container, level, opts = {}) {
      if (!container) return;
      if (level) {
        const nextLvl = String(level).toUpperCase();
        if (nextLvl !== currentLevel) {
          currentLevel = nextLvl;
          searchTerm = '';
          selectedTopic = 'all';
          selectedStatus = 'all';
          visibleLimit = 40;
        }
      }
      if (opts.openMode !== undefined) activeGameMode = opts.openMode;

      const exitToWorld = () => {
        activeGameMode = null;
        render(container, currentLevel);
      };

      if (activeGameMode && vocabGamesView) {
        container.innerHTML = `<div id="kq-vocab-game-host"></div>`;
        await vocabGamesView.render(container.querySelector('#kq-vocab-game-host'), {
          mode: activeGameMode,
          level: currentLevel,
          onExit: exitToWorld
        });
        return;
      }

      container.innerHTML = `<div class="kq-card"><p style="margin:0;color:var(--ink-secondary);">Đang tải kho Từ vựng ${currentLevel}...</p></div>`;

      const data = await vocabAdapter.getByLevel(currentLevel);
      const snap = storage.getMergedSnapshot();
      const lvlLower = currentLevel.toLowerCase();
      const masteredSet = new Set(snap.vocabMastered[lvlLower] || []);
      const masteredCount = data.items.filter(i => masteredSet.has(i.legacyId)).length;
      const pct = data.items.length ? Math.round((masteredCount / data.items.length) * 100) : 0;

      const filtered = data.items.filter(item => {
        if (selectedTopic !== 'all' && item.topicId !== selectedTopic) return false;
        const isMastered = masteredSet.has(item.legacyId);
        if (selectedStatus === 'mastered' && !isMastered) return false;
        if (selectedStatus === 'learning' && isMastered) return false;
        if (searchTerm) {
          const q = searchTerm.toLowerCase();
          return item.word.includes(searchTerm) ||
            item.kana.includes(searchTerm) ||
            item.meaningVi.toLowerCase().includes(q) ||
            item.hanViet.toLowerCase().includes(q);
        }
        return true;
      });

      const shownItems = filtered.slice(0, visibleLimit);
      const remainingCount = Math.max(0, filtered.length - shownItems.length);

      const levelTabs = ['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => `
        <button class="kq-level-tab ${lvl === currentLevel ? 'active' : ''}" data-vocab-lvl="${lvl}">${lvl}</button>
      `).join('');

      const gameModes = [
        { id: 'match', icon: '🔗', title: '1. Match Word', badge: `${data.stats.total} từ · Mở chơi`, cls: 'jade', desc: 'Nối nhanh cặp từ tiếng Nhật (Kanji + Kana) và nghĩa tiếng Việt.' },
        { id: 'listen', icon: '🎧', title: '2. Listen & Choose', badge: 'Luyện nghe · TTS', cls: 'jade', desc: 'Nghe phát âm tiếng Nhật (3 tốc độ 0.75×–1.05×) và chọn đúng thẻ từ.' },
        { id: 'fill', icon: '✏️', title: '3. Fill in the Blank', badge: data.stats.withCloze > 0 ? `${data.stats.withCloze} câu cloze` : 'Ngữ cảnh N1', cls: data.stats.withCloze > 0 ? 'amber' : 'indigo', desc: 'Điền từ đúng vào chỗ trống trong câu ví dụ thực tế.' },
        { id: 'memory', icon: '🃏', title: '4. Word Memory', badge: `${data.topics.length} chủ đề`, cls: 'indigo', desc: 'Lật thẻ ghi nhớ cặp Từ vựng ↔ Nghĩa tiếng Việt theo cấp độ JLPT.' },
        { id: 'complete', icon: '💬', title: '5. Sentence Completion', badge: data.stats.withExample > 0 ? `${data.stats.withExample} ngữ cảnh` : 'Sắc thái N1', cls: 'indigo', desc: 'Hoàn thiện câu tiếng Nhật theo ngữ cảnh tự nhiên kèm bản dịch.' }
      ];

      const modeCardsHtml = gameModes.map(m => `
        <button class="kq-mode-card" data-vocab-mode="${m.id}">
          <div class="kq-mode-head">
            <div class="kq-mode-icon" aria-hidden="true">${m.icon}</div>
            <span class="kq-badge ${m.cls}">${esc(m.badge)}</span>
          </div>
          <h3 class="kq-mode-title">${esc(m.title)}</h3>
          <p class="kq-mode-desc">${esc(m.desc)}</p>
        </button>
      `).join('');

      const topicOptions = `<option value="all">Tất cả chủ đề (${data.topics.length})</option>` +
        data.topics.map(t => `<option value="${esc(t.id)}" ${t.id === selectedTopic ? 'selected' : ''}>${esc(t.label)} (${t.count})</option>`).join('');

      const n5Furi = currentLevel === 'N5' ? globalThis.KanjiQuest?.N5Furigana : null;
      const vocabCardsHtml = shownItems.map(v => {
        const isMastered = masteredSet.has(v.legacyId);
        return `
          <article class="kq-vocab-card ${isMastered ? 'mastered' : ''}">
            <div class="kq-vocab-head">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="kq-vocab-word">${esc(v.word)}</span>
                  <span class="kq-badge indigo">${v.level}</span>
                  ${v.hanViet ? `<span class="kq-badge vermilion">${esc(v.hanViet)}</span>` : ''}
                  ${v.isExpansion ? `<span class="kq-badge jade">Mở rộng ${v.level}</span>` : ''}
                </div>
                <div class="kq-vocab-kana">${esc(v.kana)} · <span style="color:var(--ink-muted);font-weight:600;">${esc(v.pos)}</span></div>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="kq-icon-btn" style="width:36px;height:36px;" data-vocab-speak="${esc(v.word)}" title="Phát âm từ" aria-label="Phát âm ${esc(v.word)}">🔊</button>
                <button class="kq-btn kq-btn-sm ${isMastered ? 'kq-btn-primary' : 'kq-btn-soft'}" data-vocab-toggle="${esc(v.legacyId)}">${isMastered ? '✓ Đã nhớ' : '+ Ghi nhớ'}</button>
              </div>
            </div>
            <div style="font-size:14.5px;font-weight:800;">${esc(v.meaningVi)}</div>
            ${v.hasExample
              ? `<div class="kq-vocab-ex">
                   <div class="kq-vocab-ex-ja">${n5Furi ? n5Furi.annotatePlain(v.exampleJa) : esc(v.exampleJa)}</div>
                   ${v.exampleVi ? `<div class="kq-vocab-ex-vi">${esc(v.exampleVi)}</div>` : ''}
                 </div>`
              : `<div style="font-size:12px;color:var(--ink-muted);font-style:italic;">Dữ liệu gốc ${v.level} chưa có câu ví dụ (được giữ nguyên trung thực, không tự bịa).</div>`
            }
          </article>
        `;
      }).join('');

      const expansionSub = data.stats.expansionCount > 0
        ? ` (${data.stats.baseCount} gốc + ${data.stats.expansionCount} mở rộng có câu ví dụ)`
        : '';

      const paginationHtml = remainingCount > 0
        ? `<div style="display:flex;justify-content:center;gap:10px;margin-top:16px;flex-wrap:wrap;">
             <button class="kq-btn kq-btn-primary kq-btn-sm" id="kq-vocab-load-more">Xem thêm (+${Math.min(40, remainingCount)} từ · còn ${remainingCount})</button>
             <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-vocab-show-all">Hiển thị tất cả (${filtered.length})</button>
           </div>`
        : '';

      container.innerHTML = `
        <div class="kq-area-header">
          <div class="kq-area-title-wrap">
            <span class="kq-area-eyebrow">VOCABULARY WORLD · 語彙の世界 (MILESTONE 4)</span>
            <h1 class="kq-area-title">Thế giới Từ vựng ${currentLevel}</h1>
          </div>
          <div class="kq-level-tabs" role="tablist" aria-label="Chọn cấp độ Từ vựng">${levelTabs}</div>
        </div>

        <section class="kq-card" style="margin-bottom:16px;">
          <div class="kq-section-head" style="margin-bottom:8px;">
            <div>
              <h2 class="kq-section-title">Tiến độ Từ vựng ${currentLevel} · 5/5 Game Mode đã mở!</h2>
              <p class="kq-section-sub">${masteredCount}/${data.stats.total} từ đã nhớ${expansionSub} · ${data.stats.pureCompounds} từ ghép thuần Kanji · Đã chơi ${snap.vocabGamesStats?.sessionsCompleted || 0} vòng</p>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-vocab-quick-listen">🎧 Luyện nghe (${currentLevel})</button>
              <span class="kq-badge jade">${pct}%</span>
            </div>
          </div>
          <div class="kq-bar-track">
            <div class="kq-bar-fill" style="transform: scaleX(${pct / 100});"></div>
          </div>
        </section>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">🎮 5 Chế độ chơi Vocabulary World</h2>
            <p class="kq-section-sub">Chạm bất kỳ chế độ nào để luyện Từ vựng, Luyện Nghe (TTS) & nhận XP RPG</p>
          </div>
        </div>
        <div class="kq-mode-grid">${modeCardsHtml}</div>

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">📚 Sổ Từ Vựng ${currentLevel} (hiển thị ${shownItems.length}/${filtered.length} từ)</h2>
          </div>
        </div>
        <div class="kq-filter-bar">
          <input class="kq-input" id="kq-vocab-search" type="search" placeholder="Tìm Kanji, Kana, Hán Việt, nghĩa..." value="${esc(searchTerm)}" />
          <select class="kq-select" id="kq-vocab-topic">${topicOptions}</select>
          <select class="kq-select" id="kq-vocab-status">
            <option value="all" ${selectedStatus === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
            <option value="learning" ${selectedStatus === 'learning' ? 'selected' : ''}>Chưa nhớ</option>
            <option value="mastered" ${selectedStatus === 'mastered' ? 'selected' : ''}>Đã nhớ</option>
          </select>
        </div>

        <div class="kq-vocab-grid">${vocabCardsHtml || '<div class="kq-card">Không tìm thấy từ phù hợp bộ lọc.</div>'}</div>
        ${paginationHtml}
      `;

      container.querySelectorAll('[data-vocab-lvl]').forEach(btn => {
        btn.addEventListener('click', () => render(container, btn.getAttribute('data-vocab-lvl')));
      });

      container.querySelectorAll('[data-vocab-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeGameMode = btn.getAttribute('data-vocab-mode');
          render(container, currentLevel);
        });
      });

      const qListen = container.querySelector('#kq-vocab-quick-listen');
      if (qListen) {
        qListen.addEventListener('click', () => {
          activeGameMode = 'listen';
          render(container, currentLevel);
        });
      }

      container.querySelectorAll('[data-vocab-speak]').forEach(btn => {
        btn.addEventListener('click', () => audioService.speakJapanese(btn.getAttribute('data-vocab-speak')));
      });

      container.querySelectorAll('[data-vocab-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          toggleMastered(lvlLower, btn.getAttribute('data-vocab-toggle'));
          render(container, currentLevel);
        });
      });

      container.querySelector('#kq-vocab-load-more')?.addEventListener('click', () => {
        visibleLimit += 40;
        render(container, currentLevel);
      });
      container.querySelector('#kq-vocab-show-all')?.addEventListener('click', () => {
        visibleLimit = filtered.length;
        render(container, currentLevel);
      });

      const sEl = container.querySelector('#kq-vocab-search');
      if (sEl) sEl.addEventListener('input', e => { searchTerm = e.target.value; visibleLimit = 40; render(container, currentLevel); });
      const tEl = container.querySelector('#kq-vocab-topic');
      if (tEl) tEl.addEventListener('change', e => { selectedTopic = e.target.value; visibleLimit = 40; render(container, currentLevel); });
      const stEl = container.querySelector('#kq-vocab-status');
      if (stEl) stEl.addEventListener('change', e => { selectedStatus = e.target.value; visibleLimit = 40; render(container, currentLevel); });
    }

    return { render };
  }

  return { createVocabView };
});
