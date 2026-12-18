// The cache only exists after npm run prerender.
declare module '*.generated.json' {
  const layers: import('./components/rigLayers').RenderLayers;
  export default layers;
}
