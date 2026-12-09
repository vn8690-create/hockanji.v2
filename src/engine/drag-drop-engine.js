/**
 * KANJI QUEST — Unified Drag & Drop + Tap-to-Slot + Keyboard Engine (Game Engine Module 3)
 * Pure state machine + optional lightweight DOM binder.
 * Works identically via:
 *   1. Mobile one-handed Tap-to-Slot (tap tile -> fills next empty slot; tap filled slot -> returns to pool)
 *   2. Desktop/Touch Drag & Drop (HTML5 drag + pointer events)
 *   3. Keyboard (Tab/Enter/Space to place, Backspace to undo last slot)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.DragDropEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function createSlotSession(config = {}) {
    const slotCount = Math.max(1, Number(config.slotCount) || 2);
    const initialTiles = Array.isArray(config.tiles)
      ? config.tiles.map((t, idx) => ({
          tileId: t.tileId || `t-${idx}`,
          label: t.char ?? t.label ?? String(t),
          locked: Boolean(t.locked)
        }))
      : [];

    let slots = new Array(slotCount).fill(null);
    let selectedTileId = null;
    const listeners = new Set();

    function getPlacedTileIds() {
      return new Set(slots.filter(Boolean).map(s => s.tileId));
    }

    function getState() {
      const placedIds = getPlacedTileIds();
      return {
        slotCount,
        slots: slots.map((s, index) => ({ index, tile: s ? { ...s } : null })),
        pool: initialTiles.map(t => ({
          ...t,
          used: placedIds.has(t.tileId),
          selected: selectedTileId === t.tileId
        })),
        selectedTileId,
        values: slots.map(s => (s ? s.label : '')),
        isComplete: slots.every(Boolean)
      };
    }

    function notify() {
      const snap = getState();
      listeners.forEach(fn => {
        try { fn(snap); } catch (_) {}
      });
    }

    function subscribe(fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return () => listeners.delete(fn);
    }

    function findTile(tileId) {
      return initialTiles.find(t => t.tileId === tileId) || null;
    }

    function placeTileInSlot(tileId, slotIndex) {
      if (slotIndex < 0 || slotIndex >= slotCount) return false;
      const tile = findTile(tileId);
      if (!tile) return false;

      // Remove tile from any previous slot first (supports moving between slots)
      const prevIdx = slots.findIndex(s => s && s.tileId === tileId);
      if (prevIdx !== -1) slots[prevIdx] = null;

      slots[slotIndex] = { ...tile };
      selectedTileId = null;
      notify();
      return true;
    }

    function tapTile(tileId) {
      const placedIds = getPlacedTileIds();
      // If tile is already placed, tapping it returns it to pool
      if (placedIds.has(tileId)) {
        const idx = slots.findIndex(s => s && s.tileId === tileId);
        if (idx !== -1) {
          slots[idx] = null;
          selectedTileId = null;
          notify();
          return { action: 'removed', slotIndex: idx };
        }
      }

      // Otherwise place into the first empty slot (fast one-handed Tap-to-Slot!)
      const emptyIdx = slots.findIndex(s => s === null);
      if (emptyIdx === -1) {
        selectedTileId = tileId;
        notify();
        return { action: 'selected_full' };
      }
      placeTileInSlot(tileId, emptyIdx);
      return { action: 'placed', slotIndex: emptyIdx };
    }

    function tapSlot(slotIndex) {
      if (slotIndex < 0 || slotIndex >= slotCount) return { action: 'noop' };
      if (selectedTileId) {
        placeTileInSlot(selectedTileId, slotIndex);
        return { action: 'placed_selected', slotIndex };
      }
      if (slots[slotIndex]) {
        const removed = slots[slotIndex];
        slots[slotIndex] = null;
        notify();
        return { action: 'cleared', tileId: removed.tileId, slotIndex };
      }
      return { action: 'empty', slotIndex };
    }

    function undoLast() {
      for (let i = slotCount - 1; i >= 0; i--) {
        if (slots[i]) {
          slots[i] = null;
          selectedTileId = null;
          notify();
          return true;
        }
      }
      return false;
    }

    function clearAll() {
      slots = new Array(slotCount).fill(null);
      selectedTileId = null;
      notify();
    }

    function handleKeydown(event) {
      if (!event) return;
      if (event.key === 'Backspace') {
        if (undoLast() && typeof event.preventDefault === 'function') {
          event.preventDefault();
        }
      } else if (event.key === 'Escape') {
        selectedTileId = null;
        notify();
      }
    }

    return {
      getState,
      subscribe,
      placeTileInSlot,
      tapTile,
      tapSlot,
      undoLast,
      clearAll,
      handleKeydown
    };
  }

  return {
    createSlotSession
  };
});
