import React from 'react';
import { Audio, interpolate, Sequence, staticFile } from 'remotion';
import type { AudioSegment } from '../types';

/**
 * Nhạc nền theo đoạn. Nhạc tự tạo bằng code (am-thanh/nhac), không vướng bản quyền.
 * Mỗi khoảng đoạn dùng một bản; các đoạn liền nhau cùng bản được nối thành một lượt phát.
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

export const MusicBed: React.FC<{ segments: AudioSegment[]; baseOffset: number }> = ({ segments, baseOffset }) => {
  if (segments.length === 0) return null;
  // Merge consecutive segments that share a track
  const runs: Array<{ track: Track; from: number; dur: number }> = [];
  for (const s of segments) {
    const track = trackFor(s.index);
    const last = runs[runs.length - 1];
    if (last && last.track === track) last.dur += s.durationInFrames;
    else runs.push({ track, from: s.from - baseOffset, dur: s.durationInFrames });
  }
  return (
    <>
      {runs.map((r, i) => {
        const fadeIn = i === 0 ? 20 : 30;
        const fadeOut = 30;
        return (
          <Sequence key={i} from={Math.max(0, r.from - (i === 0 ? 0 : 15))} durationInFrames={r.dur + (i === 0 ? 0 : 15) + 15} layout="none">
            <Audio
              src={staticFile(`am-thanh/nhac/${r.track}.mp3`)}
              loop
              volume={(f) =>
                BASE_VOLUME[r.track] *
                interpolate(f, [0, fadeIn, r.dur - fadeOut + 15, r.dur + 30], [0, 1, 1, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })
              }
            />
          </Sequence>
        );
      })}
    </>
  );
};
