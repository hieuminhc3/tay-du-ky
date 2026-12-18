// Đọc kịch bản lời đọc và tách câu. Dùng chung cho build-manifest, danh-sach-cau và ghep-cau,
// để cả ba luôn đánh số đoạn và số câu giống hệt nhau.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const WORKSPACE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SCRIPT_PATH = path.join(WORKSPACE_ROOT, 'kich-ban', 'ngo-khong-yeu-di.md');
export const VOICE_DIR = path.join(WORKSPACE_ROOT, 'giong-doc');
/** Giọng đọc theo câu: giong-doc/cau/<đoạn>-<câu>.mp3 */
export const SENTENCE_DIR = path.join(VOICE_DIR, 'cau');
export const sentenceFile = (paragraph, sentence) => path.join(SENTENCE_DIR, `${paragraph}-${sentence}.mp3`);

/**
 * Mỗi dòng văn bản (không phải tiêu đề, ghi chú) là một đoạn lời đọc, đánh số từ 1.
 * `parsePauseTag(tag)` trả số khung nghỉ nếu tag là [Dừng …]/[Nghỉ …], ngược lại null (tag là trích dẫn).
 */
export function parseScript(mdPath = SCRIPT_PATH, parsePauseTag = () => null) {
  const raw = fs.readFileSync(mdPath, 'utf8');
  const mainPart = raw.split('## Phụ lục')[0];
  const lines = mainPart.split(/\r?\n/);

  const entries = [];
  let currentSectionIndex = 0;
  let currentSectionTitle = '';
  let pendingChapterStart = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === '---') continue;
    if (line.startsWith('# ')) continue;
    if (line.startsWith('*') && !line.startsWith('**')) continue;

    if (line.startsWith('## ')) {
      currentSectionIndex += 1;
      // Strip leading "## 1. " and trailing "(~30 giây)"
      currentSectionTitle = line
        .replace(/^##\s*\d+\.\s*/, '')
        .replace(/\s*\(~[^)]+\)\s*$/, '')
        .trim();
      pendingChapterStart = true;
      continue;
    }

    if (line.startsWith('[') && line.endsWith(']')) {
      const tag = line.slice(1, -1).trim();
      if (entries.length > 0) {
        const prev = entries[entries.length - 1];
        const pauseFrames = parsePauseTag(tag);
        if (pauseFrames != null) {
          prev.explicitPauseFrames = Math.max(prev.explicitPauseFrames ?? 0, pauseFrames);
        } else {
          prev.citation = tag;
        }
      }
      continue;
    }

    entries.push({
      index: entries.length + 1,
      sectionIndex: currentSectionIndex,
      sectionTitle: currentSectionTitle,
      isSectionStart: pendingChapterStart,
      text: line.replace(/\*\*/g, ''),
      rawText: line,
      citation: null,
      explicitPauseFrames: null,
    });
    pendingChapterStart = false;
  }

  return entries;
}

/**
 * Tách một đoạn thành câu: cắt sau . ? ! … (kèm dấu đóng ngoặc kép nếu có) khi theo sau là khoảng trắng.
 * "3.100" hay "hồi 1–2" không bị cắt vì không có khoảng trắng sau dấu chấm.
 */
export function splitSentences(text) {
  return text
    .split(/(?<=[.?!…]["”»')]?)\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
}
