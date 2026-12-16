/**
 * KANJI QUEST — Milestone 5: Interactive SRS Review Session UI
 * Runs inside HOME (zero extra top-level navigation tabs!) so players can review
 * due SRS mistakes (6-stage SM-2-lite: 4h → 1d → 3d → 7d → 14d → 30d) or warm-up
 * reinforcement cards from verified Kanji/Vocab data, earning idempotent `srs_review` XP.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.SrsReviewView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createSrsReviewView(ctx) {
    const {
      kanjiAdapter,
      vocabAdapter,
      playerSystemEngine,
      reviewEngine,
      rewardEngine,
      storage,
      audioService,
      refreshChrome,
      showToast
    } = ctx;

    let currentHost = null;
    let currentExit = null;
    let currentLevel = 'N5';
    let session = null;
    let summaryData = null;

    function persistReviewSummary(rew) {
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
          st.dailyOverlay.reviews += 1;
        }

        // Update 6-stage SRS schedule for every reviewed card
        st.srsItems = st.srsItems || {};
        (rew.outcomes || []).forEach(o => {
          st.srsItems[o.card.id] = reviewEngine.recordReview(st.srsItems[o.card.id], {
            entityId: o.card.id,
            skill: o.card.skill,
            level: o.card.level,
            label: `${o.card.promptFront} — ${o.card.answerBack}`,
            passed: o.remembered
          });
        });

        st.gameHistory = playerSystemEngine.appendGameHistory(st.gameHistory, {
          sessionKey: session.getState().sessionKey,
          area: 'home',
          mode: 'srs_review',
          title: `Ôn tập SRS thông minh (${currentLevel})`,
          level: currentLevel,
          solved: rew.rememberedCount,
          total: rew.total,
          accuracyPct: rew.accuracyPct,
          xpEarned: rew.grantedXp,
          coinsEarned: rew.coinsEarned
        });

        st.lastActivity = {
          area: 'home',
          level: currentLevel,
          title: `Ôn tập SRS (${rew.rememberedCount}/${rew.total} nhớ)`,
          subtitle: rew.grantedXp > 0 ? `+${rew.grantedXp} XP · +${rew.coinsEarned} Koban` : 'Đã cập nhật lịch SRS'
        };
        return st;
      });
      refreshChrome();
      if (rew.grantedXp > 0) showToast(`Hoàn thành SRS! +${rew.grantedXp} XP · +${rew.coinsEarned} Koban`);
    }

    function renderStage() {
      const st = session.getState();
      if (st.status === 'finished') {
        if (!summaryData) {
          const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
          summaryData = session.finalizeReward({
            currentTotalXp: snap.totalXp,
            claimedSessionKeys: snap.claimedSessionKeys
          });
          persistReviewSummary(summaryData);
        }
        const s = summaryData;
        currentHost.innerHTML = `
          <section class="kq-comb-stage" id="kq-srs-summary">
            <div class="kq-comb-summary-hero">
              <div style="font-size:44px;margin-bottom:6px;">🧠</div>
              <h2 style="margin:0;font-size:22px;font-weight:900;">Hoàn thành phiên Ôn tập SRS!</h2>
              <p style="margin:6px 0 0;color:var(--ink-secondary);font-size:13.5px;">
                Đã nhớ: ${s.rememberedCount}/${s.total} thẻ (${s.accuracyPct}%) · Quên/Lên lịch lại sau 4h: ${s.forgotCount}
              </p>
              <div class="kq-comb-reward-row">
                <span class="kq-badge indigo">⚡ +${s.grantedXp} XP</span>
                <span class="kq-badge amber">🪙 +${s.coinsEarned} Koban</span>
                <span class="kq-badge jade">📅 Đã cập nhật 6 bậc SRS</span>
              </div>
            </div>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px;">
              <button type="button" class="kq-btn kq-btn-vermilion" id="kq-srs-replay">🔄 Ôn thêm phiên mới</button>
              <button type="button" class="kq-btn kq-btn-soft" id="kq-srs-exit">← Về Trang chủ</button>
            </div>
          </section>
        `;
        currentHost.querySelector('#kq-srs-replay').addEventListener('click', () => start(currentLevel));
        currentHost.querySelector('#kq-srs-exit').addEventListener('click', () => { audioService.stop(); if (currentExit) currentExit(); });
        return;
      }

      const card = st.current;
      const pct = Math.round((st.index / st.total) * 100);
      const stageLabel = reviewEngine.STAGE_LABELS?.[card.stage] || `Bậc ${card.stage}`;
      const sourceBadge = card.source === 'srs_due'
        ? '<span class="kq-badge vermilion">⏰ Đến hạn SRS</span>'
        : card.source === 'legacy_mistake'
          ? '<span class="kq-badge amber">📒 Sổ sai cũ</span>'
          : '<span class="kq-badge jade">✨ Ôn củng cố</span>';

      currentHost.innerHTML = `
        <section class="kq-comb-stage" id="kq-srs-stage" aria-label="Phiên ôn tập SRS thông minh">
          <div class="kq-comb-hud">
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-srs-exit">← Trang chủ</button>
            <div class="kq-comb-hud-center">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:4px;">
                <span>🧠 Ôn tập SRS · Thẻ ${st.index + 1}/${st.total}</span>
                <span>Nhớ: ${st.rememberedCount} · 🔥×${st.combo}</span>
              </div>
              <div class="kq-bar-track" style="height:8px;"><div class="kq-bar-fill" style="transform:scaleX(${pct / 100});"></div></div>
            </div>
            <span class="kq-badge indigo">${esc(card.level)}</span>
          </div>

          <div class="kq-srs-card ${st.flipped ? 'flipped' : ''}" id="kq-srs-flashcard">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;width:100%;">
              ${sourceBadge}
              <span class="kq-badge indigo">${esc(stageLabel)}</span>
            </div>

            <div class="kq-srs-front">${esc(card.promptFront)}</div>

            ${card.speakText ? `<button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-srs-speak">🔊 Nghe phát âm</button>` : ''}

            ${st.flipped
              ? `<div class="kq-srs-back">
                   <div style="font-size:12px;font-weight:800;color:var(--ink-muted);margin-bottom:4px;">ĐÁP ÁN & Ý NGHĨA</div>
                   <div style="font-size:18px;font-weight:900;color:var(--brand-indigo);">${esc(card.answerBack)}</div>
                 </div>`
              : `<button type="button" class="kq-btn kq-btn-primary" id="kq-srs-flip-btn" style="margin-top:8px;">👁 Lật xem đáp án</button>`
            }
          </div>

          ${st.flipped ? `
            <div class="kq-srs-grade-row">
              <button type="button" class="kq-btn kq-btn-soft" id="kq-srs-forgot" style="flex:1;border-color:var(--brand-vermilion);color:var(--brand-vermilion);">
                ❌ Quên · Ôn lại sau 4 giờ
              </button>
              <button type="button" class="kq-btn kq-btn-vermilion" id="kq-srs-good" style="flex:1;">
                ✅ Đã nhớ · Lên bậc SRS tiếp theo
              </button>
            </div>
          ` : ''}
        </section>
      `;

      currentHost.querySelector('#kq-srs-exit').addEventListener('click', () => { audioService.stop(); if (currentExit) currentExit(); });
      const speakBtn = currentHost.querySelector('#kq-srs-speak');
      if (speakBtn) speakBtn.addEventListener('click', () => audioService.speakJapanese(card.speakText));
      const flipBtn = currentHost.querySelector('#kq-srs-flip-btn');
      if (flipBtn) flipBtn.addEventListener('click', () => { session.flipCard(); renderStage(); });
      const forgotBtn = currentHost.querySelector('#kq-srs-forgot');
      if (forgotBtn) forgotBtn.addEventListener('click', () => { session.gradeCurrent(false); renderStage(); });
      const goodBtn = currentHost.querySelector('#kq-srs-good');
      if (goodBtn) goodBtn.addEventListener('click', () => { session.gradeCurrent(true); renderStage(); });
    }

    async function start(level) {
      currentLevel = String(level || 'N5').toUpperCase();
      summaryData = null;
      audioService.stop();

      const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
      const [kanjiRes, vocabRes] = await Promise.all([
        kanjiAdapter.getByLevel(currentLevel),
        vocabAdapter.getByLevel(currentLevel)
      ]);

      const fallbackCards = [
        ...kanjiRes.items.slice(0, 4).map(k => ({
          id: k.id,
          skill: 'kanji',
          level: currentLevel,
          promptFront: k.char,
          answerBack: `${k.hanViet ? `[${k.hanViet}] ` : ''}${k.meaningVi}${k.onyomi.length ? ` · On: ${k.onyomi.join(', ')}` : ''}`,
          speakText: k.examples[0]?.word || k.char
        })),
        ...vocabRes.items.slice(0, 4).map(v => ({
          id: v.id,
          skill: 'vocab',
          level: currentLevel,
          promptFront: `${v.word} (${v.kana})`,
          answerBack: `${v.meaningVi}${v.hanViet ? ` [${v.hanViet}]` : ''}`,
          speakText: v.word
        }))
      ];

      const deck = playerSystemEngine.buildReviewDeck({ snapshot: snap, fallbackCards, limit: 6 });
      session = playerSystemEngine.createSrsReviewSession({ cards: deck });
      renderStage();
    }

    async function render(host, { level, onExit }) {
      currentHost = host;
      currentExit = onExit;
      await start(level);
    }

    return { render };
  }

  return { createSrsReviewView };
});
