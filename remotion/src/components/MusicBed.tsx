import React from 'react';
import { Audio, interpolate, Sequence, staticFile } from 'remotion';
import type { ScheduledChapterCard, ScheduledSegment } from '../data/chapters';
import { ActiveSequences } from './ActiveSequences';

/**
 * Nhạc nền theo đoạn. Nhạc tự tạo bằng code (am-thanh/nhac), không vướng bản quyền.
 * Mỗi khoảng đoạn dùng một bản; các đoạn liền nhau cùng bản được nối thành một lượt phát,
 * đồng thời phủ mượt qua các thẻ chương chuyển phần.
 */
type Track = 'hung-trang' | 'phieu-luu' | 'cang-thang' | 'tram-lang';

const RANGES: Array<[number, number, Track]> = [
  [1, 4, 'hung-trang'], // cold open
  [5, 22, 'phieu-luu'], // giới thiệu, học đạo, Long cung, Bật Mã Ôn, đào tiên
  [23, 36, 'hung-trang'], // mười vạn thiên binh, Nhị Lang, lò Bát Quái, bàn tay Phật
  [37, 44, 'tram-lang'], // đếm ba lần thua, Đường Tăng, vòng Kim Cô
  [45, 62, 'cang-thang'], // các trận cầu cứu
  [63, 66, 'phieu-luu'], // yêu quái không chống lưng
  [67, 78, 'tram-lang'], // trả lời câu hỏi
  [79, 82, 'phieu-luu'], // truyện khác phim
  [83, 85, 'tram-lang'],
  [86, 86, 'cang-thang'], // teaser Lục Nhĩ Mi Hầu
  [87, 88, 'phieu-luu'],
];

const BASE_VOLUME: Record<Track, number> = {
  'hung-trang': 0.13,
  'phieu-luu': 0.11,
  'cang-thang': 0.12,
  'tram-lang': 0.1,
};

const trackFor = (index: number): Track =>
  RANGES.find(([a, b]) => index >= a && index <= b)?.[2] ?? 'phieu-luu';

export function buildMusicRuns(scheduled: ScheduledSegment[], cards: ScheduledChapterCard[]) {
  if (scheduled.length === 0) return [];

  // Build ordered music blocks covering both chapter cards (using the incoming section's track) and segments
  const cardBySection = new Map<number, ScheduledChapterCard>(cards.map((c) => [c.sectionIndex, c]));
  const items: Array<{ track: Track; from: number; dur: number }> = [];

  for (const entry of scheduled) {
    const track = trackFor(entry.segment.index);
    if (entry.precededByChapterCard) {
      const card = cardBySection.get(entry.segment.sectionIndex);
      if (card) {
        items.push({ track, from: card.from, dur: card.durationInFrames });
      }
    }
    items.push({ track, from: entry.from, dur: entry.segment.durationInFrames });
  }

  // Merge consecutive blocks that share a track
  const merged: Array<{ track: Track; from: number; dur: number }> = [];
  for (const item of items) {
    const last = merged[merged.length - 1];
    if (last && last.track === item.track && Math.abs(last.from + last.dur - item.from) <= 2) {
      last.dur = item.from + item.dur - last.from;
    } else {
      merged.push({ ...item });
    }
  }
  return merged;
}

export const MusicBed: React.FC<{
  scheduled: ScheduledSegment[];
  cards: ScheduledChapterCard[];
}> = ({ scheduled, cards }) => {
  const runs = React.useMemo(() => buildMusicRuns(scheduled, cards), [scheduled, cards]);

  if (scheduled.length === 0) return null;

  const startsAtColdOpen = scheduled[0].segment.index === 1;

  return (
    <ActiveSequences>
      {runs.map((r, i) => {
        const fadeIn = i === 0 ? 20 : 30;
        const fadeOut = 30;
        return (
          <Sequence
            key={i}
            from={Math.max(0, r.from - (i === 0 ? 0 : 15))}
            durationInFrames={r.dur + (i === 0 ? 0 : 15) + 15}
            layout="none"
          >
            <Audio
              src={staticFile(`am-thanh/nhac/${r.track}.mp3`)}
              loop
              volume={(f) =>
                BASE_VOLUME[r.track] *
                (r.from === 0 && startsAtColdOpen && r.track === 'hung-trang'
                  ? interpolate(f, [553, 590, 642, 681, 692], [1, 0.4, 0.22, 0.05, 0], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    })
                  : 1) *
                interpolate(f, [0, fadeIn, Math.max(fadeIn + 1, r.dur - fadeOut + 15), r.dur + 30], [0, 1, 1, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })
              }
            />
          </Sequence>
        );
      })}
    </ActiveSequences>
  );
};
