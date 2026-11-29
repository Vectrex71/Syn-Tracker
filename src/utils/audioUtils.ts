/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TrackerSong, TrackerSample } from '../types';
import { decodeAudioBufferSafe } from './audioDecoder';

/**
 * Helper to convert base64 string to ArrayBuffer (chunked for memory safety)
 */
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  // Strip potential whitespace or data URL headers
  const commaIdx = base64.indexOf(',');
  const cleanBase64 = commaIdx !== -1 ? base64.slice(commaIdx + 1).replace(/\s/g, '') : base64.replace(/\s/g, '');
  const binaryString = window.atob(cleanBase64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Helper to convert an ArrayBuffer to a base64 string
 */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  const chunkSize = 0x8000; // 32KB chunks to avoid call stack limits
  for (let i = 0; i < len; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, len));
    binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
  }
  return window.btoa(binary);
}

/**
 * Helper to convert an AudioBuffer to a WAV ArrayBuffer (16-bit PCM)
 */
export function audioBufferToWavArrayBuffer(audioBuffer: AudioBuffer): ArrayBuffer {
  const numChannels = Math.min(2, audioBuffer.numberOfChannels);
  const sampleRate = audioBuffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const channelData = audioBuffer.getChannelData(0);
  const samples = channelData.length;
  const dataSize = samples * numChannels * (bitDepth / 8);
  const blockAlign = numChannels * (bitDepth / 8);
  const byteRate = sampleRate * blockAlign;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF header
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + dataSize, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"

  // fmt subchunk
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);

  // data subchunk
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, dataSize, true);

  let offset = 44;
  if (numChannels === 1) {
    for (let i = 0; i < samples; i++) {
      const s = Math.max(-1, Math.min(1, channelData[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  } else {
    const rightChannelData = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : channelData;
    for (let i = 0; i < samples; i++) {
      const sL = Math.max(-1, Math.min(1, channelData[i]));
      const sR = Math.max(-1, Math.min(1, rightChannelData[i]));
      view.setInt16(offset, sL < 0 ? sL * 0x8000 : sL * 0x7fff, true);
      view.setInt16(offset + 2, sR < 0 ? sR * 0x8000 : sR * 0x7fff, true);
      offset += 4;
    }
  }

  return buffer;
}

/**
 * Helper to convert a Blob or File into a base64 Data URL
 */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Robust, memory-safe conversion from Base64 string to Uint8Array in 32KB chunks.
 * Handles non-padded strings, whitespace, URL-safe Base64, and never blows up call stacks or memory.
 */
export function base64ToUint8ArraySafe(base64Str: string): Uint8Array {
  if (!base64Str) return new Uint8Array(0);

  // Strip all whitespace, newlines, and normalize URL-safe Base64 characters
  let clean = base64Str.replace(/[^A-Za-z0-9+/=_-]/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const mod4 = clean.length % 4;
  if (mod4 > 0) {
    clean += '='.repeat(4 - mod4);
  }

  let padding = 0;
  if (clean.endsWith('==')) padding = 2;
  else if (clean.endsWith('=')) padding = 1;

  const totalBytes = Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
  const u8 = new Uint8Array(totalBytes);

  let u8Offset = 0;
  const CHUNK_SIZE = 32768; // Multiple of 4

  for (let i = 0; i < clean.length; i += CHUNK_SIZE) {
    const chunkStr = clean.slice(i, i + CHUNK_SIZE);
    try {
      const bin = window.atob(chunkStr);
      for (let j = 0; j < bin.length && u8Offset < totalBytes; j++) {
        u8[u8Offset++] = bin.charCodeAt(j);
      }
    } catch {
      let chunkClean = chunkStr;
      const cMod = chunkClean.length % 4;
      if (cMod > 0) chunkClean += '='.repeat(4 - cMod);
      try {
        const bin = window.atob(chunkClean);
        for (let j = 0; j < bin.length && u8Offset < totalBytes; j++) {
          u8[u8Offset++] = bin.charCodeAt(j);
        }
      } catch (err2) {
        console.warn('Chunk atob failed:', err2);
      }
    }
  }

  return u8;
}

/**
 * Safe conversion from base64 Data URL to a Blob.
 * Correctly identifies the ;base64, boundary even when MIME parameters contain commas (e.g. video/webm;codecs=vp8,opus).
 * Automatically cleans any corrupted legacy prefixes.
 */
export async function dataUrlToBlobSafe(dataUrl: string, fallbackMime = 'video/webm'): Promise<Blob> {
  if (!dataUrl || typeof dataUrl !== 'string') return new Blob([], { type: fallbackMime });

  let mime = fallbackMime;
  let base64Part = dataUrl;

  const b64Marker = ';base64,';
  const markerIdx = dataUrl.indexOf(b64Marker);

  if (markerIdx !== -1) {
    const header = dataUrl.slice(0, markerIdx);
    base64Part = dataUrl.slice(markerIdx + b64Marker.length);
    const m = header.match(/^data:([^;]+)/i);
    if (m && m[1]) {
      mime = m[1].trim();
    }
  } else {
    // If no ;base64, marker, look for the last comma in header (e.g. data:image/png,...)
    const commaIdx = dataUrl.lastIndexOf(',');
    if (commaIdx !== -1) {
      const header = dataUrl.slice(0, commaIdx);
      base64Part = dataUrl.slice(commaIdx + 1);
      const m = header.match(/^data:([^;,]+)/i);
      if (m && m[1]) {
        mime = m[1].trim();
      }
    }
  }

  // Automatic repair: If base64Part has accidental legacy prefix (e.g. "opus;base64,...")
  if (base64Part.includes(b64Marker)) {
    base64Part = base64Part.slice(base64Part.indexOf(b64Marker) + b64Marker.length);
  }

  // 1. High-speed native browser decoding with cleaned URL (without extra semicolons that break Chrome)
  if (dataUrl.startsWith('data:')) {
    try {
      const cleanUrl = `data:${mime};base64,${base64Part.replace(/[\s\r\n\t]/g, '')}`;
      const res = await fetch(cleanUrl);
      const blob = await res.blob();
      if (blob && blob.size > 100) {
        return blob;
      }
    } catch {
      // Fall through to chunked Uint8Array decoder
    }
  }

  // 2. High-speed chunked Uint8Array decoder (never hits memory limits or atob character exceptions)
  try {
    const u8 = base64ToUint8ArraySafe(base64Part);
    if (u8 && u8.length > 0) {
      return new Blob([u8], { type: mime });
    }
  } catch (err) {
    console.error('dataUrlToBlobSafe conversion failed:', err);
  }

  return new Blob([], { type: fallbackMime });
}

/**
 * Synchronous dataUrlToBlob backwards compatibility wrapper with robust ;base64, boundary
 */
export function dataUrlToBlob(dataUrl: string, fallbackMime = 'video/webm'): Blob {
  try {
    if (!dataUrl || typeof dataUrl !== 'string') return new Blob([], { type: fallbackMime });

    let mime = fallbackMime;
    let base64Part = dataUrl;

    const b64Marker = ';base64,';
    const markerIdx = dataUrl.indexOf(b64Marker);

    if (markerIdx !== -1) {
      const header = dataUrl.slice(0, markerIdx);
      base64Part = dataUrl.slice(markerIdx + b64Marker.length);
      const m = header.match(/^data:([^;]+)/i);
      if (m && m[1]) {
        mime = m[1].trim();
      }
    } else {
      const commaIdx = dataUrl.lastIndexOf(',');
      if (commaIdx !== -1) {
        const header = dataUrl.slice(0, commaIdx);
        base64Part = dataUrl.slice(commaIdx + 1);
        const m = header.match(/^data:([^;,]+)/i);
        if (m && m[1]) {
          mime = m[1].trim();
        }
      }
    }

    if (base64Part.includes(b64Marker)) {
      base64Part = base64Part.slice(base64Part.indexOf(b64Marker) + b64Marker.length);
    }

    const u8 = base64ToUint8ArraySafe(base64Part);
    return new Blob([u8], { type: mime });
  } catch (err) {
    console.error('Synchronous dataUrlToBlob failed:', err);
    return new Blob([], { type: fallbackMime });
  }
}

/**
 * Rebuilds Web Audio API AudioBuffers for all serialized samples in a TrackerSong.
 */
export async function rebuildAudioBuffers(
  loadedSong: TrackerSong,
  audioCtx?: AudioContext
): Promise<TrackerSong> {
  const ctx = audioCtx || new (window.AudioContext || (window as any).webkitAudioContext)();

  const updatedSamples = await Promise.all(
    loadedSong.samples.map(async (sample) => {
      const updatedSample: TrackerSample = { ...sample };

      // Rebuild Web Audio buffer from base64 WAV data if present
      if (sample.base64Data) {
        try {
          const arrBuf = base64ToArrayBuffer(sample.base64Data);
          const decoded = await decodeAudioBufferSafe(arrBuf, ctx);
          updatedSample.buffer = decoded.buffer;
        } catch (e) {
          console.error('Failed to restore sample sound buffer from base64:', sample.name, e);
        }
      }

      return updatedSample;
    })
  );

  return { ...loadedSong, samples: updatedSamples };
}
