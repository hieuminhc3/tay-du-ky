import type { AudioSegment } from '../types';
import type { ChapterCardProps } from '../components/ChapterTemplates';

/** Thời lượng chuẩn mỗi thẻ chương chèn giữa các phần (3 giây @ 30fps) */
export const CHAPTER_CARD_FRAMES = 90;

/**
 * Cấu hình thẻ chương đồng bộ phong cách tranh truyện bối cảnh cho toàn bộ video.
 * - Phần 1 (Cold open): vào thẳng hành động để giữ chân người xem.
 * - Phần 2 (Nguồn & câu hỏi): nối liền mạch phòng kể chuyện từ #4 sang #5, không cắt thẻ chương.
 * - Phần 3–9: mỗi phần mở đầu bằng thẻ chương tranh truyện riêng (chèn trước giọng đọc, không đè chữ/thoại).
 */
export const CHAPTER_CARDS: Record<number, ChapterCardProps> = {
  3: {
    kicker: 'PHẦN 3',
    title: 'Ngộ Không Thời Đỉnh Cao',
    subtitle: 'Từ hòn đá Hoa Quả Sơn đến Tề Thiên Đại Thánh',
    seal: '花果山',
    background: 'nui-hoa-qua',
    motif: 'stone',
    sound: true,
  },
  4: {
    kicker: 'PHẦN 4',
    title: 'Huyền Thoại Có Một Vết Nứt',
    subtitle: 'Những lần thất bại ngay thời Đại náo Thiên cung',
    seal: '天宮',
    background: 'cong-nam-thien-mon',
    motif: 'crack',
    sound: true,
  },
  5: {
    kicker: 'PHẦN 5',
    title: 'Trên Đường Thỉnh Kinh',
    subtitle: 'Những lần Đại Thánh phải đi cầu cứu',
    seal: '取經',
    stopX: 540,
    badge: 'pilgrimage',
    sound: true,
  },
  6: {
    kicker: 'PHẦN 6',
    title: 'Những Trận Thắng Một Mình',
    subtitle: 'Khi yêu quái không có người chống lưng',
    seal: '降妖',
    background: 'dong-yeu-quai',
    motif: 'solo',
    sound: true,
  },
  7: {
    kicker: 'PHẦN 7',
    title: 'Trả Lời Câu Hỏi',
    subtitle: 'Ngộ Không không yếu đi — ba thứ đã thay đổi',
    seal: '悟道',
    background: 'tay-thien-linh-son',
    motif: 'insight',
    sound: true,
  },
  8: {
    kicker: 'PHẦN 8',
    title: 'Nguyên Tác Và Phim 1986',
    subtitle: 'Khác biệt giữa truyện 100 hồi và ký ức màn ảnh',
    seal: '原著',
    background: 'thien-dinh',
    motif: 'compare',
    sound: true,
  },
  9: {
    kicker: 'PHẦN 9',
    title: 'Lời Kết',
    subtitle: 'Vấn đề chưa bao giờ chỉ nằm ở sức mạnh',
    seal: '西遊',
    background: 'duong-thinh-kinh',
    motif: 'outro',
    sound: true,
  },
};

export interface ScheduledChapterCard {
  sectionIndex: number;
  from: number;
  durationInFrames: number;
  config: ChapterCardProps;
}

export interface ScheduledSegment {
  segment: AudioSegment;
  from: number;
  /** True when a chapter card directly precedes this segment */
  precededByChapterCard: boolean;
}

export interface VideoSchedule {
  cards: ScheduledChapterCard[];
  segments: ScheduledSegment[];
  totalFrames: number;
}

/**
 * Xây dựng trục thời gian thống nhất cho cả bản đầy đủ lẫn từng composition theo chương (`Phan-3`..`Phan-9`).
 * Thẻ chương được chèn tách bạch trước câu đầu mỗi phần nên tuyệt đối không đè lên thoại hay cắt hụt đoạn ngắn.
 */
export function buildVideoSchedule(sliced: AudioSegment[]): VideoSchedule {
  if (sliced.length === 0) {
    return { cards: [], segments: [], totalFrames: 1 };
  }

  const baseOffset = sliced[0].from;
  const cards: ScheduledChapterCard[] = [];
  const scheduled: ScheduledSegment[] = [];
  let extraOffset = 0;
  let lastSection = -1;

  for (const seg of sliced) {
    const isNewSection = seg.sectionIndex !== lastSection;
    const cardConfig = isNewSection && seg.isSectionStart ? CHAPTER_CARDS[seg.sectionIndex] : undefined;
    let precededByChapterCard = false;

    if (cardConfig) {
      cards.push({
        sectionIndex: seg.sectionIndex,
        from: seg.from - baseOffset + extraOffset,
        durationInFrames: CHAPTER_CARD_FRAMES,
        config: cardConfig,
      });
      extraOffset += CHAPTER_CARD_FRAMES;
      precededByChapterCard = true;
    }

    scheduled.push({
      segment: seg,
      from: seg.from - baseOffset + extraOffset,
      precededByChapterCard,
    });
    lastSection = seg.sectionIndex;
  }

  const last = scheduled[scheduled.length - 1];
  const totalFrames = last.from + last.segment.durationInFrames;

  return { cards, segments: scheduled, totalFrames };
}
