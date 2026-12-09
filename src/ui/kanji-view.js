/**
 * KANJI QUEST — Area 2: KANJI WORKSHOP View Controller
 * - Displays all 6 Kanji Quest game modes (Combination, Radical Puzzle, Reading, Memory, Writing, Battle)
 * - Includes an interactive M2 Foundation live runner for Kanji Combination (Tap-to-Slot + Drag & Drop + Keyboard)
 *   powered by real verified repository compounds (404 unique compounds)
 * - Displays real deduplicated, None-cleaned Kanji library for N5-N1 with TTS playback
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
      questionEngine,
      validationEngine,
      dragDropEngine,
      audioService,
      awardValidSessionXp,
      showToast
    } = ctx;

    let currentLevel = 'N5';
    let searchTerm = '';
    let activeDemo = null; // { questions, index, slotSession, verifiedCompounds, sessionKey, score, feedback, hintLevel }
    let currentContainer = null;

    async function startCombinationPreview(level) {
      const [kanjiRes, compounds] = await Promise.all([
        kanjiAdapter.getByLevel(level),
        vocabAdapter.getVerifiedCompounds(level)
      ]);
      const allCompounds = await vocabAdapter.getVerifiedCompounds();
      const questions = questionEngine.generateCombinationQuestions(compounds, kanjiRes.items, { count: 5, tilePoolSize: 6 });
      if (questions.length === 0) {
        showToast('Chưa có từ ghép phù hợp cho cấp này.');
        return;
      }
      const first = questions[0];
      activeDemo = {
        level,
        questions,
        index: 0,
        score: 0,
        hintLevel: 0,
        feedback: null,
        answered: false,
        verifiedCompounds: allCompounds,
        sessionKey: `m2-comb:${level}:${Date.now()}`,
        slotSession: dragDropEngine.createSlotSession({ slotCount: first.slotCount, tiles: first.tiles })
      };
      render(currentContainer, level);
    }

    function advanceDemoQuestion() {
      if (!activeDemo) return;
      if (activeDemo.index + 1 >= activeDemo.questions.length) {
        const acc = activeDemo.score / activeDemo.questions.length;
        const result = awardValidSessionXp({
          actionType: 'kanji_combination',
          accuracy: Math.max(0.2, acc),
          comboMax: activeDemo.score,
          sessionKey: activeDemo.sessionKey,
          questionsCompleted: activeDemo.questions.length,
          level: activeDemo.level,
          area: 'kanji',
          title: `Kanji Combination ${activeDemo.level}`
        });
        showToast(result.grantedXp > 0
          ? `Hoàn thành ${activeDemo.score}/${activeDemo.questions.length}! +${result.grantedXp} XP`
          : `Hoàn thành ${activeDemo.score}/${activeDemo.questions.length} câu!`);
        activeDemo = null;
        render(currentContainer, currentLevel);
        return;
      }
      activeDemo.index++;
      activeDemo.hintLevel = 0;
      activeDemo.feedback = null;
      activeDemo.answered = false;
      const q = activeDemo.questions[activeDemo.index];
      activeDemo.slotSession = dragDropEngine.createSlotSession({ slotCount: q.slotCount, tiles: q.tiles });
      render(currentContainer, currentLevel);
    }

    function renderCombinationPanel() {
      if (!activeDemo) return '';
      const q = activeDemo.questions[activeDemo.index];
      const st = activeDemo.slotSession.getState();

      const slotsHtml = st.slots.map(s => {
        const stateCls = activeDemo.feedback
          ? (activeDemo.feedback.isCorrect ? 'correct' : (activeDemo.feedback.status === 'wrong' ? 'wrong' : ''))
          : '';
        return `
          <button
            class="kq-slot ${s.tile ? 'filled' : ''} ${stateCls}"
            data-slot-idx="${s.index}"
            aria-label="Ô ghép số ${s.index + 1}${s.tile ? `: ${s.tile.label}` : ' trống'}"
          >${s.tile ? esc(s.tile.label) : '?'}</button>
        `;
      }).join('<span style="font-weight:900;color:var(--ink-muted);font-size:20px;">+</span>');

      const tilesHtml = st.pool.map(t => `
        <button
          class="kq-tile ${t.used ? 'used' : ''} ${t.selected ? 'selected' : ''}"
          draggable="${!t.used}"
          data-tile-id="${esc(t.tileId)}"
          aria-label="Ô Kanji ${esc(t.label)}"
        >${esc(t.label)}</button>
      `).join('');

      const hintHtml = activeDemo.hintLevel > 0
        ? `<div class="kq-feedback hint">💡 ${esc(activeDemo.hintLevel === 1 ? q.hintStep1 : `${q.hintStep1} · ${q.hintStep2}`)}</div>`
        : '';

      const fbHtml = activeDemo.feedback
        ? `<div class="kq-feedback ${activeDemo.feedback.isCorrect ? 'correct' : 'wrong'}">
             <div>${esc(activeDemo.feedback.explanation)}</div>
             ${activeDemo.feedback.isCorrect && q.exampleJa ? `<div style="margin-top:6px;font-family:var(--font-ja);">VD: ${esc(q.exampleJa)} ${q.exampleVi ? `— ${esc(q.exampleVi)}` : ''}</div>` : ''}
           </div>`
        : '';

      return `
        <section class="kq-runner-panel" id="kq-comb-sandbox" aria-label="Thử nghiệm Kanji Combination">
          <div class="kq-section-head" style="margin-bottom:8px;">
            <div>
              <span class="kq-badge vermilion">GAME ENGINE M2 · TAP-TO-SLOT & DRAG-DROP</span>
              <h2 class="kq-section-title" style="margin-top:6px;">🧩 Kanji Combination (${activeDemo.level}) — Câu ${activeDemo.index + 1}/${activeDemo.questions.length}</h2>
            </div>
            <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-close">Đóng</button>
          </div>
          <div style="text-align:center;margin:10px 0;">
            <div style="font-size:12.5px;color:var(--ink-muted);font-weight:700;">CHẠM HOẶC KÉO CÁC Ô KANJI ĐỂ GHÉP TỪ CÓ NGHĨA:</div>
            <div style="font-size:22px;font-weight:900;color:var(--brand-indigo);margin-top:4px;">"${esc(q.promptVi)}"</div>
          </div>
          <div class="kq-slot-row">${slotsHtml}</div>
          <div class="kq-tile-grid">${tilesHtml}</div>
          ${hintHtml}
          ${fbHtml}
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px;">
            <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-hint">💡 Gợi ý</button>
            <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-clear">↺ Xóa khay</button>
            ${activeDemo.answered
              ? `<button class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-comb-next">${activeDemo.index + 1 >= activeDemo.questions.length ? 'Hoàn thành & Nhận XP →' : 'Câu tiếp theo →'}</button>`
              : `<button class="kq-btn kq-btn-primary kq-btn-sm" id="kq-comb-check">Kiểm tra đáp án ✓</button>`
            }
          </div>
        </section>
      `;
    }

    async function render(container, level) {
      if (!container) return;
      currentContainer = container;
      if (level) currentLevel = String(level).toUpperCase();

      container.innerHTML = `<div class="kq-card"><p style="margin:0;color:var(--ink-secondary);">Đang nạp kho Kanji ${currentLevel} qua Content Adapter...</p></div>`;

      const [kanjiRes, compounds] = await Promise.all([
        kanjiAdapter.getByLevel(currentLevel),
        vocabAdapter.getVerifiedCompounds(currentLevel)
      ]);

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
        { id: 'combination', icon: '🧩', title: '1. Kanji Combination', badge: `${compounds.length} từ ghép xác minh`, badgeCls: 'jade', desc: 'Kéo thả hoặc chạm ô Kanji vuông ghép thành từ hoàn chỉnh.', runnable: true },
        { id: 'radical', icon: '🧱', title: '2. Radical Puzzle', badge: 'M3 · KanjiVG + 214 bộ', badgeCls: 'indigo', desc: 'Ghép bộ thủ đã xác minh theo bố cục trái–phải, trên–dưới.', runnable: false },
        { id: 'reading', icon: '🔊', title: '3. Kanji Reading', badge: `${withOnOrKun} chữ đã lọc None`, badgeCls: 'indigo', desc: 'Phân biệt âm Onyomi / Kunyomi kèm phát âm tiếng Nhật.', runnable: false },
        { id: 'memory', icon: '🃏', title: '4. Kanji Memory', badge: `${withHv} cặp Hán Việt`, badgeCls: 'indigo', desc: 'Ghép cặp Kanji với Hán Việt, nghĩa tiếng Việt hoặc cách đọc.', runnable: false },
        { id: 'writing', icon: '✍️', title: '5. Kanji Writing', badge: 'KanjiVG · N5–N1', badgeCls: 'amber', desc: 'Viết tay trên canvas, xem thứ tự nét và chấm điểm tự động.', runnable: false },
        { id: 'battle', icon: '⚔️', title: '6. Kanji Battle', badge: 'M3 · Boss RPG', badgeCls: 'vermilion', desc: 'Đấu trùm vùng JLPT bằng chuỗi trả lời Kanji gây sát thương.', runnable: false }
      ];

      const modeCardsHtml = gameModes.map(m => `
        <button class="kq-mode-card ${m.runnable && activeDemo ? 'active-demo' : ''}" data-kanji-mode="${m.id}">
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
          <button class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-launch-comb-btn">▶ Chơi thử Kanji Combination (${currentLevel})</button>
        </div>

        ${renderCombinationPanel()}

        <div class="kq-section-head">
          <div>
            <h2 class="kq-section-title">🎮 6 Chế độ chơi Kanji Workshop</h2>
            <p class="kq-section-sub">Lõi Game Engine đã sẵn sàng ở M2 — đủ 6 chế độ hoàn chỉnh ở Milestone 3</p>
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

      // Bind level tabs
      container.querySelectorAll('[data-kanji-lvl]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeDemo = null;
          searchTerm = '';
          render(container, btn.getAttribute('data-kanji-lvl'));
        });
      });

      // Bind search
      const searchEl = container.querySelector('#kq-kanji-search');
      if (searchEl) {
        searchEl.addEventListener('input', e => {
          searchTerm = e.target.value;
          render(container, currentLevel);
        });
      }

      // Bind Combination launch
      const launchBtn = container.querySelector('#kq-launch-comb-btn');
      if (launchBtn) launchBtn.addEventListener('click', () => startCombinationPreview(currentLevel));

      container.querySelectorAll('[data-kanji-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-kanji-mode');
          if (mode === 'combination') {
            startCombinationPreview(currentLevel);
          } else {
            showToast('Chế độ này sẽ được mở đầy đủ trong Milestone 3 – Kanji Quest!');
          }
        });
      });

      // Bind TTS
      container.querySelectorAll('[data-speak-ja]').forEach(btn => {
        btn.addEventListener('click', () => {
          audioService.speakJapanese(btn.getAttribute('data-speak-ja'));
        });
      });

      // Bind active combination sandbox controls (Tap-to-Slot + Drag & Drop)
      if (activeDemo) {
        const closeBtn = container.querySelector('#kq-comb-close');
        if (closeBtn) closeBtn.addEventListener('click', () => { activeDemo = null; render(container, currentLevel); });

        container.querySelectorAll('[data-tile-id]').forEach(tileEl => {
          const tid = tileEl.getAttribute('data-tile-id');
          tileEl.addEventListener('click', () => {
            if (activeDemo.answered) return;
            activeDemo.slotSession.tapTile(tid);
            activeDemo.feedback = null;
            render(container, currentLevel);
          });
          tileEl.addEventListener('dragstart', e => {
            if (e.dataTransfer) e.dataTransfer.setData('text/plain', tid);
          });
        });

        container.querySelectorAll('[data-slot-idx]').forEach(slotEl => {
          const idx = Number(slotEl.getAttribute('data-slot-idx'));
          slotEl.addEventListener('click', () => {
            if (activeDemo.answered) return;
            activeDemo.slotSession.tapSlot(idx);
            activeDemo.feedback = null;
            render(container, currentLevel);
          });
          slotEl.addEventListener('dragover', e => {
            e.preventDefault();
            slotEl.classList.add('drag-over');
          });
          slotEl.addEventListener('dragleave', () => slotEl.classList.remove('drag-over'));
          slotEl.addEventListener('drop', e => {
            e.preventDefault();
            slotEl.classList.remove('drag-over');
            if (activeDemo.answered) return;
            const tid = e.dataTransfer?.getData('text/plain');
            if (tid) {
              activeDemo.slotSession.placeTileInSlot(tid, idx);
              activeDemo.feedback = null;
              render(container, currentLevel);
            }
          });
        });

        const hintBtn = container.querySelector('#kq-comb-hint');
        if (hintBtn) hintBtn.addEventListener('click', () => {
          activeDemo.hintLevel = Math.min(2, activeDemo.hintLevel + 1);
          render(container, currentLevel);
        });

        const clearBtn = container.querySelector('#kq-comb-clear');
        if (clearBtn) clearBtn.addEventListener('click', () => {
          if (activeDemo.answered) return;
          activeDemo.slotSession.clearAll();
          activeDemo.feedback = null;
          render(container, currentLevel);
        });

        const checkBtn = container.querySelector('#kq-comb-check');
        if (checkBtn) checkBtn.addEventListener('click', () => {
          const q = activeDemo.questions[activeDemo.index];
          const vals = activeDemo.slotSession.getState().values;
          const res = validationEngine.validateCombination(q, vals, activeDemo.verifiedCompounds);
          activeDemo.feedback = res;
          if (res.isCorrect) {
            activeDemo.score++;
            activeDemo.answered = true;
            audioService.speakJapanese(q.targetWord);
          }
          render(container, currentLevel);
        });

        const nextBtn = container.querySelector('#kq-comb-next');
        if (nextBtn) nextBtn.addEventListener('click', advanceDemoQuestion);
      }
    }

    return { render };
  }

  return { createKanjiView };
});
