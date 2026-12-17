/**
 * KANJI QUEST — Area 5: CHALLENGE View Controller
 * - Authentic JLPT N5–N1 Mock Exams (preserves 100% original structure, quotas, timers, intact passages)
 * - Integrated Reading (Dokkai) Missions with fixed <rt>-stripped TTS & translation toggle
 * - Weakness Analytics & Unified SRS Mistake Bank summary
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.ChallengeView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function sanitizeExamHtml(html) {
    return String(html || '')
      .replace(/<(?!\/?(?:u|ruby|rt|rp|strong|br|b|em|span|p|hr|table|thead|tbody|tr|th|td|ul|ol|li)\b)[^>]+>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  function formatSeconds(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function createChallengeView(ctx) {
    const {
      jlptAdapter,
      storage,
      reviewEngine,
      audioService,
      awardValidSessionXp,
      showToast,
      navigateTo
    } = ctx;

    let currentLevel = 'N5';
    let selectedSetId = '01';
    let activeExam = null; // { code, level, minutes, remainingSec, questions, index, answers: {}, finished: false, timerId }
    let activeReading = null; // { passage, showTranslation, answers: {} }
    let currentContainer = null;

    function stopExamTimer() {
      if (activeExam && activeExam.timerId) {
        clearInterval(activeExam.timerId);
        activeExam.timerId = null;
      }
    }

    async function startExam(level, setId) {
      stopExamTimer();
      activeReading = null;
      const exam = await jlptAdapter.loadExam(level, setId);
      activeExam = {
        ...exam,
        remainingSec: exam.minutes * 60,
        index: 0,
        answers: {},
        finished: false,
        sessionKey: `jlpt:${exam.code}:${Date.now()}`,
        timerId: null
      };
      activeExam.timerId = setInterval(() => {
        if (!activeExam || activeExam.finished) return;
        activeExam.remainingSec--;
        const tEl = document.getElementById('kq-exam-timer');
        if (tEl) tEl.textContent = formatSeconds(activeExam.remainingSec);
        if (activeExam.remainingSec <= 0) {
          finishExam();
        }
      }, 1000);
      render(currentContainer, level);
    }

    function finishExam() {
      if (!activeExam || activeExam.finished) return;
      stopExamTimer();
      activeExam.finished = true;
      let correct = 0;
      activeExam.questions.forEach((q, idx) => {
        if (activeExam.answers[idx] === q.answerIndex) correct++;
      });
      const acc = activeExam.questions.length ? correct / activeExam.questions.length : 0;
      if (correct > 0) {
        const res = awardValidSessionXp({
          actionType: 'jlpt_mock_complete',
          accuracy: acc,
          sessionKey: activeExam.sessionKey,
          questionsCompleted: activeExam.questions.length,
          level: activeExam.level,
          area: 'challenge',
          title: `Hoàn thành đề ${activeExam.code}`
        });
        if (res.grantedXp > 0) showToast(`Nộp bài ${activeExam.code}: ${correct}/${activeExam.questions.length} · +${res.grantedXp} XP`);
      }
      render(currentContainer, currentLevel);
    }

    function renderActiveExam() {
      if (!activeExam) return '';
      if (activeExam.finished) {
        let correct = 0;
        const bySkill = { kanji: [0, 0], vocab: [0, 0], grammar: [0, 0], reading: [0, 0] };
        activeExam.questions.forEach((q, idx) => {
          const ok = activeExam.answers[idx] === q.answerIndex;
          if (ok) correct++;
          if (bySkill[q.skill]) {
            bySkill[q.skill][1]++;
            if (ok) bySkill[q.skill][0]++;
          }
        });
        const reviewHtml = activeExam.questions.slice(0, 20).map((q, idx) => {
          const chosen = activeExam.answers[idx];
          const ok = chosen === q.answerIndex;
          return `
            <details style="padding:10px;border:1px solid var(--border-subtle);border-radius:10px;margin-bottom:8px;background:var(--bg-surface-soft);">
              <summary style="cursor:pointer;font-weight:700;font-size:13px;">
                Câu ${q.number} (${esc(q.section)}) — ${ok ? '✅ Đúng' : '❌ Sai'}
              </summary>
              <div style="margin-top:8px;font-size:13px;">
                <div style="font-family:var(--font-ja);margin-bottom:4px;">${sanitizeExamHtml(q.questionHtml)}</div>
                <div><strong>Đáp án đúng:</strong> ${esc(q.options[q.answerIndex])}</div>
                ${q.explanationVi ? `<div style="margin-top:4px;color:var(--ink-secondary);">${esc(q.explanationVi)}</div>` : ''}
              </div>
            </details>
          `;
        }).join('');

        return `
          <section class="kq-runner-panel" aria-label="Kết quả đề thi JLPT">
            <div class="kq-section-head">
              <div>
                <span class="kq-badge jade">ĐÃ NỘP BÀI · ${esc(activeExam.code)}</span>
                <h2 class="kq-section-title" style="margin-top:6px;">Kết quả: ${correct}/${activeExam.questions.length} câu đúng (${Math.round((correct / activeExam.questions.length) * 100)}%)</h2>
              </div>
              <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-exam-exit">Đóng kết quả</button>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
              ${Object.entries(bySkill).filter(([, v]) => v[1] > 0).map(([k, v]) => `
                <span class="kq-badge indigo">${k.toUpperCase()}: ${v[0]}/${v[1]}</span>
              `).join('')}
            </div>
            <div style="font-size:13px;font-weight:700;margin-bottom:8px;">Xem lời giải chi tiết (hiển thị 20 câu đầu):</div>
            ${reviewHtml}
          </section>
        `;
      }

      const q = activeExam.questions[activeExam.index];
      const chosenIdx = activeExam.answers[activeExam.index];
      const answeredCount = Object.keys(activeExam.answers).length;
      const navButtonsHtml = activeExam.questions.map((item, idx) => {
        const isCur = idx === activeExam.index;
        const isAns = activeExam.answers[idx] !== undefined;
        const cls = isCur ? 'current' : (isAns ? 'answered' : '');
        return `<button type="button" class="kq-exam-qpill ${cls}" data-exam-jump="${idx}" aria-label="Tới câu ${item.number}">${item.number}</button>`;
      }).join('');

      const n5ExamFuri = activeExam.level === 'N5' ? globalThis.KanjiQuest?.N5Furigana : null;
      const isReadingTestQ = String(q.section || '').includes('漢字の読み方');
      const isSpellingTestQ = String(q.section || '').includes('漢字表記');
      const safePassageHtml = q.passageHtml
        ? (n5ExamFuri ? n5ExamFuri.annotateHtml(sanitizeExamHtml(q.passageHtml)) : sanitizeExamHtml(q.passageHtml))
        : '';
      const safeQuestionHtml = n5ExamFuri
        ? n5ExamFuri.annotateHtml(sanitizeExamHtml(q.questionHtml), { skipUnderlined: isReadingTestQ })
        : sanitizeExamHtml(q.questionHtml);

      return `
        <section class="kq-runner-panel" id="kq-jlpt-exam-runner" aria-label="Đang làm đề thi JLPT">
          <div class="kq-section-head" style="margin-bottom:10px;">
            <div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <span class="kq-badge indigo">${esc(activeExam.code)} · ${esc(q.section)}</span>
                ${q.passageId ? `<span class="kq-badge jade">📑 Cụm bài đọc nguyên bản</span>` : ''}
                ${n5ExamFuri ? `<span class="kq-badge amber">あ Furigana N5</span>` : ''}
              </div>
              <h2 class="kq-section-title" style="margin-top:6px;">Câu ${q.number} / ${activeExam.questions.length}</h2>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="kq-badge vermilion">⏱ <span id="kq-exam-timer">${formatSeconds(activeExam.remainingSec)}</span></span>
              <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-exam-exit">Thoát</button>
            </div>
          </div>
          ${q.instruction ? `<div style="font-size:12.5px;color:var(--ink-secondary);margin-bottom:8px;font-family:var(--font-ja);">${esc(q.instruction)}</div>` : ''}
          ${safePassageHtml ? `<div class="kq-passage-box">${safePassageHtml}</div>` : ''}
          <div style="font-family:var(--font-ja);font-size:16.5px;font-weight:700;line-height:1.9;">${safeQuestionHtml}</div>
          <div class="kq-option-list">
            ${q.options.map((opt, oIdx) => `
              <button class="kq-option-btn ${chosenIdx === oIdx ? 'selected' : ''}" data-exam-opt="${oIdx}">
                ${oIdx + 1}. ${n5ExamFuri && !isSpellingTestQ ? n5ExamFuri.annotatePlain(opt) : esc(opt)}
              </button>
            `).join('')}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:16px;padding-top:12px;border-top:1px solid var(--border-subtle);">
            <span style="font-size:12.5px;color:var(--ink-muted);font-weight:700;">Đã chọn ${answeredCount}/${activeExam.questions.length} câu · Lời giải chỉ mở sau khi nộp bài</span>
            <div style="display:flex;gap:8px;">
              <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-exam-prev" ${activeExam.index === 0 ? 'disabled' : ''}>← Trước</button>
              ${activeExam.index + 1 < activeExam.questions.length
                ? `<button class="kq-btn kq-btn-primary kq-btn-sm" id="kq-exam-next">Tiếp theo →</button>`
                : ''
              }
              <button class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-exam-submit">Nộp bài ✓</button>
            </div>
          </div>
          <details style="margin-top:12px;">
            <summary style="cursor:pointer;font-size:12.5px;font-weight:800;color:var(--brand-indigo);">🗺️ Bản đồ câu hỏi (${answeredCount}/${activeExam.questions.length} đã trả lời)</summary>
            <div class="kq-exam-qgrid">${navButtonsHtml}</div>
          </details>
        </section>
      `;
    }

    function renderActiveReading() {
      if (!activeReading) return '';
      const p = activeReading.passage;
      const n5ReadFuri = p.level === 'N5' ? globalThis.KanjiQuest?.N5Furigana : null;
      const totalQ = (p.questions || []).length;
      const answeredCount = Object.keys(activeReading.answers || {}).length;
      const allAnswered = totalQ > 0 && answeredCount >= totalQ;
      const rate = activeReading.rate || 0.9;
      const furiCls = activeReading.showFurigana ? '' : 'kq-hide-rt';
      const passageMarkup = n5ReadFuri
        ? n5ReadFuri.annotateHtml(sanitizeExamHtml(p.passageHtml))
        : sanitizeExamHtml(p.passageHtml);
      return `
        <section class="kq-runner-panel ${furiCls}" id="kq-reading-runner" aria-label="Bài đọc hiểu & Luyện nghe Dokkai">
          <div class="kq-section-head">
            <div>
              <span class="kq-badge jade">ĐỌC & NGHE HIỂU ${p.level} · ${esc(p.type)}</span>
              <h2 class="kq-section-title" style="margin-top:6px;">${n5ReadFuri ? n5ReadFuri.annotatePlain(p.title) : esc(p.title)}</h2>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="kq-btn kq-btn-vermilion kq-btn-sm" id="kq-read-tts">🔊 Nghe đoạn văn (${rate}×)</button>
              <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-read-stop-tts">⏹ Dừng</button>
              <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-read-listen-mode">${activeReading.listeningBlind ? '👁 Hiện bài đọc' : '🎧 Chế độ Luyện Nghe (Ẩn chữ)'}</button>
              <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-read-furigana">${activeReading.showFurigana ? 'Ẩn Furigana' : 'Hiện Furigana'}</button>
              <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-read-trans">${activeReading.showTranslation ? 'Ẩn bản dịch' : 'Xem bản dịch'}</button>
              <button class="kq-btn kq-btn-soft kq-btn-sm" id="kq-read-close">Đóng</button>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <span style="font-size:12px;font-weight:800;color:var(--ink-secondary);">Tốc độ nghe TTS:</span>
            ${[[0.75, '0.75× Chậm'], [0.9, '0.9× Chuẩn'], [1.05, '1.05× Nhanh']].map(([r, lbl]) => `
              <button type="button" class="kq-level-tab ${Math.abs(rate - r) < 0.01 ? 'active' : ''}" data-read-rate="${r}" style="height:28px;font-size:11.5px;padding:0 10px;">${lbl}</button>
            `).join('')}
            <span style="margin-left:auto;font-size:12px;font-weight:800;color:var(--ink-muted);">Đã trả lời ${answeredCount}/${totalQ} câu</span>
          </div>

          ${activeReading.listeningBlind
            ? `<div class="kq-audio-hero" style="margin-bottom:14px;">
                 <div style="font-size:32px;">🎧</div>
                 <div style="font-weight:900;font-size:15px;">Chế độ Luyện Nghe (Listening Mode)</div>
                 <div style="font-size:13px;color:var(--ink-secondary);">Văn bản đang tạm ẩn để bạn tập trung nghe tiếng Nhật. Bấm <strong>🔊 Nghe đoạn văn</strong> phía trên hoặc bấm <strong>👁 Hiện bài đọc</strong> bất cứ lúc nào!</div>
               </div>`
            : `<div class="kq-passage-box">${passageMarkup}</div>`
          }

          ${activeReading.showTranslation ? `<div class="kq-card-soft" style="margin-bottom:14px;font-size:13.5px;"><strong>Bản dịch tiếng Việt:</strong><br/>${esc(p.translationVi)}</div>` : ''}
          ${p.questions.map((q, qIdx) => {
            const picked = activeReading.answers[qIdx];
            const hasPicked = picked !== undefined;
            return `
              <div class="kq-card-soft" style="margin-top:10px;">
                <div style="font-family:var(--font-ja);font-weight:800;margin-bottom:8px;line-height:1.8;">Câu ${qIdx + 1}: ${n5ReadFuri ? n5ReadFuri.annotatePlain(q.question) : esc(q.question)}</div>
                <div class="kq-option-list">
                  ${(q.options || []).map((opt, oIdx) => {
                    let cls = '';
                    if (hasPicked) {
                      if (oIdx === q.answer) cls = 'correct';
                      else if (oIdx === picked) cls = 'wrong';
                    }
                    return `<button class="kq-option-btn ${cls}" data-read-q="${qIdx}" data-read-opt="${oIdx}" ${hasPicked ? 'disabled' : ''}>${oIdx + 1}. ${n5ReadFuri ? n5ReadFuri.annotatePlain(opt) : esc(opt)}</button>`;
                  }).join('')}
                </div>
                ${hasPicked && q.explanation ? `<div class="kq-feedback ${picked === q.answer ? 'correct' : 'wrong'}">${esc(q.explanation)}</div>` : ''}
              </div>
            `;
          }).join('')}

          ${allAnswered ? `
            <div class="kq-feedback correct" style="margin-top:14px;">
              🎉 Bạn đã hoàn thành bài đọc hiểu <strong>${esc(p.title)}</strong>! ${activeReading.xpAwarded > 0 ? `Nhận +${activeReading.xpAwarded} XP (đã lưu tiến độ bài đọc).` : 'Đã ghi nhận hoàn thành.'}
            </div>
          ` : ''}
        </section>
      `;
    }

    async function render(container, level) {
      if (!container) return;
      currentContainer = container;
      if (level) {
        const nextLvl = String(level).toUpperCase();
        if (nextLvl !== currentLevel) {
          currentLevel = nextLvl;
          const bp = jlptAdapter.JLPT_BLUEPRINTS[currentLevel];
          selectedSetId = bp?.sets?.[0]?.id || 'standard';
        }
      }

      const bp = jlptAdapter.JLPT_BLUEPRINTS[currentLevel];
      const readings = await jlptAdapter.getReadingByLevel(currentLevel);
      const snap = storage.getMergedSnapshot();
      const weakness = reviewEngine.analyzeWeaknesses(snap);
      const paused = snap.pausedExams[currentLevel.toLowerCase()];
      const completedReadings = new Set(snap.readingCompletedByLevel[currentLevel.toLowerCase()] || []);

      const levelTabs = ['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl => `
        <button class="kq-level-tab ${lvl === currentLevel ? 'active' : ''}" data-chal-lvl="${lvl}">${lvl}</button>
      `).join('');

      const setSelectHtml = bp.sets.length > 1
        ? `<select class="kq-select" id="kq-exam-set-select" style="max-width:300px;background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.28);">
             ${bp.sets.map(s => `<option value="${esc(s.id)}" style="color:#1C2434;" ${s.id === selectedSetId ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
           </select>`
        : '';

      const weaknessBarsHtml = weakness.skills.map(sk => {
        const pct = sk.accuracyPct !== null ? sk.accuracyPct : 0;
        return `
          <div>
            <div class="kq-weak-row-head">
              <span>${esc(sk.label)}</span>
              <span>${sk.accuracyPct !== null ? `${sk.accuracyPct}% (${sk.correct}/${sk.total})` : 'Chưa có dữ liệu'}</span>
            </div>
            <div class="kq-bar-track">
              <div class="kq-bar-fill ${pct < 60 && sk.total > 0 ? 'amber' : ''}" style="transform: scaleX(${pct / 100});"></div>
            </div>
          </div>
        `;
      }).join('');

      const readingListHtml = readings.slice(0, 12).map((r, idx) => {
        const done = completedReadings.has(r.legacyKey);
        return `
          <button class="kq-reading-item" data-open-reading="${idx}">
            <div style="min-width:0;">
              <div style="font-size:13.5px;font-weight:800;">${String(idx + 1).padStart(2, '0')}. ${esc(r.title)}</div>
              <div style="font-size:12px;color:var(--ink-muted);">${esc(r.type)} · ${r.questions.length} câu · ~${r.minutes} phút</div>
            </div>
            <span class="kq-badge ${done ? 'jade' : 'indigo'}">${done ? '✓ Xong' : 'Đọc →'}</span>
          </button>
        `;
      }).join('');

      container.innerHTML = `
        <div class="kq-area-header">
          <div class="kq-area-title-wrap">
            <span class="kq-area-eyebrow">CHALLENGE ARENA · 試験・挑戦</span>
            <h1 class="kq-area-title">Thử thách & Đề thi JLPT ${currentLevel}</h1>
          </div>
          <div class="kq-level-tabs" role="tablist" aria-label="Chọn cấp độ JLPT">${levelTabs}</div>
        </div>

        ${paused ? `
          <div class="kq-card" style="margin-bottom:16px;border-color:var(--brand-amber);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <span class="kq-badge amber">⏸ PHÁT HIỆN BÀI THI ĐANG TẠM DỪNG TỪ LOCALSTORAGE</span>
              <div style="font-weight:800;margin-top:4px;">${esc(paused.examCode || currentLevel)} · Câu ${(paused.index || 0) + 1}/${paused.questions?.length || bp.questionCount}</div>
            </div>
            <span class="kq-badge indigo">Đã bảo toàn nguyên trạng</span>
          </div>
        ` : ''}

        ${renderActiveExam()}
        ${renderActiveReading()}

        <div class="kq-challenge-grid">
          <section class="kq-exam-hero" aria-label="Đề thi thử JLPT chuẩn">
            <span class="kq-badge amber" style="width:fit-content;background:rgba(245,180,66,0.22);color:#FFD075;">BẢO TOÀN 100% CẤU TRÚC JLPT GỐC</span>
            <h2 style="margin:0;font-size:21px;font-weight:900;">${esc(bp.title)}</h2>
            <div class="kq-exam-meta-row">
              <span class="kq-exam-meta-pill">📝 ${esc(bp.badge)}</span>
              <span class="kq-exam-meta-pill">📑 Giữ nguyên cụm bài đọc</span>
              <span class="kq-exam-meta-pill">🔇 Chưa gồm 聴解 (Nghe)</span>
            </div>
            ${setSelectHtml}
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px;">
              <button class="kq-btn kq-btn-vermilion" id="kq-start-jlpt-btn">🏁 Bắt đầu thi thử JLPT ${currentLevel}</button>
            </div>
          </section>

          <section class="kq-card" aria-label="Phân tích điểm yếu">
            <div class="kq-section-head" style="margin-bottom:6px;">
              <div>
                <h2 class="kq-section-title">📊 Phân tích điểm yếu</h2>
                <p class="kq-section-sub">Tổng hợp SRS & kết quả thi</p>
              </div>
              <span class="kq-badge vermilion">${weakness.totalDueCount} sổ sai</span>
            </div>
            <div class="kq-weakness-list">${weaknessBarsHtml}</div>
            <button class="kq-btn kq-btn-soft kq-btn-sm" style="margin-top:14px;width:100%;" id="kq-weak-jump">
              ${esc(weakness.suggestion.ctaLabel)}
            </button>
          </section>
        </div>

        <section class="kq-card" aria-label="Luyện Đọc hiểu tích hợp">
          <div class="kq-section-head">
            <div>
              <h2 class="kq-section-title">📖 Luyện Đọc hiểu (Dokkai ${currentLevel} — ${readings.length} bài)</h2>
              <p class="kq-section-sub">Tích hợp trực tiếp trong Challenge & Bản đồ vùng (không tách menu chính rời rạc)</p>
            </div>
            <span class="kq-badge jade">${completedReadings.size}/${readings.length} hoàn thành</span>
          </div>
          <div class="kq-reading-grid">${readingListHtml}</div>
        </section>
      `;

      container.querySelectorAll('[data-chal-lvl]').forEach(btn => {
        btn.addEventListener('click', () => {
          stopExamTimer();
          activeExam = null;
          activeReading = null;
          render(container, btn.getAttribute('data-chal-lvl'));
        });
      });

      const setSel = container.querySelector('#kq-exam-set-select');
      if (setSel) setSel.addEventListener('change', e => { selectedSetId = e.target.value; });

      const startBtn = container.querySelector('#kq-start-jlpt-btn');
      if (startBtn) startBtn.addEventListener('click', () => startExam(currentLevel, selectedSetId));

      const weakJump = container.querySelector('#kq-weak-jump');
      if (weakJump) weakJump.addEventListener('click', () => navigateTo(weakness.suggestion.area, { level: currentLevel }));

      container.querySelectorAll('[data-open-reading]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-open-reading'));
          const p = readings[idx];
          activeExam = null;
          stopExamTimer();
          activeReading = {
            passage: p,
            showTranslation: false,
            showFurigana: true,
            listeningBlind: false,
            rate: 0.9,
            answers: {},
            completedClaimed: false,
            xpAwarded: 0,
            sessionKey: `read:${p.level}:${p.legacyKey}`
          };
          render(container, currentLevel);
        });
      });

      // Bind Active Exam events
      if (activeExam) {
        const exitBtn = container.querySelector('#kq-exam-exit');
        if (exitBtn) exitBtn.addEventListener('click', () => { stopExamTimer(); activeExam = null; render(container, currentLevel); });
        const prevBtn = container.querySelector('#kq-exam-prev');
        if (prevBtn) prevBtn.addEventListener('click', () => { activeExam.index = Math.max(0, activeExam.index - 1); render(container, currentLevel); });
        const nextBtn = container.querySelector('#kq-exam-next');
        if (nextBtn) nextBtn.addEventListener('click', () => { activeExam.index = Math.min(activeExam.questions.length - 1, activeExam.index + 1); render(container, currentLevel); });
        const subBtn = container.querySelector('#kq-exam-submit');
        if (subBtn) subBtn.addEventListener('click', finishExam);
        container.querySelectorAll('[data-exam-opt]').forEach(btn => {
          btn.addEventListener('click', () => {
            activeExam.answers[activeExam.index] = Number(btn.getAttribute('data-exam-opt'));
            render(container, currentLevel);
          });
        });
        container.querySelectorAll('[data-exam-jump]').forEach(btn => {
          btn.addEventListener('click', () => {
            activeExam.index = Number(btn.getAttribute('data-exam-jump'));
            render(container, currentLevel);
          });
        });
      }

      // Bind Active Reading + Listening events
      if (activeReading) {
        const closeR = container.querySelector('#kq-read-close');
        if (closeR) closeR.addEventListener('click', () => { audioService.stop(); activeReading = null; render(container, currentLevel); });
        const transR = container.querySelector('#kq-read-trans');
        if (transR) transR.addEventListener('click', () => { activeReading.showTranslation = !activeReading.showTranslation; render(container, currentLevel); });
        const furiR = container.querySelector('#kq-read-furigana');
        if (furiR) furiR.addEventListener('click', () => { activeReading.showFurigana = !activeReading.showFurigana; render(container, currentLevel); });
        const blindR = container.querySelector('#kq-read-listen-mode');
        if (blindR) blindR.addEventListener('click', () => { activeReading.listeningBlind = !activeReading.listeningBlind; render(container, currentLevel); });
        const ttsR = container.querySelector('#kq-read-tts');
        if (ttsR) ttsR.addEventListener('click', () => audioService.speakJapanese(activeReading.passage.passagePlainForTts, { rate: activeReading.rate || 0.9 }));
        const stopTtsR = container.querySelector('#kq-read-stop-tts');
        if (stopTtsR) stopTtsR.addEventListener('click', () => audioService.stop());
        container.querySelectorAll('[data-read-rate]').forEach(btn => {
          btn.addEventListener('click', () => {
            activeReading.rate = Number(btn.getAttribute('data-read-rate')) || 0.9;
            render(container, currentLevel);
          });
        });
        container.querySelectorAll('[data-read-q]').forEach(btn => {
          btn.addEventListener('click', () => {
            const qi = Number(btn.getAttribute('data-read-q'));
            const oi = Number(btn.getAttribute('data-read-opt'));
            if (activeReading.answers[qi] !== undefined) return;
            activeReading.answers[qi] = oi;

            const qs = activeReading.passage.questions || [];
            if (!activeReading.completedClaimed && qs.length > 0 && Object.keys(activeReading.answers).length >= qs.length) {
              activeReading.completedClaimed = true;
              const right = qs.filter((q, idx) => activeReading.answers[idx] === q.answer).length;
              const acc = Math.max(0.4, right / qs.length);
              const res = awardValidSessionXp({
                actionType: 'reading_lesson',
                accuracy: acc,
                sessionKey: activeReading.sessionKey,
                questionsCompleted: qs.length,
                level: activeReading.passage.level,
                area: 'challenge',
                title: `Đọc hiểu ${activeReading.passage.level}: ${activeReading.passage.title}`
              });
              activeReading.xpAwarded = res.grantedXp || 0;
              storage.updateShadow(st => {
                const set = new Set(st.extraReadingCompleted || []);
                set.add(activeReading.passage.legacyKey);
                st.extraReadingCompleted = [...set];
                return st;
              });
              if (res.grantedXp > 0) showToast(`Hoàn thành Đọc hiểu! +${res.grantedXp} XP`);
            }
            render(container, currentLevel);
          });
        });
      }
    }

    return { render, stopExamTimer };
  }

  return { createChallengeView };
});
