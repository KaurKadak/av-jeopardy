<script>
  import { onDestroy } from 'svelte';
  import { youtubeId } from './game.js';

  let { clue } = $props();
  let player;
  let blocked = $state(false);

  function closePlayer() {
    player?.close();
  }

  function openPlayer() {
    if (player && !player.closed) {
      player.focus();
      return;
    }
    player = window.open(`./player.html#${youtubeId(clue.videoUrl)}`, '_blank', 'popup,width=720,height=405');
    blocked = !player;
  }

  onDestroy(closePlayer);
</script>

<svelte:window onpagehide={closePlayer} />

<div>
  {#if clue.audio}
    <audio controls src={clue.audio} aria-label="Audio clue"></audio>
  {:else}
    <button class="secondary-button" onclick={openPlayer}>Open host player</button>
    {#if blocked}<p role="alert">Allow pop-ups for this site and try again.</p>{/if}
  {/if}
</div>

<style>
  div { margin-top: 20px; text-align: center; }
  audio { width: min(100%, 440px); }
</style>
