<script>
  import { layoutFor } from './MonopolyImage.svelte';
  import { untrack } from 'svelte';
  import { clueTypes, readAudio, readImage, readVideo, youtubeId } from './game.js';

  let { clue, value, category, onSave, onDelete, onRestore } = $props();

  let type = $state(untrack(() => clue?.type ?? 'regular'));
  let question = $state(untrack(() => clue?.question ?? ''));
  let answer = $state(untrack(() => clue?.answer ?? ''));
  let choices = $state(untrack(() => [...(clue?.choices ?? ['', '', '', ''])]));
  let correctChoice = $state(untrack(() => clue?.correctChoice === null ? null : clue?.correctChoice ?? 0));
  let image = $state(untrack(() => clue?.image ?? ''));
  let answerImage = $state(untrack(() => clue?.answerPhoto?.image ?? ''));
  let imageAlt = $state(untrack(() => clue?.imageAlt ?? ''));
  let audio = $state(untrack(() => clue?.audio ?? ''));
  let source = $state(untrack(() => clue?.audio ? 'file' : 'youtube'));
  let videoUrl = $state(untrack(() => clue?.videoUrl ?? ''));
  let usesLink = $derived(type === 'audio' && source === 'youtube');
  let paired = $derived(type === 'videoPair');
  let pairFormat = $state(untrack(() => clue?.type === 'videoPair' && clue.choices ? 'multiple' : 'text'));
  let multiple = $derived(type === 'multiple' || (paired && pairFormat === 'multiple'));
  let hasVideo = $derived(type === 'video' || paired);
  let hint = $state(untrack(() => clipDraft(clue)));
  let solution = $state(untrack(() => clipDraft(clue?.answerClip)));

  const eventVideos = __EVENT_VIDEOS__;

  function clipDraft(clip) {
    const hosted = clip?.video?.startsWith('media/videos/');
    return {
      source: hosted ? 'event' : clip?.video ? 'file' : 'youtube',
      event: hosted ? clip.video : '',
      video: hosted ? '' : clip?.video ?? '', url: clip?.videoUrl ?? '',
      pending: false, failed: false, error: ''
    };
  }

  async function loadVideo(event, clip) {
    const file = event.currentTarget.files[0];
    if (!file) return;
    clip.pending = true;
    clip.error = '';
    clip.failed = false;
    clip.video = '';
    notice = '';
    try {
      clip.video = await readVideo(file);
    } catch (failure) {
      clip.error = failure.message;
    } finally {
      clip.pending = false;
    }
  }

  function clipError(clip, name) {
    if (clip.source === 'event') return clip.event ? '' : 'Select the ' + name + '.';
    if (clip.source === 'youtube') return youtubeId(clip.url.trim()) ? '' : 'Enter a valid YouTube link for the ' + name + '.';
    return clip.video && !clip.failed ? '' : 'Choose a playable file for the ' + name + '.';
  }

  function savedClip(clip) {
    if (clip.source === 'event') return { video: clip.event };
    return clip.source === 'file' ? { video: clip.video } : { videoUrl: clip.url.trim() };
  }

  let notice = $state('');
  let error = $state('');
  let readingFile = $state(false);
  let busy = $derived(readingFile || (hasVideo && hint.pending) || (paired && solution.pending));
  let fileRequest = 0;

  async function loadFile(event, forAnswer = false) {
    const file = event.currentTarget.files[0];
    if (!file) return;
    const request = ++fileRequest;
    readingFile = true;
    error = '';

    try {
      const mediaType = forAnswer ? 'image' : type;
      const readers = { audio: readAudio, image: readImage };
      const loaded = await readers[mediaType](file);
      if (request !== fileRequest) return;
      if (mediaType === 'audio') audio = loaded;
      else if (forAnswer) answerImage = loaded;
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

    if (busy) return;
    if (!question.trim()) error = 'Enter a question.';
    else if (type !== 'activity' && type !== 'multiple' && !paired && !answer.trim()) error = 'Enter an answer.';
    else if (multiple && correctChoice === null) error = 'Choose the correct answer.';
    else if (multiple && choices.some((choice) => !choice.trim())) error = 'Enter all four choices.';
    else if (type === 'image' && !image) error = 'Choose an image.';
    else if (type === 'audio' && source === 'file' && !audio) error = 'Choose an audio file.';
    else if (hasVideo) error = clipError(hint, paired ? 'hint video' : 'video') || (paired ? clipError(solution, 'answer video') : '');
    else if (usesLink && !youtubeId(videoUrl.trim())) error = 'Enter a valid YouTube video link.';
    if (error) return;

    const next = { type, question: question.trim(), used: clue?.used ?? false };
    if (multiple) {
      next.choices = choices.map((choice) => choice.trim());
      next.correctChoice = correctChoice;
    }
    if (type !== 'multiple' && type !== 'activity') next.answer = answer.trim();
    if (type === 'image') {
      next.image = image;
      if (clue?.monopolySquare && image === clue.image) next.monopolySquare = clue.monopolySquare;

      next.imageAlt = imageAlt.trim();
    }
    if (answerImage && !next.monopolySquare && (type === 'image' || type === 'multiple')) {
      next.answerPhoto = { image: answerImage };
    }
    if (type === 'audio' && source === 'file') next.audio = audio;
    if (hasVideo) Object.assign(next, savedClip(hint));
    if (paired) next.answerClip = savedClip(solution);
    if (usesLink) next.videoUrl = videoUrl.trim();

    onSave(next);
    notice = 'Clue updated.';
  }

  function remove() {
    if (confirm('Delete this clue?')) onDelete();
  }
</script>

{#snippet videoField(clip, label)}
  <label>
    {label} source
    <select bind:value={clip.source}>
      <option value="youtube">YouTube link</option>
      <option value="event">Event videos</option>
      <option value="file">Video file</option>
    </select>
  </label>
  {#if clip.source === 'event'}
    <label>
      {label} from library
      <select bind:value={clip.event} required>
        <option value="" disabled>Choose a video</option>
        {#each eventVideos as filename}
          <option value={'media/videos/' + filename}>{filename}</option>
        {/each}
      </select>
    </label>
    {#if clip.event}
      <video class="clue-video" controls playsinline preload="metadata" src={clip.event} aria-label={label + ' preview'}></video>
    {/if}
  {:else if clip.source === 'file'}
    <label>
      {label} file <span class="field-note">MP4 or WebM up to 25 MB</span>
      <input type="file" accept="video/mp4,video/webm" disabled={clip.pending} onchange={(event) => loadVideo(event, clip)} />
    </label>
    {#if clip.pending}<p role="status">Loading video…</p>{/if}
    {#if clip.error}<p class="form-error" role="alert">{clip.error}</p>{/if}
    {#if clip.video}
      <video class="clue-video" controls playsinline preload="metadata" src={clip.video} aria-label={label + ' preview'}
        onerror={() => { clip.failed = true; }} onloadedmetadata={() => { clip.failed = false; }}></video>
      {#if clip.failed}<p class="form-error" role="alert">This browser cannot play the clip. Try an H.264 MP4.</p>{/if}
    {/if}
  {:else}
    <label>
      {label} YouTube link
      <input type="url" bind:value={clip.url} placeholder="https://www.youtube.com/watch?v=…" required />
    </label>
  {/if}
{/snippet}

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
      {type === 'activity' ? 'Activity instructions' : 'Question'}
      <textarea bind:value={question} rows="3" required></textarea>
    </label>

    {#if paired}
      <label>
        Answer format
        <select bind:value={pairFormat}>
          <option value="text">Video with optional text</option>
          <option value="multiple">Video with multiple choice</option>
        </select>
      </label>
    {/if}
    {#if multiple}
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
          {#if correctChoice === null}<option value={null} disabled>Choose the correct answer</option>{/if}
          {#each ['A', 'B', 'C', 'D'] as letter, index}
            <option value={index}>{letter}</option>
          {/each}
        </select>
      </label>
    {/if}
    {#if type !== 'multiple' && type !== 'activity'}
      {#if type === 'image'}
        <label>
          Image <span class="field-note">PNG, JPEG, GIF, or WebP up to 5 MB</span>
          <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" onchange={loadFile} />
        </label>
        {#if image}
          <img class="image-preview" style:rotate={clue && image === clue.image && layoutFor(clue)?.turn ? "180deg" : "0deg"} src={image} alt={imageAlt || 'Clue image preview'} />
        {/if}
        <label>
          Image description <span class="field-note">Optional</span>
          <input bind:value={imageAlt} />
        </label>
      {:else if hasVideo}
        {@render videoField(hint, paired ? 'Hint video' : 'Video')}
        {#if paired}
          {@render videoField(solution, 'Answer video')}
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
        {paired ? 'Answer text (optional)' : 'Answer'}
        <textarea bind:value={answer} rows="2" required={!paired}></textarea>
      </label>
    {/if}

    {#if type === 'multiple' || (type === 'image' && (!clue?.monopolySquare || image !== clue.image))}
      <label>
        Answer image <span class="field-note">Optional · shown on reveal</span>
        <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" disabled={readingFile} onchange={(event) => loadFile(event, true)} />
      </label>
      {#if answerImage}
        <img class="image-preview" src={answerImage} alt="Answer preview" />
        <button type="button" class="text-button" onclick={() => { answerImage = ''; }}>Remove answer image</button>
      {/if}
    {/if}

    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    {#if notice}<p class="action-notice" role="status">{notice}</p>{/if}
    <div class="form-actions">
      <button class="primary-button" type="submit" disabled={busy}>Save clue</button>
      {#if clue?.used}
        <button class="secondary-button" type="button" onclick={onRestore}>Restore to board</button>
      {/if}
      {#if clue}
        <button class="text-button danger" type="button" onclick={remove}>Delete clue</button>
      {/if}
    </div>
  </form>
</section>
