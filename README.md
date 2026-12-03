# DYPIU Campus Metaverse

The React game uses the supplied pixel-art campus map, with separate playable interiors and a local Python-generated cafeteria forecast.

## Run on Windows

From the project folder:

```powershell
python data/generate_data.py
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite. The dev and production build scripts regenerate the data automatically. Run `npm.cmd run build` for a static build in `dist`. The game uses no backend or external API.

## Play

- Set the watch and choose **Start Metaverse**. Click a building to enter it, or use WASD or the arrow keys to move Abhishek and **E** near an entrance. Hold **Shift** to run. Touch devices have a direction pad.
- The watch can play or pause at ×1, ×5, or ×20. Use **Set Time** to change the time on the campus map. Click **Help** or press **H** for the controls and rush schedule.
- Visit a café counter to see its queue estimate, pickup time, best time to order, and next-hour wait forecast. Press **Esc** to dismiss the counter readout.
- At **9:00 AM–11:00 AM**, enter J Block, approach **Akansha Ma’am**, and click **Start presentation** or press **E**. Stay near the presentation area until the score reaches **10/10**. Refreshing the browser resets the presentation to 0/10.

## Show the dataset and prediction

Run `python show_prediction.py` for a short dataset sample and one worked prediction. Use `--cafe C2 --time 10:48` for another example or `--all` for the full CSV.

The Python code uses basic supervised learning. It fits a straight line to queue length (input) and wait minutes (label) for each cafeteria using `statistics.linear_regression`. The CSV is synthetic. Running `python data/generate_data.py` fits the models and updates `data/predictions.json` for the game, using the existing CSV.

## Host the site

Run `npm.cmd run build` and publish the contents of `dist` with any static host. The build uses relative asset paths, so it also works under a project subdirectory. For CI-based hosting, configure `npm ci` and `npm run build` with Node.js 22.12 or newer and Python 3, then set `dist` as the publish directory. No environment variables or server endpoints are required.

On phones, **Buildings** opens the destination list, **Zoom map** lets you pan the campus, and the direction pad moves Abhishek. The original map artwork is served as a lossless WebP.

Use **Fullscreen** in the game toolbar for phone play. It uses browser fullscreen when supported and a full-viewport layout on other phones. The direction pad stays available in landscape. **Exit fullscreen** returns to the regular layout.
