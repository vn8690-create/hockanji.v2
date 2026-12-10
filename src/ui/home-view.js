/**
 * KANJI QUEST — Area 1: HOME View Controller
 * Renders RPG Player Hero, Level/XP/Streak, Continue Learning CTA,
 * Weakness Suggestion, Genuine Daily Quests, 5-Region Journey Map (N5–N1), and Achievements.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.HomeView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createHomeView(ctx) {
    const {
      registry,
      xpEngine,
      rewardEngine,
      progressEngine,
      reviewEngine,
      playerSystemEngine,
      srsReviewView,
      supabaseSync,
      storage,
      navigateTo,
      openProfileModal,
      refreshChrome,
      showToast
    } = ctx;

    let activeSrs = false;

    function formatShortTime(iso) {
      if (!iso) return '';
      try {
        const d = new Date(iso);
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} · ${d.getDate()}/${d.getMonth() + 1}`;
      } catch (_) {
        return '';
      }
    }

    function render(container, opts = {}) {
      if (!container) return;
      if (opts.openSrs !== undefined) activeSrs = Boolean(opts.openSrs);

      const todayKey = rewardEngine.getDateKey();
      const snap = storage.getMergedSnapshot(todayKey);

      if (activeSrs && srsReviewView) {
        container.innerHTML = `<div id="kq-srs-host"></div>`;
        srsReviewView.render(container.querySelector('#kq-srs-host'), {
          level: snap.activeLevel || 'N5',
          onExit: () => {
            activeSrs = false;
            render(container);
          }
        });
        return;
      }

      const lv = xpEngine.computeLevelState(snap.totalXp);
      const daily = rewardEngine.buildDailyQuests(snap.daily);
      const continueAction = progressEngine.resolveContinueLearning(snap);
      const weakness = reviewEngine.analyzeWeaknesses(snap);
      const regions = progressEngine.computeAllRegions(snap);
      const achievements = rewardEngine.evaluateAchievements(snap);
      const claimedDailySet = new Set(snap.claimedDailyQuests || []);
      const claimedAchSet = new Set(snap.claimedAchievements || []);
      const syncStatus = supabaseSync ? supabaseSync.getStatus() : { mode: 'guest_offline' };
      const modeLabel = syncStatus.signedIn ? '☁️ Đã đồng bộ Supabase' : '🟢 Chế độ Guest (Offline)';

      const regionCardsHtml = regions.map(r => {
        const meta = registry.LEVEL_REGIONS[r.level];
        const st = r.stages;
        return `
          <article class="kq-region-card" data-level="${r.level}">
            <div class="kq-region-top">
              <div>
                <span class="kq-region-pill">${r.level} · ${esc(meta.nameJa)}</span>
                <h3 class="kq-region-title" style="margin-top:8px;">${esc(meta.nameVi)}</h3>
                <div class="kq-region-ja">${esc(meta.subtitleVi)}</div>
              </div>
              <span class="kq-badge indigo">${r.overallPct}%</span>
            </div>
            <div class="kq-bar-track" aria-label="Tiến độ ${r.level}">
              <div class="kq-bar-fill" style="transform: scaleX(${r.overallPct / 100});"></div>
            </div>
            <div class="kq-stage-pills">
              <button class="kq-stage-btn" data-nav-area="kanji" data-nav-level="${r.level}">漢 Kanji ${st.kanji.done}/${st.kanji.total}</button>
              <button class="kq-stage-btn" data-nav-area="vocabulary" data-nav-level="${r.level}">語 Vựng ${st.vocab.done}/${st.vocab.total}</button>
              <button class="kq-stage-btn" data-nav-area="grammar" data-nav-level="${r.level}">文 Pháp ${st.grammar.done}/${st.grammar.total}</button>
              <button class="kq-stage-btn" data-nav-area="challenge" data-nav-level="${r.level}">📖 Đọc ${st.reading.done}/${st.reading.total}</button>
              <button class="kq-stage-btn" data-nav-area="challenge" data-nav-level="${r.level}">🏁 JLPT ${r.level}</button>
            </div>
          </article>
        `;
      }).join('');

      const questListHtml = daily.quests.map(q => {
        const claimKey = `${todayKey}:${q.id}`;
        const claimed = claimedDailySet.has(claimKey);
        const actionHtml = claimed
          ? `<span class="kq-badge jade">✓ Đã nhận</span>`
          : q.completed
            ? `<button type="button" class="kq-btn kq-btn-vermilion kq-btn-sm" data-claim-dq="${esc(q.id)}">Nhận +${q.rewardCoins} 🪙</button>`
            : `<span class="kq-badge amber">${Math.round((q.current / q.target) * 100)}%</span>`;
        return `
          <div class="kq-quest-item ${q.completed ? 'done' : ''}">
            <div class="kq-quest-icon" aria-hidden="true">${q.completed ? '✅' : q.icon}</div>
            <div class="kq-quest-body">
              <div class="kq-quest-name">${esc(q.title)}</div>
              <div class="kq-quest-prog">${q.current}/${q.target} · +${q.rewardCoins} Koban</div>
            </div>
            ${actionHtml}
          </div>
        `;
      }).join('');

      const achHtml = achievements.map(a => {
        const claimed = claimedAchSet.has(a.id);
        const badgeHtml = !a.unlocked
          ? `<span class="kq-badge" style="opacity:0.65;">+${a.coinReward} 🪙</span>`
          : claimed
            ? `<span class="kq-badge jade">✓ Đã nhận</span>`
            : `<button type="button" class="kq-btn kq-btn-vermilion kq-btn-sm" data-claim-ach="${esc(a.id)}" style="min-height:28px;padding:0 10px;font-size:11.5px;">Nhận +${a.coinReward} 🪙</button>`;
        return `
          <div class="kq-ach-card ${a.unlocked ? 'unlocked' : ''}">
            <div class="kq-ach-icon" aria-hidden="true">${a.icon}</div>
            <div style="min-width:0;flex:1;">
              <div style="font-size:13px;font-weight:800;">${esc(a.name)}</div>
              <div style="font-size:11.5px;color:var(--ink-muted);margin-bottom:4px;">${esc(a.desc)}</div>
              ${badgeHtml}
            </div>
          </div>
        `;
      }).join('');

      const recentHistory = (snap.gameHistory || []).slice(0, 6);
      const historyHtml = recentHistory.length > 0
        ? recentHistory.map(h => `
            <div class="kq-history-row">
              <div style="min-width:0;">
                <div style="font-size:13px;font-weight:800;">${esc(h.title)}</div>
                <div style="font-size:11.5px;color:var(--ink-muted);">${esc(h.level)} · Đúng ${h.solved}/${h.total} (${h.accuracyPct}%) · ${esc(formatShortTime(h.playedAt))}</div>
              </div>
              <div style="display:flex;gap:6px;flex-shrink:0;">
                <span class="kq-badge indigo">+${h.xpEarned} XP</span>
                ${h.coinsEarned > 0 ? `<span class="kq-badge amber">+${h.coinsEarned} 🪙</span>` : ''}
              </div>
            </div>
          `).join('')
        : `<div class="kq-card-soft" style="font-size:13px;color:var(--ink-secondary);">Chưa có phiên chơi nào trong nhật ký. Hoàn thành 1 màn Kanji, Từ vựng, Ngữ pháp hoặc Ôn tập SRS để ghi dấu hành trình!</div>`;

      container.innerHTML = `
        <section class="kq-home-hero" aria-label="Tổng quan nhân vật">
          <div class="kq-hero-grid">
            <div>
              <div class="kq-hero-player">
                <button class="kq-hero-avatar" id="kq-home-avatar-btn" title="Mở hồ sơ người chơi" aria-label="Mở hồ sơ người chơi">${esc(snap.profile.avatar)}</button>
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <h1 class="kq-hero-name">${esc(snap.profile.nickname)}</h1>
                    <span class="kq-badge amber" style="background:rgba(245,180,66,0.22);color:#FFD075;">Lv.${lv.level}</span>
                  </div>
                  <div class="kq-hero-title">${esc(lv.title)} · ${modeLabel}</div>
                </div>
              </div>
              <div class="kq-hero-xp-wrap">
                <div class="kq-hero-xp-meta">
                  <span>XP: ${lv.totalXp} · Cấp ${lv.level} (${lv.currentLevelXp}/${lv.nextLevelXp})</span>
                  <span>🔥 ${snap.streak} ngày · 🛡️ ${snap.streakState.freezeTokens || 0} Khiên · 🪙 ${snap.coins} Koban</span>
                </div>
                <div class="kq-hero-xp-bar">
                  <div class="kq-hero-xp-fill" style="transform: scaleX(${Math.max(0.03, lv.percent / 100)});"></div>
                </div>
              </div>
            </div>
            <div class="kq-hero-continue">
              <span class="kq-hero-continue-label">TIẾP TỤC HÀNH TRÌNH</span>
              <h2 class="kq-hero-continue-title">${esc(continueAction.title)}</h2>
              <p class="kq-hero-continue-sub">${esc(continueAction.subtitle)}</p>
              <button class="kq-btn kq-btn-vermilion" id="kq-continue-cta" data-nav-area="${continueAction.area}" data-nav-level="${continueAction.level}">
                ${esc(continueAction.ctaLabel)}
              </button>
            </div>
          </div>
        </section>

        <div class="kq-home-row">
          <section class="kq-card" aria-label="Nhiệm vụ hàng ngày">
            <div class="kq-section-head" style="margin-bottom:8px;">
              <div>
                <h2 class="kq-section-title">📜 Nhiệm vụ hàng ngày</h2>
                <p class="kq-section-sub">Hoàn thành mục tiêu thực tế & nhận thưởng Koban (1 lần/ngày)</p>
              </div>
              <span class="kq-badge ${daily.completedCount === daily.totalCount ? 'jade' : 'indigo'}">${daily.completedCount}/${daily.totalCount} (${daily.percent}%)</span>
            </div>
            <div class="kq-bar-track">
              <div class="kq-bar-fill amber" style="transform: scaleX(${daily.percent / 100});"></div>
            </div>
            <div class="kq-quest-list">${questListHtml}</div>
          </section>

          <section class="kq-card" aria-label="Ôn tập SRS & Gợi ý theo điểm yếu">
            <div class="kq-section-head">
              <div>
                <h2 class="kq-section-title">🧠 Ôn tập SRS & Điểm yếu</h2>
                <p class="kq-section-sub">Lịch lặp ngắt quãng 6 bậc (4h → 1d → 3d → 7d → 14d → 30d)</p>
              </div>
              <span class="kq-badge vermilion">${weakness.totalDueCount} cần ôn</span>
            </div>
            <div class="kq-card-soft" style="margin-bottom:14px;">
              <div style="font-size:15px;font-weight:800;margin-bottom:4px;">${esc(weakness.suggestion.title)}</div>
              <div style="font-size:13px;color:var(--ink-secondary);">${esc(weakness.suggestion.detail)}</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="kq-btn kq-btn-vermilion" id="kq-start-srs-btn">🧠 Ôn tập SRS ngay</button>
              <button class="kq-btn kq-btn-soft" id="kq-open-profile-btn">👤 Hồ sơ & Supabase</button>
            </div>
          </section>
        </div>

        <section style="margin-bottom:18px;" aria-label="Bản đồ hành trình 5 vùng N5 đến N1">
          <div class="kq-section-head">
            <div>
              <h2 class="kq-section-title">🗺️ Bản đồ hành trình JLPT N5 → N1</h2>
              <p class="kq-section-sub">791 Kanji duy nhất · 342 Từ vựng · 375 Mẫu ngữ pháp · 43 Bài đọc · 5 Cấp đề JLPT chuẩn</p>
            </div>
          </div>
          <div class="kq-region-map">${regionCardsHtml}</div>
        </section>

        <div class="kq-home-row" style="margin-bottom:18px;">
          <section class="kq-card" aria-label="Nhật ký phiêu lưu">
            <div class="kq-section-head">
              <div>
                <h2 class="kq-section-title">📜 Nhật ký phiêu lưu (Game History)</h2>
                <p class="kq-section-sub">Lịch sử các phiên luyện tập & thử thách gần đây</p>
              </div>
              <span class="kq-badge indigo">${(snap.gameHistory || []).length} phiên</span>
            </div>
            <div class="kq-history-list">${historyHtml}</div>
          </section>

          <section class="kq-card" aria-label="Thành tích và phần thưởng">
            <div class="kq-section-head">
              <div>
                <h2 class="kq-section-title">🏆 Thành tích & Phần thưởng</h2>
                <p class="kq-section-sub">Mở khóa tự động & nhận thưởng Koban (chống nhận trùng)</p>
              </div>
              <span class="kq-badge amber">${achievements.filter(a => a.unlocked).length}/${achievements.length} đã mở</span>
            </div>
            <div class="kq-ach-grid">${achHtml}</div>
          </section>
        </div>
      `;

      container.querySelectorAll('[data-nav-area]').forEach(btn => {
        btn.addEventListener('click', () => {
          const area = btn.getAttribute('data-nav-area');
          const level = btn.getAttribute('data-nav-level');
          navigateTo(area, { level });
        });
      });

      const srsBtn = container.querySelector('#kq-start-srs-btn');
      if (srsBtn) srsBtn.addEventListener('click', () => { activeSrs = true; render(container); });

      const avatarBtn = container.querySelector('#kq-home-avatar-btn');
      if (avatarBtn) avatarBtn.addEventListener('click', () => openProfileModal('profile'));
      const profileBtn = container.querySelector('#kq-open-profile-btn');
      if (profileBtn) profileBtn.addEventListener('click', () => openProfileModal('supabase'));

      // Claim Daily Quest reward (idempotent)
      container.querySelectorAll('[data-claim-dq]').forEach(btn => {
        btn.addEventListener('click', () => {
          const qId = btn.getAttribute('data-claim-dq');
          const freshSnap = storage.getMergedSnapshot(todayKey);
          const res = playerSystemEngine.evaluateDailyQuestClaim({
            dateKey: todayKey,
            questId: qId,
            dailyStats: freshSnap.daily,
            claimedDailyQuests: freshSnap.claimedDailyQuests
          });
          if (res.ok) {
            storage.updateShadow(st => {
              st.coins = (Number(st.coins) || 0) + res.coinsEarned;
              st.claimedDailyQuests = res.nextClaimedDailyQuests;
              return st;
            });
            refreshChrome();
            showToast(`Đã nhận thưởng nhiệm vụ hàng ngày: +${res.coinsEarned} Koban!`);
            render(container);
          }
        });
      });

      // Claim Achievement reward (idempotent)
      container.querySelectorAll('[data-claim-ach]').forEach(btn => {
        btn.addEventListener('click', () => {
          const achId = btn.getAttribute('data-claim-ach');
          const freshSnap = storage.getMergedSnapshot(todayKey);
          const res = playerSystemEngine.evaluateAchievementClaim({
            achievementId: achId,
            snapshot: freshSnap,
            claimedAchievements: freshSnap.claimedAchievements
          });
          if (res.ok) {
            storage.updateShadow(st => {
              st.coins = (Number(st.coins) || 0) + res.coinsEarned;
              st.claimedAchievements = res.nextClaimedAchievements;
              return st;
            });
            refreshChrome();
            showToast(`Nhận thưởng thành tích 「${res.achievement.name}」: +${res.coinsEarned} Koban!`);
            render(container);
          }
        });
      });
    }

    return { render };
  }

  return { createHomeView };
});
