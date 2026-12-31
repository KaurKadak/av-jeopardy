<script>
  import { tick } from 'svelte';
  import RoundIntro from './RoundIntro.svelte';
  import ActivityIntro from './ActivityIntro.svelte';
  import MonopolyImage, { layoutFor } from './MonopolyImage.svelte';
  import AudioClue from './AudioClue.svelte';
  import TeamScore from './TeamScore.svelte';
  import { game, updateGame } from './game-state.svelte.js';
  import { clueValue, isDraft, rowCount, youtubeId } from './game.js';

  let board = $state();
  let intro = $state(false);
  let questionTitle = $state();
  let active = $state(null);
  let revealed = $state(false);
  let preparing = $state(false);
  let round = $derived(game.current.round);
  let categories = $derived(game.current.rounds[round].categories);

  let showRound = $derived.by(() => {
    const current = game.current.rounds[round];
    if (current.introShown === true) return false;
    const clues = categories.flatMap(category => category.clues).filter(clue => clue && !isDraft(clue));
    return clues.length > 0 && (current.introShown === false || !clues.some(clue => clue.used));
  });

  async function finishRoundIntro() {
    updateGame(next => { next.rounds[next.round].introShown = true; });
    await tick();
    board?.focus();
  }

  async function openClue(column, row) {
    active = { column, row, clue: categories[column].clues[row] };
    revealed = false;
    preparing = active.clue.type === 'activity';
    intro = preparing && !!game.current.activitySound;
    if (!intro) await focusQuestion();
  }

  async function focusQuestion() {
    intro = false;
    await tick();
    questionTitle?.focus();
  }

  async function returnToBoard(played = false) {
    intro = false;
    const { column, row } = active;
    if (played) {
      updateGame((next) => {
        const current = next.rounds[round];
        current.categories[column].clues[row].used = true;
        const complete = current.categories.every(category =>
          category.clues.every(clue => !clue || clue.used || isDraft(clue)));
        if (round === 0 && complete) {
          next.round = 1;
          next.rounds[1].introShown = false;
        }
      });
    }
    active = null;
    await tick();
    const target = played ? board : board.querySelector(`[data-clue="${column}:${row}"]`);
    target?.focus();
  }

  function handleKeydown(event) {
    if (active && event.key === 'Escape') {
      event.preventDefault();
      returnToBoard();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if showRound}
  <RoundIntro {round} {categories} onFinish={finishRoundIntro} />
{:else if active && intro}
  <ActivityIntro src={game.current.activitySound.audio} onFinish={focusQuestion} />
{:else if active}
  {@const clue = active.clue}
  {@const layout = layoutFor(clue)}
  {@const photoChoice = clue.type === 'multiple' && clue.answerPhoto}
  <main class="question-view" aria-labelledby="question-title">
    <div class="question-scroll">
      <div class="question-content" class:photo-choice={!!photoChoice} class:property-card={!!layout || (clue.type === 'image' && (clue.answerPhoto || categories[active.column].name === 'Sarja toimumiskoht'))} class:video-options={clue.type === 'videoPair' && !!clue.choices}>
        <div class="clue-meta">
          <span>{categories[active.column].name || `Category ${active.column + 1}`}</span>
          <b>{clueValue(round, active.row)}</b>
        </div>
        {#if clue.type === 'activity'}<p class="activity-label">Tegevusülesanne</p>{/if}
        <h1 class:long-clue={clue.type === 'regular' && clue.question.length > 140} id="question-title" bind:this={questionTitle} tabindex="-1">
          {preparing ? 'Valige igast võistkonnast üks osaleja.' : clue.question}
        </h1>
        {#if layout}
          <MonopolyImage {clue} {layout} {revealed} />
        {:else if clue.type === 'image'}
          {@const showPhoto = revealed && clue.answerPhoto}
          {#key showPhoto}
            <img class="clue-image" class:portrait={!!clue.answerPhoto}
              src={showPhoto ? clue.answerPhoto.image : clue.image}
              alt={showPhoto ? clue.answer : clue.imageAlt} />
          {/key}
        {:else if clue.type === 'audio'}
          <AudioClue {clue} />
        {:else if clue.type === 'video' || clue.type === 'videoPair'}
          {@const clip = revealed && clue.type === 'videoPair' ? clue.answerClip : clue}
          {#key clip}
            {#if clip.video}
              <video class="clue-video" controls playsinline src={clip.video} aria-label="Video clue"></video>
            {:else}
              <iframe
                class="clue-video"
                src={`https://www.youtube.com/embed/${youtubeId(clip.videoUrl)}`}
                title="YouTube video clue"
                referrerpolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowfullscreen
              ></iframe>
            {/if}
          {/key}
        {/if}

        {#if clue.type === 'multiple' || (clue.type === 'videoPair' && clue.choices)}
          <ol class="choices" type="A">
            {#each clue.choices as choice, index}
              <li class:correct={revealed && index === clue.correctChoice}>{choice}</li>
            {/each}
          </ol>
        {/if}

        {#if revealed && photoChoice}
          <div class="choice-reveal" role="status">
            <img src={clue.answerPhoto.image} alt={clue.choices[clue.correctChoice]} />
          </div>
        {:else if revealed && (clue.type !== 'videoPair' || clue.answer)}
          <div class="answer" role="status">
            <strong>Answer</strong>
            <p>{clue.type === 'multiple' ? clue.choices[clue.correctChoice] : clue.answer}</p>
          </div>
        {/if}
      </div>
    </div>
    <div class="question-actions">
      <button class="secondary-button" type="button" onclick={() => returnToBoard()}>Back to board</button>
      {#if clue.type !== 'activity'}
        <button class="secondary-button" type="button" onclick={() => { revealed = !revealed; }}>{revealed ? 'Hide answer' : 'Reveal answer'}</button>
      {/if}
      {#if preparing}
        <button class="primary-button" type="button" onclick={() => { preparing = false; focusQuestion(); }}>Reveal activity</button>
      {:else}
        <button class="primary-button" type="button" onclick={() => returnToBoard(true)}>Mark played</button>
      {/if}
    </div>
  </main>
{:else}
  <main class="game-view" aria-label="Game board">
    <table bind:this={board} class="clue-board" aria-label="Clue board" tabindex="-1">
      <thead>
        <tr>
          {#each categories as category, column}
            <th scope="col">{category.name || `Category ${column + 1}`}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each Array(rowCount) as _, row}
          <tr>
            {#each categories as category, column}
              {@const clue = category.clues[row]}
              {@const value = clueValue(round, row)}
              <td>
                <button
                  class:used={clue?.used}
                  class:empty={!clue || isDraft(clue)}
                  type="button"
                  data-clue={`${column}:${row}`}
                  disabled={!clue || isDraft(clue) || clue.used}
                  aria-label={`${category.name || `Category ${column + 1}`}, ${value} points${clue?.used ? ', played' : !clue || isDraft(clue) ? ', empty' : ''}`}
                  onclick={() => openClue(column, row)}
                ><span>{clue?.used ? '✓' : value}</span></button>
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>

    <div class="board-footer">
      <a class="host-link" href="#host" aria-label="Open Host" title="Host settings">
        <span aria-hidden="true">⚙︎</span>
      </a>
      {#if game.current.teams.length}
        <ul class="board-teams" aria-label="Teams">
          {#each game.current.teams as team (team.id)}
            <li>
              <span>{team.name}</span>
              <TeamScore {team} />
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </main>
{/if}
