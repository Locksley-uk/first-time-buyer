// Builds the static GitHub Pages copy into ./out.
// The server-only /api route is moved aside during the build, then put back.
import { execSync } from "node:child_process";
import { existsSync, renameSync } from "node:fs";

const api = "app/api";
const aside = ".api-aside";
if (existsSync(aside)) throw new Error(`${aside} exists from an earlier run; move it back to ${api} first.`);
renameSync(api, aside);
try {
  execSync("next build", { stdio: "inherit", env: { ...process.env, PAGES: "1" } });
} finally {
  renameSync(aside, api);
}
