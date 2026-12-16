import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const source = join(process.cwd(), "node_modules", "pdfjs-dist", "build", "pdf.worker.min.mjs");
const destination = join(process.cwd(), "public", "pdf.worker.min.mjs");

if (!existsSync(source)) {
  console.warn("pdfjs-dist worker was not found; PDF import will fail until dependencies are installed.");
  process.exit(0);
}

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
console.log("Copied PDF.js worker to public/pdf.worker.min.mjs");
