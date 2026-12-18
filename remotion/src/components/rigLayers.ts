import {staticFile} from 'remotion';
import type {CharacterSlug} from '../types';

export type RenderLayers = Record<string, {
  name: string;
  left: number;
  top: number;
  width: number;
  height: number;
}>;

// Only the dedicated render entry point loads the cache. Studio sees live assets.
let renderLayers: RenderLayers | undefined;
export const setRenderLayers = (layers: RenderLayers) => {
  renderLayers = layers;
};

export function rigLayer(slug: CharacterSlug, file: string, style: React.CSSProperties) {
  if (!renderLayers) return {src: staticFile(`nhan-vat/${slug}/layers/${file}`), style};
  const layer = renderLayers[`${slug}/${file}`];
  if (!layer) throw new Error(`Missing render layer: ${slug}/${file}`);
  const src = staticFile(`layers/${layer.name}`);
  if (layer.width === style.width && layer.height === style.height) return {src, style};
  // Keep the full rig box so rotations and shadows still use the original pivots.
  return {
    src,
    style: {
      ...style,
      objectFit: 'none' as const,
      objectPosition: `${layer.left}px ${layer.top}px`,
    },
  };
}
