/**
 * KANJI QUEST — Milestone 5: Opt-in Supabase Cloud Sync Service (Offline-First & RLS-Safe)
 * STRICT SECURITY GUARANTEES:
 *  - Guest Offline Mode remains 100% functional without any Supabase config or sign-in.
 *  - Frontend ONLY accepts a publishable `anon` key — actively BLOCKS any `service_role` JWT!
 *  - Every read/write relies on user JWT + Postgres RLS (`auth.uid() = user_id`).
 *  - Non-destructive monotonic Guest -> Cloud merge (never lowers XP, streak, or loses completed lessons).
 *  - Zero external npm dependency (uses standard browser `fetch` against Supabase Auth & PostgREST).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.SupabaseSyncService = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function decodeJwtPayload(token) {
    try {
      const parts = String(token || '').split('.');
      if (parts.length !== 3) return null;
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      const jsonStr = typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
      return JSON.parse(jsonStr);
    } catch (_) {
      return null;
    }
  }

  /**
   * Security guard: refuses any Supabase key carrying `service_role` or `supabase_admin` claims.
   */
  function assertNotServiceRoleKey(key) {
    const raw = String(key || '').trim();
    if (!raw) throw new Error('Thiếu Supabase Publishable / Anon Key.');
    if (/service_role|sb_secret_/i.test(raw)) {
      throw new Error('CHẶN BẢO MẬT: Tuyệt đối không được đưa Supabase service_role / secret key lên frontend!');
    }
    const payload = decodeJwtPayload(raw);
    if (payload && (payload.role === 'service_role' || payload.role === 'supabase_admin')) {
      throw new Error('CHẶN BẢO MẬT: JWT này có quyền service_role! Chỉ cho phép dùng Anon/Publishable Key.');
    }
    return true;
  }

  function validateSupabaseUrl(url) {
    const clean = String(url || '').trim().replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9.-]+\.supabase\.co$/i.test(clean) && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean)) {
      throw new Error('URL Supabase không hợp lệ (ví dụ: https://xxxx.supabase.co).');
    }
    return clean;
  }

  /**
   * Non-destructive monotonic merge between Local Guest snapshot and Cloud Profile row.
   * Ensures logging in NEVER erases Guest XP, coins, streak, completed lessons, or SRS progress.
   */
  function mergeCloudAndLocalSnapshots(localSnap, cloudProfile = {}) {
    const local = localSnap || {};
    const cloud = cloudProfile || {};

    const mergedXp = Math.max(Number(local.totalXp || 0), Number(cloud.total_xp || 0));
    const mergedCoins = Math.max(Number(local.coins || 0), Number(cloud.coins || 0));
    const mergedStreak = Math.max(Number(local.streak || 0), Number(cloud.streak_count || 0));
    const mergedFreeze = Math.max(
      Number(local.streakState?.freezeTokens || 0),
      Number(cloud.freeze_tokens || 0)
    );

    const localLastDate = String(local.streakState?.lastDate || '');
    const cloudLastDate = String(cloud.streak_last_date || '');
    const mergedLastDate = localLastDate >= cloudLastDate ? localLastDate : cloudLastDate;

    const mergedAchievements = [...new Set([
      ...(local.claimedAchievements || []),
      ...(Array.isArray(cloud.claimed_achievements) ? cloud.claimed_achievements : [])
    ])];

    const mergedClaimedSessions = [...new Set([
      ...(local.claimedSessionKeys || []),
      ...(Array.isArray(cloud.claimed_session_keys) ? cloud.claimed_session_keys : [])
    ])].slice(-200);

    const mergedSrs = { ...(local.srsItems || {}) };
    if (cloud.srs_snapshot && typeof cloud.srs_snapshot === 'object') {
      for (const [id, cItem] of Object.entries(cloud.srs_snapshot)) {
        const lItem = mergedSrs[id];
        if (!lItem || Number(cItem?.lastReviewedAt || 0) > Number(lItem?.lastReviewedAt || 0)) {
          mergedSrs[id] = cItem;
        }
      }
    }

    return {
      nickname: local.profile?.nickname || cloud.nickname || 'Lữ Khách Nhật Ngữ',
      avatar: local.profile?.avatar || cloud.avatar || '🦊',
      total_xp: mergedXp,
      coins: mergedCoins,
      streak_count: mergedStreak,
      streak_last_date: mergedLastDate,
      freeze_tokens: mergedFreeze,
      active_level: local.activeLevel || cloud.active_level || 'N5',
      claimed_achievements: mergedAchievements,
      claimed_session_keys: mergedClaimedSessions,
      srs_snapshot: mergedSrs,
      updated_at: new Date().toISOString()
    };
  }

  /**
   * Exports non-sensitive portable JSON backup of `kq_v2_state` (never includes auth tokens).
   */
  function buildPortableBackup(shadowState) {
    const copy = { ...(shadowState || {}) };
    delete copy.supabaseAuth;
    return {
      format: 'kanji-quest-backup-v1',
      exportedAt: new Date().toISOString(),
      state: copy
    };
  }

  function parsePortableBackup(rawJson) {
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (!parsed || parsed.format !== 'kanji-quest-backup-v1' || !parsed.state || typeof parsed.state !== 'object') {
      throw new Error('File sao lưu không đúng định dạng Kanji Quest v1.');
    }
    const clean = { ...parsed.state };
    delete clean.supabaseAuth;
    return clean;
  }

  function createSupabaseSyncService({ storage, fetchImpl } = {}) {
    const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);

    function getStatus() {
      const shadow = storage ? storage.readKqShadowState() : {};
      const cfg = shadow.supabaseConfig || {};
      const auth = shadow.supabaseAuth || null;
      const configured = Boolean(cfg.url && cfg.anonKey);
      const signedIn = Boolean(configured && auth && auth.accessToken && auth.userId);
      return {
        mode: signedIn ? 'cloud_synced' : 'guest_offline',
        configured,
        signedIn,
        url: cfg.url || '',
        email: auth?.email || '',
        userId: auth?.userId || '',
        pendingQueueCount: (shadow.syncQueue || []).length,
        lastSyncedAt: shadow.lastSyncedAt || ''
      };
    }

    function configure({ url, anonKey }) {
      const cleanUrl = validateSupabaseUrl(url);
      assertNotServiceRoleKey(anonKey);
      storage.updateShadow(st => {
        st.supabaseConfig = { url: cleanUrl, anonKey: String(anonKey).trim() };
        return st;
      });
      return getStatus();
    }

    function clearConfig() {
      storage.updateShadow(st => {
        st.supabaseConfig = { url: '', anonKey: '' };
        st.supabaseAuth = null;
        return st;
      });
      return getStatus();
    }

    async function signInWithPassword({ email, password }) {
      const shadow = storage.readKqShadowState();
      const { url, anonKey } = shadow.supabaseConfig || {};
      if (!url || !anonKey) throw new Error('Hãy lưu URL và Anon Key Supabase trước khi đăng nhập.');
      assertNotServiceRoleKey(anonKey);
      if (!doFetch) throw new Error('Trình duyệt không hỗ trợ fetch.');

      const res = await doFetch(`${url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(email || '').trim(), password: String(password || '') })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.access_token || !data.user?.id) {
        throw new Error(data.error_description || data.msg || `Đăng nhập thất bại (HTTP ${res.status}).`);
      }

      storage.updateShadow(st => {
        st.supabaseAuth = {
          accessToken: data.access_token,
          refreshToken: data.refresh_token || '',
          userId: data.user.id,
          email: data.user.email || email
        };
        return st;
      });
      return getStatus();
    }

    function signOut() {
      storage.updateShadow(st => {
        st.supabaseAuth = null;
        return st;
      });
      return getStatus();
    }

    /**
     * Two-way RLS-scoped sync with `player_profiles` & `game_history` using the signed-in user's JWT.
     */
    async function syncNow(todayKey) {
      const shadow = storage.readKqShadowState();
      const { url, anonKey } = shadow.supabaseConfig || {};
      const auth = shadow.supabaseAuth;
      if (!url || !anonKey || !auth?.accessToken || !auth?.userId) {
        return { synced: false, reason: 'guest_offline_mode' };
      }
      assertNotServiceRoleKey(anonKey);
      if (!doFetch) throw new Error('Không có fetch API để đồng bộ.');

      const headers = {
        apikey: anonKey,
        Authorization: `Bearer ${auth.accessToken}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation'
      };

      // 1. Fetch existing cloud profile strictly filtered to auth.uid() (enforced by RLS)
      const getRes = await doFetch(`${url}/rest/v1/player_profiles?user_id=eq.${encodeURIComponent(auth.userId)}&select=*`, {
        method: 'GET',
        headers
      });
      if (!getRes.ok) {
        throw new Error(`Không đọc được player_profiles trên Supabase (HTTP ${getRes.status}). Hãy chạy SQL migration M5 trước.`);
      }
      const rows = await getRes.json().catch(() => []);
      const cloudRow = Array.isArray(rows) && rows[0] ? rows[0] : {};

      // 2. Monotonic merge local Guest + Cloud
      const localSnap = storage.getMergedSnapshot(todayKey);
      const merged = mergeCloudAndLocalSnapshots(localSnap, cloudRow);
      const payload = { user_id: auth.userId, ...merged };

      // 3. Upsert merged profile back to Supabase
      const upsertRes = await doFetch(`${url}/rest/v1/player_profiles`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      if (!upsertRes.ok) {
        throw new Error(`Không ghi được player_profiles (HTTP ${upsertRes.status}).`);
      }

      // 4. Apply merged values back into local shadow state without touching legacy keys
      const syncedAt = new Date().toISOString();
      storage.updateShadow(st => {
        const legacyXp = localSnap.legacyXp || 0;
        st.addedXp = Math.max(Number(st.addedXp || 0), Math.max(0, merged.total_xp - legacyXp));
        st.coins = Math.max(Number(st.coins || 0), merged.coins);
        st.streakOverride = {
          count: merged.streak_count,
          lastDate: merged.streak_last_date,
          freezeTokens: merged.freeze_tokens
        };
        st.claimedAchievements = merged.claimed_achievements;
        st.claimedSessionKeys = merged.claimed_session_keys;
        st.srsItems = merged.srs_snapshot;
        st.syncQueue = [];
        st.lastSyncedAt = syncedAt;
        return st;
      });

      return { synced: true, syncedAt, merged };
    }

    return {
      assertNotServiceRoleKey,
      validateSupabaseUrl,
      mergeCloudAndLocalSnapshots,
      buildPortableBackup,
      parsePortableBackup,
      getStatus,
      configure,
      clearConfig,
      signInWithPassword,
      signOut,
      syncNow
    };
  }

  return {
    assertNotServiceRoleKey,
    validateSupabaseUrl,
    mergeCloudAndLocalSnapshots,
    buildPortableBackup,
    parsePortableBackup,
    createSupabaseSyncService
  };
});
