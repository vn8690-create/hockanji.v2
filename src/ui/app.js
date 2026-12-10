/**
 * KANJI QUEST — Main App Bootstrapper & 5-Area Router
 * Wires Content Engine, Game Engine, Services, Theme Toggle, Profile Modal, and 5 Area Views.
 */
(function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function bootKanjiQuest() {
    const KQ = window.KanjiQuest;
    if (!KQ) return;

    const registry = KQ.ContentRegistry.createRegistry();
    const kanjiAdapter = KQ.KanjiAdapter.createKanjiAdapter(registry);
    const vocabAdapter = KQ.VocabAdapter.createVocabAdapter(registry, kanjiAdapter);
    const grammarAdapter = KQ.GrammarAdapter.createGrammarAdapter(registry);
    const jlptAdapter = KQ.JLPTAdapter.createJLPTAdapter(registry);

    const storage = KQ.StorageService.createStorageService();
    const audioService = KQ.AudioService.createAudioService();
    const xpEngine = KQ.XPEngine;
    const rewardEngine = KQ.RewardEngine;
    const progressEngine = KQ.ProgressEngine;
    const reviewEngine = KQ.ReviewEngine;
    const questionEngine = KQ.QuestionEngine;
    const validationEngine = KQ.ValidationEngine;
    const dragDropEngine = KQ.DragDropEngine;

    const AREAS = ['home', 'kanji', 'vocabulary', 'grammar', 'challenge'];
    const AREA_LABELS = {
      home: 'Trang chủ · Bản đồ hành trình',
      kanji: 'Kanji Workshop · 6 Chế độ chơi',
      vocabulary: 'Vocabulary World · 5 Chế độ chơi',
      grammar: 'Grammar Arena · 5 Chế độ chơi',
      challenge: 'Thử thách · JLPT N5–N1 & Đọc hiểu'
    };

    let currentArea = 'home';

    function applyTheme(theme) {
      const clean = storage.setTheme(theme);
      document.documentElement.setAttribute('data-theme', clean);
      const label = clean === 'twilight' ? '☀️' : '🌙';
      document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
        btn.textContent = label;
        btn.setAttribute('aria-label', clean === 'twilight' ? 'Chuyển sang giao diện sáng Washi' : 'Chuyển sang giao diện tối Twilight');
      });
    }

    function showToast(message) {
      const root = document.getElementById('kq-toast-root');
      if (!root) return;
      const el = document.createElement('div');
      el.className = 'kq-toast';
      el.textContent = message;
      root.appendChild(el);
      setTimeout(() => el.remove(), 3200);
    }

    function refreshChrome() {
      const todayKey = rewardEngine.getDateKey();
      const snap = storage.getMergedSnapshot(todayKey);
      const lv = xpEngine.computeLevelState(snap.totalXp);

      const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };

      setText('kq-top-xp', `${lv.totalXp} XP`);
      setText('kq-top-streak', `${snap.streak}`);
      setText('kq-top-coin', `${snap.coins}`);
      setText('kq-top-level', `Lv.${lv.level}`);
      setText('kq-side-avatar', snap.profile.avatar);
      setText('kq-side-name', snap.profile.nickname);
      setText('kq-side-lv', `Lv.${lv.level} · ${lv.totalXp} XP`);
      const sideBar = document.getElementById('kq-side-xp-fill');
      if (sideBar) sideBar.style.transform = `scaleX(${Math.max(0.03, lv.percent / 100)})`;
    }

    function awardValidSessionXp({ actionType, accuracy, comboMax, sessionKey, questionsCompleted, level, area, title }) {
      const todayKey = rewardEngine.getDateKey();
      const snap = storage.getMergedSnapshot(todayKey);
      const evalRes = xpEngine.evaluateAward({
        currentTotalXp: snap.totalXp,
        actionType,
        accuracy,
        comboMax,
        sessionKey,
        completedValidly: true,
        claimedSessionKeys: snap.claimedSessionKeys
      });

      if (evalRes.grantedXp > 0) {
        const earnedCoins = rewardEngine.calculateCoinsForSession(evalRes.grantedXp, accuracy);
        const nextStreak = rewardEngine.evaluateStreak(snap.streakState);
        storage.updateShadow(st => {
          st.addedXp = (Number(st.addedXp) || 0) + evalRes.grantedXp;
          st.coins = (Number(st.coins) || 0) + earnedCoins;
          st.claimedSessionKeys = evalRes.nextClaimedKeys;
          st.streakOverride = nextStreak;
          if (st.dailyOverlay.date !== todayKey) {
            st.dailyOverlay = { date: todayKey, xp: 0, questions: 0, reviews: 0 };
          }
          st.dailyOverlay.xp += evalRes.grantedXp;
          st.dailyOverlay.questions += Number(questionsCompleted || 0);
          if (actionType === 'srs_review' || actionType === 'reading_lesson') {
            st.dailyOverlay.reviews += 1;
          }
          st.lastActivity = { area, level, title, subtitle: `Vừa hoàn thành (+${evalRes.grantedXp} XP)` };
          return st;
        });
        refreshChrome();
      }
      return evalRes;
    }

    function openProfileModal() {
      const backdrop = document.getElementById('kq-modal-backdrop');
      const card = document.getElementById('kq-modal-card');
      if (!backdrop || !card) return;
      const snap = storage.getMergedSnapshot(rewardEngine.getDateKey());
      const preview = storage.previewMigration();
      const issues = registry.getPendingVerificationIssues();
      const avatars = ['🦊', '🐼', '🐉', '🦉', '🐱', '⛩️'];

      card.innerHTML = `
        <div class="kq-section-head">
          <h2 class="kq-section-title">👤 Hồ sơ & An toàn Dữ liệu</h2>
          <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-modal-close">Đóng</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label style="display:block;font-size:12.5px;font-weight:800;margin-bottom:4px;">Tên hiển thị (Guest Offline)</label>
            <input class="kq-input" id="kq-prof-name" value="${esc(snap.profile.nickname)}" maxlength="30" />
          </div>
          <div>
            <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;">Chọn Avatar</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${avatars.map(av => `
                <button class="kq-icon-btn" data-pick-av="${av}" style="border-width:2px;${av === snap.profile.avatar ? 'border-color:var(--brand-vermilion);' : ''}">${av}</button>
              `).join('')}
            </div>
          </div>
          <div class="kq-card-soft" style="font-size:12.5px;">
            <strong>Trạng thái dữ liệu (Milestone 2):</strong><br/>
            • Chế độ: <strong>Guest Offline</strong> (chưa bật Supabase trong M2)<br/>
            • Khóa localStorage cũ phát hiện: <strong>${preview.legacyKeyCount} khóa</strong> (bảo toàn 100%, chưa migration phá hủy)<br/>
            • Danh sách lỗi học thuật chờ xác minh: <strong>${issues.length} mục</strong> (chỉ ghi nhận, không tự sửa JSON gốc)
          </div>
          <button class="kq-btn kq-btn-primary" id="kq-prof-save">Lưu hồ sơ (vào kq_v2_state)</button>
        </div>
      `;

      let chosenAvatar = snap.profile.avatar;
      card.querySelectorAll('[data-pick-av]').forEach(btn => {
        btn.addEventListener('click', () => {
          chosenAvatar = btn.getAttribute('data-pick-av');
          card.querySelectorAll('[data-pick-av]').forEach(b => b.style.borderColor = 'var(--border-subtle)');
          btn.style.borderColor = 'var(--brand-vermilion)';
        });
      });

      card.querySelector('#kq-modal-close').addEventListener('click', () => { backdrop.hidden = true; });
      card.querySelector('#kq-prof-save').addEventListener('click', () => {
        const nick = card.querySelector('#kq-prof-name').value.trim() || 'Lữ Khách Nhật Ngữ';
        storage.updateShadow(st => {
          st.profileOverride = { nickname: nick, avatar: chosenAvatar };
          return st;
        });
        backdrop.hidden = true;
        refreshChrome();
        if (currentArea === 'home') homeView.render(document.getElementById('kq-view-home'));
        showToast('Đã lưu hồ sơ (giữ nguyên dữ liệu localStorage cũ)!');
      });

      backdrop.hidden = false;
    }

    const combinationEngine = KQ.KanjiCombinationEngine;
    const kanjiGamesEngine = KQ.KanjiGamesEngine;
    const writingEngine = KQ.KanjiWritingEngine;
    const verifiedRadicals = KQ.VerifiedRadicals;
    const vocabGamesEngine = KQ.VocabGamesEngine;
    const grammarGamesEngine = KQ.GrammarGamesEngine;

    const sharedCtx = {
      registry,
      kanjiAdapter,
      vocabAdapter,
      grammarAdapter,
      jlptAdapter,
      verifiedRadicals,
      questionEngine,
      validationEngine,
      dragDropEngine,
      combinationEngine,
      kanjiGamesEngine,
      writingEngine,
      vocabGamesEngine,
      grammarGamesEngine,
      xpEngine,
      rewardEngine,
      progressEngine,
      reviewEngine,
      storage,
      audioService,
      awardValidSessionXp,
      showToast,
      refreshChrome,
      openProfileModal,
      navigateTo: (area, opts) => navigateTo(area, opts)
    };

    const kanjiCombinationView = KQ.KanjiCombinationView
      ? KQ.KanjiCombinationView.createKanjiCombinationView(sharedCtx)
      : null;
    const kanjiGamesView = KQ.KanjiGamesView
      ? KQ.KanjiGamesView.createKanjiGamesView(sharedCtx)
      : null;
    const kanjiWritingView = KQ.KanjiWritingView
      ? KQ.KanjiWritingView.createKanjiWritingView(sharedCtx)
      : null;
    const vocabGamesView = KQ.VocabGamesView
      ? KQ.VocabGamesView.createVocabGamesView(sharedCtx)
      : null;
    const grammarGamesView = KQ.GrammarGamesView
      ? KQ.GrammarGamesView.createGrammarGamesView(sharedCtx)
      : null;

    sharedCtx.kanjiCombinationView = kanjiCombinationView;
    sharedCtx.kanjiGamesView = kanjiGamesView;
    sharedCtx.kanjiWritingView = kanjiWritingView;
    sharedCtx.vocabGamesView = vocabGamesView;
    sharedCtx.grammarGamesView = grammarGamesView;

    const homeView = KQ.HomeView.createHomeView(sharedCtx);
    const kanjiView = KQ.KanjiView.createKanjiView(sharedCtx);
    const vocabView = KQ.VocabView.createVocabView(sharedCtx);
    const grammarView = KQ.GrammarView.createGrammarView(sharedCtx);
    const challengeView = KQ.ChallengeView.createChallengeView(sharedCtx);

    async function navigateTo(area, opts = {}) {
      const target = AREAS.includes(area) ? area : 'home';
      audioService.stop();
      if (target !== 'challenge') challengeView.stopExamTimer();
      if (target !== 'kanji') kanjiView.saveIfLeaving();

      currentArea = target;
      if (opts.level) {
        storage.updateShadow(st => { st.activeLevel = String(opts.level).toUpperCase(); return st; });
      }

      AREAS.forEach(a => {
        const sec = document.getElementById(`kq-view-${a}`);
        if (sec) sec.classList.toggle('active', a === target);
      });

      document.querySelectorAll('[data-area-nav]').forEach(btn => {
        const isActive = btn.getAttribute('data-area-nav') === target;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-current', isActive ? 'page' : 'false');
      });

      const ctxEl = document.getElementById('kq-topbar-context');
      if (ctxEl) ctxEl.textContent = AREA_LABELS[target];

      window.scrollTo({ top: 0, behavior: 'instant' });
      refreshChrome();

      const container = document.getElementById(`kq-view-${target}`);
      try {
        if (target === 'home') homeView.render(container);
        else if (target === 'kanji') await kanjiView.render(container, opts.level, { openMode: opts.mode });
        else if (target === 'vocabulary') await vocabView.render(container, opts.level, { openMode: opts.mode });
        else if (target === 'grammar') await grammarView.render(container, opts.level, { openMode: opts.mode });
        else if (target === 'challenge') await challengeView.render(container, opts.level);
      } catch (err) {
        if (container) {
          container.innerHTML = `<div class="kq-card"><h3>Không thể tải dữ liệu</h3><p>${esc(err.message)}</p></div>`;
        }
      }
    }

    // Bind navigation
    document.querySelectorAll('[data-area-nav]').forEach(btn => {
      btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-area-nav')));
    });

    // Bind theme toggle
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = storage.getTheme() === 'twilight' ? 'daylight' : 'twilight';
        applyTheme(next);
      });
    });

    // Bind sidebar profile trigger & modal backdrop close
    const sideProf = document.getElementById('kq-side-profile-btn');
    if (sideProf) sideProf.addEventListener('click', openProfileModal);
    const backdrop = document.getElementById('kq-modal-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    }
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && backdrop && !backdrop.hidden) backdrop.hidden = true;
    });

    // Auto-save active Kanji Combination session on page unload/reload
    window.addEventListener('beforeunload', () => {
      if (kanjiCombinationView) kanjiCombinationView.savePausedIfActive();
    });

    // Expose safe router handle for automated verification
    KQ.app = {
      navigateTo,
      applyTheme,
      storage,
      registry,
      kanjiCombinationView,
      kanjiGamesView,
      kanjiWritingView,
      vocabGamesView,
      grammarGamesView,
      getArea: () => currentArea
    };

    // Init
    applyTheme(storage.getTheme());
    const hashArea = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    navigateTo(AREAS.includes(hashArea) ? hashArea : 'home');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootKanjiQuest);
  } else {
    bootKanjiQuest();
  }
})();
