/**
 * KANJI QUEST — Milestone 4: Vocabulary World Interactive Game UI
 * Renders all 5 Vocabulary World game modes across N5–N1:
 *  1. Match Word (Kanji/Kana ↔ Vietnamese meaning pairing)
 *  2. Listen & Choose (Audio-first TTS + speed 0.75×/0.9×/1.05× + Kana hint)
 *  3. Fill in the Blank (Real clozeJa on N5–N2; honest verified N1 context mode)
 *  4. Word Memory (12-card flip grid)
 *  5. Sentence Completion (Contextual example completion + translation)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.VocabGamesView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const MODE_META = Object.freeze({
    match: { icon: '🔗', title: '1. Match Word · Nối Từ Vựng' },
    listen: { icon: '🎧', title: '2. Listen & Choose · Nghe & Chọn' },
    fill: { icon: '✏️', title: '3. Fill in the Blank · Điền Khuyết' },
    memory: { icon: '🃏', title: '4. Word Memory · Lật Thẻ Từ Vựng' },
    complete: { icon: '💬', title: '5. Sentence Completion · Hoàn Thiện Câu' }
  });

  function createVocabGamesView(ctx) {
    const {
      vocabAdapter,
      vocabGamesEngine,
      storage,
      reviewEngine,
      rewardEngine,
      audioService,
      refreshChrome,
      showToast
    } = ctx;

    let currentHost = null;
    let currentExit = null;
    let activeMode = null;
    let currentLevel = 'N5';
    let session = null;
    let speechRate = 0.9;
    let summaryData = null;
    let rescueEvent = 'idle';
    let rescueSeq = 0;
    let memPeekSec = 0;
    let memPeeksLeft = 2;
    let memPeekTimer = null;

    function clearMemTimers() {
      if (memPeekTimer) { clearInterval(memPeekTimer); memPeekTimer = null; }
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
        if (activeMode === 'memory' && session && !summaryData) renderWordMemory();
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
      if (rw && currentHost) rw.bindStageToggle(currentHost, rerenderFn);
    }

    function persistReward(rew, modeKey) {
      const todayKey = rewardEngine.getDateKey();
      storage.updateShadow(st => {
        if (rew.grantedXp > 0) {
          st.addedXp = (Number(st.addedXp) || 0) + rew.grantedXp;
          st.coins = (Number(st.coins) || 0) + (rew.coinsEarned || 0);
          st.claimedSessionKeys = rew.nextClaimedKeys || st.claimedSessionKeys;
          st.streakOverride = rewardEngine.evaluateStreak(st.streakOverride);
          if (st.dailyOverlay.date !== todayKey) {
            st.dailyOverlay = { date: todayKey, xp: 0, questions: 0, reviews: 0 };
          }
          st.dailyOverlay.xp += rew.grantedXp;
          st.dailyOverlay.questions += Number(rew.total || 0);
          if (modeKey === 'listen') st.dailyOverlay.reviews += 1;
        }
        st.vocabGamesStats = st.vocabGamesStats || { sessionsCompleted: 0, byMode: {} };
        st.vocabGamesStats.sessionsCompleted = (st.vocabGamesStats.sessionsCompleted || 0) + 1;
        st.vocabGamesStats.byMode = st.vocabGamesStats.byMode || {};
        st.vocabGamesStats.byMode[modeKey] = (st.vocabGamesStats.byMode[modeKey] || 0) + 1;

        if (Array.isArray(rew.missedItems) && rew.missedItems.length > 0 && reviewEngine) {
          st.srsItems = st.srsItems || {};
          rew.missedItems.forEach(m => {
            if (!m.id) return;
            st.srsItems[m.id] = reviewEngine.recordReview(st.srsItems[m.id], {
              entityId: m.id,
              area: 'vocabulary',
              level: currentLevel,
              label: m.label,
              passed: false
            });
          });
        }

        if (ctx.playerSystemEngine) {
          st.gameHistory = ctx.playerSystemEngine.appendGameHistory(st.gameHistory, {
            sessionKey: session?.getState?.()?.sessionKey,
            area: 'vocabulary',
            mode: `vocab_${modeKey}`,
            title: `${MODE_META[modeKey]?.title || modeKey}`,
            level: currentLevel,
            solved: rew.solved || 0,
            total: rew.total || 0,
            accuracyPct: rew.accuracyPct || 0,
            xpEarned: rew.grantedXp || 0,
            coinsEarned: rew.coinsEarned || 0
          });
        }

        st.lastActivity = {
          area: 'vocabulary',
          level: currentLevel,
          title: `${MODE_META[modeKey]?.title || modeKey} (${currentLevel})`,
          subtitle: rew.grantedXp > 0 ? `+${rew.grantedXp} XP · +${rew.coinsEarned} Koban` : 'Đã hoàn thành vòng luyện tập'
        };
        return st;
      });
      refreshChrome();
      if (rew.grantedXp > 0) showToast(`+${rew.grantedXp} XP · +${rew.coinsEarned} Koban!`);
    }

    function renderWordBreakdownCard(info, isCorrect, extraMsg) {
      if (!info) return '';
      return `
        <div class="kq-feedback ${isCorrect ? 'correct' : 'wrong'}" style="margin-top:12px;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                <strong style="font-family:var(--font-ja);font-size:18px;">${esc(info.word)}</strong>
                <span style="font-family:var(--font-ja);font-weight:700;">(${esc(info.kana)})</span>
                <span class="kq-badge indigo">${esc(info.level)}</span>
                ${info.hanViet ? `<span class="kq-badge vermilion">${esc(info.hanViet)}</span>` : ''}
              </div>
              <div style="font-weight:800;font-size:14px;">${esc(info.meaningVi)}</div>
              ${extraMsg ? `<div style="font-size:12.5px;margin-top:3px;">${esc(extraMsg)}</div>` : ''}
              ${info.hasExample
                ? `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,0,0,0.08);font-size:13px;">
                     <div style="font-family:var(--font-ja);font-weight:700;">${esc(info.exampleJa)}</div>
                     ${info.exampleVi ? `<div style="opacity:0.86;margin-top:2px;">${esc(info.exampleVi)}</div>` : ''}
                   </div>`
                : ''
              }
            </div>
            <button type="button" class="kq-icon-btn" style="width:36px;height:36px;flex-shrink:0;" data-vg-speak="${esc(info.exampleJa || info.word)}" aria-label="Phát âm ví dụ">🔊</button>
          </div>
        </div>
      `;
    }

    function renderSummary() {
      const s = summaryData;
      const meta = MODE_META[activeMode] || { icon: '🎉', title: 'Vocabulary World' };
      const starRow = s.stars ? `<div style="font-size:24px;letter-spacing:4px;margin-bottom:4px;">${'⭐'.repeat(s.stars)}${'☆'.repeat(3 - s.stars)}</div>` : '';
      const summaryBanner = renderRescueBanner({
        level: currentLevel,
        stageName: meta.title.replace(/^\d+\.\s*/, ''),
        progress: 1,
        bossHpPct: 0,
        stepLabel: `${s.solved}/${s.total}`,
        combo: s.maxCombo,
        event: 'rescued'
      });
      currentHost.innerHTML = `
        <section class="kq-comb-stage" id="kq-vocab-summary">
          ${summaryBanner}
          <div class="kq-comb-summary-hero">
            <div style="font-size:44px;margin-bottom:6px;">${meta.icon}</div>
            ${starRow}
            <h2 style="margin:0;font-size:22px;font-weight:900;">Hoàn thành ${esc(meta.title)} (${currentLevel})!</h2>
            <p style="margin:6px 0 0;color:var(--ink-secondary);font-size:13.5px;">
              Đúng ${s.solved}/${s.total} · Chính xác ${s.accuracyPct}% · Combo cao nhất ×${s.maxCombo}
            </p>
            <div class="kq-comb-reward-row">
              <span class="kq-badge indigo">⚡ +${s.grantedXp} XP</span>
              <span class="kq-badge amber">🪙 +${s.coinsEarned} Koban</span>
              ${s.leveledUp ? `<span class="kq-badge jade">🎉 Lên cấp mới!</span>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px;">
            <button type="button" class="kq-btn kq-btn-vermilion" id="kq-vg-replay">▶ Chơi vòng mới (${currentLevel})</button>
            <button type="button" class="kq-btn kq-btn-soft" id="kq-vg-exit">← Về Thế giới Từ vựng</button>
          </div>
        </section>
      `;
      currentHost.querySelector('#kq-vg-replay').addEventListener('click', () => startMode(activeMode, currentLevel));
      currentHost.querySelector('#kq-vg-exit').addEventListener('click', () => { audioService.stop(); if (currentExit) currentExit(); });
    }

    function bindSpeakButtons() {
      currentHost.querySelectorAll('[data-vg-speak]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          audioService.speakJapanese(btn.getAttribute('data-vg-speak'), { rate: speechRate });
        });
      });
    }

    /* ----- GAME 1: MATCH WORD UI ----- */
    function renderMatchWord() {
      const st = session.getState();
      if (st.status === 'finished') {
        if (!summaryData) {
          const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
          summaryData = session.finalizeReward({ currentTotalXp: snap.totalXp, claimedSessionKeys: snap.claimedSessionKeys });
          persistReward(summaryData, 'match');
        }
        renderSummary();
        return;
      }

      const pct = Math.round((st.matchedCount / st.totalPairs) * 100);
      const matchBanner = renderRescueBanner({
        level: currentLevel,
        stageName: 'Match Word',
        progress: st.matchedCount / Math.max(1, st.totalPairs),
        stepLabel: `${st.matchedCount}/${st.totalPairs} cặp`,
        combo: st.combo,
        event: rescueEvent
      });
      currentHost.innerHTML = `
        <section class="kq-comb-stage" id="kq-vocab-match-stage">
          ${matchBanner}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-vg-exit">← Từ vựng</button>
            <div class="kq-comb-hud-center">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:4px;">
                <span>🔗 Match Word ${currentLevel} · ${st.matchedCount}/${st.totalPairs} cặp</span>
                <span>🔥×${st.combo} · Sai: ${st.mistakes}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;"><div class="kq-bar-fill" style="transform:scaleX(${pct / 100});"></div></div>
            </div>
            <span class="kq-badge indigo">${currentLevel}</span>
          </div>

          <p style="margin:0 0 12px;font-size:13px;color:var(--ink-secondary);font-weight:700;">
            Chạm 1 từ tiếng Nhật bên trái và chạm nghĩa tiếng Việt tương ứng bên phải:
          </p>

          <div class="kq-match-grid">
            <div class="kq-match-col" aria-label="Cột từ tiếng Nhật">
              ${st.leftCards.map(c => `
                <button type="button" class="kq-match-tile ${c.matched ? 'matched' : (c.selected ? 'selected' : '')}" data-match-left="${esc(c.cardId)}" ${c.matched ? 'disabled' : ''}>
                  <span style="font-family:var(--font-ja);font-size:18px;font-weight:900;">${esc(c.word)}</span>
                  <span style="font-family:var(--font-ja);font-size:12px;color:var(--ink-muted);">${esc(c.kana)}</span>
                </button>
              `).join('')}
            </div>
            <div class="kq-match-col" aria-label="Cột nghĩa tiếng Việt">
              ${st.rightCards.map(c => `
                <button type="button" class="kq-match-tile vi ${c.matched ? 'matched' : (c.selected ? 'selected' : '')}" data-match-right="${esc(c.cardId)}" ${c.matched ? 'disabled' : ''}>
                  <span style="font-size:13.5px;font-weight:800;">${esc(c.meaning)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          ${st.lastFeedback ? renderWordBreakdownCard(st.lastFeedback.wordInfo, st.lastFeedback.isCorrect, st.lastFeedback.message) : ''}
        </section>
      `;

      bindRescueBanner(renderMatchWord);
      currentHost.querySelector('#kq-vg-exit').addEventListener('click', () => { audioService.stop(); if (currentExit) currentExit(); });
      currentHost.querySelectorAll('[data-match-left]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cid = btn.getAttribute('data-match-left');
          const card = st.leftCards.find(c => c.cardId === cid);
          if (card) audioService.speakJapanese(card.word, { rate: speechRate });
          const res = session.selectLeft(cid);
          if (res?.action === 'matched') { rescueEvent = 'hit'; rescueSeq++; }
          else if (res?.action === 'mismatch') { rescueEvent = 'fireball'; rescueSeq++; }
          else { rescueEvent = 'idle'; }
          renderMatchWord();
        });
      });
      currentHost.querySelectorAll('[data-match-right]').forEach(btn => {
        btn.addEventListener('click', () => {
          const res = session.selectRight(btn.getAttribute('data-match-right'));
          if (res?.action === 'matched') { rescueEvent = 'hit'; rescueSeq++; }
          else if (res?.action === 'mismatch') { rescueEvent = 'fireball'; rescueSeq++; }
          else { rescueEvent = 'idle'; }
          renderMatchWord();
        });
      });
      bindSpeakButtons();
    }

    /* ----- GAME 2/3/5: LISTEN / FILL / SENTENCE COMPLETION UI ----- */
    function renderMcqVocab() {
      const st = session.getState();
      if (st.status === 'finished') {
        if (!summaryData) {
          const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
          summaryData = session.finalizeReward({ currentTotalXp: snap.totalXp, claimedSessionKeys: snap.claimedSessionKeys });
          persistReward(summaryData, activeMode);
        }
        renderSummary();
        return;
      }

      const q = st.current;
      const meta = MODE_META[activeMode];
      const pct = Math.round(((st.index + (st.locked ? 1 : 0)) / st.total) * 100);
      const isListen = activeMode === 'listen';

      const speedBar = isListen
        ? `<div class="kq-speed-pills" role="group" aria-label="Tốc độ đọc">
             ${[[0.75, '0.75× Chậm'], [0.9, '0.9× Chuẩn'], [1.05, '1.05× Nhanh']].map(([r, lbl]) => `
               <button type="button" class="kq-level-tab ${Math.abs(speechRate - r) < 0.01 ? 'active' : ''}" data-vg-rate="${r}" style="height:30px;font-size:11.5px;padding:0 10px;">${lbl}</button>
             `).join('')}
           </div>`
        : '';

      const n5Furi = currentLevel === 'N5' ? globalThis.KanjiQuest?.N5Furigana : null;
      const promptBody = isListen
        ? `<div class="kq-audio-hero">
             <button type="button" class="kq-audio-play-big" id="kq-listen-play" aria-label="Nghe phát âm tiếng Nhật">🔊</button>
             <div style="font-size:13.5px;font-weight:800;">Bấm loa để nghe phát âm tiếng Nhật (${currentLevel})</div>
             ${speedBar}
             ${st.hintRevealed
               ? `<div class="kq-badge amber" style="margin-top:4px;">💡 ${esc(q.hintText)}</div>`
               : `<button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-vg-hint" ${st.locked ? 'disabled' : ''}>💡 Hiện gợi ý Kana</button>`
             }
           </div>`
        : `<div class="kq-comb-prompt-card" style="text-align:center;">
             ${st.meta?.fallbackReason === 'no_raw_examples'
               ? `<div class="kq-badge amber" style="margin-bottom:8px;">ℹ️ Dữ liệu gốc N1 chưa có câu ví dụ — chế độ ngữ cảnh N1 xác minh</div>`
               : `<div class="kq-badge indigo" style="margin-bottom:8px;">${esc(meta.title)} · ${currentLevel}</div>`
             }
             <div style="font-size:13px;color:var(--ink-secondary);margin-bottom:8px;">${esc(q.prompt)}</div>
             <div style="font-family:var(--font-ja);font-size:21px;font-weight:800;line-height:1.85;color:var(--ink-primary);">${n5Furi ? n5Furi.annotatePlain(q.sentenceJa) : esc(q.sentenceJa)}</div>
             ${q.translationHint ? `<div style="font-size:13px;color:var(--ink-secondary);margin-top:6px;">${esc(q.translationHint)}</div>` : ''}
             <div style="margin-top:10px;">
               ${st.hintRevealed
                 ? `<span class="kq-badge amber">💡 ${esc(q.hintText)}</span>`
                 : `<button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-vg-hint" ${st.locked ? 'disabled' : ''}>💡 Gợi ý Kana / Nghĩa</button>`
               }
             </div>
           </div>`;

      const mcqBanner = renderRescueBanner({
        level: currentLevel,
        stageName: meta.title.replace(/^\d+\.\s*/, ''),
        progress: st.correctCount / Math.max(1, st.total),
        stepLabel: `Ải ${st.index + 1}/${st.total}`,
        combo: st.combo,
        event: rescueEvent
      });

      currentHost.innerHTML = `
        <section class="kq-comb-stage" id="kq-vocab-${activeMode}-stage">
          ${mcqBanner}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-vg-exit">← Từ vựng</button>
            <div class="kq-comb-hud-center">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:4px;">
                <span>${meta.icon} Câu ${st.index + 1}/${st.total}</span>
                <span>Đúng: ${st.correctCount} · 🔥×${st.combo}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;"><div class="kq-bar-fill" style="transform:scaleX(${pct / 100});"></div></div>
            </div>
            <span class="kq-badge jade">${currentLevel}</span>
          </div>

          ${promptBody}

          <div class="kq-option-list" style="margin-top:14px;">
            ${q.options.map((opt, idx) => {
              let cls = '';
              if (st.locked) {
                if (idx === q.answerIndex) cls = 'correct';
                else if (idx === st.selectedOption) cls = 'wrong';
              }
              const optHtml = n5Furi && (!isListen || st.locked) ? n5Furi.annotatePlain(opt) : esc(opt);
              return `<button type="button" class="kq-option-btn ${cls}" data-vg-opt="${idx}" ${st.locked ? 'disabled' : ''} style="font-family:var(--font-ja);">${idx + 1}. ${optHtml}</button>`;
            }).join('')}
          </div>

          ${st.feedback ? renderWordBreakdownCard(st.feedback.wordInfo, st.feedback.isCorrect, st.feedback.isCorrect ? 'Chính xác!' : `Đáp án đúng: ${q.options[q.answerIndex]}`) : ''}

          ${st.locked ? `
            <div style="display:flex;justify-content:flex-end;margin-top:14px;">
              <button type="button" class="kq-btn kq-btn-vermilion kq-comb-main-cta" id="kq-vg-next">
                ${st.index + 1 >= st.total ? 'Tổng kết & Nhận XP →' : 'Câu tiếp theo →'}
              </button>
            </div>
          ` : ''}
        </section>
      `;

      bindRescueBanner(renderMcqVocab);
      currentHost.querySelector('#kq-vg-exit').addEventListener('click', () => { audioService.stop(); if (currentExit) currentExit(); });
      const playBtn = currentHost.querySelector('#kq-listen-play');
      if (playBtn) {
        playBtn.addEventListener('click', () => audioService.speakJapanese(q.speakText, { rate: speechRate }));
      }
      currentHost.querySelectorAll('[data-vg-rate]').forEach(btn => {
        btn.addEventListener('click', () => {
          speechRate = Number(btn.getAttribute('data-vg-rate')) || 0.9;
          renderMcqVocab();
          if (isListen) audioService.speakJapanese(q.speakText, { rate: speechRate });
        });
      });
      const hintBtn = currentHost.querySelector('#kq-vg-hint');
      if (hintBtn) hintBtn.addEventListener('click', () => { rescueEvent = 'idle'; session.revealHint(); renderMcqVocab(); });

      currentHost.querySelectorAll('[data-vg-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const res = session.selectOption(Number(btn.getAttribute('data-vg-opt')));
          rescueEvent = res?.isCorrect ? 'hit' : 'fireball';
          rescueSeq++;
          audioService.speakJapanese(q.wordInfo.word, { rate: speechRate });
          renderMcqVocab();
        });
      });

      const nextBtn = currentHost.querySelector('#kq-vg-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          rescueEvent = 'idle';
          session.next();
          renderMcqVocab();
          const nxt = session.getState();
          if (isListen && nxt.status === 'active' && nxt.current) {
            audioService.speakJapanese(nxt.current.speakText, { rate: speechRate });
          }
        });
      }
      bindSpeakButtons();
    }

    /* ----- GAME 4: WORD MEMORY UI ----- */
    function renderWordMemory() {
      const st = session.getState();
      if (st.status === 'finished') {
        clearMemTimers();
        if (!summaryData) {
          const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
          summaryData = session.finalizeReward({ currentTotalXp: snap.totalXp, claimedSessionKeys: snap.claimedSessionKeys });
          persistReward(summaryData, 'memory');
        }
        renderSummary();
        return;
      }

      const isPeeking = memPeekSec > 0;
      const pct = Math.round((st.matchedCount / st.pairCount) * 100);
      const memBanner = renderRescueBanner({
        level: currentLevel,
        stageName: 'Word Memory',
        progress: st.matchedCount / Math.max(1, st.pairCount),
        stepLabel: `${st.matchedCount}/${st.pairCount} cặp`,
        combo: st.combo,
        event: rescueEvent
      });
      const guideBar = isPeeking
        ? `<div class="kq-mem-bar is-peeking">
             <span>👀 Ghi nhớ nhanh vị trí các cặp từ! Tự úp sau <strong>${memPeekSec}s</strong>...</span>
             <button type="button" class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-vmem-skip-peek">▶ Úp thẻ & Chơi ngay</button>
           </div>`
        : `<div class="kq-mem-bar">
             <span>🃏 Lật <strong>1 thẻ Xanh (Từ Nhật)</strong> + <strong>1 thẻ Cam (Nghĩa Việt)</strong> để ghép thành cặp!</span>
             <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-vmem-peek-btn" ${memPeeksLeft <= 0 ? 'disabled' : ''}>👁 Soi nhanh 2s (${memPeeksLeft})</button>
           </div>`;

      currentHost.innerHTML = `
        <section class="kq-comb-stage" id="kq-vocab-memory-stage">
          ${memBanner}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-vg-exit">← Từ vựng</button>
            <div class="kq-comb-hud-center">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:4px;">
                <span>🃏 Word Memory ${currentLevel} · ${st.matchedCount}/${st.pairCount} cặp</span>
                <span>Lượt: ${st.moves} · 🔥×${st.combo}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;"><div class="kq-bar-fill" style="transform:scaleX(${pct / 100});"></div></div>
            </div>
            <span class="kq-badge indigo">${currentLevel}</span>
          </div>

          ${guideBar}

          <div class="kq-mem-grid">
            ${st.cards.map(c => {
              const showFace = isPeeking || c.flipped || c.matched;
              const isWordSide = c.side === 'word';
              return `
                <button type="button" class="kq-mem-card ${c.matched ? 'matched' : (showFace ? 'flipped' : '')} ${isPeeking && !c.matched ? 'is-peeking' : ''} ${isWordSide ? '' : 'is-back-match'}" data-vmem-card="${esc(c.cardId)}" ${c.matched || isPeeking ? 'disabled' : ''}>
                  ${showFace
                    ? `<span style="font-family:${isWordSide ? 'var(--font-ja)' : 'var(--font-ui)'};font-size:${isWordSide ? '18px' : '12.5px'};font-weight:800;line-height:1.25;">${esc(c.text)}</span>
                       ${c.subtext ? `<span style="font-size:10.5px;opacity:0.75;margin-top:2px;">${esc(c.subtext)}</span>` : ''}`
                    : `<span>${isWordSide ? '語' : '🇻🇳'}</span><span class="kq-mem-back-lbl">${isWordSide ? 'Từ Nhật' : 'Nghĩa Việt'}</span>`
                  }
                </button>
              `;
            }).join('')}
          </div>

          ${st.lastMatchResult?.matched ? renderWordBreakdownCard(st.lastMatchResult.wordInfo, true, 'Ghép cặp chính xác!') : ''}
        </section>
      `;

      bindRescueBanner(renderWordMemory);
      currentHost.querySelector('#kq-vg-exit').addEventListener('click', () => { clearMemTimers(); audioService.stop(); if (currentExit) currentExit(); });
      currentHost.querySelector('#kq-vmem-skip-peek')?.addEventListener('click', () => { clearMemTimers(); memPeekSec = 0; renderWordMemory(); });
      currentHost.querySelector('#kq-vmem-peek-btn')?.addEventListener('click', () => {
        if (memPeeksLeft <= 0 || memPeekSec > 0) return;
        memPeeksLeft--;
        rescueEvent = 'idle';
        startMemPeek(2);
        renderWordMemory();
      });
      currentHost.querySelectorAll('[data-vmem-card]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (memPeekSec > 0) return;
          const res = session.flipCard(btn.getAttribute('data-vmem-card'));
          if (res.action === 'matched') { rescueEvent = 'hit'; rescueSeq++; }
          else if (res.action === 'mismatch') { rescueEvent = 'fireball'; rescueSeq++; }
          else { rescueEvent = 'idle'; }
          renderWordMemory();
          if (res.action === 'matched' && res.wordInfo) {
            audioService.speakJapanese(res.wordInfo.word, { rate: speechRate });
          } else if (res.action === 'mismatch') {
            setTimeout(() => {
              if (activeMode === 'memory' && session) {
                rescueEvent = 'idle';
                session.clearMismatch();
                renderWordMemory();
              }
            }, 850);
          }
        });
      });
      bindSpeakButtons();
    }

    async function startMode(mode, level) {
      clearMemTimers();
      activeMode = mode;
      currentLevel = String(level || 'N5').toUpperCase();
      summaryData = null;
      rescueEvent = 'idle';
      rescueSeq++;
      audioService.stop();
      const { items } = await vocabAdapter.getByLevel(currentLevel);

      if (mode === 'match') {
        session = vocabGamesEngine.createMatchWordSession({ level: currentLevel, vocabItems: items, pairCount: 6 });
        renderMatchWord();
      } else if (mode === 'listen') {
        session = vocabGamesEngine.createListenChooseSession({ level: currentLevel, vocabItems: items, count: 8 });
        renderMcqVocab();
        const st = session.getState();
        if (st.current) audioService.speakJapanese(st.current.speakText, { rate: speechRate });
      } else if (mode === 'fill') {
        session = vocabGamesEngine.createFillBlankSession({ level: currentLevel, vocabItems: items, count: 6 });
        renderMcqVocab();
      } else if (mode === 'memory') {
        session = vocabGamesEngine.createWordMemorySession({ level: currentLevel, vocabItems: items, pairCount: 6 });
        memPeeksLeft = 2;
        startMemPeek(4);
        renderWordMemory();
      } else if (mode === 'complete') {
        session = vocabGamesEngine.createSentenceCompletionSession({ level: currentLevel, vocabItems: items, count: 6 });
        renderMcqVocab();
      }
    }

    async function render(host, { mode, level, onExit }) {
      currentHost = host;
      currentExit = onExit;
      await startMode(mode, level);
    }

    return { render, getActiveMode: () => activeMode };
  }

  return { createVocabGamesView };
});
