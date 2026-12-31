<script>
  import { onMount } from 'svelte';
  import { clueValue, rowCount } from './game.js';

  let { round, categories, onFinish } = $props();
  const hints = new Map([
    ['Tao riimi', 'Leia vihje põhjal kaks riimuvat sõna.'],
    ['Khaldsed sõnad', 'Kuidas DJ Khaled lause lõpetab?'],
    ['Kuula ja kuluta', 'Tunne kaubamärk reklaami heli järgi ära.'],
    ['Halvasti seletatud film', 'Arva ära film, mida on kirjeldatud eriti halvasti.'],
    ['Sarja intro laulud', 'Millisest sarjast on see tunnuslugu?'],
    ['Kreisiraadio nimed', 'Milline neljast nimest kõlas „Kreisiraadios“?'],
    ['Kuulus kuppel', 'Tunne kuulus eestlane pealae järgi ära.'],
    ['Mis? Kes? Eesti', 'Mis sündmus toimus sel ajal ja selles kohas?'],
    ['Sarja toimumiskoht', 'Millise Eesti sarja tegevus toimub pildil olevas kohas?'],
    ['Eesti Monopol', 'Leia vihje ja mängulaua järgi puuduv kohanimi.'],
  ]);
  let step = $state(-1);
  let title;
  let timer;
  let finished = false;
  let label = $derived(round === 0 ? 'I voor' : 'II voor');
  let category = $derived(categories[step]?.name || `Kategooria ${step + 1}`);

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(advance, step < 0 ? 3600 : 5600);
  }

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    onFinish();
  }

  function advance() {
    if (step === categories.length - 1) return finish();
    step++;
    schedule();
  }

  function key(event) {
    if (event.repeat) return;
    if (event.key === 'Escape') finish();
    if (event.target.closest('button')) return;
    if (['Space', 'ArrowRight', 'Enter'].includes(event.code)) {
      event.preventDefault();
      advance();
    }
  }

  onMount(() => {
    title.focus();
    schedule();
    return () => clearTimeout(timer);
  });
</script>

<svelte:window onkeydown={key} />
<main class="round-intro" aria-label={label}>
  <div class="stage" tabindex="-1" bind:this={title} aria-live="polite">
    {#key step}
      <section>
        <div class="eyebrow">{step < 0 ? 'Mäng algab' : label + '  ·  ' + (step + 1) + ' / ' + categories.length}</div>
        <h1>{step < 0 ? label : category}</h1>
        {#if step < 0}
          <p>{clueValue(round, 0)}–{clueValue(round, rowCount - 1)} punkti</p>
        {:else}
          <p>{hints.get(category) ?? ''}</p>
        {/if}
      </section>
    {/key}
  </div>
  <div class="track" aria-hidden="true">
    {#each categories as item, i}
      <div class={{ past: i < step, current: i === step }}></div>
    {/each}
  </div>
  <nav>
    <button class="skip" onclick={finish}>Jäta vahele</button>
    <button class="primary-button" onclick={advance}>{step === categories.length - 1 ? 'Mängima' : 'Edasi'} →</button>
  </nav>
</main>

<style>
  .round-intro {
    position: relative; overflow: hidden; isolation: isolate;
    min-height: 100dvh; display: grid; grid-template-rows: 1fr auto auto;
    background: radial-gradient(ellipse at 50% 42%, #284da8, #142853 56%, #070d21);
  }
  .round-intro::before {
    content: ''; position: absolute; z-index: -1; width: 200vmax; height: 200vmax;
    top: 45%; left: 50%; translate: -50% -50%;
    background: repeating-conic-gradient(#ffffff06 0 7deg, transparent 7deg 15deg);
    animation: spin 160s linear infinite;
  }
  .stage { align-self: center; padding: 5vh 5vw 0; text-align: center; outline: none; }
  section { animation: arrive .8s cubic-bezier(.16,.88,.36,1.22) both; }
  .eyebrow { color: #d3e2ff; font-weight: 750; text-transform: uppercase; letter-spacing: .18em; font-size: clamp(14px, 2vw, 30px); }
  h1 { margin: 3dvh auto; font-size: clamp(2.4rem, min(9vw, 16dvh), 10rem); color: #ffda84;
    text-shadow: 0 .045em #8b4e17, 0 .09em .2em #08163f; text-wrap: balance; overflow-wrap: anywhere; }
  p { font-size: clamp(1.1rem, 3vw, 3rem); text-wrap: balance; min-height: 1.4em; }
  .track { display: flex; width: min(60vw, 580px); margin: 4dvh auto; gap: 8px; }
  .track div { height: 6px; flex: 1; background: #ffffff33; border-radius: 6px; overflow: hidden; }
  .track .past, .current::after { background: #ffda84; }
  .current::after { content: ''; display: block; height: 100%; transform-origin: left; animation: fill 5.6s linear both; }
  nav { display: flex; justify-content: center; gap: 16px; padding-bottom: 4dvh; }
  .skip { background: none; border: 0; color: #dae6ff; }
  @keyframes arrive { from { opacity: 0; transform: translateY(20px) scale(.86); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fill { from { transform: scaleX(0); } }
  @media (prefers-reduced-motion: reduce) {
    section, .round-intro::before, .current::after { animation: none; }
  }
</style>
