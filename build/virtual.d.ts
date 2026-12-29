/** The sign data, built from data/osl.asl at build time by build/osl/vitePlugin.ts. */
declare module "virtual:osl" {
  import type { OslData } from "@/core/types"

  export const osl: OslData
}

/**
 * The cuneiform characters that each of the app's fonts draws, as a string,
 * by font family, built at build time by build/fontChars/vitePlugin.ts.
 */
declare module "virtual:font-chars" {
  export const fontChars: Readonly<Record<string, string>>
}

/**
 * Each cuneiform character's Unicode name, by character, built at build time
 * by build/unicode/vitePlugin.ts.
 */
declare module "virtual:unicode" {
  export const unicodeNames: Readonly<Record<string, string>>
}

/**
 * What the sign info panel shows about each sign's usage, by its characters,
 * built at build time by build/usage/vitePlugin.ts.
 */
declare module "virtual:usage" {
  import type { SignUsage } from "@/core/types"

  export const usage: Readonly<Record<string, SignUsage>>
}

/** Google's WOFF2 compressor, compiled to WebAssembly. It has no types. */
declare module "wawoff2" {
  export function compress(ttf: Uint8Array): Promise<Uint8Array>
}
