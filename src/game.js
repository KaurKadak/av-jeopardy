export const clueTypes = {
  regular: 'Question & answer',
  multiple: 'Multiple choice',
  image: 'Image',
  audio: 'Audio',
  video: 'YouTube video',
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

const audioTypes = ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/ogg'];
const maxAudioBytes = 10 * 1024 * 1024;

export function readAudio(file) {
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

function isClue(clue) {
  if (clue === null) return true;
  if (!clue || !Object.hasOwn(clueTypes, clue.type) ||
      !isText(clue.question) || typeof clue.used !== 'boolean') return false;

  switch (clue.type) {
    case 'multiple':
      return Array.isArray(clue.choices) && clue.choices.length === 4 &&
        clue.choices.every(isText) && Number.isInteger(clue.correctChoice) &&
        clue.correctChoice >= 0 && clue.correctChoice < clue.choices.length;
    case 'image':
      return typeof clue.image === 'string' &&
        clue.image.length <= Math.ceil(maxImageBytes / 3) * 4 + 30 &&
        imagePattern.test(clue.image) && typeof clue.imageAlt === 'string' && isText(clue.answer);
    case 'audio':
      if (clue.audio !== undefined) {
        return isText(clue.answer) && typeof clue.audio === 'string' &&
          clue.audio.length <= Math.ceil(maxAudioBytes / 3) * 4 + 32 &&
          /^data:audio\/(?:mpeg|wav|x-wav|mp4|ogg);base64,[A-Za-z0-9+/]+={0,2}$/.test(clue.audio);
      }
      // YouTube audio clues use the same URL validation as video clues.
    case 'video':
      return isText(clue.videoUrl) && youtubeId(clue.videoUrl) !== null && isText(clue.answer);
    default:
      return isText(clue.answer);
  }
}

export function isGame(game) {
  return game?.version === 1 && [0, 1].includes(game.round) &&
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
