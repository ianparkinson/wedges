import { SignDatabase } from "@/core/signs"
import type { OslData, SignUsage } from "@/core/types"

/** Signs of the Oracc Sign List, as the sign database gives them. */
export const PA = "𒉺"
export const TE = "𒋼"
export const SI = "𒋛"
export const ŠA = "𒊭"
export const AN = "𒀭"
export const GA2 = "𒂷"
export const GA2_TIMES_AN = "𒂼"
export const LAGAR = "𒇬"
export const LAGAR_GUNU = "𒇯"
export const SAL = "𒊩"
export const TUG2 = "𒌆"
export const NIN = "𒎏"

const osl: OslData = {
  signs: [
    {
      char: ŠA,
      name: "ŠA",
      oslId: "o0002824",
      values: ["ša", "ša₃"],
    },
    {
      char: PA,
      name: "PA",
      oslId: "o0000497",
      values: ["pa", "ugula"],
    },
    {
      char: TE,
      name: "TE",
      oslId: "o0000550",
      values: ["te"],
    },
    {
      char: SI,
      name: "SI",
      oslId: "o0000525",
      values: ["si"],
    },
    {
      char: AN,
      name: "AN",
      oslId: "o0000099",
      values: ["an", "dingir"],
    },
    {
      char: GA2,
      name: "GA₂",
      oslId: "o0000206",
      values: ["ga₂"],
    },
    {
      char: GA2_TIMES_AN,
      name: "|GA₂×AN|",
      oslId: "o0001286",
      values: ["ama", "dagal"],
      compound: { operator: "×", parts: [GA2, AN] },
    },
    {
      char: LAGAR,
      name: "LAGAR",
      oslId: "o0000307",
      values: ["lagal", "lagar", "nagal"],
    },
    {
      char: LAGAR_GUNU,
      name: "LAGAR@g",
      oslId: "o0000308",
      values: ["du₆", "dul₆"],
      variant: { of: LAGAR, modifier: "g" },
    },
    {
      char: SAL,
      name: "SAL",
      oslId: "o0000522",
      values: ["munus", "sal"],
    },
    {
      char: TUG2,
      name: "TUG₂",
      oslId: "o0000557",
      values: ["tug₂", "tuku₂"],
    },
    {
      char: NIN,
      name: "|SAL.TUG₂|",
      oslId: "o0002323",
      values: ["ereš", "nin"],
      compound: { operator: ".", parts: [SAL, TUG2] },
      alternatives: [SAL + TUG2],
    },
  ],
  sequences: [
    {
      chars: PA + TE + SI,
      name: "|PA.TE.SI|",
      oslId: "o0002206",
      values: ["ensag", "ensi₂", "ensik"],
    },
  ],
}

const usage: Readonly<Record<string, SignUsage>> = {
  [ŠA]: {
    akk: [{ value: "ša", words: [] }],
    sux: [
      { value: "ša₃", words: [{ cf: "šag", gw: "heart", pos: "N" }] },
      { value: "ša", words: [] },
    ],
  },
}

const unicodeNames: Readonly<Record<string, string>> = {
  [ŠA]: "CUNEIFORM SIGN SHA",
  [PA]: "CUNEIFORM SIGN PA",
  [TE]: "CUNEIFORM SIGN TE",
  [SI]: "CUNEIFORM SIGN SI",
  [AN]: "CUNEIFORM SIGN AN",
  [GA2]: "CUNEIFORM SIGN GA2",
  [GA2_TIMES_AN]: "CUNEIFORM SIGN GA2 TIMES AN",
  [LAGAR]: "CUNEIFORM SIGN LAGAR",
  [LAGAR_GUNU]: "CUNEIFORM SIGN LAGAR GUNU",
  [SAL]: "CUNEIFORM SIGN SAL",
  [TUG2]: "CUNEIFORM SIGN TUG2",
  [NIN]: "CUNEIFORM SIGN NIN",
}

/**
 * A sign database with a few real signs, PA, TE, SI and ŠA, the sequence
 * PA.TE.SI, read ensi₂, the compound |GA₂×AN| with its parts, the diri
 * compound |SAL.TUG₂|, read nin, with its parts, and LAGAR with its variant
 * LAGAR@g. None has samples. Only ŠA has usage data.
 */
export const smallDatabase = new SignDatabase(osl, { usage, unicodeNames })

/**
 * The {@link smallDatabase}, as if its font were CuneiformComposite and
 * lacked these signs.
 */
export function smallDatabaseLacking(...lacked: string[]): SignDatabase {
  const chars = osl.signs.map((sign) => sign.char)
  return new SignDatabase(osl, {
    usage,
    unicodeNames,
    font: {
      name: "CuneiformComposite",
      chars: chars.filter((char) => !lacked.includes(char)),
    },
  })
}
