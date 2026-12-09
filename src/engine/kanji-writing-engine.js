/**
 * KANJI QUEST — Milestone 3.5: Kanji Writing & Stroke Order Engine
 * Reuses and upgrades the verified 24-point arc-length resampling & bounding-box
 * normalization math from Hockanji V2 (`ChamDiemChuViet`), adding:
 *  - Pinned KanjiVG r20240807 SVG fetch + CacheStorage/memory offline cache
 *  - Strict SVG sanitization (strips script/foreignObject/style)
 *  - Single-point dot-stroke support (fixes legacy net.length >= 2 drop bug)
 *  - Per-stroke accuracy breakdown (green / amber / red visual feedback)
 *  - Works across ALL levels N5–N1 (unlocked from legacy N5-only lock)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.KanjiWritingEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const KANJIVG_REF = 'r20240807';
  const KANJIVG_BASE = `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@${KANJIVG_REF}/kanji/`;
  const CACHE_NAME = 'kq-kanjivg-svg-v1';
  const SAMPLE_POINTS = 24;

  const memorySvgCache = new Map();

  function getKanjiVgUrl(char) {
    const hex5 = char.codePointAt(0).toString(16).toLowerCase().padStart(5, '0');
    return `${KANJIVG_BASE}${hex5}.svg`;
  }

  function sanitizeSvgMarkup(svgText) {
    return String(svgText || '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/\son\w+="[^"]*"/gi, '');
  }

  async function fetchKanjiVgSvg(char) {
    if (!char) return null;
    if (memorySvgCache.has(char)) return memorySvgCache.get(char);

    const url = getKanjiVgUrl(char);

    // Try browser CacheStorage first for instant offline repeat practice
    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(url);
        if (cached) {
          const text = sanitizeSvgMarkup(await cached.text());
          memorySvgCache.set(char, text);
          return text;
        }
      } catch (_) {}
    }

    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const rawText = await res.text();
      const clean = sanitizeSvgMarkup(rawText);
      memorySvgCache.set(char, clean);
      if (typeof caches !== 'undefined') {
        try {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(url, new Response(clean, { headers: { 'Content-Type': 'image/svg+xml' } }));
        } catch (_) {}
      }
      return clean;
    } catch (_) {
      return null;
    }
  }

  /**
   * Resamples a polyline of {x, y} points to `n` equidistant points along arc length.
   * Supports 1-point dot strokes safely (fixes legacy filter dropping short dots).
   */
  function resamplePolyline(points, n = SAMPLE_POINTS) {
    if (!Array.isArray(points) || points.length === 0) return [];
    if (points.length === 1) {
      return Array.from({ length: n }, () => ({ x: points[0].x, y: points[0].y }));
    }

    const cumLen = [0];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      cumLen.push(total);
    }

    if (total < 1e-6) {
      return Array.from({ length: n }, () => ({ x: points[0].x, y: points[0].y }));
    }

    const out = [];
    for (let k = 0; k < n; k++) {
      const target = (total * k) / (n - 1);
      let seg = 1;
      while (seg < cumLen.length - 1 && cumLen[seg] < target) seg++;
      const prevLen = cumLen[seg - 1];
      const segLen = Math.max(1e-6, cumLen[seg] - prevLen);
      const t = Math.max(0, Math.min(1, (target - prevLen) / segLen));
      out.push({
        x: points[seg - 1].x + (points[seg].x - points[seg - 1].x) * t,
        y: points[seg - 1].y + (points[seg].y - points[seg - 1].y) * t
      });
    }
    return out;
  }

  function sampleSvgPathElement(pathEl, n = SAMPLE_POINTS) {
    if (!pathEl || typeof pathEl.getTotalLength !== 'function') return [];
    const total = pathEl.getTotalLength();
    if (!total || total < 1e-6) return [];
    const pts = [];
    for (let k = 0; k < n; k++) {
      const p = pathEl.getPointAtLength((total * k) / (n - 1));
      pts.push({ x: p.x, y: p.y });
    }
    return pts;
  }

  /**
   * Aspect-ratio-preserving bounding-box normalization centered in [0, 1] x [0, 1].
   */
  function normalizeStrokeGroup(strokes) {
    const allPts = strokes.flat();
    if (allPts.length === 0) return [];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of allPts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const dx = maxX - minX;
    const dy = maxY - minY;
    const scale = Math.max(dx, dy, 1);
    const padX = (1 - dx / scale) / 2;
    const padY = (1 - dy / scale) / 2;

    return strokes.map(stroke =>
      stroke.map(p => ({
        x: (p.x - minX) / scale + padX,
        y: (p.y - minY) / scale + padY
      }))
    );
  }

  /**
   * Scores user strokes against reference KanjiVG strokes (enforcing stroke order & direction).
   * Returns { score, passed, strokeDiff, userStrokeCount, refStrokeCount, perStrokeFeedback, summaryVi }.
   */
  function scoreHandwriting(userStrokesRaw, refStrokesRaw) {
    const userResampled = (userStrokesRaw || [])
      .filter(s => Array.isArray(s) && s.length >= 1)
      .map(s => resamplePolyline(s, SAMPLE_POINTS));
    const refResampled = (refStrokesRaw || [])
      .filter(s => Array.isArray(s) && s.length >= 1)
      .map(s => resamplePolyline(s, SAMPLE_POINTS));

    const userCount = userResampled.length;
    const refCount = refResampled.length;

    if (refCount === 0) {
      return {
        score: 0,
        passed: false,
        offlineFallback: true,
        strokeDiff: 0,
        userStrokeCount: userCount,
        refStrokeCount: 0,
        perStrokeFeedback: [],
        summaryVi: 'Không có dữ liệu mẫu KanjiVG (chế độ tập viết tự do offline).'
      };
    }

    if (userCount === 0) {
      return {
        score: 0,
        passed: false,
        strokeDiff: refCount,
        userStrokeCount: 0,
        refStrokeCount: refCount,
        perStrokeFeedback: [],
        summaryVi: 'Hãy viết chữ lên bảng trước khi chấm điểm.'
      };
    }

    const normUser = normalizeStrokeGroup(userResampled);
    const normRef = normalizeStrokeGroup(refResampled);
    const pairCount = Math.min(userCount, refCount);
    const strokeDiff = Math.abs(userCount - refCount);

    let totalErr = 0;
    const perStrokeFeedback = [];

    for (let i = 0; i < pairCount; i++) {
      let strokeErr = 0;
      for (let k = 0; k < SAMPLE_POINTS; k++) {
        strokeErr += Math.hypot(normUser[i][k].x - normRef[i][k].x, normUser[i][k].y - normRef[i][k].y);
      }
      const meanErr = strokeErr / SAMPLE_POINTS;
      totalErr += meanErr;
      const strokeScore = Math.max(0, Math.min(100, Math.round(100 * (1 - meanErr / 0.34))));
      perStrokeFeedback.push({
        index: i,
        score: strokeScore,
        status: strokeScore >= 72 ? 'good' : (strokeScore >= 45 ? 'fair' : 'weak')
      });
    }

    const meanPointError = pairCount > 0 ? totalErr / pairCount : 1;
    const strokeCountScore = strokeDiff === 0 ? 30 : (strokeDiff === 1 ? 10 : 0);
    const shapeScore = Math.max(0, 70 * (1 - meanPointError / 0.34));
    const penalty = Math.max(0, strokeDiff - 1) * 12;
    const score = Math.max(0, Math.min(100, Math.round(strokeCountScore + shapeScore - penalty)));
    const passed = score >= 62 && strokeDiff <= 1;

    let summaryVi;
    if (score >= 88 && strokeDiff === 0) {
      summaryVi = `Xuất sắc (${score}/100)! Đúng đủ ${refCount} nét và rất chuẩn thứ tự nét.`;
    } else if (passed) {
      summaryVi = `Đạt chuẩn (${score}/100)! ${strokeDiff === 0 ? `Đủ ${refCount} nét.` : `Lệch ${strokeDiff} nét (chuẩn ${refCount} nét).`}`;
    } else {
      summaryVi = `Chưa đạt (${score}/100). Bạn viết ${userCount}/${refCount} nét — hãy xem lại hoạt ảnh thứ tự nét và thử lại!`;
    }

    return {
      score,
      passed,
      strokeDiff,
      userStrokeCount: userCount,
      refStrokeCount: refCount,
      perStrokeFeedback,
      summaryVi
    };
  }

  return {
    KANJIVG_REF,
    SAMPLE_POINTS,
    getKanjiVgUrl,
    sanitizeSvgMarkup,
    fetchKanjiVgSvg,
    resamplePolyline,
    sampleSvgPathElement,
    normalizeStrokeGroup,
    scoreHandwriting
  };
});
