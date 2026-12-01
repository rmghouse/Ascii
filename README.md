# ASCII portrait

This folder is the single current project. Open `index.html` in your browser, or serve the folder with `py -m http.server 8000` and visit http://localhost:8000.

Double-click the portrait or press Space to replay. After the startup animation, move the mouse across the portrait for a local ripple with a 10-pixel maximum displacement and a clearly visible plus cursor active across the whole page from initial load. It settles when the mouse stops; no idle animation loop runs. Reduced-motion settings disable the ripple.

- `index.html`, `styles.css`, `app.js`: page and animation.
- `assets/portrait-ascii.png`: the active ASCII artwork.
- `assets/portrait-data.js`: dimensions and reveal pattern.
- `assets/source-portrait.png`: approved reference photo, used only by the build script.
- `assets/portrait-base.png`: base artwork used by the build script, not an alternate page.
- `scripts/build_portrait.py`: regenerates the portrait using one separated ASCII character per cell, with source-patch matching. Run `py -m pip install -r requirements.txt`, then `py scripts/build_portrait.py`.

The browser loads only the ASCII artwork. It does not process the source portrait or regenerate characters during playback. The center-born animation uses a pre-rendered artwork layer and does not regenerate text during playback. No build step or backend is required for hosting.

Current animation: a speckled reveal grows outward from the center of the face. A gentle, overlapping zoom reaches the centered face close-up. Color is sampled from the approved source photo; the portrait geometry is unchanged. The first animation is preserved in Git commit 1499adf (version 3).
