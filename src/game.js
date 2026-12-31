export const clueTypes = {
  activity: 'Activity',
  regular: 'Question & answer',
  multiple: 'Multiple choice',
  image: 'Image',
  audio: 'Audio',
  video: 'Video',
  videoPair: 'Two videos (hint and answer)',
};

export const roundLabels = ['Round 1', 'Round 2'];
export const categoryCount = 5;
export const rowCount = 5;

export function clueValue(round, row) {
  return (round + 1) * (row + 1) * 100;
}

export function emptyGame() {
  return {
    version: 1,
    round: 0,
    teams: [],
    rounds: roundLabels.map(() => ({
      categories: Array.from({ length: categoryCount }, () => ({
        name: '',
        clues: Array(rowCount).fill(null),
      })),
    })),
  };
}

export function youtubeId(input) {
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

    let id;
    const [, first, second] = url.pathname.split('/');
    if (url.hostname === 'youtu.be') {
      id = first;
    } else if (['www.youtube.com', 'youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
      if (first === 'watch') id = url.searchParams.get('v');
      if (['embed', 'shorts', 'live'].includes(first)) id = second;
    }
    return /^[\w-]{11}$/.test(id ?? '') ? id : null;
  } catch {
    return null;
  }
}

const imagePattern = /^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const maxImageBytes = 5 * 1024 * 1024;

const maxVideoBytes = 25 * 1024 * 1024;

export function readVideo(file) {
  if (!['video/mp4', 'video/webm'].includes(file.type) || !file.size || file.size > maxVideoBytes) {
    throw new Error('Choose a nonempty MP4 or WebM video up to 25 MB.');
  }
  return readData(file);
}

const audioTypes = ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/ogg'];
const maxAudioBytes = 10 * 1024 * 1024;

export function readAudio(file) {
  if (['audio/x-m4a', 'audio/m4a'].includes(file.type)) file = file.slice(0, file.size, 'audio/mp4');
  if (!audioTypes.includes(file.type) || !file.size || file.size > maxAudioBytes) {
    throw new Error('Choose a nonempty MP3, WAV, M4A or Ogg file up to 10 MB.');
  }
  return readData(file);
}

export async function readImage(file) {
  if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a PNG, JPEG, GIF, or WebP image.');
  }
  if (file.size === 0 || file.size > maxImageBytes) {
    throw new Error('Choose an image between 1 byte and 5 MB.');
  }

  return readData(file);
}

function readData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', () => reject(new Error('The file could not be read.')));
    reader.readAsDataURL(file);
  });
}

function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validYoutubeClue(clue) {
  return isText(clue.videoUrl) && youtubeId(clue.videoUrl) !== null && isText(clue.answer);
}

function validVideo(clip) {
  if (!clip || typeof clip !== 'object') return false;
  if (clip.video === undefined) return isText(clip.videoUrl) && youtubeId(clip.videoUrl) !== null;
  if (isHosted(clip.video, 'video')) return true;
  return typeof clip.video === 'string' &&
    clip.video.length <= Math.ceil(maxVideoBytes / 3) * 4 + 32 &&
    /^data:video\/(?:mp4|webm);base64,[A-Za-z0-9+/]+={0,2}$/.test(clip.video);
}

export function isDraft(clue) {
  return clue?.type === 'multiple' && clue.correctChoice === null;
}

function validChoices(clue) {
  return Array.isArray(clue.choices) && clue.choices.length === 4 &&
    clue.choices.every(isText) && (isDraft(clue) || (Number.isInteger(clue.correctChoice) &&
    clue.correctChoice >= 0 && clue.correctChoice < clue.choices.length));
}

function validImage(image) {
  return isHosted(image, 'image') || (typeof image === 'string' &&
    image.length <= Math.ceil(maxImageBytes / 3) * 4 + 30 && imagePattern.test(image));
}

