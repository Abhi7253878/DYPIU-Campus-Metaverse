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

Run `python show_prediction.py` to see the rows and calculation for Cafeteria 1 at 12:45. Use `--cafe C2 --time 10:48` for another example or add `--all` to print the full dataset. The script recalculates the forecast and checks it against the JSON used by the game.

## Change rush hours

Edit `RUSH_WINDOWS` in `data/generate_data.py`. Each window specifies a label, start and end in minutes after midnight, and crowd strength. Adjust capacity or parallel counters in `CAFETERIAS`.

Run `python data/generate_data.py` again. It writes `data/cafeteria_dataset.csv` and `data/predictions.json`. Vite imports the JSON directly. The dataset is synthetic and the predictions model simulated orders.

## Host the site

Run `npm.cmd run build` and publish the contents of `dist` with any static host. The build uses relative asset paths, so it also works under a project subdirectory. For CI-based hosting, configure `npm ci` and `npm run build` with Node.js 22.12 or newer and Python 3, then set `dist` as the publish directory. No environment variables or server endpoints are required.

On phones, **Buildings** opens the destination list, **Zoom map** lets you pan the campus, and the direction pad moves Abhishek. The original map artwork is served as a lossless WebP.
