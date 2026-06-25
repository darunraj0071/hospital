/**
 * geolocation.js — Shared Geolocation Manager
 * Centralized user location detection for all pages.
 *
 * Features:
 *  - High-accuracy GPS via watchPosition (auto-updates on movement)
 *  - SessionStorage caching to avoid re-prompting across page loads
 *  - Staleness detection (positions > 5 min old trigger re-fetch)
 *  - Graceful permission denial with manual fallback
 *  - HTTPS requirement detection
 *  - Event-driven: subscribe to position changes via onUpdate()
 */

const GeoLocationManager = (() => {
  'use strict';

  // ── Config ──
  const CACHE_KEY        = 'hospital_livechennai_user_geo';
  const STALE_MS         = 5 * 60 * 1000;  // 5 minutes
  const SIGNIFICANT_MOVE = 200;             // meters — triggers route recalc hint

  // ── State ──
  let _position    = null;   // { lat, lng, accuracy, timestamp }
  let _watchId     = null;
  let _listeners   = [];
  let _errorState  = null;   // null | 'denied' | 'unavailable' | 'timeout' | 'insecure'
  let _initialized = false;

  // ── Haversine distance (meters) ──
  function haversineMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = d => d * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // ── SessionStorage cache ──
  function loadCached() {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data && typeof data.lat === 'number' && typeof data.lng === 'number') {
        return data;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function saveCache(pos) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(pos));
    } catch (e) { /* ignore */ }
  }

  // ── Core ──
  function updatePosition(lat, lng, accuracy) {
    const oldPos = _position;
    _position = {
      lat: lat,
      lng: lng,
      accuracy: accuracy || 0,
      timestamp: Date.now()
    };
    _errorState = null;
    saveCache(_position);

    // Notify listeners
    const significantMove = oldPos
      ? haversineMeters(oldPos.lat, oldPos.lng, lat, lng) > SIGNIFICANT_MOVE
      : true;

    _listeners.forEach(fn => {
      try { fn(_position, significantMove); } catch (e) { console.error('[Geo] Listener error:', e); }
    });
  }

  function handleError(err) {
    const codeMap = { 1: 'denied', 2: 'unavailable', 3: 'timeout' };
    _errorState = codeMap[err.code] || 'unavailable';
    console.warn('[Geo] Error:', _errorState, err.message);

    // Still notify listeners with null so they can show manual input
    _listeners.forEach(fn => {
      try { fn(null, false, _errorState); } catch (e) { /* ignore */ }
    });
  }

  // ── Public API ──
  return {
    /**
     * Initialize geolocation tracking.
     * Call once on page load. Safe to call multiple times (no-ops after first).
     */
    init() {
      if (_initialized) return;
      _initialized = true;

      // Load cached position first (instant, no permission prompt)
      const cached = loadCached();
      if (cached && !this.isStale(cached.timestamp)) {
        _position = cached;
        // Don't notify yet — let watchPosition provide fresh coords
      }

      // Check HTTPS requirement
      if (window.isSecureContext === false &&
          window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1' &&
          window.location.protocol !== 'file:') {
        _errorState = 'insecure';
        console.warn('[Geo] Insecure context — geolocation requires HTTPS');
        return;
      }

      if (!navigator.geolocation) {
        _errorState = 'unavailable';
        console.warn('[Geo] Geolocation API not available');
        return;
      }

      // Start watching position
      _watchId = navigator.geolocation.watchPosition(
        (pos) => {
          updatePosition(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
        },
        handleError,
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 30000  // accept cached GPS up to 30s old
        }
      );

      // Also do a one-shot getCurrentPosition for faster first fix
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          // Only use if we don't already have a fresh position
          if (!_position || Date.now() - _position.timestamp > 5000) {
            updatePosition(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
          }
        },
        () => { /* watchPosition will handle errors */ },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    },

    /**
     * Get current position or null if unavailable.
     * Returns: { lat, lng, accuracy, timestamp } | null
     */
    getPosition() {
      // If we have a live position, return it
      if (_position) return { ..._position };
      // Try cache as fallback
      const cached = loadCached();
      if (cached) return { ...cached };
      return null;
    },

    /**
     * Register a callback for position updates.
     * Callback signature: fn(position, isSignificantMove, errorState)
     *   position: { lat, lng, accuracy, timestamp } or null on error
     *   isSignificantMove: true if user moved > 200m
     *   errorState: 'denied' | 'unavailable' | 'timeout' | 'insecure' | undefined
     *
     * If position is already known, callback fires immediately with current position.
     */
    onUpdate(fn) {
      if (typeof fn !== 'function') return;
      _listeners.push(fn);

      // Fire immediately if we already have a position
      if (_position) {
        try { fn(_position, false); } catch (e) { /* ignore */ }
      } else if (_errorState) {
        try { fn(null, false, _errorState); } catch (e) { /* ignore */ }
      }
    },

    /**
     * Remove a previously registered listener.
     */
    offUpdate(fn) {
      _listeners = _listeners.filter(f => f !== fn);
    },

    /**
     * Check if position is stale (older than STALE_MS).
     */
    isStale(timestamp) {
      const ts = timestamp || (_position ? _position.timestamp : 0);
      return (Date.now() - ts) > STALE_MS;
    },

    /**
     * Get the current error state.
     * Returns: null | 'denied' | 'unavailable' | 'timeout' | 'insecure'
     */
    getError() {
      return _errorState;
    },

    /**
     * Manually set position (for manual address input fallback).
     */
    setManualPosition(lat, lng) {
      if (typeof lat === 'number' && typeof lng === 'number') {
        updatePosition(lat, lng, 0);
      }
    },

    /**
     * Haversine distance between two points in km.
     */
    distanceKm(lat1, lng1, lat2, lng2) {
      return haversineMeters(lat1, lng1, lat2, lng2) / 1000;
    },

    /**
     * Stop watching position (cleanup).
     */
    destroy() {
      if (_watchId !== null) {
        navigator.geolocation.clearWatch(_watchId);
        _watchId = null;
      }
      _listeners = [];
      _initialized = false;
    }
  };
})();

// Auto-initialize on script load (deferred — doesn't block page render)
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => GeoLocationManager.init());
  } else {
    GeoLocationManager.init();
  }
}
