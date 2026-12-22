#!/usr/bin/env node
/**
 * Verifies local LoRA checkpoints in `<repo>/models/` against SHA-256 checksums
 * stored in Google Drive (`no-game-no-life-lora`, Folder ID: 1RHAxJaCMnWXq5KknRcVtUI33F8eFGIg_).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const modelsDir = path.join(repoRoot, 'models');

const DRIVE_FOLDER_ID = '1RHAxJaCMnWXq5KknRcVtUI33F8eFGIg_';
const DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DRIVE_FOLDER_ID}`;

const ASSETS = [
  {
    name: 'matsuura_sdxl_lora_e20.safetensors',
    driveId: '1Dm-Pk6_lbTfXetHGqTg0A2oYSaeAsavX',
    sha256: '9e817904bf70629faf99cd17ca2c00ea1fa36e38ff08b610116269cb1d7c16e3',
    required: true,
    note: '主生产权重（Epoch 20，用于 Deck.png / Ranger.png 手绘重绘）',
  },
  {
    name: 'matsuura_sdxl_lora_e30.safetensors',
    driveId: '1Fj9j9AICNLQBxcDY0XxlHRha6c9QeEog',
    sha256: '1318abbe73efe910ee0912a5948036634adbaa06fda5bd31c9e5f155afe75949',
    required: false,
    note: '备选高风格化权重（Epoch 30，可选下载）',
  },
];

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.allocUnsafe(1024 * 1024);
  try {
    let bytesRead = 0;
    while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, bytesRead));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

fs.mkdirSync(modelsDir, { recursive: true });

let missingRequired = false;
console.log(`Checking LoRA checkpoints in ${modelsDir} ...\n`);

for (const item of ASSETS) {
  const target = path.join(modelsDir, item.name);
  if (!fs.existsSync(target)) {
    const tag = item.required ? '[MISSING - REQUIRED]' : '[MISSING - OPTIONAL]';
    console.log(`${tag} ${item.name} — ${item.note}`);
    console.log(`  gdrive readonly download ${item.driveId} --out models/${item.name}\n`);
    if (item.required) missingRequired = true;
    continue;
  }
  const actual = sha256File(target);
  if (actual !== item.sha256) {
    console.error(`[CHECKSUM MISMATCH] ${item.name}`);
    console.error(`  expected: ${item.sha256}`);
    console.error(`  actual:   ${actual}\n`);
    missingRequired = true;
  } else {
    console.log(`[OK] ${item.name} (SHA-256 verified)`);
  }
}

console.log(`\nGoogle Drive Folder: ${DRIVE_FOLDER_URL}`);
if (missingRequired) {
  console.log('Tip: Follow docs/MIGRATION.md to pull missing weights from Google Drive.');
  process.exitCode = 1;
} else {
  console.log('All required LoRA models are ready!');
}
