declare module 'jpeg-js' {
  export interface DecodeOptions {
    colorTransform?: boolean;
    useTArray?: boolean;
    formatAsRGBA?: boolean;
    tolerantDecoding?: boolean;
    maxResolutionInMP?: number;
    maxMemoryUsageInMB?: number;
  }

  export interface DecodedImage {
    width: number;
    height: number;
    data: Uint8Array;
  }

  export function decode(
    data: Uint8Array | ArrayBuffer | number[],
    options?: DecodeOptions,
  ): DecodedImage;
}
