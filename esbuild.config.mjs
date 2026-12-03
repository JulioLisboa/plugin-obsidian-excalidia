import esbuild from "esbuild";
import { copyFileSync } from "fs";
import process from "process";

const prod = process.argv[2] === "production";

const context = await esbuild.context({
  entryPoints: [
    { in: "src/main.ts", out: "main" },
    { in: "src/styles.css", out: "styles" },
  ],
  bundle: true,
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/common",
    "@lezer/highlight",
    "@lezer/lr",
  ],
  format: "cjs",
  target: "es2020",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  outdir: "dist",
  minify: prod,
  conditions: [prod ? "production" : "development"],
  loader: {
    ".woff2": "dataurl",
  },
  define: {
    "process.env.NODE_ENV": prod ? '"production"' : '"development"',
    "process.env.IS_PREACT": '"false"',
  },
  plugins: [
    {
      name: "copy-manifest",
      setup(build) {
        build.onEnd((result) => {
          if (result.errors.length === 0) {
            copyFileSync("manifest.json", "dist/manifest.json");
          }
        });
      },
    },
  ],
});

if (prod) {
  await context.rebuild();
  process.exit(0);
} else {
  await context.watch();
}