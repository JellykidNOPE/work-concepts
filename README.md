# Work Concepts

Work Concepts is a portfolio for professional product concepts, training and development experiences, and workplace tools.

## Projects

[Mountain Ascent](projects/mountain-ascent/) is an independent digital banking proof of concept. It shows how a fictional credit card payment changes the amount owed and estimated purchase interest. It includes a member demo, leadership presentation, scenario builder and business case.

[Would You Rather?](projects/would-you-rather/) is a presenter-led training and team-building game. It includes seven official decks and a local deck editor with JSON import and export.

[Don’t Be Late to Work](projects/late-to-work/) is a facilitator-led commute race and training review game with editable trivia and event cards.

[Jellykid Mountain](projects/jellykid-mountain/) is the original Jellykid’s Summit Quest adventure with the four-checkpoint Resolving Objections lesson and expedition editor.

Both are static copies of the [Jellykid Games production source](https://github.com/JellykidNOPE/grid-game/tree/d5a7ad332e4910132d1fd90bac1b3ca517379eb2). Their source directories are `late-to-work/` and `summit-quest/`. The Work Concepts copies use separate browser storage. Import exported Summit Quest lessons to bring them into the new copy.

## Repository structure

- `index.html` is the portfolio homepage.
- `assets/` holds the portfolio stylesheet and may hold assets shared by future projects.
- `projects/mountain-ascent/` contains the complete project, its tests and the downloadable offline HTML.
- `projects/would-you-rather/` contains the game, official question library and browser tests.
- `.nojekyll` lets GitHub Pages serve the static files directly.

Add future projects under `projects/<project-name>/` and link them from the appropriate portfolio category. Keep project-specific code and assets within the project directory.

## Local development

From the repository root, run `python -m http.server 8000` and visit [the local portfolio](http://localhost:8000/). The website uses HTML, CSS, JavaScript and Canvas with relative paths. It needs no dependency installation, credentials or API keys.

## GitHub Pages

The publishing target is [JellykidNOPE/work-concepts](https://github.com/JellykidNOPE/work-concepts) on `main`. A repository admin can turn on branch publishing as follows.

1. Open [the repository’s Pages settings](https://github.com/JellykidNOPE/work-concepts/settings/pages).
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose **main** and **/(root)**, then select **Save**.
4. Wait for the Pages deployment in the **Actions** tab to finish. Verify the portfolio and project links from [the expected public address](https://jellykidnope.github.io/work-concepts/).

[GitHub Pages publishing source documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Present Mountain Ascent

Open **Presentation Mode** and choose one of the fictional scenarios. Use the quick payment buttons to compare minimum, partial, statement and full payments. Change the payment from the phone view with the trail, slider or amount field to demonstrate how the metrics update. The mountain trail supports arrow keys, Page Up and Page Down, Home and End. Use **Fullscreen** or **Hide navigation** for screen sharing. If the browser declines native fullscreen, the button expands the presentation within the tab. **Reset demo** restores Everyday Spending and the $500.00 payment.

For an offline backup, save [the standalone HTML file](projects/mountain-ascent/offline.html) and open it in a browser. It includes the entire project with all styles and scripts embedded. Regenerate it after editing the source with `node projects/mountain-ascent/build-offline.cjs`.

## Interest estimates and prototype limitations

Remaining statement balance is the greater of zero or statement balance less the selected payment. Estimated interest is remaining statement balance × purchase APR as a decimal × 30 ÷ 365. Remaining card balance is current balance less payment. Currency calculations use integer cents and interest is rounded to the nearest cent. Interest savings compare the selected payment’s estimate with the minimum-payment estimate. The trail spaces financial milestones for readability.

The model assumes an eligible purchase grace period, a fictional 30-day estimation period and timely payment. Actual interest depends on issuer policies, transaction dates, daily and prior balances, and applicable grace periods. The scenario builder models accounts where the minimum is at or below the statement balance and the statement is at or below the current balance. Due dates in the presets are relative to the day of the demo. Inputs are held in page memory and clear on reload. Payment review and future scheduling produce simulated receipts without moving funds or changing the fictional account.

## Testing

- Run `node --test projects/mountain-ascent/test/model.test.cjs` for calculations, milestone mapping, currency precision, equal statement and current balances, zero balance and scenario validation.
- Run `node projects/mountain-ascent/test/browser.cjs` using Node 24 and Edge. Set `ASCENT_BROWSER` to another Chromium executable if needed. The test starts a loopback server under a GitHub Pages-style project path and opens a temporary browser profile.
- The Edge run covered every milestone, mouse and emulated touch drag, slider synchronization, keyboard input, decimal payments, zero and maximum payments, scenario application and validation, simulated review and scheduling, reset, relative navigation and the offline file. It checked 1920 × 1080 presentation fit, tablet and phone widths, and milestone label placement from 320 to 1920 pixels. It reported no browser console errors or failed HTTP responses.
- Headless Edge declined native fullscreen. The browser test verified entry to and exit from the expanded-view fallback.
