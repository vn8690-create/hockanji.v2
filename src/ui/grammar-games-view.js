/**
 * KANJI QUEST — Milestone 4: Grammar Arena Interactive Game UI
 * Renders all 5 Grammar Arena game modes across N5–N1 strictly on clean examples:
 *  1. Sentence Builder (Tap-to-Slot + Drag & Drop + Keyboard Backspace)
 *  2. Particle Challenge (Verified particle selection + grammar breakdown)
 *  3. Grammar Quiz (Pattern ↔ Meaning + Furigana examples)
 *  4. Find the Mistake (Detect wrong particle/segment + see exact correction)
 *  5. Conversation Challenge (NPC situational dialogue + Japanese TTS)
 *
 * MANDATORY: Every single turn displays full Vietnamese grammar rule explanation + TTS audio.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.GrammarGamesView = api;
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
    builder: { icon: '🧱', title: '1. Sentence Builder · Ghép Câu Ngữ Pháp' },
    particle: { icon: '⚡', title: '2. Particle Challenge · Thử Thách Trợ Từ' },
    quiz: { icon: '📝', title: '3. Grammar Quiz · Trắc Nghiệm Mẫu Câu' },
    mistake: { icon: '🔍', title: '4. Find the Mistake · Tìm Lỗi Sai' },
    conversation: { icon: '💬', title: '5. Conversation Challenge · Hội Thoại' }
  });

  function createGrammarGamesView(ctx) {
    const {
      grammarAdapter,
      grammarGamesEngine,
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
    let summaryData = null;
    let keydownBound = false;
    let rescueEvent = 'idle';
    let rescueSeq = 0;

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
        }
        st.grammarGamesStats = st.grammarGamesStats || { sessionsCompleted: 0, byMode: {} };
        st.grammarGamesStats.sessionsCompleted = (st.grammarGamesStats.sessionsCompleted || 0) + 1;
        st.grammarGamesStats.byMode = st.grammarGamesStats.byMode || {};
        st.grammarGamesStats.byMode[modeKey] = (st.grammarGamesStats.byMode[modeKey] || 0) + 1;

        if (Array.isArray(rew.missedItems) && rew.missedItems.length > 0 && reviewEngine) {
          st.srsItems = st.srsItems || {};
          rew.missedItems.forEach(m => {
            if (!m.id) return;
            st.srsItems[m.id] = reviewEngine.recordReview(st.srsItems[m.id], {
              entityId: m.id,
              area: 'grammar',
              level: currentLevel,
              label: m.label,
              passed: false
            });
          });
        }

        if (ctx.playerSystemEngine) {
          st.gameHistory = ctx.playerSystemEngine.appendGameHistory(st.gameHistory, {
            sessionKey: session?.getState?.()?.sessionKey,
            area: 'grammar',
            mode: `grammar_${modeKey}`,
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
          area: 'grammar',
          level: currentLevel,
          title: `${MODE_META[modeKey]?.title || modeKey} (${currentLevel})`,
          subtitle: rew.grantedXp > 0 ? `+${rew.grantedXp} XP · +${rew.coinsEarned} Koban` : 'Đã hoàn thành vòng ngữ pháp'
        };
        return st;
      });
      refreshChrome();
      if (rew.grantedXp > 0) showToast(`+${rew.grantedXp} XP · +${rew.coinsEarned} Koban!`);
    }

    function renderGrammarExplanationCard(info, isCorrect, headlineMsg) {
      if (!info) return '';
      return `
        <div class="kq-feedback ${isCorrect ? 'correct' : 'wrong'}" style="margin-top:12px;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
            <div style="min-width:0;">
              <div style="font-weight:900;font-size:14px;margin-bottom:4px;">${esc(headlineMsg)}</div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                <span class="kq-badge indigo" style="font-family:var(--font-ja);">${esc(info.pattern)}</span>
                <strong style="font-size:13.5px;">${esc(info.meaningVi)}</strong>
              </div>
              <div style="font-size:12.5px;line-height:1.55;">${esc(info.explanationVi)}</div>
              ${info.exampleJaPlain ? `
                <div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,0,0,0.08);">
                  <div class="kq-grammar-ex-ja" style="font-size:14.5px;">${info.exampleJaHtml || esc(info.exampleJaPlain)}</div>
                  ${info.exampleVi ? `<div style="font-size:12.5px;opacity:0.86;margin-top:2px;">${esc(info.exampleVi)}</div>` : ''}
                </div>
              ` : ''}
            </div>
            ${info.exampleJaPlain
              ? `<button type="button" class="kq-icon-btn" style="width:36px;height:36px;flex-shrink:0;" data-gg-speak="${esc(info.exampleJaPlain)}" aria-label="Nghe câu chuẩn">🔊</button>`
              : ''
            }
          </div>
        </div>
      `;
    }

    function renderSummary() {
      const s = summaryData;
      const meta = MODE_META[activeMode] || { icon: '🎉', title: 'Grammar Arena' };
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
        <section class="kq-comb-stage" id="kq-grammar-summary">
          ${summaryBanner}
          <div class="kq-comb-summary-hero">
            <div style="font-size:44px;margin-bottom:6px;">${meta.icon}</div>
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
            <button type="button" class="kq-btn kq-btn-vermilion" id="kq-gg-replay">▶ Chơi vòng mới (${currentLevel})</button>
            <button type="button" class="kq-btn kq-btn-soft" id="kq-gg-exit">← Về Đấu trường Ngữ pháp</button>
          </div>
        </section>
      `;
      currentHost.querySelector('#kq-gg-replay').addEventListener('click', () => startMode(activeMode, currentLevel));
      currentHost.querySelector('#kq-gg-exit').addEventListener('click', () => { audioService.stop(); if (currentExit) currentExit(); });
    }

    function bindSpeakButtons() {
      currentHost.querySelectorAll('[data-gg-speak]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          audioService.speakJapanese(btn.getAttribute('data-gg-speak'));
        });
      });
    }

    /* ----- GAME 1: SENTENCE BUILDER UI ----- */
    function renderSentenceBuilder() {
      const st = session.getState();
      if (st.status === 'finished') {
        if (!summaryData) {
          const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
          summaryData = session.finalizeReward({ currentTotalXp: snap.totalXp, claimedSessionKeys: snap.claimedSessionKeys });
          persistReward(summaryData, 'builder');
        }
        renderSummary();
        return;
      }

      const n5Furi = currentLevel === 'N5' ? globalThis.KanjiQuest?.N5Furigana : null;
      const r = st.currentRound;
      const pct = Math.round(((st.roundIndex + (st.roundLocked ? 1 : 0)) / st.totalRounds) * 100);
      const sbBanner = renderRescueBanner({
        level: currentLevel,
        stageName: 'Sentence Builder',
        progress: st.solved / Math.max(1, st.totalRounds),
        stepLabel: `Ải ${st.roundIndex + 1}/${st.totalRounds}`,
        combo: st.combo,
        event: rescueEvent
      });

      currentHost.innerHTML = `
        <section class="kq-comb-stage" id="kq-grammar-builder-stage">
          ${sbBanner}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-gg-exit">← Ngữ pháp</button>
            <div class="kq-comb-hud-center">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:4px;">
                <span>🧱 Sentence Builder ${currentLevel} · Câu ${st.roundIndex + 1}/${st.totalRounds}</span>
                <span>Đúng: ${st.solved} · 🔥×${st.combo}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;"><div class="kq-bar-fill" style="transform:scaleX(${pct / 100});"></div></div>
            </div>
            <span class="kq-badge jade">Mẫu sạch ✓</span>
          </div>

          <div class="kq-comb-prompt-card" style="text-align:center;">
            <span class="kq-badge indigo" style="font-family:var(--font-ja);margin-bottom:8px;">${n5Furi ? n5Furi.annotatePlain(r.grammarInfo.pattern) : esc(r.grammarInfo.pattern)} · ${esc(r.grammarInfo.meaningVi)}</span>
            <div style="font-size:13px;color:var(--ink-secondary);margin-bottom:4px;">Ghép các mảnh tiếng Nhật thành câu có nghĩa:</div>
            <div style="font-size:18px;font-weight:900;color:var(--brand-indigo);">"${esc(r.grammarInfo.exampleVi)}"</div>

            <div class="kq-builder-slots" role="group" aria-label="Khung ghép câu tiếng Nhật">
              ${st.slotState.values.map((val, idx) => `
                <button type="button" class="kq-builder-slot ${val ? 'filled' : ''} ${st.roundLocked ? (st.feedback?.isCorrect ? 'is-ok' : 'is-revealed') : ''}" data-sb-slot="${idx}" ${st.roundLocked ? 'disabled' : ''}>
                  ${val ? (n5Furi ? n5Furi.annotatePlain(val) : esc(val)) : `<span style="opacity:0.45;font-size:12px;">${idx + 1}</span>`}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="kq-builder-pool" aria-label="Kho mảnh câu tiếng Nhật">
            ${st.slotState.pool.map(t => `
              <button type="button" class="kq-builder-chip ${t.used ? 'used' : ''}" draggable="${!t.used && !st.roundLocked}" data-sb-tile="${esc(t.tileId)}" ${st.roundLocked ? 'disabled' : ''}>
                ${n5Furi ? n5Furi.annotatePlain(t.label) : esc(t.label)}
              </button>
            `).join('')}
          </div>

          ${st.feedback ? renderGrammarExplanationCard(st.feedback.grammarInfo, st.feedback.isCorrect, st.feedback.message) : ''}

          <div class="kq-comb-actions" style="margin-top:14px;">
            ${st.roundLocked
              ? `<button type="button" class="kq-btn kq-btn-vermilion kq-comb-main-cta" id="kq-sb-next">${st.roundIndex + 1 >= st.totalRounds ? 'Tổng kết & Nhận XP →' : 'Câu tiếp theo →'}</button>`
              : `<div style="display:flex;gap:8px;flex-wrap:wrap;">
                   <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-sb-hint">💡 Gợi ý mảnh 1</button>
                   <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-sb-clear">✕ Xóa</button>
                   <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-sb-reveal">👁 Xem đáp án</button>
                 </div>
                 <button type="button" class="kq-btn kq-btn-primary kq-comb-main-cta" id="kq-sb-check" ${!st.slotState.isComplete ? 'disabled' : ''}>Kiểm tra câu ✓</button>`
            }
          </div>
        </section>
      `;

      bindRescueBanner(renderSentenceBuilder);
      currentHost.querySelector('#kq-gg-exit').addEventListener('click', () => { audioService.stop(); if (currentExit) currentExit(); });
      currentHost.querySelectorAll('[data-sb-tile]').forEach(btn => {
        const tid = btn.getAttribute('data-sb-tile');
        btn.addEventListener('click', () => { rescueEvent = 'idle'; session.tapTile(tid); renderSentenceBuilder(); });
        btn.addEventListener('dragstart', e => { e.dataTransfer?.setData('text/plain', tid); });
      });
      currentHost.querySelectorAll('[data-sb-slot]').forEach(btn => {
        const idx = Number(btn.getAttribute('data-sb-slot'));
        btn.addEventListener('click', () => { rescueEvent = 'idle'; session.tapSlot(idx); renderSentenceBuilder(); });
        btn.addEventListener('dragover', e => e.preventDefault());
        btn.addEventListener('drop', e => {
          e.preventDefault();
          const tid = e.dataTransfer?.getData('text/plain');
          if (tid) { rescueEvent = 'idle'; session.dropTile(tid, idx); renderSentenceBuilder(); }
        });
      });

      const hintBtn = currentHost.querySelector('#kq-sb-hint');
      if (hintBtn) hintBtn.addEventListener('click', () => { rescueEvent = 'idle'; session.useHint(); renderSentenceBuilder(); });
      const clearBtn = currentHost.querySelector('#kq-sb-clear');
      if (clearBtn) clearBtn.addEventListener('click', () => { rescueEvent = 'idle'; session.clearSlots(); renderSentenceBuilder(); });
      const revBtn = currentHost.querySelector('#kq-sb-reveal');
      if (revBtn) revBtn.addEventListener('click', () => { rescueEvent = 'fireball'; rescueSeq++; session.revealAndSkip(); audioService.speakJapanese(r.targetSentence); renderSentenceBuilder(); });
      const chkBtn = currentHost.querySelector('#kq-sb-check');
      if (chkBtn) chkBtn.addEventListener('click', () => {
        const res = session.submitAnswer();
        rescueEvent = res.isCorrect ? 'hit' : 'fireball';
        rescueSeq++;
        if (res.isCorrect) audioService.speakJapanese(r.targetSentence);
        renderSentenceBuilder();
      });
      const nxtBtn = currentHost.querySelector('#kq-sb-next');
      if (nxtBtn) nxtBtn.addEventListener('click', () => { rescueEvent = 'idle'; session.nextRound(); renderSentenceBuilder(); });
      bindSpeakButtons();
    }

    /* ----- GAMES 2/3/4/5: PARTICLE / QUIZ / MISTAKE / CONVERSATION UI ----- */
    function renderGrammarMcq() {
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

      const n5Furi = currentLevel === 'N5' ? globalThis.KanjiQuest?.N5Furigana : null;
      const q = st.current;
      const meta = MODE_META[activeMode];
      const pct = Math.round(((st.index + (st.locked ? 1 : 0)) / st.total) * 100);
      const isConv = activeMode === 'conversation';

      const isMistake = activeMode === 'mistake';
      const promptCard = isConv
        ? `<div class="kq-conv-card">
             <div class="kq-conv-speaker">
               <span class="kq-conv-avatar" aria-hidden="true">${q.speaker.emoji}</span>
               <div>
                 <div style="font-size:12px;font-weight:800;color:var(--brand-indigo);">${esc(q.speaker.name)}</div>
                 <div style="font-size:14.5px;font-weight:800;margin-top:2px;">${esc(q.situationVi)}</div>
               </div>
             </div>
             <div style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
               <span class="kq-badge amber">💡 ${n5Furi ? n5Furi.annotatePlain(q.targetPatternHint) : esc(q.targetPatternHint)}</span>
               <span style="font-size:12px;color:var(--ink-muted);font-weight:700;">Chọn câu trả lời tiếng Nhật tự nhiên nhất</span>
             </div>
           </div>`
        : isMistake
          ? `<div class="kq-comb-prompt-card" style="text-align:center;border:1.5px dashed rgba(217,74,56,0.45);background:linear-gradient(180deg, rgba(217,74,56,0.06), rgba(217,74,56,0.02));">
               <div class="kq-badge vermilion" style="margin-bottom:8px;">🚨 TÌM 1 ĐOẠN BỊ SAI · ${currentLevel} (Câu cố tình cài lỗi)</div>
               <div style="font-size:13px;font-weight:700;color:var(--ink-secondary);margin-bottom:8px;">Câu tiếng Nhật sau đang <strong>sai 1 chỗ</strong> — bấm chọn đúng <strong>1 đoạn bị sai</strong> ở dưới:</div>
               <div style="font-family:var(--font-ja);font-size:19px;font-weight:800;line-height:2;color:var(--ink-primary);">${n5Furi ? n5Furi.annotatePlain(q.displayJa) : esc(q.displayJa)}</div>
               ${q.translationVi ? `<div style="font-size:13px;color:var(--ink-secondary);margin-top:6px;">${esc(q.translationVi)}</div>` : ''}
             </div>`
          : `<div class="kq-comb-prompt-card" style="text-align:center;">
               <div class="kq-badge indigo" style="margin-bottom:8px;">${esc(meta.title)} · ${currentLevel}</div>
               <div style="font-size:13px;color:var(--ink-secondary);margin-bottom:8px;">${esc(q.prompt)}</div>
               <div style="font-family:var(--font-ja);font-size:21px;font-weight:800;line-height:1.9;color:var(--ink-primary);">${n5Furi ? n5Furi.annotatePlain(q.displayJa) : esc(q.displayJa)}</div>
               ${q.subJaHtml ? `<div class="kq-grammar-ex-ja" style="margin-top:8px;font-size:15px;color:var(--ink-secondary);">${n5Furi ? n5Furi.annotateHtml(q.subJaHtml) : q.subJaHtml}</div>` : ''}
               ${q.translationVi ? `<div style="font-size:13px;color:var(--ink-secondary);margin-top:6px;">${esc(q.translationVi)}</div>` : ''}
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
        <section class="kq-comb-stage" id="kq-grammar-${activeMode}-stage">
          ${mcqBanner}
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-gg-exit">← Ngữ pháp</button>
            <div class="kq-comb-hud-center">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:4px;">
                <span>${meta.icon} Câu ${st.index + 1}/${st.total}</span>
                <span>Đúng: ${st.correctCount} · 🔥×${st.combo}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;"><div class="kq-bar-fill" style="transform:scaleX(${pct / 100});"></div></div>
            </div>
            <span class="kq-badge jade">${currentLevel}</span>
          </div>

          ${promptCard}

          <div class="kq-option-list" style="margin-top:14px;">
            ${q.options.map((opt, idx) => {
              let cls = '';
              if (st.locked) {
                if (idx === q.answerIndex) cls = 'correct';
                else if (idx === st.selectedOption) cls = 'wrong';
              }
              return `<button type="button" class="kq-option-btn ${cls}" data-gg-opt="${idx}" ${st.locked ? 'disabled' : ''} style="font-family:var(--font-ja);">${idx + 1}. ${n5Furi ? n5Furi.annotatePlain(opt) : esc(opt)}</button>`;
            }).join('')}
          </div>

          ${st.feedback ? renderGrammarExplanationCard(
            st.feedback.grammarInfo,
            st.feedback.isCorrect,
            st.feedback.isCorrect ? `✅ Chính xác! ${st.feedback.reasonVi}` : `❌ Chưa đúng! ${st.feedback.reasonVi}`
          ) : ''}

          ${st.locked ? `
            <div style="display:flex;justify-content:flex-end;margin-top:14px;">
              <button type="button" class="kq-btn kq-btn-vermilion kq-comb-main-cta" id="kq-gg-next">
                ${st.index + 1 >= st.total ? 'Tổng kết & Nhận XP →' : 'Câu tiếp theo →'}
              </button>
            </div>
          ` : ''}
        </section>
      `;

      bindRescueBanner(renderGrammarMcq);
      currentHost.querySelector('#kq-gg-exit').addEventListener('click', () => { audioService.stop(); if (currentExit) currentExit(); });
      currentHost.querySelectorAll('[data-gg-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const res = session.selectOption(Number(btn.getAttribute('data-gg-opt')));
          rescueEvent = res?.isCorrect ? 'hit' : 'fireball';
          rescueSeq++;
          if (res?.grammarInfo?.exampleJaPlain) audioService.speakJapanese(res.grammarInfo.exampleJaPlain);
          renderGrammarMcq();
        });
      });
      const nextBtn = currentHost.querySelector('#kq-gg-next');
      if (nextBtn) nextBtn.addEventListener('click', () => { rescueEvent = 'idle'; session.next(); renderGrammarMcq(); });
      bindSpeakButtons();
    }

    function bindKeyboardOnce() {
      if (keydownBound || typeof document === 'undefined') return;
      keydownBound = true;
      document.addEventListener('keydown', e => {
        if (activeMode !== 'builder' || !session || !currentHost || !currentHost.isConnected) return;
        const st = session.getState();
        if (st.status !== 'active' || st.roundLocked) return;
        if (e.key === 'Backspace') {
          e.preventDefault();
          session.backspace();
          renderSentenceBuilder();
        }
      });
    }

    async function startMode(mode, level) {
      activeMode = mode;
      currentLevel = String(level || 'N5').toUpperCase();
      summaryData = null;
      rescueEvent = 'idle';
      rescueSeq++;
      audioService.stop();
      bindKeyboardOnce();

      const { items } = await grammarAdapter.getByLevel(currentLevel);

      if (mode === 'builder') {
        session = grammarGamesEngine.createSentenceBuilderSession({ level: currentLevel, grammarItems: items, count: 5 });
        renderSentenceBuilder();
      } else if (mode === 'particle') {
        session = grammarGamesEngine.createParticleChallengeSession({ level: currentLevel, grammarItems: items, count: 6 });
        renderGrammarMcq();
      } else if (mode === 'quiz') {
        session = grammarGamesEngine.createGrammarQuizSession({ level: currentLevel, grammarItems: items, count: 8 });
        renderGrammarMcq();
      } else if (mode === 'mistake') {
        session = grammarGamesEngine.createFindMistakeSession({ level: currentLevel, grammarItems: items, count: 6 });
        renderGrammarMcq();
      } else if (mode === 'conversation') {
        session = grammarGamesEngine.createConversationChallengeSession({ level: currentLevel, grammarItems: items, count: 6 });
        renderGrammarMcq();
      }
    }

    async function render(host, { mode, level, onExit }) {
      currentHost = host;
      currentExit = onExit;
      await startMode(mode, level);
    }

    return { render, getActiveMode: () => activeMode };
  }

  return { createGrammarGamesView };
});
