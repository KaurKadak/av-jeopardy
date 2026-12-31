<script>
  import { onMount } from 'svelte';

  let { src, onFinish } = $props();
  let player;
  let heading;
  let blocked = $state(false);
  let progress = $state(0);

  function play() {
    blocked = false;
    player.play().catch(error => {
      if (error.name === 'NotAllowedError') blocked = true;
      else if (error.name !== 'AbortError') onFinish();
    });
  }

  onMount(() => {
    const audio = player;
    heading.focus();
    play();
    return () => audio.pause();
  });
</script>

<main class="intro" aria-labelledby="activity-title">
  <audio bind:this={player} {src} onended={onFinish} onerror={onFinish}
    ontimeupdate={() => {
      if (player.duration) progress = player.currentTime / player.duration;
    }}></audio>

  <div class="stage">
    <svg viewBox="-180 -180 360 360" aria-hidden="true">
      <g class="rays">
        {#each Array(36) as _, i}
          <path transform={'rotate(' + i * 10 + ')'} d={'M0 -116 v-' + (i % 3 === 0 ? 46 : 14)}
            stroke={i % 3 === 0 ? '#ffce75' : '#879fff'} stroke-width="3" stroke-linecap="round"/>
        {/each}
      </g>
      <g class="watch">
        <path d="M0 -91v-19 M-13 -110h26 M61 -66l14 -14" fill="none" stroke="#fff1d2" stroke-width="11" stroke-linecap="round"/>
        <circle r="92" fill="#121c46" stroke="#fff1d2" stroke-width="7"/>
        <circle r="78" fill="none" stroke="#415899" stroke-width="9" pathLength="60" stroke-dasharray=".32 .68"/>
        <circle r="78" fill="none" stroke="#ffce75" stroke-width="9" pathLength="1" stroke-dasharray="1" stroke-dashoffset={1-progress} transform="rotate(-90)" class="dial"/>
        <path class="bolt" fill="#ffce75" d="M13 -59L-39 9H-6L-14 59L40 -12H7Z"/>
      </g>
    </svg>
    <h1 id="activity-title" tabindex="-1" bind:this={heading}>Tegevusülesanne</h1>
  </div>
  <div class="actions">
    {#if blocked}<button class="primary-button" onclick={play}>Käivita heli</button>{/if}
    <button class="skip" onclick={onFinish}>Jäta vahele »</button>
  </div>
</main>

<style>
  .intro {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    background: radial-gradient(ellipse at 50% 42%, #304eab, #18295e 45%, #0c1226 85%);
    overflow: hidden;
  }
  .stage { text-align: center; padding-bottom: 5dvh; animation: enter .55s cubic-bezier(.2,.8,.3,1.3); }
  svg { width: min(74vw, 56dvh); display: block; margin: auto; overflow: visible; }
  .rays { animation: turn 22s linear infinite; }
  .watch { animation: swing 1.4s ease-in-out infinite alternate; }
  .dial { transition: stroke-dashoffset .25s linear; }
  .bolt { animation: pulse .7s ease-in-out infinite alternate; }
  h1 {
    margin: 0;
    font-size: min(8vw, 11dvh);
    letter-spacing: -.045em;
    font-weight: 900;
    text-transform: uppercase;
    color: #fff1d2;
    text-shadow: 0 .065em #253c85, 0 .13em .35em #091336;
    outline: none;
  }
  .actions { position: fixed; bottom: 3dvh; display: flex; align-items: center; gap: 12px; }
  .skip { color: #c4cfec; background: transparent; padding: 10px 16px; border: 0; }
  .skip:hover { color: white; }
  @keyframes enter { from { opacity: 0; transform: scale(.65) translateY(3vh); } }
  @keyframes turn { to { transform: rotate(360deg); } }
  @keyframes swing { from { transform: rotate(-9deg); } to { transform: rotate(9deg); } }
  @keyframes pulse { to { transform: scale(1.13); filter: drop-shadow(0 0 9px #ffa931); } }
  @media (prefers-reduced-motion: reduce) {
    .stage, .rays, .watch, .bolt { animation: none; }
    .dial { transition: none; }
  }
</style>
