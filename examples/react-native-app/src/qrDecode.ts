import { toByteArray } from 'base64-js';
import { decode as decodeJpeg } from 'jpeg-js';
import jsQR from 'jsqr';

/**
 * Decode a QR code from a base64 JPEG captured by expo-camera.
 * Uses pure-JS decoders so the camera pipeline does not depend on Google ML Kit.
 */
export function decodeQrFromBase64Jpeg(base64: string): string | null {
  if (!base64) return null;
  try {
    const bytes = toByteArray(base64);
    const image = decodeJpeg(bytes, {
      useTArray: true,
      formatAsRGBA: true,
      tolerantDecoding: true,
      maxResolutionInMP: 16,
      maxMemoryUsageInMB: 128,
    });
    const pixels = new Uint8ClampedArray(
      image.data.buffer,
      image.data.byteOffset,
      image.data.byteLength,
    );
    const result = jsQR(pixels, image.width, image.height, {
      inversionAttempts: 'dontInvert',
    });
    return result?.data ?? null;
  } catch {
    return null;
  }
}
