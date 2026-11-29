/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const DEFAULT_MONITOR_URL = 'https://ais-pre-f2nkxh4jwzzwsvw3iinwko-159566478505.europe-west3.run.app';
const SERVICE_ID = 'syntracker';
const SESSION_HIT_KEY = 'syn_labs_monitor_hit_syntracker';

let hitDispatchedInMemory = false;

function getMonitorUrl(): string {
  try {
    const envUrl = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_MONITOR_URL;
    if (envUrl && typeof envUrl === 'string' && envUrl.trim() !== '') {
      return envUrl.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore env lookup errors
  }
  return DEFAULT_MONITOR_URL;
}

/**
 * Passive, non-blocking session telemetry beacon for the Syn-Labs TV Dashboard.
 * Throttled to 1x per browser session via sessionStorage (with in-memory fallback).
 * Errors are silently ignored so UI and audio engine are never impacted.
 */
export function sendMonitorHit(): void {
  if (typeof window === 'undefined') return;

  try {
    if (hitDispatchedInMemory) return;

    try {
      if (window.sessionStorage.getItem(SESSION_HIT_KEY) === '1') {
        hitDispatchedInMemory = true;
        return;
      }
      window.sessionStorage.setItem(SESSION_HIT_KEY, '1');
    } catch {
      // sessionStorage may be blocked in strict sandbox/privacy contexts
    }

    hitDispatchedInMemory = true;

    const endpoint = `${getMonitorUrl()}/api/hit`;
    const payload = JSON.stringify({ id: SERVICE_ID, event: 'hit' });

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const sent = navigator.sendBeacon(endpoint, payload);
      if (sent) return;
    }

    if (typeof fetch === 'function') {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Silently ignore all telemetry errors
  }
}
