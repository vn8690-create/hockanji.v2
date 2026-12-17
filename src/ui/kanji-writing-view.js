/**
 * KANJI QUEST — Milestone 3.5: Kanji Writing & Stroke Order UI Controller
 * Reuses & upgrades Hockanji V2's KanjiVG animation + 24-point handwriting scorer:
 *  - Unlocked across ALL JLPT levels N5–N1
 *  - Two modes: Guided Practice (with watermark & KanjiVG animation) & Blind Challenge
 *  - Zero layout thrashing: caches canvas bounding rect on pointerdown/resize
 *  - Per-stroke color feedback (green / amber / red) on canvas after grading
 *  - Idempotent XP award & non-destructive persistence in kq_v2_state
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.KanjiWritingView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createKanjiWritingView(ctx) {
    const {
      kanjiAdapter,
      writingEngine,
      xpEngine,
      rewardEngine,
      storage,
      audioService,
      refreshChrome,
      showToast
    } = ctx;

    let currentLevel = 'N5';
    let kanjiList = [];
    let currentIndex = 0;
    let blindMode = false;
    let showGuide = true;
    let guideOpacity = 18;
    let userStrokes = [];
    let activeStroke = null;
    let refPaths = [];
    let refPolylines = [];
    let lastGrade = null;
    let animTimer = null;
    let animStep = 0;
    let svgStatus = 'loading'; // 'loading' | 'ready' | 'offline'
    let cachedRect = null;
    let currentHost = null;
    let onExitCb = null;
    let sessionPassedCount = 0;
    let lastRescueEvent = 'idle';
    let rescueEventSeq = 0;

    function getRescueWidget() {
      return typeof globalThis !== 'undefined' ? globalThis.KanjiQuest?.RescueStageWidget : null;
    }

    function renderWritingRescueHtml() {
      const rw = getRescueWidget();
      if (!rw) return '';
      const goal = 5;
      const prog = Math.min(1, sessionPassedCount / goal);
      const evt = sessionPassedCount >= goal && lastRescueEvent === 'hit' ? 'rescued' : lastRescueEvent;
      return rw.renderStageHtml({
        level: currentLevel,
        stageName: 'Kanji Writing',
        progress: prog,
        stepLabel: `Đạt ${sessionPassedCount}/${goal} chữ`,
        combo: sessionPassedCount,
        event: evt,
        eventKey: rescueEventSeq,
        damageText: lastRescueEvent === 'hit' ? '✍️ -20 DMG!' : (lastRescueEvent === 'fireball' ? '🔥 Chưa đạt nét!' : '')
      });
    }

    function refreshWritingRescueSlot() {
      const slot = currentHost?.querySelector('#kq-writing-rescue-slot');
      const rw = getRescueWidget();
      if (!slot || !rw) return;
      slot.innerHTML = renderWritingRescueHtml();
      rw.bindStageToggle(slot, refreshWritingRescueSlot);
    }

    function stopAnim() {
      if (animTimer) {
        clearTimeout(animTimer);
        animTimer = null;
      }
    }

    function getCurrentKanji() {
      return kanjiList[currentIndex] || null;
    }

    function redrawCanvas(canvas) {
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 280;
      const cssH = canvas.clientHeight || 280;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.clearRect(0, 0, cssW, cssH);
      ctx2d.lineCap = 'round';
      ctx2d.lineJoin = 'round';
      ctx2d.lineWidth = Math.max(6, cssW * 0.026);

      const drawStroke = (pts, color) => {
        if (!pts || pts.length === 0) return;
        ctx2d.strokeStyle = color;
        ctx2d.fillStyle = color;
        if (pts.length === 1) {
          ctx2d.beginPath();
          ctx2d.arc(pts[0].x, pts[0].y, ctx2d.lineWidth * 0.5, 0, Math.PI * 2);
          ctx2d.fill();
          return;
        }
        ctx2d.beginPath();
        ctx2d.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx2d.lineTo(pts[i].x, pts[i].y);
        ctx2d.stroke();
      };

      userStrokes.forEach((s, idx) => {
        let col = '#1C2434';
        const fb = lastGrade?.perStrokeFeedback?.[idx];
        if (fb) {
          col = fb.status === 'good' ? '#14755B' : (fb.status === 'fair' ? '#C97A12' : '#BE3328');
        }
        drawStroke(s, col);
      });
      if (activeStroke) drawStroke(activeStroke, '#2B4C7E');
    }

    function playStrokeAnimation(stepByStep = false) {
      stopAnim();
      if (!refPaths.length) return;
      if (!stepByStep) {
        animStep = 0;
        refPaths.forEach(p => {
          const len = p.getTotalLength();
          p.style.transition = 'none';
          p.style.strokeDasharray = `${len}`;
          p.style.strokeDashoffset = `${len}`;
        });
      }

      const revealNext = () => {
        if (animStep >= refPaths.length) return;
        const p = refPaths[animStep];
        p.getBoundingClientRect();
        p.style.transition = 'stroke-dashoffset 0.48s ease';
        p.style.strokeDashoffset = '0';
        animStep++;
        if (!stepByStep && animStep < refPaths.length) {
          animTimer = setTimeout(revealNext, 540);
        }
      };
      revealNext();
    }

    async function mountKanjiVg(char, viewerEl) {
      stopAnim();
      refPaths = [];
      refPolylines = [];
      svgStatus = 'loading';
      if (!viewerEl) return;
      viewerEl.innerHTML = `<div style="font-size:12.5px;color:var(--ink-muted);">Đang nạp thứ tự nét KanjiVG...</div>`;

      const svgText = await writingEngine.fetchKanjiVgSvg(char);
      if (!svgText) {
        svgStatus = 'offline';
        viewerEl.innerHTML = `<div style="font-size:12.5px;color:var(--ink-muted);text-align:center;padding:12px;">Không tải được KanjiVG (offline).<br/>Bạn vẫn có thể tập viết tự do trên bảng!</div>`;
        return;
      }

      try {
        const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
        const svg = doc.querySelector('svg');
        if (!svg) throw new Error('Invalid SVG');
        svg.setAttribute('viewBox', '0 0 109 109');
        svg.style.width = '100%';
        svg.style.height = '100%';
        viewerEl.innerHTML = '';
        const imported = document.importNode(svg, true);
        viewerEl.appendChild(imported);

        refPaths = [...imported.querySelectorAll('path')];
        refPaths.forEach(p => {
          p.style.stroke = '#1C2434';
          p.style.strokeWidth = '3.6';
          p.style.fill = 'none';
        });
        imported.querySelectorAll('text').forEach(t => {
          t.style.fill = '#D94E3B';
          t.style.fontSize = '8px';
          t.style.fontWeight = '800';
        });
        refPolylines = refPaths.map(p => writingEngine.sampleSvgPathElement(p, writingEngine.SAMPLE_POINTS));
        svgStatus = 'ready';
        const countEl = currentHost?.querySelector('#kq-write-stroke-count');
        if (countEl) countEl.textContent = `${refPaths.length} nét chuẩn`;
      } catch (_) {
        svgStatus = 'offline';
        viewerEl.innerHTML = `<div style="font-size:12.5px;color:var(--ink-muted);">Lỗi phân tích SVG KanjiVG.</div>`;
      }
    }

    function gradeCurrentDrawing(canvas) {
      const k = getCurrentKanji();
      if (!k) return;
      const grade = writingEngine.scoreHandwriting(userStrokes, refPolylines);
      lastGrade = grade;
      redrawCanvas(canvas);

      if (grade.passed) {
        const todayKey = rewardEngine.getDateKey();
        const snap = storage.getMergedSnapshot(todayKey);
        const sessionKey = `writing:${k.id}`;
        const xpEval = xpEngine.evaluateAward({
          currentTotalXp: snap.totalXp,
          actionType: 'kanji_writing',
          accuracy: Math.max(0.65, grade.score / 100),
          sessionKey,
          completedValidly: true,
          claimedSessionKeys: snap.claimedSessionKeys
        });

        storage.updateShadow(st => {
          const set = new Set(st.extraWrittenKanji || []);
          set.add(k.char);
          st.extraWrittenKanji = [...set];
          st.kanjiGamesStats.writingPassed = (st.kanjiGamesStats.writingPassed || 0) + 1;
          if (xpEval.grantedXp > 0) {
            const coins = rewardEngine.calculateCoinsForSession(xpEval.grantedXp, grade.score / 100);
            st.addedXp = (Number(st.addedXp) || 0) + xpEval.grantedXp;
            st.coins = (Number(st.coins) || 0) + coins;
            st.claimedSessionKeys = xpEval.nextClaimedKeys;
            st.streakOverride = rewardEngine.evaluateStreak(snap.streakState);
            if (st.dailyOverlay.date !== todayKey) st.dailyOverlay = { date: todayKey, xp: 0, questions: 0, reviews: 0 };
            st.dailyOverlay.xp += xpEval.grantedXp;
            st.dailyOverlay.questions += 1;
          }
          return st;
        });
        refreshChrome();
        if (xpEval.grantedXp > 0) showToast(`✍️ Viết đạt ${grade.score}/100! +${xpEval.grantedXp} XP`);
      }

      const fbBox = currentHost?.querySelector('#kq-write-grade-box');
      if (fbBox) {
        fbBox.innerHTML = `<div class="kq-feedback ${grade.passed ? 'correct' : 'wrong'}">${esc(grade.summaryVi)}</div>`;
      }
      if (grade.passed) {
        sessionPassedCount += 1;
        lastRescueEvent = 'hit';
      } else {
        lastRescueEvent = 'fireball';
      }
      rescueEventSeq += 1;
      refreshWritingRescueSlot();

      if (blindMode) {
        const box = currentHost?.querySelector('#kq-write-ref-box');
        if (box) box.classList.remove('is-blind');
      }
    }

    function bindCanvas(canvas) {
      if (!canvas) return;
      redrawCanvas(canvas);

      const getLocalPt = e => {
        if (!cachedRect) cachedRect = canvas.getBoundingClientRect();
        return { x: e.clientX - cachedRect.left, y: e.clientY - cachedRect.top };
      };

      canvas.addEventListener('pointerdown', e => {
        e.preventDefault();
        cachedRect = canvas.getBoundingClientRect();
        lastGrade = null;
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
        activeStroke = [getLocalPt(e)];
        redrawCanvas(canvas);
      });

      canvas.addEventListener('pointermove', e => {
        if (!activeStroke) return;
        e.preventDefault();
        const pt = getLocalPt(e);
        const prev = activeStroke[activeStroke.length - 1];
        if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.5) {
          activeStroke.push(pt);
          redrawCanvas(canvas);
        }
      });

      const finishStroke = () => {
        if (!activeStroke) return;
        userStrokes.push(activeStroke);
        activeStroke = null;
        redrawCanvas(canvas);
        const scEl = currentHost?.querySelector('#kq-write-user-strokes');
        if (scEl) scEl.textContent = `${userStrokes.length} nét đã viết`;
      };

      canvas.addEventListener('pointerup', finishStroke);
      canvas.addEventListener('pointercancel', finishStroke);
    }

    async function render(container, opts = {}) {
      if (!container) return;
      currentHost = container;
      if (opts.onExit) onExitCb = opts.onExit;
      if (opts.level) {
        const nextLvl = String(opts.level).toUpperCase();
        if (nextLvl !== currentLevel || kanjiList.length === 0) {
          currentLevel = nextLvl;
          const res = await kanjiAdapter.getByLevel(currentLevel);
          kanjiList = res.items;
          currentIndex = 0;
        }
      } else if (kanjiList.length === 0) {
        const res = await kanjiAdapter.getByLevel(currentLevel);
        kanjiList = res.items;
      }

      userStrokes = [];
      activeStroke = null;
      lastGrade = null;
      cachedRect = null;
      lastRescueEvent = 'idle';

      const k = getCurrentKanji();
      if (!k) {
        container.innerHTML = `<div class="kq-card">Không tìm thấy Kanji cho cấp ${currentLevel}.</div>`;
        return;
      }

      const snap = storage.getMergedSnapshot();
      const writtenSet = new Set(snap.writtenKanjiList || []);
      const isDone = writtenSet.has(k.char);

      const levelTabs = ['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => `
        <button type="button" class="kq-level-tab ${lvl === currentLevel ? 'active' : ''}" data-w-lvl="${lvl}">${lvl}</button>
      `).join('');

      container.innerHTML = `
        <section class="kq-comb-stage" id="kq-writing-stage" aria-label="Xưởng luyện viết Kanji">
          <div id="kq-writing-rescue-slot">${renderWritingRescueHtml()}</div>
          <div class="kq-section-head">
            <div>
              <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-write-exit" style="margin-bottom:8px;">← Quay lại Xưởng Kanji</button>
              <div class="kq-area-eyebrow">MILESTONE 3.5 · KANJI WRITING (N5–N1)</div>
              <h2 class="kq-section-title" style="font-size:21px;margin-top:2px;">✍️ Luyện viết Kanji ${currentLevel} (${currentIndex + 1}/${kanjiList.length})</h2>
            </div>
            <div class="kq-level-tabs">${levelTabs}</div>
          </div>

          <div class="kq-card-soft" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="kq-badge vermilion">${k.hanViet || (k.isKokuji ? 'QUỐC TỰ' : 'KANJI')}</span>
                <strong style="font-size:16px;">${esc(k.meaningVi)}</strong>
                ${isDone ? '<span class="kq-badge jade">✓ Đã đạt viết tay</span>' : ''}
              </div>
              <div style="font-family:var(--font-ja);font-size:12.5px;color:var(--ink-secondary);margin-top:3px;">
                On: ${k.onyomi.length ? esc(k.onyomi.join(', ')) : '—'} · Kun: ${k.kunyomi.length ? esc(k.kunyomi.join(', ')) : '—'}
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-write-mode-toggle">
                ${blindMode ? '👁 Chuyển sang Tập tô có mẫu' : '🧠 Chế độ Viết Nhớ (Ẩn mẫu)'}
              </button>
              <button type="button" class="kq-icon-btn" style="width:36px;height:36px;" id="kq-write-speak" aria-label="Nghe phát âm">🔊</button>
            </div>
          </div>

          <div class="kq-write-grid">
            <div class="kq-write-panel ${blindMode ? 'is-blind' : ''}" id="kq-write-ref-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong style="font-size:13px;">書き順 · Thứ tự nét (KanjiVG)</strong>
                <span class="kq-badge indigo" id="kq-write-stroke-count">Đang tải...</span>
              </div>
              <div class="kq-write-svg-box" id="kq-write-svg-viewer"></div>
              <div style="display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap;">
                <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-write-replay">▶ Chạy nét</button>
                <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-write-step">+1 nét</button>
              </div>
            </div>

            <div class="kq-write-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong style="font-size:13px;">なぞり書き · Bảng viết tay</strong>
                <span class="kq-badge amber" id="kq-write-user-strokes">0 nét đã viết</span>
              </div>
              <div class="kq-write-board">
                <div class="kq-write-crosshair" aria-hidden="true"></div>
                <div class="kq-write-watermark" id="kq-write-watermark" style="opacity:${showGuide && !blindMode ? guideOpacity / 100 : 0};">${esc(k.char)}</div>
                <canvas id="kq-write-canvas" class="kq-write-canvas" aria-label="Bảng vẽ chữ Kanji"></canvas>
              </div>
              ${!blindMode ? `
                <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:8px;font-size:12px;">
                  <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
                    <input type="checkbox" id="kq-write-guide-chk" ${showGuide ? 'checked' : ''} /> Chữ mờ
                  </label>
                  <input type="range" id="kq-write-opacity" min="0" max="35" value="${guideOpacity}" style="width:110px;" />
                </div>
              ` : ''}
            </div>
          </div>

          <div id="kq-write-grade-box"></div>

          <div class="kq-comb-action-bar">
            <div class="kq-comb-tool-btns">
              <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-write-undo">↶ Hoàn tác nét</button>
              <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-write-clear">✕ Xóa bảng</button>
              <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-write-prev" ${currentIndex === 0 ? 'disabled' : ''}>← Chữ trước</button>
              <button type="button" class="kq-btn kq-btn-soft kq-btn-sm" id="kq-write-next" ${currentIndex + 1 >= kanjiList.length ? 'disabled' : ''}>Chữ tiếp →</button>
            </div>
            <button type="button" class="kq-btn kq-btn-vermilion kq-comb-main-cta" id="kq-write-grade">Chấm điểm nét viết ✓</button>
          </div>
        </section>
      `;

      const rw = getRescueWidget();
      if (rw) rw.bindStageToggle(container, refreshWritingRescueSlot);
      const canvas = container.querySelector('#kq-write-canvas');
      bindCanvas(canvas);
      mountKanjiVg(k.char, container.querySelector('#kq-write-svg-viewer'));

      container.querySelector('#kq-write-exit')?.addEventListener('click', () => {
        stopAnim();
        if (typeof onExitCb === 'function') onExitCb();
      });
      container.querySelectorAll('[data-w-lvl]').forEach(btn => {
        btn.addEventListener('click', () => render(container, { level: btn.getAttribute('data-w-lvl'), onExit: onExitCb }));
      });
      container.querySelector('#kq-write-mode-toggle')?.addEventListener('click', () => {
        blindMode = !blindMode;
        render(container, { onExit: onExitCb });
      });
      container.querySelector('#kq-write-speak')?.addEventListener('click', () => audioService.speakJapanese(k.examples[0]?.word || k.char));
      container.querySelector('#kq-write-replay')?.addEventListener('click', () => playStrokeAnimation(false));
      container.querySelector('#kq-write-step')?.addEventListener('click', () => playStrokeAnimation(true));
      container.querySelector('#kq-write-guide-chk')?.addEventListener('change', e => {
        showGuide = e.target.checked;
        const wm = container.querySelector('#kq-write-watermark');
        if (wm) wm.style.opacity = showGuide ? String(guideOpacity / 100) : '0';
      });
      container.querySelector('#kq-write-opacity')?.addEventListener('input', e => {
        guideOpacity = Number(e.target.value);
        const wm = container.querySelector('#kq-write-watermark');
        if (wm && showGuide) wm.style.opacity = String(guideOpacity / 100);
      });
      container.querySelector('#kq-write-undo')?.addEventListener('click', () => {
        userStrokes.pop();
        lastGrade = null;
        redrawCanvas(canvas);
        const scEl = container.querySelector('#kq-write-user-strokes');
        if (scEl) scEl.textContent = `${userStrokes.length} nét đã viết`;
      });
      container.querySelector('#kq-write-clear')?.addEventListener('click', () => {
        userStrokes = [];
        lastGrade = null;
        redrawCanvas(canvas);
        const scEl = container.querySelector('#kq-write-user-strokes');
        if (scEl) scEl.textContent = '0 nét đã viết';
        const fb = container.querySelector('#kq-write-grade-box');
        if (fb) fb.innerHTML = '';
      });
      container.querySelector('#kq-write-prev')?.addEventListener('click', () => {
        currentIndex = Math.max(0, currentIndex - 1);
        render(container, { onExit: onExitCb });
      });
      container.querySelector('#kq-write-next')?.addEventListener('click', () => {
        currentIndex = Math.min(kanjiList.length - 1, currentIndex + 1);
        render(container, { onExit: onExitCb });
      });
      container.querySelector('#kq-write-grade')?.addEventListener('click', () => gradeCurrentDrawing(canvas));
    }

    return { render, stopAnim };
  }

  return { createKanjiWritingView };
});
