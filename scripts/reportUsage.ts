/**
 * Prints a report in Markdown of how the usage counts in data/usage/ differ
 * from those in another folder, such as a copy taken before an update:
 *
 *   npm run usage-report -- old-usage/
 *
 * scripts/updateUsage.sh adds it to the update's pull request. See
 * docs/usage-data.md.
 */
import { readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

import { buildOsl } from "../build/osl/buildOsl.ts"
import { OSL_ASL } from "../build/osl/loadOsl.ts"
import { parseAsl } from "../build/osl/parseAsl.ts"
import { readUsageFiles } from "../build/usage/loadUsage.ts"
import { usageReport } from "../build/usage/usageReport.ts"

const [before] = process.argv.slice(2)
if (!before) throw new Error("Usage: npm run usage-report -- <folder>")

const osl = buildOsl(parseAsl(readFileSync(OSL_ASL, "utf8")))
const beforeDir = pathToFileURL(before.endsWith("/") ? before : `${before}/`)
console.log(usageReport(osl, readUsageFiles(beforeDir), readUsageFiles()))
