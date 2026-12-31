<script module>
  // Label centers and angles in the original PNG coordinate systems.
  const layouts = {
    viru: { w: 428, h: 320, x: 169, y: 148, angle: -29, width: 122, height: 28, turn: 0 },
    tartu: { w: 366, h: 322, x: 171, y: 196, angle: 25, width: 98, height: 40, turn: 180 },
    tondi: { w: 404, h: 334, x: 150, y: 212, angle: 25, width: 80, height: 29, turn: 180 },
    sopruse: { w: 450, h: 322, x: 254, y: 184, angle: -25, width: 107, height: 40, turn: 180 },
  };
  export function layoutFor(clue) {
    return clue.type === 'image' && Object.hasOwn(layouts, clue.monopolySquare)
      ? layouts[clue.monopolySquare] : null;
  }
</script>

<script>
  let { clue, layout, revealed } = $props();
  let { w, h, x, y, angle, width, height, turn } = $derived(layout);
</script>

<svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={clue.imageAlt}>
  <g transform={`rotate(${turn} ${w / 2} ${h / 2})`}>
    <image href={clue.image} width={w} height={h} />
    {#if !revealed}
      <g transform={`translate(${x} ${y}) rotate(${angle + turn})`}>
        <rect x={-width/2} y={-height/2} {width} {height} rx="6" fill="#13244c" stroke="#ffda89" stroke-width="2" />
        <text y="8" text-anchor="middle" fill="#ffda89" font-size="23" font-weight="800">?</text>
      </g>
    {/if}
  </g>
</svg>

<style>
  svg { display: block; width: 100%; max-height: 48dvh; border-radius: 12px; }
</style>
