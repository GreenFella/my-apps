# Grove · My apps

A static personal app hub with Notes, Flag Quiz, Daily Riddles, Map Quiz and Critical Thinking Gym. Search with `/`, star favorite apps and switch between grid and list views. The home screen layout and starred apps belong to this browser. Each app saves its own progress.

## Flag Quiz

Start with **Create 10 sections** to shuffle all 197 flags into nine groups of 20 and a final group of 17. You can change the group size first. **Custom section** lets you search for and select any countries. **All flags** creates one section containing the full collection. You can add more sections later without changing the ones you saved.

Open any section, guess the country and tap **Check**. Choose **Next** if you got it right or **Again** to see the flag after up to three other cards. The last remaining flag repeats immediately if you miss it. Finish a round and choose **Practice again** to shuffle the same countries into a new order.

Grove saves your sections, unfinished custom selection and progress on this device. Reopen any section to resume. Use the pencil to rename, edit or delete it. Connecting GitHub also syncs the quiz separately in `saves/flags.json`.

The offline collection covers the 193 UN member states, Palestine, Vatican City, Kosovo and Taiwan. It uses the Afghan tricolor displayed at the UN and the civil flags of Bolivia, Costa Rica and Peru. See the [flag artwork credits and licenses](assets/countries-LICENSE.txt).

## Daily Riddles

**Today** gives you three riddles each local calendar day. Think of an answer, use up to two hints, then choose **Show answer** and mark **Got it** or **Missed it**. Finish all three to extend your streak, even if you missed some.

**Practice** lets you keep playing. It shares your history with the daily challenge so both can offer untried riddles first. Star a riddle to keep it in **Library**, where you can also retry misses until you get them right. **Stats** shows your streaks, accuracy and how much of the collection you’ve tried.

All 720 riddles are bundled for offline play. See the [riddle credits and license](assets/riddles-LICENSE.txt). Progress, including favorites, saves locally and can sync to `saves/riddles.json`. To expand the [collection](apps/riddle-bank.js), append entries at the end. Saved IDs depend on the order of existing entries.

## Map Quiz

Pick **Multiple choice** or **Type a name**, then choose a region. Identify the orange country under the pin. Use **Region** for a wider view, **Focus** to return and **+** or **−** to zoom. For small countries the circular close-up shows the outline of the country or the island group nearest the pin. Typed answers accept common alternatives such as “UK” and “Ivory Coast” and ignore accents, punctuation and capitalization.

Each round shuffles a region and shows each country once. A guess or **Skip** reveals the name and flag. Tap **Next country** to move on. At the end you can retry the ones you missed or play the full region again. Tap the region name above the map to switch sections or change how you answer. Each region keeps its own position and best full-round score. Progress saves locally and can sync to `saves/map-quiz.json`.

The 197 countries from Flag Quiz are divided into Europe (45), North America including Central America (10), South America (12), Asia (49), Africa (54), Oceania (14) and the Caribbean (13). Russia is in Europe. Türkiye and Cyprus are in Asia. The [Natural Earth maps](assets/map-LICENSE.txt) are bundled for offline use.

## Critical Thinking Gym

**Today** offers five challenges each local calendar day. Solve a detective case, examine a flawed argument, work out a probability, question a statistical claim and tackle a logic puzzle. Start anywhere in the list. Tap an answer to see the solution and its reasoning. Finish all five to extend your streak, whatever your score. Reopen a completed challenge to read the explanation again.

The 450 offline challenges include 90 per skill, with three difficulty levels. The daily schedule repeats every 90 days. **Practice** draws five questions from one skill or mixes all five. Pick Easy, Medium, Hard or All. New sets skip today’s questions and favour ones you haven’t tried. You can resume an unfinished practice set. Practice shares the same bank, so something you practise may appear in a future workout.

**Review** keeps missed questions until you answer them correctly. Retries leave the original score unchanged. **Stats** tracks streaks, completed workouts, unique questions tried and accuracy by skill. Grove saves after each answer and can sync progress separately in `saves/thinking-gym.json`. Question IDs and the order of choices in the source are permanent because the save stores answer indices. The app shuffles the displayed choices.

When writing new challenges, give the reader the context they need and walk through the reasoning in the explanation. Use a blank line between paragraphs. For a list of clues, start each line with a bullet (•) and a space, with a blank line before and after the list. Longer challenges scroll on mobile.

## Publish on GitHub Pages

