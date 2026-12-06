import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import webpack from "webpack";
import postcss from "postcss";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const assetsDir = path.join(distDir, "assets");
const watchMode = process.argv.includes("--watch");

async function buildCss() {
  const inputCssPath = path.join(rootDir, "src", "index.css");
  const css = fs.readFileSync(inputCssPath, "utf8");
  const result = await postcss([
    tailwindcss(path.join(rootDir, "tailwind.config.cjs")),
    autoprefixer(),
  ]).process(css, {
    from: inputCssPath,
    to: path.join(assetsDir, "style.css"),
  });

  fs.mkdirSync(assetsDir, { recursive: true });
  fs.writeFileSync(path.join(assetsDir, "style.css"), result.css, "utf8");
}

function writeHtml() {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AegisBridge — Universal Crisis & Care Action Engine</title>
    <meta
      name="description"
      content="Gemini-powered universal bridge converting messy real-world voice, photos, alerts, and medical history into structured, verified, life-saving actions."
    />
    <link rel="stylesheet" href="/assets/style.css" />
  </head>
  <body class="ambient-bg text-slate-900 dark:text-slate-100 antialiased transition-colors duration-200">
    <div id="root"></div>
    <script type="module" src="/assets/app.js"></script>
  </body>
</html>
`;
  fs.mkdirSync(distDir, { recursive: true });
  fs.writeFileSync(path.join(distDir, "index.html"), html, "utf8");
}

function runWebpack(watch) {
  return new Promise((resolve, reject) => {
    const compiler = webpack({
      mode: watch ? "development" : "production",
      entry: path.join(rootDir, "src", "main.tsx"),
      output: {
        path: assetsDir,
        filename: "app.js",
        module: true,
      },
      experiments: {
        outputModule: true,
      },
      resolve: {
        extensions: [".tsx", ".ts", ".js"],
      },
      module: {
        rules: [
          {
            test: /\.tsx?$/,
            use: {
              loader: "ts-loader",
              options: {
                configFile: path.join(rootDir, "tsconfig.client-build.json"),
              },
            },
            exclude: /node_modules/,
          },
        ],
      },
      devtool: watch ? "source-map" : false,
      stats: "errors-warnings",
    });

    const callback = (err, stats) => {
      if (err) {
        if (!watch) reject(err);
        else console.error(err);
        return;
      }
      if (stats?.hasErrors()) {
        const info = stats.toJson();
        const msg = info.errors?.map((e) => e.message).join("\n") || "Webpack build error";
        if (!watch) reject(new Error(msg));
        else console.error(msg);
        return;
      }
      console.log("Client bundle built cleanly into dist/");
      if (!watch) resolve();
    };

    if (watch) {
      compiler.watch({}, callback);
    } else {
      compiler.run((err, stats) => {
        compiler.close((closeErr) => {
          if (closeErr) console.error(closeErr);
          callback(err, stats);
        });
      });
    }
  });
}

await buildCss();
writeHtml();
await runWebpack(watchMode);

if (watchMode) {
  fs.watch(path.join(rootDir, "src"), { recursive: true }, (eventType, filename) => {
    if (filename && filename.endsWith(".css")) {
      buildCss().catch((err) => console.error("CSS rebuild failed:", err));
    }
  });
}
