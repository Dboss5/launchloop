// Draws the logos and illustrations for the fictional demo products. Run: npx tsx scripts/make-demo-art.mts
import { mkdirSync, writeFileSync } from "node:fs";
import { PRODUCTS } from "../src/lib/demo/products";

mkdirSync("public/demo", { recursive: true });
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 6, o = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" opacity="${o}"/>`;
const ink = "#1C1C21", soft = "#E4E6E8", pale = "#F5F6F7";

const glyphs = [
  '<path d="M18 46 32 16l14 30-14-8z"/>',
  '<circle cx="32" cy="32" r="16"/><circle cx="32" cy="32" r="6" fill="COLOR"/>',
  '<path d="M16 20h32v8H16zM16 32h22v8H16zM16 44h12v6H16z"/>',
  '<path d="M32 14c12 8 14 22 0 36-14-14-12-28 0-36z"/><path d="M32 24v26" stroke="COLOR" stroke-width="3"/>',
  '<path d="M16 16h14v14H16zM34 16h14v14H34zM16 34h14v14H16z"/><circle cx="41" cy="41" r="7"/>',
  '<path d="M14 22h36v24H14z"/><path d="m14 22 18 14 18-14" fill="none" stroke="COLOR" stroke-width="3"/>',
];

PRODUCTS.forEach((p, i) => {
  const c = p.color;
  writeFileSync(`public/demo/${p.slug}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${rect(0, 0, 64, 64, c, 0)}<g fill="#fff">${glyphs[i % glyphs.length].replaceAll("COLOR", c)}</g></svg>\n`);

  for (const shot of [1, 2]) {
    let body = "";
    const s = shot === 2;
    if (p.mock === "board") {
      for (let r = 0; r < 7; r++) for (let k = 0; k < 4; k++) body += rect(330 + k * 205, 210 + r * 62, 60 + ((r * 37 + k * 53) % 110), 14, r === 0 ? ink : (r + k + shot) % 6 === 0 ? c : "#C9CED3", 7, r === 0 ? 0.8 : 1);
      for (let r = 1; r < 7; r++) body += rect(330, 188 + r * 62, 800, 1, soft, 0);
      if (s) body += rect(760, 250, 380, 330, "#fff", 12) + `<rect x="760" y="250" width="380" height="330" rx="12" fill="none" stroke="${soft}" stroke-width="2"/>` + rect(790, 285, 200, 16, ink, 8) + rect(790, 325, 310, 10, "#C9CED3", 5) + rect(790, 348, 260, 10, "#C9CED3", 5) + rect(790, 520, 130, 36, c, 8);
    } else if (p.mock === "chart") {
      const bars = Array.from({ length: 12 }, (_, k) => 70 + ((k * 71 + i * 29 + shot * 47) % 230));
      bars.forEach((h, k) => (body += rect(340 + k * 66, 600 - h, 42, h, k === (s ? 4 : 8) ? c : "#D5D9DD", 6)));
      body += rect(330, 602, 800, 2, soft, 0) + [0, 1, 2].map((k) => rect(330 + k * 200, 200, 90, 12, "#C9CED3", 6) + rect(330 + k * 200, 226, 130, 28, k === 0 ? c : ink, 8)).join("");
    } else if (p.mock === "editor") {
      for (let r = 0; r < 12; r++) body += rect(330 + (r % 4) * 28, 206 + r * 34, 180 + ((r * 97 + i * 31 + shot * 61) % 330), 13, r === (s ? 7 : 4) ? c : r % 5 === 0 ? ink : "#C9CED3", 7);
      body += rect(880, 206, 250, 180, c, 12, 0.12) + rect(905, 232, 130, 14, c, 7) + [0, 1, 2].map((k) => rect(905, 266 + k * 26, 200 - k * 30, 10, c, 5, 0.45)).join("");
    } else {
      for (let r = 0; r < 5; r++) {
        const right = r % 2 === (s ? 0 : 1), w = 300 + ((r * 83 + i * 41) % 180);
        body += rect(right ? 1130 - w : 330, 200 + r * 88, w, 62, right ? c : "#fff", 16) + rect((right ? 1130 - w : 330) + 22, 222 + r * 88, w - 90, 10, right ? "#fff" : "#C9CED3", 5) + rect((right ? 1130 - w : 330) + 22, 240 + r * 88, w - 150, 8, right ? "#fff" : soft, 4, 0.8);
      }
    }
    const nav = [0, 1, 2, 3, 4].map((k) => rect(118, 216 + k * 44, 80 + ((k * 31) % 60), 12, k === shot ? c : "#C9CED3", 6)).join("");
    writeFileSync(`public/demo/${p.slug}-${shot}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">${rect(0, 0, 1280, 720, c, 0, 0.16)}${rect(70, 60, 1140, 600, "#fff", 18)}<path d="M70 78a18 18 0 0 1 18-18h1104a18 18 0 0 1 18 18v62H70z" fill="${pale}"/>${rect(70, 140, 220, 520, pale, 0)}${rect(100, 86, 28, 28, c, 7)}<text x="142" y="107" font-family="system-ui,sans-serif" font-size="20" font-weight="700" fill="${ink}">${p.name}</text>${rect(1070, 84, 110, 32, c, 8)}${nav}${body}</svg>\n`);
  }
});
