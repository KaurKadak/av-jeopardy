<script>
  import ClueEditor from './ClueEditor.svelte';
  import TeamScore from './TeamScore.svelte';
  import { game, replaceGame, updateGame } from './game-state.svelte.js';
  import { clueValue, isDraft, isGame, portableGame, readAudio, roundLabels, rowCount } from './game.js';

  let round = $state(0);
  let showClues = $state(false);
  let column = $state(0);
  let row = $state(0);
  let editorRevision = $state(0);
  let teamName = $state('');
  let importing = $state(false);
  let importInput = $state();
  let backupNotice = $state('');
  let backupError = $state('');
  let categories = $derived(game.current.rounds[round].categories);
  let category = $derived(categories[column]);

  let soundError = $state('');
  let readingSound = $state(false);

  async function setSound(event) {
    const file = event.currentTarget.files[0];
    if (!file) return;
    event.currentTarget.value = '';
    soundError = '';
    readingSound = true;
    try {
      const audio = await readAudio(file);
      updateGame(next => { next.activitySound = { audio }; });
    } catch (error) {
      soundError = error.message;
    } finally {
      readingSound = false;
    }
  }

  function addTeam(event) {
    event.preventDefault();
    const name = teamName.trim();
    if (!name) return;
    updateGame((next) => {
      next.teams.push({ name, id: crypto.randomUUID(), score: 0 });
    });
    teamName = '';
  }

  function renameTeam(event, team) {
    const name = event.currentTarget.value.trim() || team.name;
    event.currentTarget.value = name;
    if (name === team.name) return;
    updateGame((next) => {
      next.teams.find((item) => item.id === team.id).name = name;
    });
  }

  function removeTeam(team) {
    if (!confirm(`Remove ${team.name} and its score?`)) return;
    updateGame((next) => {
      next.teams = next.teams.filter((item) => item.id !== team.id);
    });
  }

  function selectBoardRound(event) {
    const selected = event.currentTarget.selectedIndex;
    updateGame((next) => { next.round = selected; });
  }

  function replayRound() {
    updateGame(next => { next.rounds[next.round].introShown = false; });
    location.hash = 'board';
  }

  function renameCategory(event, index) {
    const name = event.currentTarget.value.trim();
    event.currentTarget.value = name;
    if (name === categories[index].name) return;
    updateGame((next) => { next.rounds[round].categories[index].name = name; });
  }

  function setClue(clue) {
    updateGame((next) => { next.rounds[round].categories[column].clues[row] = clue; });
    if (clue === null) editorRevision += 1;
  }

  function resetProgress() {
    if (!confirm('Reset all scores and reopen all clues for a new game?')) return;
    updateGame((next) => {
      next.round = 0;
      for (const team of next.teams) team.score = 0;
      for (const gameRound of next.rounds) {
        delete gameRound.introShown;
        for (const item of gameRound.categories) {
          for (const clue of item.clues) {
            if (clue) clue.used = false;
          }
        }
      }
    });
    backupError = '';
    backupNotice = 'Game progress reset.';
  }

  let exporting = $state(false);

  async function exportGame() {
    exporting = true;
    backupError = '';
    backupNotice = '';
    try {
      const file = new Blob([JSON.stringify(await portableGame(game.current), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'game-state.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      backupError = error.message;
    } finally {
      exporting = false;
    }
  }

  function loadEvent() {
    if (!confirm('Replace your local game and progress with the published event? Export a backup first to keep your changes.')) return;
    replaceGame(game.eventGame);
    round = game.current.round;
    column = row = 0;
    editorRevision += 1;
    backupError = '';
    backupNotice = 'Published game loaded.';
  }

  async function importGame(event) {
    const input = event.currentTarget;
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    importing = true;
    backupNotice = '';
    backupError = '';

    try {
      const imported = JSON.parse(await file.text());
      if (!isGame(imported)) {
        throw new Error('Choose a valid Quizboard game backup.');
      }
      if (!confirm('Replace the current game with this backup?')) return;
      replaceGame(imported);
      round = imported.round;
      column = 0;
      row = 0;
      editorRevision += 1;
      backupNotice = 'Game imported.';
    } catch (error) {
      backupError = error instanceof SyntaxError ? 'The file does not contain valid JSON.' : error.message;
    } finally {
      importing = false;
    }
  }
</script>

<div class="view-heading">
  <h1>Host</h1>
  <div class="form-actions">
    <label>
      Board round
      <select value={game.current.round} onchange={selectBoardRound}>
        {#each roundLabels as label, index}
          <option value={index}>{label}</option>
        {/each}
      </select>
    </label>
    <a class="primary-button" href="#intro">Host intro</a>
    <button class="secondary-button" type="button" onclick={replayRound}>Round intro</button>
    <a class="secondary-button" href="#board">Play board</a>
  </div>
</div>

<section class="panel teams-panel" aria-labelledby="teams-title">
  <div class="section-heading">
    <h2 id="teams-title">Teams</h2>
  </div>
  <form class="team-form" onsubmit={addTeam}>
    <label>
      New team name
      <input bind:value={teamName} placeholder="Enter a team name" required />
    </label>
    <button class="primary-button" type="submit">Add team</button>
  </form>
  {#if game.current.teams.length}
    <ul class="team-list">
      {#each game.current.teams as team, index (team.id)}
        <li>
          <input aria-label={`Team ${index + 1} name`} value={team.name} onchange={(event) => renameTeam(event, team)} />
          <TeamScore {team} />
          <button type="button" class="text-button danger" aria-label={`Remove ${team.name}`} onclick={() => removeTeam(team)}>Remove</button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="panel" aria-labelledby="sound-title">
  <h2 id="sound-title">Activity sound</h2>
  <p>Plays once when any activity opens in either round.</p>
  <label>
    Choose a clip (M4A, MP3, WAV or Ogg up to 10 MB)
    <input type="file" accept=".m4a,.mp3,.wav,.ogg" disabled={readingSound} onchange={setSound} />
  </label>
  {#if soundError}<p class="form-error" role="alert">{soundError}</p>{/if}
  {#if game.eventGame?.activitySound && game.current.activitySound?.audio !== game.eventGame.activitySound.audio}
    <button class="secondary-button" disabled={readingSound} onclick={() => {
      soundError = '';
      updateGame(next => { next.activitySound = game.eventGame.activitySound; });
    }}>Use published sound</button>
  {/if}
  {#if game.current.activitySound}
    <div class="form-actions">
      <audio controls src={game.current.activitySound.audio} aria-label="Activity sound preview"></audio>
      <button class="text-button danger" disabled={readingSound} onclick={() => updateGame(next => { delete next.activitySound; })}>Remove sound</button>
    </div>
  {/if}
</section>

<section class="host-clues" aria-labelledby="clues-title">
  <div class="section-heading">
    <h2 id="clues-title">Clues</h2>
    <button class="secondary-button" type="button" aria-expanded={showClues}
      aria-controls="host-questions" onclick={() => { showClues = !showClues; }}>
      {showClues ? 'Hide questions' : 'Show questions'}
    </button>
  </div>
  <div id="host-questions" hidden={!showClues}>
    <div class="segmented" role="group" aria-label="Round to edit">
      {#each roundLabels as label, index}
        <button type="button" aria-pressed={round === index} onclick={() => { round = index; }}>{label}</button>
      {/each}
    </div>

    <div class="editor-layout">
      <div class="panel clue-picker">
        {#key round}
          {#each categories as item, index}
            <div class="category-editor">
              <label>
                <span>Category {index + 1}</span>
                <input value={item.name} placeholder="Enter a category name" onchange={(event) => renameCategory(event, index)} />
              </label>
              <div class="clue-slots" role="group" aria-label={item.name || `Category ${index + 1}`}>
                {#each Array(rowCount) as _, slot}
                  {@const clue = item.clues[slot]}
                  {@const points = clueValue(round, slot)}
                  <button
                    type="button"
                    class:filled={clue}
                    class:draft={isDraft(clue)}
                    title={isDraft(clue) ? 'Choose the correct answer' : undefined}
                    class:played={clue?.used}
                    aria-pressed={column === index && row === slot}
                    aria-label={`${item.name || `Category ${index + 1}`}, ${points} points, ${clue?.used ? 'played' : isDraft(clue) ? 'choose correct answer' : clue ? 'ready' : 'empty'}`}
                    onclick={() => { column = index; row = slot; }}
                  >{points}{isDraft(clue) ? '?' : ''}</button>
                {/each}
              </div>
            </div>
          {/each}
        {/key}
      </div>

      {#key `${round}:${column}:${row}:${editorRevision}`}
        <ClueEditor
          clue={category.clues[row]}
          value={clueValue(round, row)}
          category={category.name || `Category ${column + 1}`}
          onSave={setClue}
          onDelete={() => setClue(null)}
          onRestore={() => setClue({ ...category.clues[row], used: false })}
        />
      {/key}
    </div>
  </div>
</section>

<section class="panel backup-panel" aria-labelledby="backup-title">
  <div class="section-heading">
    <h2 id="backup-title">Game data</h2>
  </div>
  <div class="form-actions">
    <button class="secondary-button" type="button" disabled={exporting} onclick={exportGame}>{exporting ? 'Packaging media…' : 'Export game'}</button>
    {#if game.eventGame}
      <button class="secondary-button" type="button" onclick={loadEvent}>Load published game</button>
    {/if}
    <button class="secondary-button" type="button" disabled={importing} onclick={() => importInput.click()}>Import game</button>
    <input type="file" accept=".json,application/json" bind:this={importInput} onchange={importGame} hidden />
    <button class="text-button danger" type="button" onclick={resetProgress}>Reset game progress</button>
  </div>
  {#if backupError}<p class="form-error" role="alert">{backupError}</p>{/if}
  {#if backupNotice}<p class="action-notice" role="status">{backupNotice}</p>{/if}
</section>
