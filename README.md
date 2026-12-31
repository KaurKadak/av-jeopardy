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
