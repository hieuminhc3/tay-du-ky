import React from 'react';
import { ChapterTemplate, type ChapterCardProps } from './ChapterTemplates';
import { CHAPTER_CARDS } from '../data/chapters';

/**
 * Thẻ chuyển chương đồng bộ phong cách tranh truyện giấy dó ấm của bộ bối cảnh boi-canh/*.png.
 */
export const ChapterCard: React.FC<{
  index: number;
  title?: string;
  config?: ChapterCardProps;
}> = ({ index, title, config }) => {
  const preset = config ?? CHAPTER_CARDS[index];
  if (preset) {
    return <ChapterTemplate {...preset} />;
  }
  return (
    <ChapterTemplate
      kicker={`PHẦN ${index}`}
      title={title ?? `Phần ${index}`}
      seal="西遊"
      background="duong-thinh-kinh"
      motif="outro"
      sound
    />
  );
};
