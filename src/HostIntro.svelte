<script>
  import { onMount } from 'svelte';
  import { drawScene } from './host-scene.js';

  const promptMode = new URLSearchParams(location.search).has('prompt');
  const lines = [
    [0, 'Daamid ja härrad…'],
    [3, 'Aasta on lõppemas. Aga üks asi on veel tegemata.'],
    [6, 'On aeg selgitada välja, kes on meie seast kõige targem…'],
    [10, '…ja kellel on lihtsalt kõige rohkem õnne.'],
    [13, 'Selleks oleme kohale toonud kaks oma ala absoluutset tipptegijat.'],
    [17, 'Mehed, kes ei vaja tutvustamist…'],
    [19, ''],
    [20, '…aga teeme seda ikkagi.'],
    [22, 'Teie tänase õhtu juhid!'],
    [25, 'RASMUS KÄGU!'],
    [27, 'JAAAAAA KAUR KADAK!'],
    [30, ''],
  ];
  let elapsed = $state(0);
  let cue = $derived(lines.findLastIndex(([time]) => time <= elapsed));
  let voice;
  let blocked = $state(false);
  let speaking = $state(false);
  let silent = $state(false);
  let canvas;
  let start;
  let ready = $state(false);
  let failed = $state(false);
  let done = $state(false);
  let run = $state(0);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function replay() {
    blocked = false;
    speaking = false;
    if (voice && !silent) {
      voice.currentTime = 0;
      voice.play().catch(error => {
        if (error.name === 'NotAllowedError') blocked = true;
        else if (error.name !== 'AbortError') {
          silent = true;
          replay();
        }
      });
    }
    elapsed = promptMode ? -3 : 0;
    start = performance.now() - elapsed * 1000;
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
      const narrated = voice && !silent;
      const seconds = narrated && !voice.ended ? voice.currentTime : (now - start) / 1000;
      if (narrated && !voice.ended) start = now - seconds * 1000;
      if (promptMode) elapsed = Math.min(30, Math.max(-3, seconds));
      const t = reduced ? 30 : Math.max(0, seconds);
      drawScene(ctx, photo, crew, friends, t);
      if (seconds >= 30 && (!narrated || voice.ended)) done = true;
      if (!reduced || promptMode || narrated) frame = requestAnimationFrame(draw);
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
      voice?.pause();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  });
</script>

<svelte:window onkeydown={key} />

<main aria-label="Õhtujuhtide tutvustus">
  {#if !promptMode}
    <audio bind:this={voice} preload="auto" src="./media/audio/intro-mix.m4a" onplaying={() => { speaking = true; }}></audio>
  {/if}
  {#if blocked}
    <button class="start" onclick={replay}>▶ Alusta tutvustust</button>
  {/if}
  <canvas bind:this={canvas} aria-hidden="true"></canvas>
  {#if ready}
    {#if promptMode && !done}
      <aside>
        {#if cue < 0}
          <strong>Valmis? {Math.ceil(-elapsed)}</strong>
          <div>{lines[0][1]}</div>
        {:else}
          <strong>{lines[cue][1] || '⏸ Paus'}</strong>
          <div>{lines[cue + 1][1] || (cue === lines.length - 2 ? 'Lõpp' : '⏸ Paus')}</div>
          <progress aria-label="Rea ajakulu" value={elapsed - lines[cue][0]} max={lines[cue+1][0] - lines[cue][0]}></progress>
        {/if}
      </aside>
    {/if}
    {#if elapsed >= 0 && (promptMode || speaking || silent)}
    {#key run}
      <section>
        <h1>Õhtujuhid</h1>
        <div class="names">
          <span>Rasmus Kägu</span>
          <span>Kaur Kadak</span>
        </div>
      </section>
    {/key}
    {/if}
  {:else}
    <p>{failed ? 'Pildi laadimine ebaõnnestus.' : 'Laadin…'}</p>
  {/if}
  {#if done || failed}
    <nav>
      <a href="#host">Tagasi</a>
      {#if (!reduced || promptMode) && ready}<button onclick={replay}>↻ Uuesti</button>{/if}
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
  aside {
    position: absolute; z-index: 1; bottom: 3%; padding: 1em 2vw;
    width: min(94%, 1280px); text-align: center; background: #04112eee;
    border-radius: 16px; overflow: hidden; font-size: clamp(14px, 1.65vw, 30px);
  }
  aside strong { display: block; color: white; font-size: 1.7em; line-height: 1.15; text-wrap: balance; }
  aside div { margin-top: .5em; color: #b6c8ea; }
  progress { position: absolute; bottom: 0; left: 0; width: 100%; height: 6px; accent-color: #ffda58; }
  nav { position: absolute; bottom: 2.5dvh; display: flex; align-items: center; gap: 8px; }
  a, button { background: #081e4ec9; color: white; font-size: clamp(13px,1vw,18px); font-weight: 700; border: none; border-radius: 2em; text-decoration: none; padding: .6em 1em; }
  .start { position: absolute; z-index: 2; background: #ffdb55; color: #102858; font-size: 1.4rem; }
  .play { color: #102858; background: #ffdb55; }
  a:hover, button:hover { color: #102858; background: white; }
  p { position: relative; }
  @media (prefers-reduced-motion: reduce) { span, h1 { animation: none; } }
</style>
