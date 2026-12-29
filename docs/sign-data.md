# Sign data

What Wedges knows about each sign, apart from its skeletons: names, values, Oracc ids, how compounds are built, variants, and sequences of signs with their own readings. It comes from the [Oracc Sign List](https://oracc.museum.upenn.edu/osl/) (OSL), which is released under CC0, apart from the [Unicode names](#unicode-names).

## Where it comes from

`data/osl.asl` is a copy of OSL's source file, [`00lib/osl.asl`](https://github.com/oracc/osl/blob/master/00lib/osl.asl) in github.com/oracc/osl. The sign data is built from it whenever the app is built or tested: [`build/osl/vitePlugin.ts`](../build/osl/vitePlugin.ts) parses it and serves the result as the module `virtual:osl`, and scripts and test helpers call `loadOsl()` from [`build/osl/loadOsl.ts`](../build/osl/loadOsl.ts). `test/data/osl.test.ts` checks the result.

A workflow copies in the latest `osl.asl` every day and opens a pull request when it has changed. See [Automated updates](automated-updates.md#oracc-sign-list).

## Signs

One list of signs: first one entry per Unicode cuneiform character (U+12000–U+1254F) that OSL lists, in code point order, then the [sequences](#sequences).

```json
{
  "chars": "𒂼",
  "name": "|GA₂×AN|",
  "oslId": "o0001286",
  "values": ["ama", "…"],
  "compound": { "operator": "×", "parts": ["𒂷", "𒀭"] }
}
```

| Field          | Meaning                                                                                                                 |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `chars`        | the sign's characters: one, or several for a sequence                                                                   |
| `name`         | the OSL name, such as `AN`, `LAGAR@g` or `\|GA₂×AN\|`                                                                   |
| `oslId`        | the id of the OSL page, `https://oracc.museum.upenn.edu/osl/<oslId>`                                                    |
| `values`       | readings, in OSL order, as OSL's pages show them: without a trailing `?` (uncertain) or a language tag (`%akk`)         |
| `valuesByUse`  | the same values, most used first ([usage-data.md](usage-data.md))                                                       |
| `formOf`       | when OSL lists the character as a form of another sign, rather than as a sign: that sign's name. The page is the sign's |
| `compound`     | for a compound of encoded signs: the operator and the parts' characters (below)                                         |
| `variant`      | for a variant of an encoded sign: the base sign's character and the modifier (below)                                    |
| `deprecated`   | OSL deprecates the sign. It is kept only so its character has a name; deprecated values are still left out              |
| `alternatives` | other characters that write the sign, for a compound side by side: its parts (below)                                    |

How a character's entry is chosen: a sign before a form, and a current entry before a deprecated one. Deprecated forms and values (`@form-`, `@v-`) are skipped, and so are entries that exist only as parts of compounds (`@compoundonly`). One sign is encoded twice in Unicode (`@unote double-encoded as x1243A`); both characters get the entry.

### Compounds

A compound's OSL name spells its parts: `|GA₂×AN|` is AN written inside GA₂. `compound` is recorded when the top level of the name uses one operator, once or more, and every part is an encoded sign. A part in parentheses, such as `(U.U.U)` in `|AB×(U.U.U)|`, counts as one part if it is itself an encoded sign. Names that mix operators at the top level, such as `|AB×(U.U.U).KU₃|`, get no `compound`.

| Field      | Meaning                                           |
| ---------- | ------------------------------------------------- |
| `operator` | how the parts combine, from the table below       |
| `parts`    | the parts' characters, two or more, in name order |

| Operator | Meaning                                           |
| -------- | ------------------------------------------------- |
| `×`      | the rest inside the first, as in `\|GA₂×DIM×ŠE\|` |
| `&`      | each above the next, as in `\|AŠ&AŠ&AŠ\|`         |
| `%`      | the two crossed                                   |
| `.`, `+` | side by side                                      |

A compound side by side can also be written as its parts, so `|SAL.TUG₂|` (NIN) has `"alternatives": ["𒊩𒌆"]`, SAL TUG₂. OSL gives only the compound's own character; the parts come from its name.

### Variants

A modifier at the end of a sign's name makes a variant: `@g` gunû (extra hatching), `@t` tenû (slanted), `@s` šeššig, `@n` nutillû (unfinished). When the base sign, the name without the modifier, is encoded, `variant` records it: LAGAR@g has `{ "of": "𒇬", "modifier": "g" }`.

| Field      | Meaning                               |
| ---------- | ------------------------------------- |
| `of`       | the base sign's character             |
| `modifier` | `g`, `t`, `s` or `n`, as listed above |

## Sequences

Signs whose characters are two or more signs, with values of their own. These are the readings of sign sequences, such as ensi₂ for PA.TE.SI:

```json
{
  "chars": "𒉺𒋼𒋛",
  "name": "|PA.TE.SI|",
  "oslId": "o0002206",
  "values": ["ensag", "ensi₂", "ensik"]
}
```

A sequence has no `compound`, `variant` or `deprecated`. A sequence that holds a compound side by side has `alternatives` with the compound's parts in its place, so `|AN.SAL.TUG₂.IB|` can also be written AN SAL TUG₂ IB. Sequences without values are left out.

## Unicode names

Each cuneiform character's Unicode name, such as CUNEIFORM SIGN GA2 TIMES AN, comes from the Unicode Character Database, by way of an npm package for one version of Unicode, such as [`@unicode/unicode-18.0.0`](https://www.npmjs.com/package/@unicode/unicode-18.0.0). The dependency is named `@unicode/unicode`, an alias of that package, so that moving to a new version of Unicode changes only `package.json`. A workflow does that when a new version is published. See [Automated updates](automated-updates.md#unicode).

Where Unicode has corrected a name, in `NameAliases.txt`, the correction is used: U+12327 is CUNEIFORM SIGN KALAM, not UN GUNU. OSL gives Unicode names too (`@uname`), but some differ from Unicode's, so Wedges doesn't read them.

[`build/unicode/vitePlugin.ts`](../build/unicode/vitePlugin.ts) serves the names as the module `virtual:unicode`, by character, and the sign database joins them to the signs. A sign with no Unicode name shows its code point alone.
