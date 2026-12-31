<script>
  import { untrack } from 'svelte';
  import { clueTypes, readAudio, readImage, readVideo, youtubeId } from './game.js';

  let { clue, value, category, onSave, onDelete, onRestore } = $props();

  let type = $state(untrack(() => clue?.type ?? 'regular'));
  let question = $state(untrack(() => clue?.question ?? ''));
  let answer = $state(untrack(() => clue?.answer ?? ''));
  let choices = $state(untrack(() => [...(clue?.choices ?? ['', '', '', ''])]));
  let correctChoice = $state(untrack(() => clue?.correctChoice ?? 0));
  let image = $state(untrack(() => clue?.image ?? ''));
  let imageAlt = $state(untrack(() => clue?.imageAlt ?? ''));
  let audio = $state(untrack(() => clue?.audio ?? ''));
  let source = $state(untrack(() => clue?.audio ? 'file' : 'youtube'));
  let video = $state(untrack(() => clue?.video ?? ''));
  let videoFailed = $state(false);
  let videoSource = $state(untrack(() => clue?.video ? 'file' : 'youtube'));
  let videoUrl = $state(untrack(() => clue?.videoUrl ?? ''));
  let usesLink = $derived((type === 'video' && videoSource === 'youtube') || (type === 'audio' && source === 'youtube'));
  let notice = $state('');
  let error = $state('');
  let readingFile = $state(false);
  let fileRequest = 0;

  async function loadFile(event) {
    const file = event.currentTarget.files[0];
    if (!file) return;
    const request = ++fileRequest;
    readingFile = true;
    error = '';

    try {
      const mediaType = type;
      const readers = { audio: readAudio, image: readImage, video: readVideo };
      const loaded = await readers[mediaType](file);
      if (request !== fileRequest) return;
      if (mediaType === 'audio') audio = loaded;
      else if (mediaType === 'video') {
        videoFailed = false;
        video = loaded;
      }
      else image = loaded;
    } catch (failure) {
      if (request === fileRequest) error = failure.message;
    } finally {
      if (request === fileRequest) readingFile = false;
    }
  }

  function save(event) {
    event.preventDefault();
    error = '';
    notice = '';

    if (readingFile) return;
    if (!question.trim()) error = 'Enter a question.';
    else if (type !== 'multiple' && !answer.trim()) error = 'Enter an answer.';
    else if (type === 'multiple' && choices.some((choice) => !choice.trim())) error = 'Enter all four choices.';
    else if (type === 'image' && !image) error = 'Choose an image.';
    else if (type === 'audio' && source === 'file' && !audio) error = 'Choose an audio file.';
    else if (type === 'video' && videoSource === 'file' && !video) error = 'Choose a video file.';
    else if (type === 'video' && videoSource === 'file' && videoFailed) error = 'Choose a video this browser can play.';
    else if (usesLink && !youtubeId(videoUrl.trim())) error = 'Enter a valid YouTube video link.';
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
    if (type === 'audio' && source === 'file') next.audio = audio;
    if (type === 'video' && videoSource === 'file') next.video = video;
    if (usesLink) next.videoUrl = videoUrl.trim();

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
          <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onchange={loadFile} />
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
          Video source
          <select bind:value={videoSource}>
            <option value="youtube">YouTube link</option>
            <option value="file">Video file</option>
          </select>
        </label>
        {#if videoSource === 'file'}
          <label>
            Video clip <span class="field-note">MP4 or WebM up to 25 MB</span>
            <input type="file" accept="video/mp4,video/webm" onchange={loadFile} />
          </label>
          {#if video}
            <video class="clue-video" controls playsinline preload="metadata" src={video} aria-label="Video preview"
              onerror={() => { videoFailed = true; }} onloadedmetadata={() => { videoFailed = false; }}></video>
            {#if videoFailed}<p class="form-error" role="alert">This browser cannot play the clip. Try an H.264 MP4.</p>{/if}
          {/if}
        {/if}
      {:else if type === 'audio'}
        <label>
          Audio source
          <select bind:value={source}>
            <option value="youtube">YouTube · separate host window</option>
            <option value="file">Audio file</option>
          </select>
        </label>
        {#if source === 'file'}
          <label>
            Audio clip <span class="field-note">MP3, WAV, M4A or Ogg up to 10 MB</span>
            <input type="file" accept=".mp3,.wav,.m4a,.ogg" onchange={loadFile} />
          </label>
          {#if audio}<audio controls src={audio}></audio>{/if}
        {:else}
          <p>Share only the board window. Keep the YouTube player visible on your host screen and play it there.</p>
        {/if}
      {/if}
      {#if usesLink}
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
      <button class="primary-button" type="submit" disabled={readingFile}>Save clue</button>
      {#if clue?.used}
        <button class="secondary-button" type="button" onclick={onRestore}>Restore to board</button>
      {/if}
      {#if clue}
        <button class="text-button danger" type="button" onclick={remove}>Delete clue</button>
      {/if}
    </div>
  </form>
</section>
