# DualView

A Next.js website for watching two videos at once: one main player and one draggable, resizable floating player.

## Features
- YouTube links (`youtube.com/watch`, `youtu.be`, `/shorts/`) and direct HTTP(S) video URLs
- Custom floating player with drag and resize controls
- Fullscreen workspace (floating player stays over the main video)
- Swap, hide, restore, and remove the floating video
- Responsive dark UI
- No database, accounts, or video uploads

## Run locally
Requires Node.js 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel
1. Create a GitHub repository and push this project.
2. In Vercel, select **Add New → Project** and import the repository.
3. Keep the detected framework as **Next.js**.
4. Click **Deploy**. No environment variables are required.

You can also deploy with the Vercel CLI:

```bash
npm i -g vercel
vercel
```

## Notes
- Direct video URLs must be publicly accessible and served with browser-compatible CORS/media headers. Some sites block embedding or hotlinking.
- YouTube playback is provided through YouTube's embedded player. Some videos disallow embedding; those cannot be played here.
- The floating player is an in-page overlay, not the browser's native Picture-in-Picture window. It remains inside the DualView workspace and is included in workspace fullscreen.
- For reliable drag/resize, use a current desktop browser. On mobile, the controls remain touch-friendly, though small screens naturally limit the floating player's usable size.