function isClue(clue) {
  if (clue === null) return true;
  if (!clue || !Object.hasOwn(clueTypes, clue.type) ||
      !isText(clue.question) || typeof clue.used !== 'boolean') return false;

  switch (clue.type) {
    case 'activity':
      return true;
    case 'multiple':
      return validChoices(clue) && (clue.answerPhoto === undefined || validImage(clue.answerPhoto?.image));
    case 'image':
      return validImage(clue.image) && typeof clue.imageAlt === 'string' && isText(clue.answer) &&
        (clue.answerPhoto === undefined || validImage(clue.answerPhoto?.image));
    case 'video':
      return isText(clue.answer) && validVideo(clue);
    case 'videoPair':
      return typeof clue.answer === 'string' && validVideo(clue) && validVideo(clue.answerClip) &&
        ((clue.choices === undefined && clue.correctChoice === undefined) || validChoices(clue));
    case 'audio':
      if (clue.audio !== undefined) return isText(clue.answer) && validAudio(clue.audio);
      return validYoutubeClue(clue);
    default:
      return isText(clue.answer);
  }
}

function validAudio(audio) {
  return isHosted(audio, 'audio') || (typeof audio === 'string' &&
    audio.length <= Math.ceil(maxAudioBytes / 3) * 4 + 32 &&
    /^data:audio\/(?:mpeg|wav|x-wav|mp4|ogg);base64,[A-Za-z0-9+/]+={0,2}$/.test(audio));
}

export function isGame(game) {
  return game?.version === 1 && (game.activitySound === undefined || validAudio(game.activitySound?.audio)) && [0, 1].includes(game.round) &&
    Array.isArray(game.teams) && game.teams.every((team) =>
      team && isText(team.id) && isText(team.name) && Number.isSafeInteger(team.score) && team.score % 100 === 0
    ) &&
    new Set(game.teams.map((team) => team.id)).size === game.teams.length &&
    Array.isArray(game.rounds) && game.rounds.length === roundLabels.length &&
    game.rounds.every((round) =>
      Array.isArray(round?.categories) && round.categories.length === categoryCount &&
      round.categories.every((category) =>
        typeof category?.name === 'string' && Array.isArray(category.clues) &&
        category.clues.length === rowCount && category.clues.every(isClue)
      )
    );
}

const hostedPaths = {
  image: /^media\/images\/(?:[\p{L}\p{M}\d_ -]+\/)*[\p{L}\p{M}\d_ -]+\.(?:png|jpe?g|gif|webp)$/iu,
  audio: /^media\/audio\/(?:[\w -]+\/)*[\w -]+\.(?:mp3|wav|m4a|ogg)$/i,
  video: /^media\/videos\/[\w -]+\.(?:mp4|webm)$/i,
};

export function isHosted(value, key) {
  return typeof value === 'string' && hostedPaths[key].test(value);
}

export function* mediaFields(board) {
  if (board.activitySound) yield [board.activitySound, 'audio'];
  for (const round of board.rounds) {
    for (const category of round.categories) {
      for (const clue of category.clues) {
        if (!clue) continue;
        if (clue.type === 'image') yield [clue, 'image'];
        if (['image', 'multiple'].includes(clue.type) && clue.answerPhoto) yield [clue.answerPhoto, 'image'];
        if (clue.type === 'audio' && clue.audio) yield [clue, 'audio'];
        if (['video', 'videoPair'].includes(clue.type) && clue.video) yield [clue, 'video'];
        if (clue.type === 'videoPair' && clue.answerClip.video) yield [clue.answerClip, 'video'];
      }
    }
  }
}

export async function portableGame(board) {
  const copy = structuredClone(board);
  for (const [item, key] of mediaFields(copy)) {
    if (!isHosted(item[key], key)) continue;
    const response = await fetch(item[key]);
    if (!response.ok) throw Error('Could not download ' + item[key]);
    item[key] = await readData(await response.blob());
  }
  if (!isGame(copy)) throw Error('Check the hosted media formats and file sizes before exporting.');
  return copy;
}
