<script>
  import { onMount } from 'svelte';
  import { drawScene } from './host-scene.js';

  let canvas;
  let start;
  let ready = $state(false);
  let failed = $state(false);
  let done = $state(false);
  let run = $state(0);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function replay() {
    start = performance.now();
    done = false;
    run++;
  }

  function key(event) {
    if (event.key === 'Escape') location.hash = 'host';
    if (event.target.closest('button,a')) return;
    if (event.code === 'Space' && ready) {
      event.preventDefault();
      if (!event.repeat) replay();
    }
    if (event.key === 'Enter' && done) location.hash = 'board';
  }

  onMount(() => {
    const photo = new Image();
    const crew = new Image();
    const friends = new Image();
    const ctx = canvas.getContext('2d');
    let frame;
    function draw(now) {
      const t = reduced ? 30 : Math.max(0, (now - start) / 1000);
      drawScene(ctx, photo, crew, friends, t);
      if (t >= 30) done = true;
      if (!reduced) frame = requestAnimationFrame(draw);
    }
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      if (ready && reduced) drawScene(ctx, photo, crew, friends, 30);
    }
    resize();
    window.addEventListener('resize', resize);
    let loaded = 0;
    photo.onload = crew.onload = friends.onload = () => {
      if (++loaded < 3) return;
      ready = true;
      replay();
      frame = requestAnimationFrame(draw);
    };
    photo.onerror = crew.onerror = friends.onerror = () => { failed = true; };
    friends.src = './media/images/friends.png';
    crew.src = './media/images/banana-crew.png';
    photo.src = './media/images/hosts.png';
    return () => {
      photo.onload = photo.onerror = crew.onload = crew.onerror = friends.onload = friends.onerror = null;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  });
</script>

<svelte:window onkeydown={key} />

<main aria-label="Õhtujuhtide tutvustus">
  <canvas bind:this={canvas} aria-hidden="true"></canvas>
  {#if ready}
    {#key run}
      <section>
        <h1>Õhtujuhid</h1>
        <div class="names">
          <span>Rasmus Kägu</span>
          <span>Kaur Kadak</span>
        </div>
      </section>
    {/key}
  {:else}
    <p>{failed ? 'Pildi laadimine ebaõnnestus.' : 'Laadin…'}</p>
  {/if}
  {#if done || failed}
    <nav>
      <a href="#host">Tagasi</a>
      {#if !reduced && ready}<button onclick={replay}>↻ Uuesti</button>{/if}
      <a class="play" href="#board">Mängima →</a>
    </nav>
  {/if}
</main>

<style>
  main { height: 100dvh; display: grid; place-items: center; overflow: hidden; position: relative; background: #0c4077; }
  canvas { position: absolute; width: 100%; height: 100%; }
  section { position: absolute; width: min(100vw, 178dvh); aspect-ratio: 16/9; text-align: center; pointer-events: none; }
  h1, span { font-family: 'Avenir Next', 'Arial Black', sans-serif; font-weight: 1000; text-transform: uppercase; }
  h1 {
    position: absolute; top: 5%; width: 100%; font-size: min(8.5vw, 15.1dvh);
    color: #ffdf57; -webkit-text-stroke: .07em #102858; paint-order: stroke fill;
    text-shadow: 0 .065em #102858, 0 .1em #fff;
    animation: title .55s 22s cubic-bezier(.22,1.55,.44,1) both;
  }
  .names { position: absolute; top: 74%; width: 100%; display: flex; justify-content: center; gap: 2%; }
  span { --tilt: -4deg; background: #102858; color: white; font-size: min(3.2vw, 5.7dvh);
    padding: .18em .65em; border: .09em solid white; box-shadow: .1em .13em #ffcd33;
    transform: rotate(var(--tilt)); animation: pop .48s 25s cubic-bezier(.22,1.55,.44,1) both; }
  span + span { --tilt: 3deg; animation-delay: 27s; }
  @keyframes pop { from { opacity: 0; transform: translateY(60%) scale(.3) rotate(var(--tilt)); } }
  @keyframes title { from { opacity: 0; transform: scale(2) rotate(-8deg); } }
  nav { position: absolute; bottom: 2.5dvh; display: flex; align-items: center; gap: 8px; }
  a, button { background: #081e4ec9; color: white; font-size: clamp(13px,1vw,18px); font-weight: 700; border: none; border-radius: 2em; text-decoration: none; padding: .6em 1em; }
  .play { color: #102858; background: #ffdb55; }
  a:hover, button:hover { color: #102858; background: white; }
  p { position: relative; }
  @media (prefers-reduced-motion: reduce) { span, h1 { animation: none; } }
</style>
