<script>
  import { onMount } from 'svelte';
  import { game, loadGame, updateGame } from './game-state.svelte.js';
  import Board from './Board.svelte';
  import HostIntro from './HostIntro.svelte';
  import Host from './Host.svelte';

  function currentView() {
    return { '#host': 'host', '#intro': 'intro' }[location.hash] ?? 'board';
  }

  let view = $state(currentView());

  function openHost(event) {
    if (view === 'board' && event.altKey && event.shiftKey && event.code === 'KeyH' && document.querySelector('.game-view')) {
      event.preventDefault();
      location.hash = 'host';
    }
  }

  onMount(() => {
    const readLocation = () => {
      const nextView = currentView();
      if (view === 'intro' && nextView === 'board' && game.ready) {
        const round = game.current.rounds[game.current.round];
        if (!round.categories.some(category => category.clues.some(clue => clue?.used))) {
          updateGame(next => { next.rounds[next.round].introShown = false; });
        }
      }
      view = nextView;
    };
    readLocation();
    window.addEventListener('hashchange', readLocation);
    loadGame();
    return () => window.removeEventListener('hashchange', readLocation);
  });
</script>

<svelte:window onkeydown={openHost} />

{#if view === 'intro'}
  <HostIntro />
{:else if view === 'host'}
  <main class="shell">
    {#if game.ready}
      <Host />
    {:else}
      <p role="status">Loading…</p>
    {/if}
  </main>
  {#if game.ready}
    <footer class="shell site-footer">
      <span role="status">{game.saveStatus}</span>
    </footer>
  {/if}
{:else if game.ready}
  <Board />
{/if}
