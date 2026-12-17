/**
 * KANJI QUEST — Milestone 3.1: Kanji Combination Puzzle UI Controller
 * Full touch-first + desktop + keyboard interactive game stage:
 *  - Lobby (N5–N1 level selector, 3 difficulty tiers, personal stats, resume paused session)
 *  - Active Stage (Kanji slots, tactile square tiles, Drag & Drop + Tap-to-Slot + Keyboard,
 *    2-step hints, alternative valid compound notice, rich Word & Component Kanji Breakdown, TTS)
 *  - RPG Summary (1–3 Stars, XP + Level-Up, Koban Coins, Achievements, Word Review, Replay/Focus Misses)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.KanjiCombinationView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDuration(sec) {
    const s = Math.max(1, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m > 0 ? `${m}p ${rem}s` : `${rem}s`;
  }

  function createKanjiCombinationView(ctx) {
    const {
      kanjiAdapter,
      vocabAdapter,
      combinationEngine,
      reviewEngine,
      rewardEngine,
      storage,
      audioService,
      refreshChrome,
      showToast
    } = ctx;

    let currentLevel = 'N5';
    let selectedDifficulty = 'normal';
    let session = null; // Active KanjiCombinationEngine session
    let finalSummary = null; // Completed summary payload
    let newlyUnlockedAchs = [];
    let isActionBusy = false; // UI rapid-click guard
    let currentHost = null;
    let onExitCallback = null;
    let keyListenerBound = false;
    let lastRescueEvent = 'idle';
    let rescueEventSeq = 0;

    function getRescueWidget() {
      return typeof globalThis !== 'undefined' ? globalThis.KanjiQuest?.RescueStageWidget : null;
    }

    function savePausedIfActive() {
      if (session && session.getState().status === 'active') {
        const serialized = session.serialize();
        storage.updateShadow(st => {
          st.pausedCombination = serialized;
          return st;
        });
      }
    }

    function clearPaused() {
      storage.updateShadow(st => {
        st.pausedCombination = null;
        return st;
      });
    }

    function persistSessionCompletion(summary) {
      if (!summary || !summary.ready) return;
      const todayKey = rewardEngine.getDateKey();
      const beforeSnap = storage.getMergedSnapshot(todayKey);
      const beforeUnlocked = new Set(
        rewardEngine.evaluateAchievements(beforeSnap).filter(a => a.unlocked).map(a => a.id)
      );

      // Update SRS for missed/wrong compounds and solved compounds
      let nextSrs = { ...(beforeSnap.srsItems || {}) };
      for (const r of summary.roundResults) {
        const cleanSolve = r.solved && r.wrongAttempts === 0;
        nextSrs = reviewEngine.recordOutcome(
          nextSrs,
          { id: r.entityId, skill: 'kanji', level: summary.level, label: `${r.word} (${r.meaningVi})` },
          cleanSolve
        );
      }

      const nextStats = combinationEngine.recordCombinationStats(beforeSnap.combinationStats, summary);

      storage.updateShadow(st => {
        st.pausedCombination = null;
        st.srsItems = nextSrs;
        st.combinationStats = nextStats;

        if (!summary.duplicateBlocked && summary.grantedXp > 0) {
          st.addedXp = (Number(st.addedXp) || 0) + summary.grantedXp;
          st.coins = (Number(st.coins) || 0) + summary.coinsEarned;
          st.claimedSessionKeys = summary.nextClaimedKeys;
          st.streakOverride = rewardEngine.evaluateStreak(beforeSnap.streakState);

          if (st.dailyOverlay.date !== todayKey) {
            st.dailyOverlay = { date: todayKey, xp: 0, questions: 0, reviews: 0 };
          }
          st.dailyOverlay.xp += summary.grantedXp;
          st.dailyOverlay.questions += summary.totalRounds;
          if (summary.solvedTotal > 0) st.dailyOverlay.reviews += 1;

          const targetKey = `${summary.level}:${summary.difficulty}`;
          if (st.dailyTargetCounts.date !== todayKey) {
            st.dailyTargetCounts = { date: todayKey, counts: {} };
          }
          st.dailyTargetCounts.counts[targetKey] = (st.dailyTargetCounts.counts[targetKey] || 0) + 1;

          st.lastActivity = {
            area: 'kanji',
            level: summary.level,
            mode: 'combination',
            title: `Kanji Combination ${summary.level}`,
            subtitle: `Vừa đạt ${summary.accuracyPct}% (${summary.solvedTotal}/${summary.totalRounds}) · +${summary.grantedXp} XP`
          };
        }
        return st;
      });

      const afterSnap = storage.getMergedSnapshot(todayKey);
      newlyUnlockedAchs = rewardEngine
        .evaluateAchievements(afterSnap)
        .filter(a => a.unlocked && !beforeUnlocked.has(a.id));

      // Grant one-time achievement bonus coins if newly unlocked
      if (newlyUnlockedAchs.length > 0 && !summary.duplicateBlocked) {
        const achCoins = newlyUnlockedAchs.reduce((s, a) => s + (a.coinReward || 0), 0);
        storage.updateShadow(st => {
          st.coins = (Number(st.coins) || 0) + achCoins;
          return st;
        });
      }

      refreshChrome();
    }

    async function startNewSession(level, difficulty, focusCompoundIds = null) {
      if (isActionBusy) return;
      isActionBusy = true;
      try {
        currentLevel = String(level || currentLevel).toUpperCase();
        selectedDifficulty = difficulty || selectedDifficulty;

        const [kanjiRes, canonicalList, hvMap, levelCompounds, allCompounds] = await Promise.all([
          kanjiAdapter.getByLevel(currentLevel),
          kanjiAdapter.getAllCanonical(),
          kanjiAdapter.getHanVietMap(),
          vocabAdapter.getVerifiedCompounds(currentLevel),
          vocabAdapter.getVerifiedCompounds()
        ]);

        const canonicalByChar = new Map(canonicalList.map(k => [k.char, k]));
        const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
        const weakIds = reviewEngine.getDueItems(snap.srsItems, Date.now(), currentLevel).map(i => i.id);

        session = combinationEngine.createGameSession({
          level: currentLevel,
          difficulty: selectedDifficulty,
          levelCompounds,
          levelKanji: kanjiRes.items,
          allVerifiedCompounds: allCompounds,
          canonicalKanjiByChar: canonicalByChar,
          hanVietMap: hvMap,
          weakIds,
          focusCompoundIds
        });
        finalSummary = null;
        newlyUnlockedAchs = [];
        savePausedIfActive();
        await render(currentHost, { level: currentLevel, onExit: onExitCallback });
      } catch (err) {
        showToast(err.message || 'Không thể khởi tạo vòng chơi Kanji Combination.');
      } finally {
        isActionBusy = false;
      }
    }

    async function resumePausedSession() {
      const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
      const paused = snap.pausedCombination;
      if (!paused || !Array.isArray(paused.rounds) || paused.rounds.length === 0) {
        showToast('Không có vòng chơi đang dở.');
        return;
      }
      const allCompounds = await vocabAdapter.getVerifiedCompounds();
      currentLevel = paused.level || currentLevel;
      selectedDifficulty = paused.difficulty || 'normal';
      session = combinationEngine.createGameSession({
        level: currentLevel,
        difficulty: selectedDifficulty,
        allVerifiedCompounds: allCompounds,
        restored: paused
      });
      finalSummary = null;
      newlyUnlockedAchs = [];
      await render(currentHost, { level: currentLevel, onExit: onExitCallback });
    }

    function finalizeCurrentSession() {
      if (!session || isActionBusy) return;
      isActionBusy = true;
      try {
        const todayKey = rewardEngine.getDateKey();
        const snap = storage.getMergedSnapshot(todayKey);
        const st = session.getState();
        const targetKey = `${st.level}:${st.difficulty}`;
        const sameToday = snap.dailyTargetCounts?.date === todayKey
          ? (snap.dailyTargetCounts.counts?.[targetKey] || 0)
          : 0;

        const summary = session.finalizeAndComputeReward({
          currentTotalXp: snap.totalXp,
          claimedSessionKeys: snap.claimedSessionKeys,
          sameTargetCountToday: sameToday
        });

        finalSummary = summary;
        persistSessionCompletion(summary);

        if (summary.grantedXp > 0) {
          showToast(summary.leveledUp
            ? `🎉 Lên Cấp ${summary.afterLevel}! +${summary.grantedXp} XP · +${summary.coinsEarned} Koban`
            : `Hoàn thành! +${summary.grantedXp} XP · +${summary.coinsEarned} Koban`);
        } else if (summary.duplicateBlocked) {
          showToast('Vòng này đã được cộng XP trước đó (chống cộng trùng).');
        }
      } finally {
        isActionBusy = false;
      }
    }

    function ensureKeyboardHandler() {
      if (keyListenerBound || typeof document === 'undefined') return;
      keyListenerBound = true;
      document.addEventListener('keydown', e => {
        if (!session || !currentHost || !currentHost.closest('#kq-view-kanji.active')) return;
        const tag = (e.target?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        const st = session.getState();
        if (st.status !== 'active') return;

        if (/^[1-9]$/.test(e.key) || e.key === '0') {
          const idx = e.key === '0' ? 9 : Number(e.key) - 1;
          const tile = st.slotState.pool[idx];
          if (tile && !st.roundLocked) {
            e.preventDefault();
            session.tapTile(tile.tileId);
            savePausedIfActive();
            render(currentHost, { level: currentLevel, onExit: onExitCallback });
          }
          return;
        }
        if (e.key === 'Backspace' && !st.roundLocked) {
          e.preventDefault();
          session.undoLastSlot();
          savePausedIfActive();
          render(currentHost, { level: currentLevel, onExit: onExitCallback });
          return;
        }
        if (e.key === 'h' || e.key === 'H') {
          if (!st.roundLocked) {
            e.preventDefault();
            session.useHint();
            savePausedIfActive();
            render(currentHost, { level: currentLevel, onExit: onExitCallback });
          }
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          if (st.roundLocked) {
            const nxt = session.nextRound();
            if (nxt.finished) finalizeCurrentSession();
            else savePausedIfActive();
          } else {
            const res = session.submitAnswer();
            if (res.isCorrect) audioService.speakJapanese(st.currentRound.targetWord);
            savePausedIfActive();
          }
          render(currentHost, { level: currentLevel, onExit: onExitCallback });
        }
      });
    }

    function renderWordBreakdown(round, feedback) {
      if (!feedback) return '';
      if (feedback.status === 'incomplete' || feedback.status === 'wrong') {
        return `<div class="kq-feedback wrong">${esc(feedback.explanation)}</div>`;
      }
      if (feedback.status === 'valid_other_word') {
        return `<div class="kq-feedback hint">✨ ${esc(feedback.explanation)}</div>`;
      }

      // Correct OR Revealed -> Full educational breakdown card!
      const isCorrect = feedback.isCorrect;
      const compExp = typeof globalThis !== 'undefined' ? globalThis.KanjiQuest?.KanjiComponentsExpansion : null;
      const compsHtml = (round.components || []).map(c => {
        const fb = (!c.meaningVi || !c.hanViet) && compExp ? compExp.getComponentInfo(c.char) : null;
        const hv = c.hanViet || fb?.hanViet || '';
        const mean = c.meaningVi || fb?.meaningVi || '';
        const onyomi = (c.onyomi && c.onyomi.length) ? c.onyomi : (fb?.onyomi || []);
        const kunyomi = (c.kunyomi && c.kunyomi.length) ? c.kunyomi : (fb?.kunyomi || []);
        return `
        <div class="kq-comp-chip">
          <span class="kq-comp-char">${esc(c.char)}</span>
          <div class="kq-comp-meta">
            <div class="kq-comp-hv">${hv ? esc(hv) : 'Kanji'}</div>
            <div class="kq-comp-meaning">${mean ? esc(mean) : 'Thành phần trong từ ghép'}</div>
            ${(onyomi.length || kunyomi.length)
              ? `<div class="kq-comp-yomi">${onyomi.length ? `On: ${esc(onyomi.slice(0, 2).join(', '))}` : ''}${onyomi.length && kunyomi.length ? ' · ' : ''}${kunyomi.length ? `Kun: ${esc(kunyomi.slice(0, 2).join(', '))}` : ''}</div>`
              : ''}
          </div>
        </div>
      `;
      }).join('');

      const fallbackKanjiExamples = (round.components || [])
        .flatMap(c => c.kanjiExamples || [])
        .filter((ex, idx, arr) => ex && ex.word && arr.findIndex(x => x.word === ex.word) === idx)
        .slice(0, 3);

      const exampleBlock = round.exampleJa
        ? `<div class="kq-comb-example">
             <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
               <span class="kq-badge indigo">Ví dụ ngữ cảnh (${round.level})</span>
               <button class="kq-btn kq-btn-soft kq-btn-sm" data-comb-speak="${esc(round.exampleJa)}" style="min-height:30px;padding:0 10px;">🔊 Nghe câu</button>
             </div>
             <div class="kq-comb-ex-ja">${esc(round.exampleJa)}</div>
             ${round.exampleVi ? `<div class="kq-comb-ex-vi">${esc(round.exampleVi)}</div>` : ''}
           </div>`
        : (fallbackKanjiExamples.length > 0
            ? `<div class="kq-comb-example">
                 <span class="kq-badge indigo">Từ liên quan xác minh từ chữ thành phần</span>
                 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                   ${fallbackKanjiExamples.map(ex => `<span class="kq-badge" style="font-family:var(--font-ja);">${esc(ex.word)}${ex.meaningVi ? ` (${esc(ex.meaningVi)})` : ''}</span>`).join('')}
                 </div>
               </div>`
            : '');

      return `
        <div class="kq-comb-breakdown ${isCorrect ? 'is-correct' : 'is-revealed'}">
          <div class="kq-comb-bd-head">
            <div>
              <span class="kq-badge ${isCorrect ? 'jade' : 'amber'}">${isCorrect ? '✅ CHÍNH XÁC!' : '👁 ĐÁP ÁN ĐÚNG (ĐÃ THÊM VÀO SRS)'}</span>
              <div class="kq-comb-bd-word">
                <span>${esc(round.targetWord)}</span>
                <span class="kq-comb-bd-kana">${esc(round.targetKana)}</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px;">
                ${round.targetHanViet ? `<span class="kq-badge vermilion">${esc(round.targetHanViet)}</span>` : ''}
                <strong style="font-size:15px;">${esc(round.promptVi)}</strong>
              </div>
            </div>
            <button class="kq-icon-btn" data-comb-speak="${esc(round.targetWord)}" title="Nghe phát âm từ ghép" aria-label="Nghe ${esc(round.targetWord)}">🔊</button>
          </div>
          <div class="kq-comp-list">${compsHtml}</div>
          ${exampleBlock}
        </div>
      `;
    }

    function renderSummary(container, summary) {
      const starsStr = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
      const reviewRows = summary.roundResults.map(r => `
        <div class="kq-comb-review-row">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <span style="font-size:16px;">${r.solved && r.wrongAttempts === 0 ? '✅' : (r.solved ? '🟡' : '👁')}</span>
            <div style="min-width:0;">
              <div style="font-family:var(--font-ja);font-size:16px;font-weight:900;">
                ${esc(r.word)} <span style="font-size:13px;color:var(--brand-indigo);font-weight:700;">${esc(r.kana)}</span>
                ${r.hanViet ? `<span class="kq-badge vermilion" style="margin-left:4px;">${esc(r.hanViet)}</span>` : ''}
              </div>
              <div style="font-size:12.5px;color:var(--ink-secondary);">${esc(r.meaningVi)}</div>
            </div>
          </div>
          <button class="kq-icon-btn" style="width:34px;height:34px;" data-comb-speak="${esc(r.word)}" aria-label="Nghe ${esc(r.word)}">🔊</button>
        </div>
      `).join('');

      const rw = getRescueWidget();
      const summaryRescueHtml = rw ? rw.renderStageHtml({
        level: summary.level,
        stageName: 'Kanji Combination',
        progress: 1,
        bossHpPct: 0,
        stepLabel: `${summary.solvedTotal}/${summary.totalRounds} từ`,
        combo: summary.maxCombo,
        event: 'rescued',
        eventKey: ++rescueEventSeq
      }) : '';

      container.innerHTML = `
        <section class="kq-comb-stage" id="kq-comb-summary" aria-label="Tổng kết Kanji Combination">
          ${summaryRescueHtml}
          <div class="kq-comb-summary-hero">
            <div class="kq-comb-stars" aria-label="${summary.stars} trên 3 sao">${starsStr}</div>
            <h2 style="margin:6px 0 4px;font-size:24px;font-weight:900;">Hoàn thành Kanji Combination ${summary.level}!</h2>
            <p style="margin:0;color:rgba(255,255,255,0.86);font-size:13.5px;">
              Mức ${esc(combinationEngine.DIFFICULTY_CONFIGS[summary.difficulty].label)} · ${summary.solvedTotal}/${summary.totalRounds} từ đúng · Thời gian ${formatDuration(summary.durationSec)}
            </p>
            ${summary.leveledUp ? `<div class="kq-badge amber" style="margin-top:10px;background:rgba(245,180,66,0.28);color:#FFE299;font-size:13px;">🎉 THĂNG CẤP! Lv.${summary.beforeLevel} → Lv.${summary.afterLevel}</div>` : ''}
            <div class="kq-comb-reward-row">
              <div class="kq-comb-reward-box">
                <div class="kq-comb-reward-val">+${summary.grantedXp} XP</div>
                <div class="kq-comb-reward-lbl">${summary.duplicateBlocked ? 'Đã nhận trước đó' : 'Điểm kinh nghiệm'}</div>
              </div>
              <div class="kq-comb-reward-box">
                <div class="kq-comb-reward-val">+${summary.coinsEarned} 🪙</div>
                <div class="kq-comb-reward-lbl">Đồng Koban</div>
              </div>
              <div class="kq-comb-reward-box">
                <div class="kq-comb-reward-val">${summary.accuracyPct}%</div>
                <div class="kq-comb-reward-lbl">Độ chính xác</div>
              </div>
              <div class="kq-comb-reward-box">
                <div class="kq-comb-reward-val">🔥 ${summary.maxCombo}</div>
                <div class="kq-comb-reward-lbl">Combo tối đa</div>
              </div>
            </div>
          </div>

          ${newlyUnlockedAchs.length > 0 ? `
            <div class="kq-feedback correct" style="margin-bottom:14px;">
              🏆 Mở khóa thành tích mới: ${newlyUnlockedAchs.map(a => `<strong>${a.icon} ${esc(a.name)} (+${a.coinReward} Koban)</strong>`).join(', ')}
            </div>
          ` : ''}

          <div class="kq-section-head" style="margin-top:14px;">
            <h3 class="kq-section-title">📋 Từ ghép trong vòng vừa chơi</h3>
            <span class="kq-badge indigo">${summary.totalRounds} từ xác minh</span>
          </div>
          <div class="kq-comb-review-list">${reviewRows}</div>

          <div class="kq-comb-actions" style="margin-top:18px;">
            <button class="kq-btn kq-btn-vermilion" id="kq-comb-play-again">▶ Chơi vòng mới (${summary.level})</button>
            ${summary.missedCompoundIds.length > 0 ? `<button class="kq-btn kq-btn-primary" id="kq-comb-retry-missed">🎯 Ôn lại ${summary.missedCompoundIds.length} từ chưa vững</button>` : ''}
            <button class="kq-btn kq-btn-soft" id="kq-comb-back-lobby">← Về Xưởng Kanji</button>
          </div>
        </section>
      `;

      container.querySelectorAll('[data-comb-speak]').forEach(btn => {
        btn.addEventListener('click', () => audioService.speakJapanese(btn.getAttribute('data-comb-speak')));
      });
      container.querySelector('#kq-comb-play-again')?.addEventListener('click', () => {
        session = null;
        finalSummary = null;
        startNewSession(summary.level, summary.difficulty);
      });
      container.querySelector('#kq-comb-retry-missed')?.addEventListener('click', () => {
        session = null;
        finalSummary = null;
        startNewSession(summary.level, 'easy', summary.missedCompoundIds);
      });
      container.querySelector('#kq-comb-back-lobby')?.addEventListener('click', () => {
        session = null;
        finalSummary = null;
        if (typeof onExitCallback === 'function') onExitCallback();
        else render(container, { level: currentLevel });
      });
    }

    function renderActiveStage(container) {
      const st = session.getState();
      const round = st.currentRound;
      const pct = Math.round(((st.roundIndex + (st.roundLocked ? 1 : 0)) / st.totalRounds) * 100);
      const hintsLeft = Math.max(0, st.maxHintsForRound - st.roundHintLevel);

      const slotsHtml = st.slotState.slots.map(s => {
        let stateCls = '';
        if (st.roundFeedback) {
          if (st.roundFeedback.isCorrect) stateCls = 'correct';
          else if (st.roundFeedback.status === 'wrong') stateCls = 'wrong';
          else if (st.roundFeedback.status === 'revealed') stateCls = 'filled';
        }
        return `
          <button
            type="button"
            class="kq-slot kq-comb-slot ${s.tile ? 'filled' : ''} ${stateCls}"
            data-comb-slot="${s.index}"
            ${st.roundLocked ? 'disabled' : ''}
            aria-label="Ô ghép ${s.index + 1}${s.tile ? `: ${s.tile.label}, chạm để gỡ` : ' đang trống'}"
          >${s.tile ? esc(s.tile.label) : '?'}</button>
        `;
      }).join('<span class="kq-comb-plus" aria-hidden="true">+</span>');

      const n5Furi = st.level === 'N5' ? globalThis.KanjiQuest?.N5Furigana : null;
      const tilesHtml = st.slotState.pool.map((t, idx) => {
        const rd = n5Furi ? n5Furi.getKanjiQuickReading(t.label) : '';
        return `
        <button
          type="button"
          class="kq-tile kq-comb-tile ${rd ? 'has-furi' : ''} ${t.used ? 'used' : ''} ${t.selected ? 'selected' : ''}"
          draggable="${!t.used && !st.roundLocked}"
          data-comb-tile="${esc(t.tileId)}"
          ${st.roundLocked ? 'disabled' : ''}
          aria-label="Ô Kanji ${esc(t.label)}${rd ? ` (${rd})` : ''}"
        >
          <span class="kq-tile-key" aria-hidden="true">${idx === 9 ? '0' : idx + 1}</span>
          <span>${esc(t.label)}</span>
          ${rd ? `<span class="kq-tile-furi">${esc(rd)}</span>` : ''}
        </button>
      `;
      }).join('');

      const hintBanner = st.roundHintLevel > 0 && !st.roundLocked
        ? `<div class="kq-feedback hint" style="margin-top:8px;">
             💡 ${esc(st.roundHintLevel === 1 ? round.hintStep1 : `${round.hintStep1} · ${round.hintStep2} (đã đặt chữ đầu tiên vào ô 1)`)}
           </div>`
        : '';

      const isLastRound = st.roundIndex + 1 >= st.totalRounds;
      const rw = getRescueWidget();
      const stageBannerHtml = rw ? rw.renderStageHtml({
        level: st.level,
        stageName: 'Kanji Combination',
        progress: st.solvedTotal / Math.max(1, st.totalRounds),
        stepLabel: `Ải ${st.roundIndex + 1}/${st.totalRounds}`,
        combo: st.combo,
        event: lastRescueEvent,
        eventKey: rescueEventSeq
      }) : '';

      container.innerHTML = `
        <section class="kq-comb-stage" id="kq-comb-stage" aria-label="Bàn chơi Kanji Combination">
          ${stageBannerHtml}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-pause-exit">← Lưu & Thoát</button>
            <div class="kq-comb-hud-mid">
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:4px;">
                <span>${st.level} · ${esc(st.difficultyConfig.label)} · Câu ${st.roundIndex + 1}/${st.totalRounds}</span>
                <span>Đã đúng: ${st.solvedTotal}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;">
                <div class="kq-bar-fill" style="transform:scaleX(${Math.max(0.05, pct / 100)});"></div>
              </div>
            </div>
            <span class="kq-badge ${st.combo >= 2 ? 'vermilion' : 'amber'}">🔥 ×${st.combo}</span>
          </div>

          <div class="kq-comb-prompt-card">
            <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <span class="kq-badge indigo">Ghép ${round.slotCount} ô Kanji</span>
              <span class="kq-badge amber">💡 Gợi ý còn: ${hintsLeft}/${st.maxHintsForRound}</span>
            </div>
            <div class="kq-comb-prompt-label">Tạo từ ghép tiếng Nhật có nghĩa:</div>
            <h2 class="kq-comb-prompt-meaning">"${esc(round.promptVi)}"</h2>
            <div class="kq-slot-row">${slotsHtml}</div>
            <div class="kq-comb-touch-tip">Chạm ô Kanji bên dưới hoặc kéo thả vào khay · Chạm ô trên khay để gỡ</div>
          </div>

          <div class="kq-tile-grid kq-comb-deck">${tilesHtml}</div>

          ${hintBanner}
          ${renderWordBreakdown(round, st.roundFeedback)}

          <div class="kq-comb-action-bar">
            ${st.roundLocked
              ? `<button type="button" class="kq-btn kq-btn-vermilion kq-comb-main-cta" id="kq-comb-next-btn" ${isActionBusy ? 'disabled' : ''}>
                   ${isLastRound ? 'Xem tổng kết & Nhận XP →' : 'Câu tiếp theo →'}
                 </button>`
              : `<div class="kq-comb-tool-btns">
                   <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-hint-btn" ${hintsLeft <= 0 ? 'disabled' : ''}>💡 Gợi ý (${hintsLeft})</button>
                   <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-undo-btn">↶ Hoàn tác</button>
                   <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-clear-btn">✕ Xóa</button>
                   ${st.roundWrongCount >= 1 ? `<button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-reveal-btn">👁 Xem đáp án</button>` : ''}
                 </div>
                 <button type="button" class="kq-btn kq-btn-primary kq-comb-main-cta" id="kq-comb-check-btn" ${!st.slotState.isComplete || isActionBusy ? 'disabled' : ''}>
                   Kiểm tra đáp án ✓
                 </button>`
            }
          </div>
        </section>
      `;

      if (rw) rw.bindStageToggle(container, () => renderActiveStage(container));

      // Bind HUD exit (auto-saves paused state)
      container.querySelector('#kq-comb-pause-exit')?.addEventListener('click', () => {
        savePausedIfActive();
        session = null;
        lastRescueEvent = 'idle';
        showToast('Đã lưu tiến độ vòng chơi! Bạn có thể tiếp tục bất cứ lúc nào.');
        if (typeof onExitCallback === 'function') onExitCallback();
        else render(container, { level: currentLevel });
      });

      // Bind tiles (Tap-to-Slot + Drag)
      container.querySelectorAll('[data-comb-tile]').forEach(el => {
        const tid = el.getAttribute('data-comb-tile');
        el.addEventListener('click', () => {
          lastRescueEvent = 'idle';
          session.tapTile(tid);
          savePausedIfActive();
          render(container, { level: currentLevel, onExit: onExitCallback });
        });
        el.addEventListener('dragstart', e => {
          if (e.dataTransfer) {
            e.dataTransfer.setData('text/plain', tid);
            e.dataTransfer.effectAllowed = 'move';
          }
        });
      });

      // Bind slots (Tap-to-Clear + Drop)
      container.querySelectorAll('[data-comb-slot]').forEach(el => {
        const idx = Number(el.getAttribute('data-comb-slot'));
        el.addEventListener('click', () => {
          lastRescueEvent = 'idle';
          session.tapSlot(idx);
          savePausedIfActive();
          render(container, { level: currentLevel, onExit: onExitCallback });
        });
        el.addEventListener('dragover', e => {
          e.preventDefault();
          el.classList.add('drag-over');
        });
        el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
        el.addEventListener('drop', e => {
          e.preventDefault();
          el.classList.remove('drag-over');
          const tid = e.dataTransfer?.getData('text/plain');
          if (tid) {
            lastRescueEvent = 'idle';
            session.dropTileInSlot(tid, idx);
            savePausedIfActive();
            render(container, { level: currentLevel, onExit: onExitCallback });
          }
        });
      });

      // Bind action bar
      container.querySelector('#kq-comb-hint-btn')?.addEventListener('click', () => {
        lastRescueEvent = 'idle';
        session.useHint();
        savePausedIfActive();
        render(container, { level: currentLevel, onExit: onExitCallback });
      });
      container.querySelector('#kq-comb-undo-btn')?.addEventListener('click', () => {
        lastRescueEvent = 'idle';
        session.undoLastSlot();
        savePausedIfActive();
        render(container, { level: currentLevel, onExit: onExitCallback });
      });
      container.querySelector('#kq-comb-clear-btn')?.addEventListener('click', () => {
        lastRescueEvent = 'idle';
        session.clearSlots();
        savePausedIfActive();
        render(container, { level: currentLevel, onExit: onExitCallback });
      });
      container.querySelector('#kq-comb-reveal-btn')?.addEventListener('click', () => {
        lastRescueEvent = 'fireball';
        rescueEventSeq++;
        session.revealAnswerAndSkip();
        audioService.speakJapanese(round.targetWord);
        savePausedIfActive();
        render(container, { level: currentLevel, onExit: onExitCallback });
      });
      container.querySelector('#kq-comb-check-btn')?.addEventListener('click', () => {
        if (isActionBusy) return;
        isActionBusy = true;
        try {
          const res = session.submitAnswer();
          lastRescueEvent = res.isCorrect ? 'hit' : 'fireball';
          rescueEventSeq++;
          if (res.isCorrect) audioService.speakJapanese(round.targetWord);
          savePausedIfActive();
        } finally {
          isActionBusy = false;
        }
        render(container, { level: currentLevel, onExit: onExitCallback });
      });
      container.querySelector('#kq-comb-next-btn')?.addEventListener('click', () => {
        if (isActionBusy) return;
        lastRescueEvent = 'idle';
        const nxt = session.nextRound();
        if (nxt.finished) finalizeCurrentSession();
        else savePausedIfActive();
        render(container, { level: currentLevel, onExit: onExitCallback });
      });
      container.querySelectorAll('[data-comb-speak]').forEach(btn => {
        btn.addEventListener('click', () => audioService.speakJapanese(btn.getAttribute('data-comb-speak')));
      });
    }

    async function renderLobby(container) {
      const [levelCompounds, allCompounds] = await Promise.all([
        vocabAdapter.getVerifiedCompounds(currentLevel),
        vocabAdapter.getVerifiedCompounds()
      ]);
      const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
      const stats = snap.combinationStats || {};
      const lvlStats = stats.byLevel?.[currentLevel] || { sessions: 0, solved: 0, rounds: 0, bestAccuracyPct: 0, masteredIds: [] };
      const masteredInLvl = (lvlStats.masteredIds || []).length;
      const lvlPct = levelCompounds.length ? Math.round((masteredInLvl / levelCompounds.length) * 100) : 0;
      const paused = snap.pausedCombination;

      const levelTabs = ['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => `
        <button type="button" class="kq-level-tab ${lvl === currentLevel ? 'active' : ''}" data-clobby-lvl="${lvl}">${lvl}</button>
      `).join('');

      const diffCards = ['easy', 'normal', 'hard'].map(dId => {
        const cfg = combinationEngine.DIFFICULTY_CONFIGS[dId];
        const eligibleCount = combinationEngine.filterCompoundsForDifficulty(levelCompounds, dId).length;
        const actualRounds = Math.min(cfg.roundCount, eligibleCount);
        return `
          <button type="button" class="kq-diff-card ${dId === selectedDifficulty ? 'selected' : ''}" data-clobby-diff="${dId}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="font-size:15px;">${esc(cfg.label)}</strong>
              <span class="kq-badge ${dId === 'hard' ? 'vermilion' : (dId === 'normal' ? 'indigo' : 'jade')}">×${cfg.xpMultiplier} XP</span>
            </div>
            <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:4px;">${esc(cfg.subtitle)}</div>
            <div style="font-size:11.5px;color:var(--ink-muted);margin-top:6px;font-weight:700;">
              Sẵn sàng: ${actualRounds} câu / ${eligibleCount} từ ghép ${currentLevel} xác minh
            </div>
          </button>
        `;
      }).join('');

      container.innerHTML = `
        <section class="kq-comb-stage" id="kq-comb-lobby" aria-label="Sảnh Kanji Combination Puzzle">
          <div class="kq-section-head">
            <div>
              <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-exit-workshop" style="margin-bottom:8px;">← Quay lại Xưởng Kanji</button>
              <div class="kq-area-eyebrow">MILESTONE 3.1 · GAME 1 / 6</div>
              <h2 class="kq-section-title" style="font-size:22px;margin-top:2px;">🧩 Kanji Combination Puzzle (${currentLevel})</h2>
              <p class="kq-section-sub">Ghép các ô Kanji vuông thành từ tiếng Nhật có nghĩa — 100% từ ${allCompounds.length} từ ghép đã xác minh trong kho dữ liệu.</p>
            </div>
            <div class="kq-level-tabs" role="tablist" aria-label="Chọn cấp độ Kanji Combination">${levelTabs}</div>
          </div>

          ${paused ? `
            <div class="kq-card-soft" style="border-color:var(--brand-amber);background:var(--state-hint-bg);margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <span class="kq-badge amber">⏸ VÒNG CHƠI ĐANG DỞ</span>
                <div style="font-weight:800;margin-top:4px;">${esc(paused.level)} · ${esc(combinationEngine.DIFFICULTY_CONFIGS[paused.difficulty]?.label || paused.difficulty)} · Câu ${(paused.roundIndex || 0) + 1}/${paused.rounds?.length || 0}</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-comb-resume-btn">▶ Tiếp tục ngay</button>
                <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-comb-discard-btn">Bỏ vòng cũ</button>
              </div>
            </div>
          ` : ''}

          <div class="kq-comb-stats-strip">
            <div class="kq-comb-stat-box">
              <div class="kq-comb-stat-val">${masteredInLvl}/${levelCompounds.length}</div>
              <div class="kq-comb-stat-lbl">Từ ghép ${currentLevel} thành thạo (${lvlPct}%)</div>
            </div>
            <div class="kq-comb-stat-box">
              <div class="kq-comb-stat-val">${stats.sessionsCompleted || 0}</div>
              <div class="kq-comb-stat-lbl">Số vòng đã hoàn thành</div>
            </div>
            <div class="kq-comb-stat-box">
              <div class="kq-comb-stat-val">${stats.bestAccuracyPct || 0}%</div>
              <div class="kq-comb-stat-lbl">Độ chính xác kỷ lục</div>
            </div>
            <div class="kq-comb-stat-box">
              <div class="kq-comb-stat-val">🔥 ${stats.bestCombo || 0}</div>
              <div class="kq-comb-stat-lbl">Chuỗi Combo cao nhất</div>
            </div>
          </div>

          <div style="font-size:13.5px;font-weight:800;margin:14px 0 8px;">Chọn độ khó thử thách:</div>
          <div class="kq-diff-grid">${diffCards}</div>

          <div class="kq-comb-actions" style="margin-top:16px;">
            <button type="button" class="kq-btn kq-btn-vermilion" id="kq-comb-start-btn" style="flex:1;min-width:220px;">
              ▶ Bắt đầu Kanji Combination (${currentLevel} · ${esc(combinationEngine.DIFFICULTY_CONFIGS[selectedDifficulty].label)})
            </button>
          </div>
        </section>
      `;

      container.querySelector('#kq-comb-exit-workshop')?.addEventListener('click', () => {
        if (typeof onExitCallback === 'function') onExitCallback();
      });
      container.querySelectorAll('[data-clobby-lvl]').forEach(btn => {
        btn.addEventListener('click', () => {
          currentLevel = btn.getAttribute('data-clobby-lvl');
          renderLobby(container);
        });
      });
      container.querySelectorAll('[data-clobby-diff]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedDifficulty = btn.getAttribute('data-clobby-diff');
          renderLobby(container);
        });
      });
      container.querySelector('#kq-comb-start-btn')?.addEventListener('click', () => {
        startNewSession(currentLevel, selectedDifficulty);
      });
      container.querySelector('#kq-comb-resume-btn')?.addEventListener('click', resumePausedSession);
      container.querySelector('#kq-comb-discard-btn')?.addEventListener('click', () => {
        clearPaused();
        renderLobby(container);
      });
    }

    async function render(container, opts = {}) {
      if (!container) return;
      currentHost = container;
      if (opts.onExit) onExitCallback = opts.onExit;
      if (opts.level && !session && !finalSummary) {
        currentLevel = String(opts.level).toUpperCase();
      }
      ensureKeyboardHandler();

      if (finalSummary) {
        renderSummary(container, finalSummary);
        return;
      }
      if (session && session.getState().status === 'active') {
        renderActiveStage(container);
        return;
      }
      await renderLobby(container);
    }

    return {
      render,
      startNewSession,
      resumePausedSession,
      savePausedIfActive,
      hasActiveSession: () => Boolean(session && session.getState().status === 'active'),
      getSession: () => session
    };
  }

  return { createKanjiCombinationView };
});
