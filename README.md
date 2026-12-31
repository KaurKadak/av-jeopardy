# Quizboard

A local, client-only quiz game built with Svelte and Vite.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm install
npm start
```

Open [http://localhost:5173](http://localhost:5173). To run a built copy, use `npm run build` and `npm run preview`. Both local commands use the same address so they can access the same browser saves.

## Host a game

1. Select the gear in the board’s bottom-left corner to open [Host](http://localhost:5173/#host) and add your teams. **Alt/Option + Shift + H** also opens Host.
2. Select a round, enter category names, and select any point value to write its clue. The editor supports text, four-option multiple choice, uploaded images, and YouTube links.
3. Set **Board round** and choose **Play board**. Select a clue, reveal its answer, then choose **Mark played** to retire the tile.
4. On the board, use **+** or **−** beside a team name to adjust its score by 100. Use **Reset game progress** in Host to zero scores and reopen all clues.

Changes autosave to IndexedDB in the browser profile you use to run the game. Use **Export game** to download a portable `game-state.json` with the board, images, teams, and progress. **Import game** restores a backup.

Uploaded images are stored with the game. YouTube videos require internet access, and the video owner must allow embedding.

## Audio clues

Select **Audio** in the clue editor. For YouTube, paste a link and save. Share only the board window, use **Open host player** on the clue, and press Play in the separate window on your private display. Use speakers the players can hear. Leaving the clue closes the player.

For a single display, choose **Audio file** and upload an MP3, WAV, M4A or Ogg clip up to 10 MB. The board shows playback controls. Game exports include uploaded clips.

## Video clues

Choose **Video** and select **YouTube link** or **Video file**. For local playback, choose an MP4 or WebM clip up to 25 MB. Check the preview in your game browser before saving. Uploaded clips stay in browser storage and are included in exported games. Large clips increase backup sizes and can slow autosaves.

Choose **Two videos (hint and answer)** to give each stage its own clip. Mix YouTube links and uploads in either order. The written answer is optional. **Reveal answer** replaces the hint with the answer video, and **Hide answer** returns to the hint. Press Play to start each clip.

For a two-video clue, set **Answer format** to **Video with multiple choice**, fill in A–D and select the correct choice. Revealing the answer switches videos and highlights the correct option. Hiding it restores the hint and removes the highlight.

## Publish an event

Choose **Event videos** in the video source menu to use files in `public/media/videos/`. Restart Vite after adding files. Use letters, numbers, spaces, underscores and hyphens in filenames.

Host edits stay local. To publish a board, export it, run `npm run event -- "/path/to/game-state.json"`, then review and commit `public/game.json` and the media directories. The command extracts embedded files and preserves the exported teams and progress. Everything under public is public, including answers and unused clips.

A fresh browser starts with the published board. Existing saves take priority. Use **Host → Load published game** to replace a local copy. A null game.json means no board has been published.
