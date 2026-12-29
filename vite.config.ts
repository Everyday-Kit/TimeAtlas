import {readFileSync} from 'node:fs'
process.env.VITE_VERSION=readFileSync('VERSION','utf8').trim()
import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: { target: "safari16", assetsInlineLimit: 0 },
});
