// Builds the static site for Vercel: web/ + data + photos -> dist/
import { cpSync, rmSync, mkdirSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
cpSync("web", "dist", { recursive: true, filter: (src) => !src.startsWith("web/tests") });
cpSync("techniques.json", "dist/techniques.json");
cpSync("assets", "dist/assets", { recursive: true });
console.log("dist/ ready");
