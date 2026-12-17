/**
 * KANJI QUEST — Milestone 3.2, 3.3, 3.4 & 3.6 UI Controllers
 *  - Radical Puzzle (M3.2): Verified KanjiVG@r20240807 + 214 Kangxi layout puzzle
 *  - Kanji Reading (M3.3): Onyomi / Kunyomi / Mixed with TTS & examples
 *  - Kanji Memory (M3.4): 3 sub-modes (HanViet / Meaning / Reading) card-flip board
 *  - Kanji Battle (M3.6): Turn-based Region Boss RPG with HP, Crits, Shield 50/50 & Heal
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.KanjiGamesView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createKanjiGamesView(ctx) {
    const {
      kanjiAdapter,
      kanjiGamesEngine,
      rewardEngine,
      reviewEngine,
      storage,
      audioService,
      refreshChrome,
      showToast
    } = ctx;

    let activeMode = null; // 'radical' | 'reading' | 'memory' | 'battle'
    let currentLevel = 'N5';
    let readingSubMode = 'mixed';
    let memorySubMode = 'hanviet';
    let session = null;
    let summary = null;
    let onExitCb = null;
    let hostEl = null;
    let rescueEvent = 'idle';
    let rescueSeq = 0;
    let memPeekSec = 0;
    let memPeeksLeft = 2;
    let memPeekTimer = null;
    let memMismatchTimer = null;

    function clearMemTimers() {
      if (memPeekTimer) { clearInterval(memPeekTimer); memPeekTimer = null; }
      if (memMismatchTimer) { clearTimeout(memMismatchTimer); memMismatchTimer = null; }
    }

    function startMemPeek(seconds) {
      clearMemTimers();
      memPeekSec = seconds;
      if (seconds <= 0) return;
      memPeekTimer = setInterval(() => {
        memPeekSec = Math.max(0, memPeekSec - 1);
        if (memPeekSec <= 0) {
          clearInterval(memPeekTimer);
          memPeekTimer = null;
        }
        if (activeMode === 'memory' && session && !summary) renderMemory();
      }, 1000);
    }

    function getRescueWidget() {
      return typeof globalThis !== 'undefined' ? globalThis.KanjiQuest?.RescueStageWidget : null;
    }

    function renderRescueBanner(opts) {
      const rw = getRescueWidget();
      return rw ? rw.renderStageHtml({ ...opts, eventKey: rescueSeq }) : '';
    }

    function bindRescueBanner(rerenderFn) {
      const rw = getRescueWidget();
      if (rw && hostEl) rw.bindStageToggle(hostEl, rerenderFn);
    }

    function persistGameReward(actionKey, reward, level, title, missedItems = []) {
      const todayKey = rewardEngine.getDateKey();
      const snap = storage.getMergedSnapshot(todayKey);

      let nextSrs = { ...(snap.srsItems || {}) };
      for (const m of missedItems) {
        nextSrs = reviewEngine.recordOutcome(nextSrs, { id: m.id, skill: 'kanji', level, label: m.label }, false);
      }

      storage.updateShadow(st => {
        st.srsItems = nextSrs;
        if (actionKey === 'radical') st.kanjiGamesStats.radicalSessions = (st.kanjiGamesStats.radicalSessions || 0) + 1;
        if (actionKey === 'reading') st.kanjiGamesStats.readingSessions = (st.kanjiGamesStats.readingSessions || 0) + 1;
        if (actionKey === 'memory') st.kanjiGamesStats.memorySessions = (st.kanjiGamesStats.memorySessions || 0) + 1;
        if (actionKey === 'battle' && reward.won) {
          st.kanjiGamesStats.bossesDefeated = (st.kanjiGamesStats.bossesDefeated || 0) + 1;
          const set = new Set(st.kanjiGamesStats.defeatedBossLevels || []);
          set.add(level);
          st.kanjiGamesStats.defeatedBossLevels = [...set];
        }

        if (!reward.duplicateBlocked && reward.grantedXp > 0) {
          st.addedXp = (Number(st.addedXp) || 0) + reward.grantedXp;
          st.coins = (Number(st.coins) || 0) + (reward.coinsEarned || 0);
          if (reward.nextClaimedKeys) st.claimedSessionKeys = reward.nextClaimedKeys;
          st.streakOverride = rewardEngine.evaluateStreak(snap.streakState);
          if (st.dailyOverlay.date !== todayKey) st.dailyOverlay = { date: todayKey, xp: 0, questions: 0, reviews: 0 };
          st.dailyOverlay.xp += reward.grantedXp;
          st.dailyOverlay.questions += Number(reward.totalRounds || reward.total || reward.pairCount || reward.turnsPlayed || 5);
          st.lastActivity = { area: 'kanji', level, title, subtitle: `Vừa hoàn thành (+${reward.grantedXp} XP)` };
        }
        return st;
      });
      refreshChrome();
      if (reward.grantedXp > 0) showToast(`Hoàn thành! +${reward.grantedXp} XP · +${reward.coinsEarned || 0} Koban`);
    }

    async function startMode(mode, level, subOpts = {}) {
      clearMemTimers();
      activeMode = mode;
      currentLevel = String(level || currentLevel).toUpperCase();
      summary = null;
      const kanjiRes = await kanjiAdapter.getByLevel(currentLevel);

      if (mode === 'radical') {
        session = kanjiGamesEngine.createRadicalSession({ level: currentLevel, kanjiItems: kanjiRes.items, count: 6 });
      } else if (mode === 'reading') {
        if (subOpts.subMode) readingSubMode = subOpts.subMode;
        session = kanjiGamesEngine.createReadingSession({ level: currentLevel, mode: readingSubMode, kanjiItems: kanjiRes.items, count: 8 });
      } else if (mode === 'memory') {
        if (subOpts.subMode) memorySubMode = subOpts.subMode;
        session = kanjiGamesEngine.createMemorySession({ level: currentLevel, subMode: memorySubMode, kanjiItems: kanjiRes.items, pairCount: 6 });
        memPeeksLeft = 2;
        startMemPeek(4);
      } else if (mode === 'battle') {
        session = kanjiGamesEngine.createBattleSession({ level: currentLevel, kanjiItems: kanjiRes.items });
      }
      rescueEvent = 'idle';
      rescueSeq++;
      renderCurrent();
    }

    function renderSummaryCard(title, subtitle, reward, replayFn) {
      const stageNames = { radical: 'Radical Puzzle', reading: 'Kanji Reading', memory: 'Kanji Memory', battle: 'Kanji Battle' };
      const isDefeat = reward.won === false;
      const summaryBanner = renderRescueBanner({
        level: currentLevel,
        stageName: stageNames[activeMode] || 'Kanji Workshop',
        progress: isDefeat ? 0.5 : 1,
        bossHpPct: isDefeat ? 40 : 0,
        stepLabel: isDefeat ? 'Tái đấu' : 'Hoàn thành ải',
        combo: reward.maxCombo || 0,
        event: isDefeat ? 'defeat' : 'rescued'
      });

      hostEl.innerHTML = `
        <section class="kq-comb-stage" id="kq-game-summary">
          ${summaryBanner}
          <div class="kq-comb-summary-hero">
            <div class="kq-comb-stars">${reward.won === false ? '🛡️' : '★★★'}</div>
            <h2 style="margin:6px 0 4px;font-size:23px;font-weight:900;">${esc(title)}</h2>
            <p style="margin:0;color:rgba(255,255,255,0.85);font-size:13.5px;">${esc(subtitle)}</p>
            <div class="kq-comb-reward-row">
              <div class="kq-comb-reward-box"><div class="kq-comb-reward-val">+${reward.grantedXp || 0} XP</div><div class="kq-comb-reward-lbl">Kinh nghiệm</div></div>
              <div class="kq-comb-reward-box"><div class="kq-comb-reward-val">+${reward.coinsEarned || 0} 🪙</div><div class="kq-comb-reward-lbl">Đồng Koban</div></div>
              <div class="kq-comb-reward-box"><div class="kq-comb-reward-val">${reward.accuracyPct ?? 100}%</div><div class="kq-comb-reward-lbl">Độ chính xác</div></div>
              <div class="kq-comb-reward-box"><div class="kq-comb-reward-val">🔥 ${reward.maxCombo || 0}</div><div class="kq-comb-reward-lbl">Combo tối đa</div></div>
            </div>
          </div>
          <div class="kq-comb-actions" style="margin-top:16px;">
            <button type="button" class="kq-btn kq-btn-vermilion" id="kq-g-replay">▶ Chơi vòng mới (${currentLevel})</button>
            <button type="button" class="kq-btn kq-btn-soft" id="kq-g-exit">← Về Xưởng Kanji</button>
          </div>
        </section>
      `;
      hostEl.querySelector('#kq-g-replay')?.addEventListener('click', replayFn);
      hostEl.querySelector('#kq-g-exit')?.addEventListener('click', () => { session = null; summary = null; if (onExitCb) onExitCb(); });
    }

    /* ---- M3.2 RADICAL PUZZLE ---- */
    function renderRadical() {
      const st = session.getState();
      if (summary) {
        renderSummaryCard(
          `Hoàn thành Radical Puzzle ${st.level}!`,
          `Ghép đúng ${summary.solved}/${summary.totalRounds} chữ Kanji xác minh KanjiVG`,
          summary,
          () => startMode('radical', currentLevel)
        );
        return;
      }
      const r = st.currentRound;
      const layoutClass = r.layout === 'tb' ? 'is-tb' : (r.layout === 'wrap' ? 'is-wrap' : 'is-lr');
      const posNames = r.layout === 'tb' ? ['Trên (冠)', 'Dưới (脚)'] : (r.layout === 'wrap' ? ['Bao ngoài', 'Bên trong'] : ['Trái (偏)', 'Phải (旁)']);

      const slotsHtml = st.slotState.slots.map((s, idx) => `
        <button type="button" class="kq-slot kq-comb-slot ${s.tile ? 'filled' : ''} ${st.feedback?.isCorrect ? 'correct' : (st.feedback?.status === 'wrong' ? 'wrong' : '')}"
          data-rad-slot="${idx}" ${st.roundLocked ? 'disabled' : ''}>
          ${s.tile ? esc(s.tile.label) : `<span style="font-size:11px;font-family:var(--font-ui);color:var(--ink-muted);">${posNames[idx]}</span>`}
        </button>
      `).join('');

      const tilesHtml = st.slotState.pool.map((t, i) => {
        const meta = r.tiles[i];
        return `
          <button type="button" class="kq-rad-tile ${t.used ? 'used' : ''}" draggable="${!t.used && !st.roundLocked}" data-rad-tile="${esc(t.tileId)}" ${st.roundLocked ? 'disabled' : ''}>
            <span class="kq-rad-glyph">${esc(t.label)}</span>
            <span class="kq-rad-sub">${esc((meta?.meaningVi || '').split('(')[0].trim())}</span>
          </button>
        `;
      }).join('');

      const radBanner = renderRescueBanner({
        level: st.level,
        stageName: 'Radical Puzzle',
        progress: st.solved / Math.max(1, st.totalRounds),
        stepLabel: `Ải ${st.roundIndex + 1}/${st.totalRounds}`,
        combo: st.solved,
        event: rescueEvent
      });

      hostEl.innerHTML = `
        <section class="kq-comb-stage" id="kq-radical-stage">
          ${radBanner}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-rad-exit">← Xưởng Kanji</button>
            <div class="kq-comb-hud-mid">
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:4px;">
                <span>🧱 Radical Puzzle ${st.level} · Câu ${st.roundIndex + 1}/${st.totalRounds}</span>
                <span>Đúng: ${st.solved}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;"><div class="kq-bar-fill" style="transform:scaleX(${(st.roundIndex + (st.roundLocked ? 1 : 0)) / st.totalRounds});"></div></div>
            </div>
            <span class="kq-badge jade">✓ ${esc(r.source)}</span>
          </div>

          <div class="kq-comb-prompt-card">
            <span class="kq-badge indigo">${esc(r.layoutLabel)}</span>
            <div class="kq-comb-prompt-label" style="margin-top:6px;">Ghép 2 bộ thủ tạo thành chữ Kanji có nghĩa:</div>
            <h2 class="kq-comb-prompt-meaning">${r.hanViet ? `[${esc(r.hanViet)}] ` : ''}"${esc(r.meaningVi)}"</h2>
            <div class="kq-rad-layout ${layoutClass}">${slotsHtml}</div>
          </div>

          <div class="kq-rad-deck">${tilesHtml}</div>

          ${st.feedback ? `<div class="kq-feedback ${st.feedback.isCorrect ? 'correct' : (st.feedback.status === 'revealed' ? 'hint' : 'wrong')}">${esc(st.feedback.explanation)}</div>` : ''}

          <div class="kq-comb-action-bar">
            ${st.roundLocked
              ? `<button type="button" class="kq-btn kq-btn-vermilion kq-comb-main-cta" id="kq-rad-next">${st.roundIndex + 1 >= st.totalRounds ? 'Tổng kết & Nhận XP →' : 'Câu tiếp theo →'}</button>`
              : `<div class="kq-comb-tool-btns">
                   <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-rad-hint">💡 Gợi ý bộ 1</button>
                   <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-rad-clear">✕ Xóa</button>
                   <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-rad-reveal">👁 Xem đáp án</button>
                 </div>
                 <button type="button" class="kq-btn kq-btn-primary kq-comb-main-cta" id="kq-rad-check" ${!st.slotState.isComplete ? 'disabled' : ''}>Kiểm tra bộ thủ ✓</button>`
            }
          </div>
        </section>
      `;

      bindRescueBanner(renderRadical);
      hostEl.querySelector('#kq-rad-exit')?.addEventListener('click', () => { session = null; if (onExitCb) onExitCb(); });
      hostEl.querySelectorAll('[data-rad-tile]').forEach(el => {
        const tid = el.getAttribute('data-rad-tile');
        el.addEventListener('click', () => { rescueEvent = 'idle'; session.tapTile(tid); renderRadical(); });
        el.addEventListener('dragstart', e => e.dataTransfer?.setData('text/plain', tid));
      });
      hostEl.querySelectorAll('[data-rad-slot]').forEach(el => {
        const idx = Number(el.getAttribute('data-rad-slot'));
        el.addEventListener('click', () => { rescueEvent = 'idle'; session.tapSlot(idx); renderRadical(); });
        el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drag-over'); });
        el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
        el.addEventListener('drop', e => { e.preventDefault(); const tid = e.dataTransfer?.getData('text/plain'); if (tid) { rescueEvent = 'idle'; session.dropTile(tid, idx); renderRadical(); } });
      });
      hostEl.querySelector('#kq-rad-hint')?.addEventListener('click', () => { rescueEvent = 'idle'; session.useHint(); renderRadical(); });
      hostEl.querySelector('#kq-rad-clear')?.addEventListener('click', () => { rescueEvent = 'idle'; session.clearSlots(); renderRadical(); });
      hostEl.querySelector('#kq-rad-reveal')?.addEventListener('click', () => { rescueEvent = 'fireball'; rescueSeq++; session.revealAndSkip(); renderRadical(); });
      hostEl.querySelector('#kq-rad-check')?.addEventListener('click', () => {
        const res = session.submitAnswer();
        rescueEvent = res.isCorrect ? 'hit' : 'fireball';
        rescueSeq++;
        if (res.isCorrect) audioService.speakJapanese(r.targetChar);
        renderRadical();
      });
      hostEl.querySelector('#kq-rad-next')?.addEventListener('click', () => {
        rescueEvent = 'idle';
        const nxt = session.nextRound();
        if (nxt.finished) {
          const snap = storage.getMergedSnapshot();
          summary = session.finalizeReward({ currentTotalXp: snap.totalXp, claimedSessionKeys: snap.claimedSessionKeys });
          persistGameReward('radical', summary, currentLevel, `Radical Puzzle ${currentLevel}`);
        }
        renderRadical();
      });
    }

    /* ---- M3.3 KANJI READING ---- */
    function renderReading() {
      const st = session.getState();
      if (summary) {
        renderSummaryCard(
          `Hoàn thành Kanji Reading ${st.level}!`,
          `Trả lời đúng ${summary.correctCount}/${summary.total} cách đọc On/Kun`,
          summary,
          () => startMode('reading', currentLevel)
        );
        return;
      }
      const q = st.current;
      const isOn = q.readingKind === 'onyomi';

      const rdBanner = renderRescueBanner({
        level: st.level,
        stageName: 'Kanji Reading',
        progress: st.correctCount / Math.max(1, st.total),
        stepLabel: `Ải ${st.index + 1}/${st.total}`,
        combo: st.combo,
        event: rescueEvent
      });

      hostEl.innerHTML = `
        <section class="kq-comb-stage" id="kq-reading-stage">
          ${rdBanner}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-rd-exit">← Xưởng Kanji</button>
            <div class="kq-comb-hud-mid">
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:4px;">
                <span>🔊 Kanji Reading ${st.level} · Câu ${st.index + 1}/${st.total}</span>
                <span>Đúng: ${st.correctCount} · 🔥×${st.combo}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;"><div class="kq-bar-fill" style="transform:scaleX(${(st.index + (st.locked ? 1 : 0)) / st.total});"></div></div>
            </div>
            <div class="kq-level-tabs">
              ${[['mixed', 'Cả 2'], ['onyomi', 'On'], ['kunyomi', 'Kun']].map(([id, lbl]) => `
                <button type="button" class="kq-level-tab ${readingSubMode === id ? 'active' : ''}" data-rd-mode="${id}" style="min-width:44px;height:30px;font-size:11.5px;">${lbl}</button>
              `).join('')}
            </div>
          </div>

          <div class="kq-comb-prompt-card">
            <span class="kq-badge ${isOn ? 'indigo' : 'vermilion'}">${esc(q.promptLabel)}</span>
            <div style="font-family:var(--font-serif-ja);font-size:74px;font-weight:900;line-height:1.1;margin:8px 0;">${esc(q.kanji)}</div>
            <div style="font-size:14px;font-weight:800;color:var(--ink-secondary);">${q.hanViet ? `[${esc(q.hanViet)}] ` : ''}${esc(q.meaningVi)}</div>
          </div>

          <div class="kq-option-list">
            ${q.options.map((opt, idx) => {
              let cls = '';
              if (st.locked) {
                if (idx === q.answerIndex) cls = 'correct';
                else if (idx === st.selectedOption) cls = 'wrong';
              }
              return `<button type="button" class="kq-option-btn ${cls}" data-rd-opt="${idx}" ${st.locked ? 'disabled' : ''}>${idx + 1}. ${esc(opt)}</button>`;
            }).join('')}
          </div>

          ${st.feedback ? `
            <div class="kq-feedback ${st.feedback.isCorrect ? 'correct' : 'wrong'}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>${esc(st.feedback.explanation)}</div>
                <button type="button" class="kq-icon-btn" style="width:34px;height:34px;flex-shrink:0;" id="kq-rd-speak">🔊</button>
              </div>
              <div style="font-size:12px;margin-top:6px;font-family:var(--font-ja);">
                On: ${q.allOnyomi.length ? esc(q.allOnyomi.join(', ')) : '—'} · Kun: ${q.allKunyomi.length ? esc(q.allKunyomi.join(', ')) : '—'}
              </div>
            </div>
          ` : ''}

          ${st.locked ? `<div style="margin-top:14px;display:flex;justify-content:flex-end;">
            <button type="button" class="kq-btn kq-btn-vermilion kq-comb-main-cta" id="kq-rd-next">${st.index + 1 >= st.total ? 'Tổng kết & Nhận XP →' : 'Câu tiếp theo →'}</button>
          </div>` : ''}
        </section>
      `;

      bindRescueBanner(renderReading);
      hostEl.querySelector('#kq-rd-exit')?.addEventListener('click', () => { session = null; if (onExitCb) onExitCb(); });
      hostEl.querySelectorAll('[data-rd-mode]').forEach(btn => {
        btn.addEventListener('click', () => startMode('reading', currentLevel, { subMode: btn.getAttribute('data-rd-mode') }));
      });
      hostEl.querySelectorAll('[data-rd-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rRes = session.selectOption(Number(btn.getAttribute('data-rd-opt')));
          rescueEvent = rRes?.isCorrect ? 'hit' : 'fireball';
          rescueSeq++;
          audioService.speakJapanese(q.examples[0]?.word || q.kanji);
          renderReading();
        });
      });
      hostEl.querySelector('#kq-rd-speak')?.addEventListener('click', () => audioService.speakJapanese(q.examples[0]?.word || q.kanji));
      hostEl.querySelector('#kq-rd-next')?.addEventListener('click', () => {
        rescueEvent = 'idle';
        const nxt = session.next();
        if (nxt.finished) {
          const snap = storage.getMergedSnapshot();
          summary = session.finalizeReward({ currentTotalXp: snap.totalXp, claimedSessionKeys: snap.claimedSessionKeys });
          const missed = summary.roundResults.filter(r => !r.correct).map(r => ({ id: r.entityId, label: r.kanji }));
          persistGameReward('reading', summary, currentLevel, `Kanji Reading ${currentLevel}`, missed);
        }
        renderReading();
      });
    }

    /* ---- M3.4 KANJI MEMORY ---- */
    function renderMemory() {
      const st = session.getState();
      if (summary) {
        clearMemTimers();
        renderSummaryCard(
          `Hoàn thành Kanji Memory ${st.level}!`,
          `Ghép đủ ${summary.pairCount} cặp trong ${summary.moves} lượt (${summary.misses} lượt nhầm)`,
          summary,
          () => startMode('memory', currentLevel)
        );
        return;
      }

      const isPeeking = memPeekSec > 0;
      const matchLabels = { hanviet: 'Hán Việt', meaning: 'Nghĩa', reading: 'Cách đọc' };
      const matchLbl = matchLabels[memorySubMode] || 'Nghĩa';

      const n5Furi = st.level === 'N5' && memorySubMode !== 'reading' ? globalThis.KanjiQuest?.N5Furigana : null;
      const cardsHtml = st.cards.map(c => {
        const showFace = isPeeking || c.flipped || c.matched;
        const isKanjiSide = c.side === 'kanji';
        const backIcon = isKanjiSide ? '漢' : (memorySubMode === 'reading' ? '音' : '🇻🇳');
        const backLbl = isKanjiSide ? 'Kanji' : matchLbl;
        const kReading = isKanjiSide && n5Furi ? n5Furi.getKanjiQuickReading(c.text, c.kanji) : '';
        return `
          <button type="button" class="kq-mem-card ${showFace ? 'flipped' : ''} ${isPeeking && !c.matched ? 'is-peeking' : ''} ${c.matched ? 'matched' : ''} ${isKanjiSide ? 'is-kanji' : 'is-back-match'}"
            data-mem-card="${esc(c.cardId)}" ${c.matched || isPeeking ? 'disabled' : ''}>
            ${showFace
              ? `<span>${esc(c.text)}</span>${kReading ? `<span class="kq-mem-furi">${esc(kReading)}</span>` : ''}`
              : `<span>${backIcon}</span><span class="kq-mem-back-lbl">${esc(backLbl)}</span>`
            }
          </button>
        `;
      }).join('');

      const memBanner = renderRescueBanner({
        level: st.level,
        stageName: 'Kanji Memory',
        progress: st.matchedCount / Math.max(1, st.pairCount),
        stepLabel: `${st.matchedCount}/${st.pairCount} cặp`,
        combo: st.combo,
        event: rescueEvent
      });

      const guideBar = isPeeking
        ? `<div class="kq-mem-bar is-peeking">
             <span>👀 Ghi nhớ nhanh vị trí các cặp thẻ! Tự úp sau <strong>${memPeekSec}s</strong>...</span>
             <button type="button" class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-mem-skip-peek">▶ Úp thẻ & Chơi ngay</button>
           </div>`
        : `<div class="kq-mem-bar">
             <span>🃏 Lật <strong>1 thẻ Xanh (Kanji)</strong> + <strong>1 thẻ Cam (${esc(matchLbl)})</strong> để ghép thành cặp khớp nhau!</span>
             <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-mem-peek-btn" ${memPeeksLeft <= 0 ? 'disabled' : ''}>👁 Soi nhanh 2s (${memPeeksLeft})</button>
           </div>`;

      hostEl.innerHTML = `
        <section class="kq-comb-stage" id="kq-memory-stage">
          ${memBanner}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-mem-exit">← Xưởng Kanji</button>
            <div class="kq-comb-hud-mid">
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:4px;">
                <span>🃏 Kanji Memory ${st.level} · ${st.matchedCount}/${st.pairCount} cặp</span>
                <span>Lượt: ${st.moves} · 🔥×${st.combo}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;"><div class="kq-bar-fill" style="transform:scaleX(${st.matchedCount / st.pairCount});"></div></div>
            </div>
            <div class="kq-level-tabs">
              ${[['hanviet', 'Hán Việt'], ['meaning', 'Nghĩa'], ['reading', 'Cách đọc']].map(([id, lbl]) => `
                <button type="button" class="kq-level-tab ${memorySubMode === id ? 'active' : ''}" data-mem-mode="${id}" style="min-width:52px;height:30px;font-size:11.5px;">${lbl}</button>
              `).join('')}
            </div>
          </div>

          ${guideBar}

          <div class="kq-mem-grid">${cardsHtml}</div>
          ${st.lastMatchResult?.matched ? `<div class="kq-feedback correct">✅ Khớp cặp: ${esc(st.lastMatchResult.char)} (${esc(st.lastMatchResult.hanViet)}) — ${esc(st.lastMatchResult.meaningVi)}</div>` : ''}
        </section>
      `;

      bindRescueBanner(renderMemory);
      hostEl.querySelector('#kq-mem-exit')?.addEventListener('click', () => { clearMemTimers(); session = null; if (onExitCb) onExitCb(); });
      hostEl.querySelector('#kq-mem-skip-peek')?.addEventListener('click', () => { clearMemTimers(); memPeekSec = 0; renderMemory(); });
      hostEl.querySelector('#kq-mem-peek-btn')?.addEventListener('click', () => {
        if (memPeeksLeft <= 0 || memPeekSec > 0) return;
        memPeeksLeft--;
        rescueEvent = 'idle';
        startMemPeek(2);
        renderMemory();
      });
      hostEl.querySelectorAll('[data-mem-mode]').forEach(btn => {
        btn.addEventListener('click', () => startMode('memory', currentLevel, { subMode: btn.getAttribute('data-mem-mode') }));
      });
      hostEl.querySelectorAll('[data-mem-card]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (memPeekSec > 0) return;
          if (memMismatchTimer) { clearTimeout(memMismatchTimer); memMismatchTimer = null; }
          const res = session.flipCard(btn.getAttribute('data-mem-card'));
          if (res.action === 'matched') {
            rescueEvent = 'hit';
            rescueSeq++;
            if (res.pair) audioService.speakJapanese(res.pair.char);
          } else if (res.action === 'mismatch') {
            rescueEvent = 'fireball';
            rescueSeq++;
            memMismatchTimer = setTimeout(() => {
              memMismatchTimer = null;
              if (activeMode === 'memory' && session && !summary) {
                rescueEvent = 'idle';
                session.clearMismatch();
                renderMemory();
              }
            }, 850);
          } else {
            rescueEvent = 'idle';
          }
          if (res.finished) {
            clearMemTimers();
            const snap = storage.getMergedSnapshot();
            summary = session.finalizeReward({ currentTotalXp: snap.totalXp, claimedSessionKeys: snap.claimedSessionKeys });
            persistGameReward('memory', summary, currentLevel, `Kanji Memory ${currentLevel}`);
          }
          renderMemory();
        });
      });
    }

    /* ---- M3.6 KANJI BATTLE RPG ---- */
    function renderBattle() {
      const st = session.getState();
      if (summary) {
        renderSummaryCard(
          summary.won ? `🏆 Đánh bại ${summary.boss.name} & Cứu Công Chúa!` : `🛡️ Rút lui khỏi ${summary.boss.name}`,
          summary.won
            ? `Chiến thắng sau ${summary.turnsPlayed} lượt · Combo tối đa ×${summary.maxCombo}`
            : `Gây sát thương tốt (${summary.correctHits}/${summary.turnsPlayed} đòn trúng) — hãy ôn lại các chữ sai và tái đấu!`,
          summary,
          () => startMode('battle', currentLevel)
        );
        return;
      }

      const q = st.currentQuestion;
      const heartsStr = '❤️'.repeat(st.playerHearts) + '🖤'.repeat(st.playerMaxHearts - st.playerHearts);
      const btlProgress = Math.max(0, Math.min(1, 1 - (st.bossHpPct / 100)));
      const btlBanner = renderRescueBanner({
        level: st.level,
        stageName: `Boss · ${st.boss.name}`,
        progress: btlProgress,
        bossHpPct: st.bossHpPct,
        stepLabel: `HP ${st.bossHp}/${st.bossMaxHp}`,
        combo: st.combo,
        event: rescueEvent,
        damageText: st.lastTurn?.type === 'crit'
          ? `CRIT! -${st.lastTurn.damage || 35}`
          : (st.lastTurn?.type === 'hit' ? `-${st.lastTurn.damage || 20} DMG!` : (st.lastTurn?.type === 'miss' ? '🔥 -1 TIM!' : ''))
      });

      hostEl.innerHTML = `
        <section class="kq-comb-stage" id="kq-battle-stage">
          ${btlBanner}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-btl-exit">← Rút lui</button>
            <span class="kq-badge vermilion">⚔️ KANJI BATTLE · ${st.level}</span>
            <span style="margin-left:auto;font-size:15px;" aria-label="Tim người chơi">${heartsStr}</span>
          </div>

          <div class="kq-battle-arena">
            <div class="kq-boss-row">
              <div class="kq-boss-avatar" aria-hidden="true">${st.boss.emoji}</div>
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:17px;">${esc(st.boss.name)} <span style="font-family:var(--font-serif-ja);font-size:13px;opacity:0.8;">${esc(st.boss.nameJa)}</span></strong>
                  <span style="font-size:13px;font-weight:900;color:#FFD075;">HP ${st.bossHp}/${st.bossMaxHp}</span>
                </div>
                <div class="kq-hero-xp-bar" style="margin-top:6px;height:12px;">
                  <div class="kq-hero-xp-fill" style="transform:scaleX(${st.bossHpPct / 100});background:linear-gradient(90deg,#EF4444,#F59E0B);"></div>
                </div>
                <div style="font-size:11.5px;opacity:0.82;margin-top:5px;">
                  ${esc(st.boss.title)} · Nộ khí Combo: 🔥×${st.combo} ${st.combo >= 2 ? '(Đòn tới CHÍ MẠNG 35 DMG!)' : ''}
                </div>
              </div>
            </div>

            <div class="kq-battle-kanji-box">
              <div style="font-size:12.5px;font-weight:800;color:#FFD075;">${esc(q.prompt)}</div>
              <div style="font-family:var(--font-serif-ja);font-size:66px;font-weight:900;line-height:1.1;margin-top:4px;">${esc(q.kanji)}</div>
            </div>
          </div>

          ${st.lastTurn ? `<div class="kq-feedback ${st.lastTurn.type === 'miss' ? 'wrong' : 'correct'}" style="margin-bottom:12px;">${esc(st.lastTurn.message)} ${st.lastTurn.explanation ? `(${esc(st.lastTurn.explanation)})` : ''}</div>` : ''}

          <div class="kq-option-list">
            ${q.options.map((opt, idx) => {
              const eliminated = st.eliminatedIndices.includes(idx);
              return `<button type="button" class="kq-option-btn" data-btl-opt="${idx}" ${eliminated ? 'disabled style="opacity:0.25;text-decoration:line-through;"' : ''}>${idx + 1}. ${esc(opt)}</button>`;
            }).join('')}
          </div>

          <div class="kq-comb-tool-btns" style="margin-top:14px;">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-btl-shield" ${!st.shieldAvailable ? 'disabled' : ''}>🛡️ Khiên 50/50 ${st.shieldAvailable ? '(Còn 1)' : '(Đã dùng)'}</button>
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-btl-heal" ${!st.healAvailable ? 'disabled' : ''}>💚 Hồi +1 Tim (Cần Combo ≥3)</button>
          </div>
        </section>
      `;

      bindRescueBanner(renderBattle);
      hostEl.querySelector('#kq-btl-exit')?.addEventListener('click', () => { session = null; if (onExitCb) onExitCb(); });
      hostEl.querySelector('#kq-btl-shield')?.addEventListener('click', () => { rescueEvent = 'idle'; session.useShield5050(); renderBattle(); });
      hostEl.querySelector('#kq-btl-heal')?.addEventListener('click', () => { rescueEvent = 'idle'; session.useHeal(); renderBattle(); });
      hostEl.querySelectorAll('[data-btl-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const turnRes = session.answerTurn(Number(btn.getAttribute('data-btl-opt')));
          rescueEvent = turnRes.isCorrect ? 'hit' : 'fireball';
          rescueSeq++;
          if (turnRes.isCorrect) audioService.speakJapanese(q.kanji);
          if (session.getState().status !== 'active') {
            const snap = storage.getMergedSnapshot();
            summary = session.finalizeReward({ currentTotalXp: snap.totalXp, claimedSessionKeys: snap.claimedSessionKeys });
            persistGameReward('battle', summary, currentLevel, `Kanji Battle ${currentLevel}`, summary.missedIds || []);
          }
          renderBattle();
        });
      });
    }

    function renderCurrent() {
      if (!hostEl || !session) return;
      if (activeMode === 'radical') renderRadical();
      else if (activeMode === 'reading') renderReading();
      else if (activeMode === 'memory') renderMemory();
      else if (activeMode === 'battle') renderBattle();
    }

    async function render(container, opts = {}) {
      hostEl = container;
      if (opts.onExit) onExitCb = opts.onExit;
      await startMode(opts.mode || activeMode || 'radical', opts.level || currentLevel);
    }

    return { render, startMode, getSession: () => session };
  }

  return { createKanjiGamesView };
});