1. Commit these files to the root of `GreenFella/my-apps` and push to `main`.
2. In **Settings → Pages → Build and deployment**, select **Deploy from a branch**, **main**, **/ (root)** and save. Use HTTPS. The included `.nojekyll` serves the files unchanged.
3. After deployment, open [Grove](https://greenfella.github.io/my-apps/) online once. The download button opens installation or browser-specific instructions. The browser may require additional visits before offering installation.

No runtime packages, build, secrets in repository settings or extra servers are needed. Assume the site and repository files are public. Never add personal data or credentials to them.

## Optional cloud saves

1. Under your own GitHub username, create a **private** repository named **my-app-saves** and initialize it with a README. Use an ordinary writable default branch.
2. In GitHub **Settings → Developer settings → Personal access tokens → Fine-grained tokens**, create an expiring token for **only** that repository. Grant **Contents → Read and write**. Leave other permissions at their defaults.
3. In Grove, open the cloud button or **Settings**. Enter your username and token, then select **Connect and sync**. Connecting syncs all local progress with that account. Only connect accounts you own and trust.

The username stays on the device. By default the token lives in memory and must be entered again after reloading or closing the page. The optional trusted-device setting stores it **unencrypted** in localStorage. Anyone with access to the browser profile or scripts on the same origin, including other projects at the same github.io hostname, may be able to read it. Use a dedicated origin when possible. Use **Manage connection → Disconnect** to forget it, or uncheck persistence and save to keep it only in memory. Revoke exposed tokens in GitHub. Disconnecting leaves local progress and backups on the device.

## Sync and recovery

- Apps open full screen. Tap the cloud at the top left beside the app icon to sync. On the home screen the cloud floats in the lower right. An up arrow means changes are pending, spinning arrows indicate a sync in progress and a check means synced. The button opens Settings if you need to connect, are offline or have a conflict to review. Turn off **Settings → Show sync button** to hide it on this device. Automatic sync and **Sync now** in Settings remain available.
- Edits save immediately to browser storage, even offline. With a token, Grove checks the private repository on connection, on startup, when back online and roughly once a minute while open. Background browser throttling can delay this. **Sync now** runs a manual check. Failed batches back off automatically. Closing the app leaves pending changes stored locally.
- Each batch checks remote revisions, downloads clean changes and writes only changed or missing files, one at a time, under `saves/<app-id>.json`. GitHub keeps commit history. Missing files with local data are recreated. Uploads use the [Contents API](https://docs.github.com/en/rest/repos/contents) and are limited to 1 MiB per app. Keep saves small. If a sync fails, tap the cloud to retry or open Settings for details.
- When both versions change, open Settings to compare them. **Keep device** queues the local copy against the reviewed GitHub revision. **Use GitHub** adopts the cloud copy. The other version goes into recent local snapshots. Reopen an editor if another tab or device changed its data.
- In **Settings → Backups**, choose an app. Download its JSON before major changes or moving devices. Restore a matching file or select a recent local snapshot. Restores are local edits and sync when connected. Snapshots retain up to five prior versions per app, taken before replacements and periodically during editing. Backup files contain personal progress in plain text. Store them privately.
- Browser storage is finite, local to a browser profile and origin, and can be cleared or evicted. Private browsing or mobile installations can have separate storage. Keep independent backups. If a local write fails, copy unsaved text before leaving and free space without clearing Grove’s data.

## Development

Serve the project from its **parent** directory to test the same subpath as GitHub Pages. In a local checkout named `my-apps`, run:

```sh
cd ..
python3 -m http.server 8133 --bind 127.0.0.1
```

Open the local server at port 8133 with path `/my-apps/`. Service workers require HTTPS or localhost. For a release, bump the cache version in `sw.js`. The new worker installs the full shell and activates after old tabs close. Reopen Grove to use the update. Do not clear browser storage to update the app.

Follow [AGENTS.md](AGENTS.md) and [the working template](apps/template.js) to add apps. The shared save interface and GitHub integration live in [saves.js](saves.js). DM Sans and Fraunces are bundled locally with their SIL Open Font Licenses in assets.

## Tests

Run from the project directory with Node.js 24. Tests use simulated GitHub responses and generated stand-ins for credentials. They never need a personal token.

```sh
node --test tests/*.test.mjs
```

For the optional end-to-end suite, leave the local server running. Install Playwright as a development tool outside the project. This example uses a temporary directory.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" playwright
"$tools_dir/node_modules/.bin/playwright" install chromium
cp tests/browser.mjs "$tools_dir/"
node "$tools_dir/browser.mjs"
```

To use a system Chromium, skip the browser download and run the last command with `CHROMIUM_PATH` set to its executable. The suite checks installation criteria, narrow screens, offline reload, Notes editing, Flag Quiz sections, Daily Riddles challenges and practice, Map Quiz pins and answers, Critical Thinking Gym workouts and reviews, token handling, upload failures, conflicts and recovery.
