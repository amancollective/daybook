<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/daybook-logo-on-dark.svg">
    <img src="assets/brand/daybook-logo.svg" alt="Daybook" width="300">
  </picture>
</p>

<p align="center"><b>A daily planner laid out the way you think.</b><br>Build your own daily page from tasks, time blocks, notes and habits. Private and offline.</p>

<p align="center">
  <a href="https://amancollective.github.io/daybook/"><b>Open Daybook</b></a> ·
  <a href="#use-it">Use it</a> ·
  <a href="#design-your-page">Design your page</a> ·
  <a href="#host-your-own-copy">Host your own copy</a>
</p>

## What it does

Paper planners give everyone the same page. Daybook lets you choose what's on yours, then keeps it tidy for you every day.

- **Your page, your way.** Pick the blocks you want: top three priorities, tasks, a time-blocked schedule, notes, habits, three good things and an end-of-day line. Put them in one column or two, in any order.
- **Nothing falls through.** Tasks you didn't finish move to today on their own, marked with the day they came from. A task that keeps moving gets a gentle flag.
- **Time blocking that's quick to type.** Write "9 to 10:30 Deep work" in three boxes. Daybook draws it on the day, shows the time left free, and points out blocks that overlap.
- **The week at a glance.** See each day's top three and how much got done, then tap a day to open it.
- **A weekly review.** What you finished, what's still open, your top priorities, habits and what you wrote at the end of each day.
- **Print it.** Every page prints cleanly on A4 or Letter, with lines for handwriting where the notes are empty.
- **Private and offline.** No account, no tracking, nothing uploaded. Your plans stay in your browser, and the app works with no connection once opened.

## Use it

1. Open **[amancollective.github.io/daybook](https://amancollective.github.io/daybook/)**.
2. Under **Top three**, write the three things that would make today a good day.
3. Add everything else under **Tasks**. Tap the box when it's done.
4. In **Schedule**, add blocks of time: a start, an end and what it's for. You can type times like `9`, `14:30` or `2pm`.
5. Use **Notes** for anything else.

Each task has three small buttons:

- **☆** makes it one of your top three (up to three at a time).
- **↷** moves it to the next day.
- **×** deletes it.

Use the arrows next to the date to look back or plan ahead, or pick any date. **Print this page** prints the day you're looking at.

## Design your page

Open **Design** to change your daily page. The preview updates as you go.

- **Start from a layout:** Balanced, Simple list, Time blocker or Reflective.
- **Columns:** one column suits phones and simple lists; two columns suits a computer or printing.
- **Blocks:** move each block up or down, across to the other column, or off the page. Add any block you're not using from the list below.
- **Habits:** add a few small daily habits, like "Stretch" or "Drink water", for the Habits block.
- **Settings:** the hours your schedule shows, 12-hour or 24-hour times, which day weeks start on, and whether unfinished tasks move to today.

Taking a block off the page doesn't delete what you wrote in it. Put it back and it's all still there.

## Put it on your phone

- **iPhone or iPad:** open the link in Safari, tap **Share**, then **Add to Home Screen**.
- **Android:** open the link in Chrome, tap the **⋮** menu, then **Add to Home screen** or **Install app**.
- **Computer:** in Chrome or Edge, click the install icon at the right of the address bar.

## Your privacy and your data

Daybook has no server. Your plans are saved only in your own browser's storage, on your device. Nothing is sent to anyone, there's no analytics, and the fonts are part of the app.

Each browser keeps its own copy, and they don't sync. To move your planner to another device, go to **Design > Your data**, press **Save a backup**, and use **Restore a backup** on the other device. If you clear your browser's data, your plans go with it, so save a backup now and then.

## Host your own copy

The `app` folder is the whole app: plain files with no server code.

### Netlify, in one click

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/amancollective/daybook)

Netlify copies this project into your GitHub account and publishes it at a web address of your own.

### GitHub Pages

1. Sign in to GitHub and press **Fork** at the top of this page.
2. In your copy, go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab, choose **Publish to GitHub Pages** and press **Run workflow**. Your copy appears at `https://your-name.github.io/daybook/`.

### Any web server

Copy everything inside the `app` folder to your web server. Serve it over `https` so installing and offline use work.

### On your own computer

You need [Node.js](https://nodejs.org) 22 or newer. Nothing else gets installed.

```bash
git clone https://github.com/amancollective/daybook.git
cd daybook
npm run dev
```

Then open http://localhost:4321.

## Questions

**When do unfinished tasks move?** The first time you open Daybook each day, tasks left open in the last two weeks move to today. The old day keeps a faded note saying where each went. You can turn this off under **Design > Settings**.

**Can I plan days ahead?** Yes. Use the arrow or the date box to go to any day and add tasks and time blocks there.

**Does it sync with my calendar?** No. Daybook keeps everything on your device on purpose. You can type your fixed meetings into the schedule.

**Is it free?** Yes. Daybook is open source, with no ads and no paid version.

## Want help?

Daybook is made by **Aman Dudeja**. If you'd like Daybook set up for you or your team, or a planner built around how you work, get in touch at **[amandudeja.com](https://amandudeja.com)**.

## Licence

Daybook is released under the [GNU Affero General Public Licence, version 3](LICENSE). You can use, change and share it freely. If you run a changed version as a service for other people, you need to share your changes under the same licence, so a planner people trust with their days stays open.

The fonts are under the SIL Open Font Licence (see [app/fonts](app/fonts/README.md)). The Daybook name and logo identify this project; see [docs/brand.md](docs/brand.md) for how to use them.

## Contributing

Bug reports, ideas for new blocks and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).
