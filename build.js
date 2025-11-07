// build.js
import fs from "fs-extra";
import path from "path";
import { minify } from "uglify-js";
import CleanCSS from "clean-css";

const srcDir = "."; // thư mục gốc chứa code nguồn
const distDir = "./ai-chat-navigator"; // thư mục build

// Danh sách file cần minify
const jsFiles = ["background.js", "content.js", "popup.js"];
const cssFiles = ["content.css"];

// Hàm minify JS
async function minifyJS(filePath, outPath) {
  const code = await fs.readFile(filePath, "utf-8");
  const result = minify(code, {
    compress: true,
    mangle: true,
    output: { comments: false },
  });
  if (result.error) throw result.error;
  await fs.outputFile(outPath, result.code, "utf-8");
  console.log(`✅ Minified JS: ${filePath}`);
}

// Hàm minify CSS
async function minifyCSS(filePath, outPath) {
  const code = await fs.readFile(filePath, "utf-8");
  const output = new CleanCSS({ level: 2 }).minify(code);
  if (output.errors.length) throw output.errors;
  await fs.outputFile(outPath, output.styles, "utf-8");
  console.log(`✅ Minified CSS: ${filePath}`);
}

// Hàm copy các file còn lại (giữ nguyên)
async function copyOtherFiles() {
  const files = await fs.readdir(srcDir);
  for (const file of files) {
    const ext = path.extname(file);
    const filePath = path.join(srcDir, file);
    const outPath = path.join(distDir, file);

    if (jsFiles.includes(file) || cssFiles.includes(file)) continue; // skip file đã minify
    if (file === "build.js" || file.startsWith("ai-chat-navigator")) continue; // skip build script

    const stat = await fs.stat(filePath);
    if (stat.isFile()) {
      await fs.copy(filePath, outPath);
      console.log(`📄 Copied: ${file}`);
    }
  }
}

async function build() {
  console.log("🚀 Bắt đầu build...");

  await fs.emptyDir(distDir);

  // Minify JS
  for (const file of jsFiles) {
    await minifyJS(path.join(srcDir, file), path.join(distDir, file));
  }

  // Minify CSS
  for (const file of cssFiles) {
    await minifyCSS(path.join(srcDir, file), path.join(distDir, file));
  }

  // Copy file còn lại
  await copyOtherFiles();

  console.log("\n🎉 Build hoàn tất! Thư mục đầu ra:", distDir);
}

build().catch((err) => {
  console.error("❌ Build lỗi:", err);
});
