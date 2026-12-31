<script>
  import { untrack } from 'svelte';
  import { clueTypes, readImage, youtubeId } from './game.js';

  let { clue, value, category, onSave, onDelete, onRestore } = $props();

  let type = $state(untrack(() => clue?.type ?? 'regular'));
  let question = $state(untrack(() => clue?.question ?? ''));
  let answer = $state(untrack(() => clue?.answer ?? ''));
  let choices = $state(untrack(() => [...(clue?.choices ?? ['', '', '', ''])]));
  let correctChoice = $state(untrack(() => clue?.correctChoice ?? 0));
  let image = $state(untrack(() => clue?.image ?? ''));
  let imageAlt = $state(untrack(() => clue?.imageAlt ?? ''));
  let videoUrl = $state(untrack(() => clue?.videoUrl ?? ''));
  let notice = $state('');
  let error = $state('');
  let readingImage = $state(false);
  let fileRequest = 0;

  async function loadImage(event) {
    const file = event.currentTarget.files[0];
    if (!file) return;
    const request = ++fileRequest;
    readingImage = true;
    error = '';

    try {
      const loaded = await readImage(file);
      if (request === fileRequest) image = loaded;
    } catch (failure) {
      if (request === fileRequest) error = failure.message;
    } finally {
      if (request === fileRequest) readingImage = false;
    }
  }

  function save(event) {
    event.preventDefault();
    error = '';
    notice = '';

    if (readingImage) return;
    if (!question.trim()) error = 'Enter a question.';
    else if (type !== 'multiple' && !answer.trim()) error = 'Enter an answer.';
    else if (type === 'multiple' && choices.some((choice) => !choice.trim())) error = 'Enter all four choices.';
    else if (type === 'image' && !image) error = 'Choose an image.';
    else if (type === 'video' && !youtubeId(videoUrl.trim())) error = 'Enter a valid YouTube video link.';
    if (error) return;

    const next = { type, question: question.trim(), used: clue?.used ?? false };
    if (type === 'multiple') {
      next.choices = choices.map((choice) => choice.trim());
      next.correctChoice = correctChoice;
    } else {
      next.answer = answer.trim();
    }
    if (type === 'image') {
      next.image = image;
      next.imageAlt = imageAlt.trim();
    }
    if (type === 'video') next.videoUrl = videoUrl.trim();

    onSave(next);
    notice = 'Clue updated.';
  }

  function remove() {
    if (confirm('Delete this clue?')) onDelete();
  }
</script>

<section class="panel clue-editor" aria-labelledby="edit-title">
  <div class="section-heading">
    <h3 id="edit-title">{clue ? 'Edit clue' : 'New clue'}</h3>
    <span>{category} · {value} points</span>
  </div>
  <form onsubmit={save}>
    <label>
      Clue type
      <select bind:value={type}>
        {#each Object.entries(clueTypes) as [key, label]}
          <option value={key}>{label}</option>
        {/each}
      </select>
    </label>
    <label>
      Question
      <textarea bind:value={question} rows="3" required></textarea>
    </label>

    {#if type === 'multiple'}
      <fieldset class="choice-fields">
        <legend>Answer choices</legend>
        {#each ['A', 'B', 'C', 'D'] as letter, index}
          <label>
            Choice {letter}
            <input bind:value={choices[index]} required />
          </label>
        {/each}
      </fieldset>
      <label>
        Correct choice
        <select bind:value={correctChoice}>
          {#each ['A', 'B', 'C', 'D'] as letter, index}
            <option value={index}>{letter}</option>
          {/each}
        </select>
      </label>
    {:else}
      {#if type === 'image'}
        <label>
          Image <span class="field-note">PNG, JPEG, GIF, or WebP up to 5 MB</span>
          <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onchange={loadImage} />
        </label>
        {#if image}
          <img class="image-preview" src={image} alt={imageAlt || 'Clue image preview'} />
        {/if}
        <label>
          Image description <span class="field-note">Optional</span>
          <input bind:value={imageAlt} />
        </label>
      {:else if type === 'video'}
        <label>
          YouTube link
          <input type="url" bind:value={videoUrl} placeholder="https://www.youtube.com/watch?v=…" required />
        </label>
      {/if}
      <label>
        Answer
        <textarea bind:value={answer} rows="2" required></textarea>
      </label>
    {/if}

    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    {#if notice}<p class="action-notice" role="status">{notice}</p>{/if}
    <div class="form-actions">
      <button class="primary-button" type="submit" disabled={readingImage}>Save clue</button>
      {#if clue?.used}
        <button class="secondary-button" type="button" onclick={onRestore}>Restore to board</button>
      {/if}
      {#if clue}
        <button class="text-button danger" type="button" onclick={remove}>Delete clue</button>
      {/if}
    </div>
  </form>
</section>
