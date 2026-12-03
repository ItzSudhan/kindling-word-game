# kindling-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ItzSudhan/kindling-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ItzSudhan/kindling-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

![KINDLING in play: the alphabet with burnt letters, the word being typed and its preview, the chain of linked words](screenshots/1-cover.jpg)

**KINDLING: the word game where the alphabet burns.** Every word you play must share at least one letter with the word before it, and every shared letter burns out of the alphabet for the rest of the game. Each link costs you a letter, so the puzzle is choosing which ones to give up: link on a rare consonant and keep your vowels alive. A live counter shows how many everyday words could still catch the spark, and it falls with every letter that burns. The fire goes out when no word can link any more or the 60-second fuse runs down.

- **Scoring:** length points, plus fuel for every burnt letter (the flame number on its tile: vowels 0, Q and Z 10), times HEAT. A *clean spark* (exactly one letter burnt) raises HEAT by one, up to ×5; a *flare-up* (two or more burnt) drops it back to ×1. Words of 7+ letters BLAZE for +10.
- **Feedback on every move:** while you type, the game shows which letters would burn, the points and heat you would get, whether the word is in the list, and how many words would still be possible afterwards. Every refused word says why (burnt letter, no shared letter, not a word, already played).
- **Controls:** type A–Z (or click a tile), Enter lights the word, Backspace erases a letter and Esc the word (every key in the CONTROLS bar is a button too, so the mouse alone can play; the SOUND switch in the top bar mutes and is remembered), Tab gives a hint (3 a game), ? opens HOW TO PLAY, Shift+Enter douses the fire and banks your score. On the results, C copies a result to share and R replays the same fire.
- **Daily fire and sharing:** every round is a numbered fire, and `?seed=N` opens fire #N with the same opening word and hints. Opened with no seed, the first round is today's fire (numbered by the UTC date), the same start for everyone who plays that day. The copied result carries that link and one mark per link (🟧 clean spark, 🟥 flare-up, 🔥 blaze), so a friend can try to beat your chain on the same start.
- **Dictionary:** about 175,000 English words in `game/assets/words.txt`, built by `tools/build-dictionary.swift` from the system word list plus generated plurals and verb forms that macOS's spell checker accepts. Hints suggest the most frequent words first (the top of the spell checker's completions), so a hint is a word you know. Everything runs offline: plain ES modules, no libraries, sounds made with WebAudio.

Tests: `node --test tests/logic.test.mjs` (rules and scoring) and `node tests/browser-play.mjs` (a full round in headless Chrome, no console errors). Screenshots: `node tools/take-screenshots.mjs`.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=1pww8frk&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
