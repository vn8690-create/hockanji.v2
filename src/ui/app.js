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
    const playerSystemEngine = KQ.PlayerSystemEngine;
    const supabaseSync = KQ.SupabaseSyncService
      ? KQ.SupabaseSyncService.createSupabaseSyncService({ storage })
      : null;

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

      const modePill = document.querySelector('.kq-guest-pill');
      if (modePill && supabaseSync) {
        const st = supabaseSync.getStatus();
        modePill.textContent = st.signedIn ? '☁️ Supabase Sync' : '🟢 Guest Offline';
      }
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
          if (playerSystemEngine) {
            st.gameHistory = playerSystemEngine.appendGameHistory(st.gameHistory, {
              sessionKey,
              area,
              mode: actionType,
              title,
              level,
              solved: Math.round((Number(accuracy) || 0) * Number(questionsCompleted || 0)),
              total: Number(questionsCompleted || 0),
              accuracyPct: Math.round((Number(accuracy) || 0) * 100),
              xpEarned: evalRes.grantedXp,
              coinsEarned: earnedCoins
            });
          }
          st.lastActivity = { area, level, title, subtitle: `Vừa hoàn thành (+${evalRes.grantedXp} XP)` };
          return st;
        });
        refreshChrome();
      }
      return evalRes;
    }

    function openProfileModal(initialTab = 'profile') {
      const backdrop = document.getElementById('kq-modal-backdrop');
      const card = document.getElementById('kq-modal-card');
      if (!backdrop || !card) return;
      let activeTab = ['profile', 'backup', 'supabase'].includes(initialTab) ? initialTab : 'profile';

      function renderModal() {
        const todayKey = rewardEngine.getDateKey();
        const snap = storage.getMergedSnapshot(todayKey);
        const lv = xpEngine.computeLevelState(snap.totalXp);
        const preview = storage.previewMigration();
        const issues = registry.getPendingVerificationIssues();
        const syncSt = supabaseSync ? supabaseSync.getStatus() : { configured: false, signedIn: false, url: '' };
        const avatars = ['🦊', '🐼', '🐉', '🦉', '🐱', '⛩️'];
        const freezeCount = snap.streakState.freezeTokens || 0;
        const freezeCost = playerSystemEngine ? playerSystemEngine.STREAK_FREEZE_COST : 60;
        const maxFreeze = playerSystemEngine ? playerSystemEngine.MAX_FREEZE_TOKENS : 3;

        let bodyHtml = '';
        if (activeTab === 'profile') {
          bodyHtml = `
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div>
                <label style="display:block;font-size:12.5px;font-weight:800;margin-bottom:4px;">Tên hiển thị</label>
                <input class="kq-input" id="kq-prof-name" value="${esc(snap.profile.nickname)}" maxlength="30" />
              </div>
              <div>
                <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;">Chọn Avatar</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${avatars.map(av => `
                    <button type="button" class="kq-icon-btn" data-pick-av="${av}" style="border-width:2px;${av === snap.profile.avatar ? 'border-color:var(--brand-vermilion);' : ''}">${av}</button>
                  `).join('')}
                </div>
              </div>
              <div class="kq-card-soft" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="font-size:13.5px;font-weight:900;">🛡️ Khiên giữ chuỗi (Streak Freeze): ${freezeCount}/${maxFreeze}</div>
                  <div style="font-size:12px;color:var(--ink-secondary);">Tự động bảo vệ chuỗi ngày học nếu lỡ quên học 1 ngày · Hiện có <strong>${snap.coins} Koban</strong></div>
                </div>
                <button type="button" class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-buy-freeze" ${freezeCount >= maxFreeze || snap.coins < freezeCost ? 'disabled' : ''}>
                  Đổi 1 Khiên (${freezeCost} 🪙)
                </button>
              </div>
              <div class="kq-card-soft" style="font-size:12.5px;">
                <strong>Trạng thái Người chơi (Milestone 5):</strong><br/>
                • Cấp độ: <strong>Lv.${lv.level} (${esc(lv.title)})</strong> · <strong>${lv.totalXp} XP</strong> · 🔥 ${snap.streak} ngày<br/>
                • Khóa localStorage cũ phát hiện: <strong>${preview.legacyKeyCount} khóa</strong> (bảo toàn 100%, không xóa)<br/>
                • Lỗi học thuật chờ xác minh: <strong>${issues.length} mục</strong> (không tự sửa 49 JSON gốc)
              </div>
              <button type="button" class="kq-btn kq-btn-primary" id="kq-prof-save">Lưu hồ sơ (vào kq_v2_state)</button>
            </div>
          `;
        } else if (activeTab === 'backup') {
          const hist = snap.gameHistory || [];
          bodyHtml = `
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div class="kq-card-soft" style="font-size:12.5px;">
                <strong>Sao lưu & Khôi phục Offline (Guest Mode):</strong><br/>
                Xuất toàn bộ tiến độ <code>kq_v2_state</code> (XP, Koban, SRS, Thành tích, Nhật ký — <em>không gồm token đăng nhập</em>) để chuyển thiết bị mà không cần tạo tài khoản.
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="kq-btn kq-btn-primary kq-btn-sm" id="kq-export-json">⬇ Tải file sao lưu JSON</button>
                <label class="kq-btn kq-btn-soft kq-btn-sm" style="cursor:pointer;">
                  ⬆ Khôi phục từ JSON
                  <input type="file" id="kq-import-json" accept="application/json" hidden />
                </label>
              </div>
              <div style="font-size:13px;font-weight:800;">📜 Nhật ký gần đây (${hist.length} phiên):</div>
              <div style="max-height:190px;overflow:auto;display:flex;flex-direction:column;gap:6px;">
                ${hist.length
                  ? hist.slice(0, 12).map(h => `
                      <div class="kq-history-row" style="padding:8px 10px;">
                        <span style="font-size:12.5px;font-weight:700;">${esc(h.title)} (${esc(h.level)})</span>
                        <span class="kq-badge indigo">+${h.xpEarned} XP</span>
                      </div>
                    `).join('')
                  : '<div style="font-size:12.5px;color:var(--ink-muted);">Chưa có lịch sử phiên chơi.</div>'
                }
              </div>
            </div>
          `;
        } else {
          bodyHtml = `
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div class="kq-card-soft" style="font-size:12.5px;">
                <strong>Đồng bộ Supabase (Opt-in · Bảo mật RLS):</strong><br/>
                • Trạng thái: <strong>${syncSt.signedIn ? `☁️ Đã đăng nhập (${esc(syncSt.email)})` : '🟢 Guest Offline (mặc định)'}</strong><br/>
                • Bảo mật: Chỉ chấp nhận <code>SUPABASE_ANON_KEY</code> (tự động <strong>CHẶN</strong> <code>service_role</code> key). Mỗi người dùng chỉ truy cập dữ liệu của chính mình (<code>auth.uid() = user_id</code>).<br/>
                • SQL Migration mẫu: <code>supabase/m5_player_system_migration.sql</code>${syncSt.lastSyncedAt ? `<br/>• Lần đồng bộ cuối: <strong>${esc(syncSt.lastSyncedAt)}</strong>` : ''}
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">Supabase Project URL</label>
                <input class="kq-input" id="kq-sb-url" placeholder="https://your-project.supabase.co" value="${esc(syncSt.url || '')}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">Supabase Publishable / Anon Key (KHÔNG dùng service_role)</label>
                <input class="kq-input" id="kq-sb-anon" type="password" placeholder="eyJhbGciOi... (anon key)" />
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-sb-save-cfg">Lưu cấu hình Anon</button>
                ${syncSt.configured ? `<button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-sb-clear-cfg">Xóa cấu hình</button>` : ''}
              </div>
              ${syncSt.signedIn
                ? `<div style="display:flex;gap:8px;flex-wrap:wrap;">
                     <button type="button" class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-sb-sync-now">☁️ Đồng bộ ngay</button>
                     <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-sb-signout">Đăng xuất (về Guest Offline)</button>
                   </div>`
                : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                     <input class="kq-input" id="kq-sb-email" type="email" placeholder="Email tài khoản" />
                     <input class="kq-input" id="kq-sb-pass" type="password" placeholder="Mật khẩu" />
                   </div>
                   <button type="button" class="kq-btn kq-btn-primary kq-btn-sm" id="kq-sb-signin" ${!syncSt.configured ? 'disabled' : ''}>Đăng nhập & Bật đồng bộ Cloud</button>`
              }
              <div id="kq-sb-msg" style="font-size:12.5px;font-weight:700;"></div>
            </div>
          `;
        }

        card.innerHTML = `
          <div class="kq-section-head" style="margin-bottom:10px;">
            <h2 class="kq-section-title">👤 Hồ sơ Người chơi & Đám mây</h2>
            <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-modal-close">Đóng</button>
          </div>
          <div class="kq-modal-tabs" role="tablist">
            <button type="button" class="kq-level-tab ${activeTab === 'profile' ? 'active' : ''}" data-mtab="profile" style="height:32px;font-size:12px;">Hồ sơ & Khiên</button>
            <button type="button" class="kq-level-tab ${activeTab === 'backup' ? 'active' : ''}" data-mtab="backup" style="height:32px;font-size:12px;">Nhật ký & Sao lưu</button>
            <button type="button" class="kq-level-tab ${activeTab === 'supabase' ? 'active' : ''}" data-mtab="supabase" style="height:32px;font-size:12px;">☁️ Supabase Sync</button>
          </div>
          ${bodyHtml}
        `;

        card.querySelector('#kq-modal-close').addEventListener('click', () => { backdrop.hidden = true; });
        card.querySelectorAll('[data-mtab]').forEach(btn => {
          btn.addEventListener('click', () => { activeTab = btn.getAttribute('data-mtab'); renderModal(); });
        });

        if (activeTab === 'profile') {
          let chosenAvatar = snap.profile.avatar;
          card.querySelectorAll('[data-pick-av]').forEach(btn => {
            btn.addEventListener('click', () => {
              chosenAvatar = btn.getAttribute('data-pick-av');
              card.querySelectorAll('[data-pick-av]').forEach(b => b.style.borderColor = 'var(--border-subtle)');
              btn.style.borderColor = 'var(--brand-vermilion)';
            });
          });
          const buyFreeze = card.querySelector('#kq-buy-freeze');
          if (buyFreeze && playerSystemEngine) {
            buyFreeze.addEventListener('click', () => {
              const cur = storage.getMergedSnapshot(todayKey);
              const res = playerSystemEngine.evaluateStreakFreezePurchase({
                currentCoins: cur.coins,
                currentFreezeTokens: cur.streakState.freezeTokens
              });
              if (res.ok) {
                storage.updateShadow(st => {
                  st.coins = res.nextCoins;
                  st.streakOverride = {
                    count: cur.streak,
                    lastDate: cur.streakState.lastDate,
                    freezeTokens: res.nextFreezeTokens
                  };
                  return st;
                });
                refreshChrome();
                if (currentArea === 'home') homeView.render(document.getElementById('kq-view-home'));
                showToast(`Đã đổi 1 Khiên giữ chuỗi (-${res.cost} Koban)!`);
                renderModal();
              }
            });
          }
          card.querySelector('#kq-prof-save').addEventListener('click', () => {
            const nick = card.querySelector('#kq-prof-name').value.trim() || 'Lữ Khách Nhật Ngữ';
            storage.updateShadow(st => {
              st.profileOverride = { nickname: nick, avatar: chosenAvatar };
              return st;
            });
            backdrop.hidden = true;
            refreshChrome();
            if (currentArea === 'home') homeView.render(document.getElementById('kq-view-home'));
            showToast('Đã lưu hồ sơ (bảo toàn 100% dữ liệu cũ)!');
          });
        } else if (activeTab === 'backup' && supabaseSync) {
          const expBtn = card.querySelector('#kq-export-json');
          if (expBtn) {
            expBtn.addEventListener('click', () => {
              const bundle = supabaseSync.buildPortableBackup(storage.readKqShadowState());
              const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `kanji-quest-backup-${todayKey}.json`;
              a.click();
              URL.revokeObjectURL(a.href);
              showToast('Đã tải file sao lưu JSON!');
            });
          }
          const impEl = card.querySelector('#kq-import-json');
          if (impEl) {
            impEl.addEventListener('change', async e => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const text = await file.text();
                const restored = supabaseSync.parsePortableBackup(text);
                storage.updateShadow(() => restored);
                refreshChrome();
                if (currentArea === 'home') homeView.render(document.getElementById('kq-view-home'));
                showToast('Khôi phục dữ liệu từ bản sao lưu thành công!');
                renderModal();
              } catch (err) {
                showToast(err.message);
              }
            });
          }
        } else if (activeTab === 'supabase' && supabaseSync) {
          const msgEl = card.querySelector('#kq-sb-msg');
          const setMsg = (txt, isErr = false) => {
            if (!msgEl) return;
            msgEl.style.color = isErr ? 'var(--brand-vermilion)' : 'var(--state-correct, #1F8A65)';
            msgEl.textContent = txt;
          };
          const saveCfg = card.querySelector('#kq-sb-save-cfg');
          if (saveCfg) {
            saveCfg.addEventListener('click', () => {
              try {
                supabaseSync.configure({
                  url: card.querySelector('#kq-sb-url').value,
                  anonKey: card.querySelector('#kq-sb-anon').value
                });
                showToast('Đã lưu cấu hình Supabase Anon Key an toàn!');
                renderModal();
              } catch (err) {
                setMsg(err.message, true);
              }
            });
          }
          const clearCfg = card.querySelector('#kq-sb-clear-cfg');
          if (clearCfg) {
            clearCfg.addEventListener('click', () => {
              supabaseSync.clearConfig();
              refreshChrome();
              renderModal();
            });
          }
          const signInBtn = card.querySelector('#kq-sb-signin');
          if (signInBtn) {
            signInBtn.addEventListener('click', async () => {
              try {
                setMsg('Đang đăng nhập Supabase...');
                await supabaseSync.signInWithPassword({
                  email: card.querySelector('#kq-sb-email').value,
                  password: card.querySelector('#kq-sb-pass').value
                });
                refreshChrome();
                if (currentArea === 'home') homeView.render(document.getElementById('kq-view-home'));
                renderModal();
              } catch (err) {
                setMsg(err.message, true);
              }
            });
          }
          const syncBtn = card.querySelector('#kq-sb-sync-now');
          if (syncBtn) {
            syncBtn.addEventListener('click', async () => {
              try {
                setMsg('Đang đồng bộ 2 chiều qua RLS...');
                await supabaseSync.syncNow(todayKey);
                refreshChrome();
                if (currentArea === 'home') homeView.render(document.getElementById('kq-view-home'));
                setMsg('☁️ Đồng bộ thành công!');
                renderModal();
              } catch (err) {
                setMsg(err.message, true);
              }
            });
          }
          const signOutBtn = card.querySelector('#kq-sb-signout');
          if (signOutBtn) {
            signOutBtn.addEventListener('click', () => {
              supabaseSync.signOut();
              refreshChrome();
              if (currentArea === 'home') homeView.render(document.getElementById('kq-view-home'));
              renderModal();
            });
          }
        }
      }

      renderModal();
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
      playerSystemEngine,
      supabaseSync,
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
    const srsReviewView = KQ.SrsReviewView
      ? KQ.SrsReviewView.createSrsReviewView(sharedCtx)
      : null;

    sharedCtx.kanjiCombinationView = kanjiCombinationView;
    sharedCtx.kanjiGamesView = kanjiGamesView;
    sharedCtx.kanjiWritingView = kanjiWritingView;
    sharedCtx.vocabGamesView = vocabGamesView;
    sharedCtx.grammarGamesView = grammarGamesView;
    sharedCtx.srsReviewView = srsReviewView;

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
        if (target === 'home') homeView.render(container, { openSrs: opts.openSrs });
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
    if (sideProf) sideProf.addEventListener('click', () => openProfileModal('profile'));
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
      openProfileModal,
      storage,
      registry,
      supabaseSync,
      kanjiCombinationView,
      kanjiGamesView,
      kanjiWritingView,
      vocabGamesView,
      grammarGamesView,
      srsReviewView,
      getArea: () => currentArea
    };

    // Init
    applyTheme(storage.getTheme());
    const hashArea = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    navigateTo(AREAS.includes(hashArea) ? hashArea : 'home');

    // Register offline PWA Service Worker cleanly on http/https (GitHub Pages & Android PWA)
    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      typeof window !== 'undefined' &&
      /^https?:$/.test(window.location.protocol)
    ) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootKanjiQuest);
  } else {
    bootKanjiQuest();
  }
})();
