# For Aaliya ✦

A birthday website in 9 chapters:
countdown → invitation → name in stars → 3D cake → galaxy of memories → photo spiral → reasons → gift + letter → finale.

## Edit the content
Everything personal lives in **`js/content.js`**: memories, photo captions, reasons, the letter, the secret message, the colour theme and the music.

**Photos:** make a folder `assets/photos/`, put your pictures in it (square-ish JPGs under 1 MB work best), then point to them in `content.js`:
```js
photos: [ { src: 'assets/photos/1.jpg', caption: 'that day' }, ... ]
memories: [ { title: '…', date: '…', text: '…', photo: 'assets/photos/m1.jpg' }, ... ]
```

**Music:** put an mp3 at `assets/song.mp3` and set `music: 'assets/song.mp3'`.

## Preview
- Before Dec 24 the site shows a countdown. Add `?preview` to the link to see everything early.
- Try other colour themes: `?preview&theme=blush` or `?preview&theme=aurora`
- Jump to one chapter: `?preview&chapter=cake` (also: invite, particles, galaxy, gallery, reasons, gift, letter, finale)
- Run it locally: `node serve.mjs`, then open http://localhost:5173/?preview

## Put it online (GitHub Pages, free)
1. Create a GitHub account and a new **public** repository, e.g. `for-aaliya`.
2. On the repo page: **Add file → Upload files**, then drag in everything in this folder (`index.html`, `css`, `js`, `assets`, …). Commit.
3. **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, folder `/ (root)`. Save.
4. After about a minute the site is live at `https://<your-username>.github.io/for-aaliya/`.

She can open that link on any phone or computer without a GitHub account.
Note: in a public repo, anyone who finds it can see the files (photos, letter). The link itself is all she needs.
