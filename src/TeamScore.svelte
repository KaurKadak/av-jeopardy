<script>
  import { updateGame } from './game-state.svelte.js';

  let { team } = $props();

  function adjustScore(delta) {
    const score = team.score + delta;
    if (!Number.isSafeInteger(score)) return;
    updateGame((next) => {
      next.teams.find((item) => item.id === team.id).score = score;
    });
  }
</script>

<div class="score-controls">
  <button type="button" disabled={!Number.isSafeInteger(team.score - 100)} aria-label={`Subtract 100 from ${team.name}`} onclick={() => adjustScore(-100)}>−</button>
  <output aria-label={`${team.name} score`}>{team.score.toLocaleString()}</output>
  <button type="button" disabled={!Number.isSafeInteger(team.score + 100)} aria-label={`Add 100 to ${team.name}`} onclick={() => adjustScore(100)}>+</button>
</div>
