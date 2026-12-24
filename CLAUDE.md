# See Energy (seenergy.com)

Read `START.md` first: current state, what waits for the owner. Update it after every task (60 lines at most).

- Same owner and way of working as the repos worthgoingout, hotelsviewer and saveandplay: Astro, GitHub, GitHub Actions, FTPS to shared hosting. A push to `main` publishes the site.
- The owner is a beginner and speaks Russian: write to him in simple Russian. All text on the site is in English.
- This repository is public. Never commit passwords, tokens or private notes. FTP access lives only in the GitHub secrets `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`.
- Never remove `scripts/ftp-target.mjs`, its step in the workflow or the marker file `seenergy-site.txt`: other sites live on the same hosting.
- Laws, dates and limits only from the text of the law or an official page, with a link and the date checked. Never invent numbers or promise savings.
- Affiliate links are always labelled. Nothing goes to social networks without the owner's ok on the exact text.
- Before every push: `npm test && npm run build`.
