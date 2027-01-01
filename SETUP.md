# Streams Into Wealth V28 — GitHub update

## Upload the update

This is a cumulative update for the existing Streams Into Wealth site, including the V27 navigation and industry web refinements. You do not need to install V27 first. It is not an update to the separate Stream Moves trading journal.

1. Download and unzip the archive. Open your **Streams Into Wealth** GitHub repository, not the Stream Moves repository.
2. Upload the root-level files from this ZIP directly into the repository root, replacing matching filenames. Do not upload the ZIP or its containing folder. Keep existing unrelated files, including `data.js`, `cycle.js`, `snapshot.js`, `river.svg`, `analyst.js`, `directory.js`, `economy.json` and `news-feed.json`. The ZIP deliberately leaves the existing economic and news caches untouched.
3. Update the hidden workflow at `.github/workflows/research.yml`. The full workflow is provided below if GitHub's uploader doesn't show the hidden folder. Make sure there is only one workflow writing each feed; disable older redundant scheduled feed workflows.
4. Commit to the default branch serving GitHub Pages. Confirm **Settings → Pages** still publishes that branch/root.
5. Open **Actions → Streams research feeds and checks → Run workflow** on the default branch. The refresh job attempts live-source retrieval and commits successful results. The layout job runs feed fixture and browser tests. Branch protection or disabled Actions may prevent automated commits; follow the repository's permitted workflow policy rather than weakening security.
6. Once Pages publishes, hard-refresh the site and open Home, Research, Markets, Economy, and World & policy. Existing URLs for Industry Web, Policy & leaders, News, and Opportunities still work. Opportunities redirects to the Research compare tool.

No Firebase setup, API key, paid market data access, or Stream Moves journal login is required. V28 uses the owner's supplied Stream Moves logo, compact card/navigation visual language, and refresh/fallback workflow. The journal-specific Firebase configuration, Firestore rules, journal entries, sync code, and private settings are intentionally excluded. Research bookmarks, notes, comparisons, and display preferences keep their established browser-local storage keys.

## What's changed

- Five primary navigation destinations, plus relevant subnavigation; desktop header and thumb-friendly mobile dock. Search works by company, ticker, plain-language question, sector or economic concept, including a guided novice workflow.
- Dark green/gold visual system with the supplied official logo. More compact cards and controls, active tabs, clear source states, and a cleaner home dashboard.
- Home: market quote widget (SPY, QQQ, DIA and VIX), daily 10Y and 2Y Treasury readings, four key economy previews, quick tool links, and two headline previews. The first three symbols are ETF proxies, not the index levels.
- Research: existing company tabs and comparison, company search, SWOT with up to three points per category, editable notes and original filings links. TradingView company charts and financial widgets request dark mode.
- Markets: all 11 sectors, interactive cycle checklist, stage guide and matrix, compact industry web, and a dedicated market-data view with sector ETF quotes and source links.
- Economy: historical observations, y-axis labels, date range and observation scrubber, mobile quick selector, calendar, impact guide, per-series source and dates. Home CPI and core PCE charts now show year-over-year changes when available, matching the displayed rate. The full Economy graphs retain the raw source values and units.
- World & policy: headlines with filters (including world/geopolitics), leader and legislative directories, and a separate government releases view for Federal Register announcements.

## Data sources and timing

| Area | Source | Expected refresh |
| --- | --- | --- |
| Market quotes and sector ETFs | TradingView official market quotes widget | Provider-controlled current/delayed data when opened; Refresh re-requests widget |
| Individual company price and financial charts | TradingView official embedded widgets | Provider-controlled; direct source links available |
| Treasury 2Y and 10Y, spread | FRED and official U.S. Treasury yield curve XML fallback | Scheduled daily; observation date displayed |
| Economic data | Selected public FRED series, BLS calendar | Daily checks, based on actual publication schedule |
| News | Publisher RSS (headlines and links only), including BBC World | Hourly attempts; actual article dates displayed |
| Policy releases | Federal Register public document metadata API | Daily attempts; publication dates and feed-check date displayed |

The page retrieves newer feed caches on load and approximately every 15 minutes when visible. A manual **Refresh** requests the latest available cache and/or quote widget. GitHub Actions checks news hourly; economic and government feeds are attempted in the 22:00 and 23:00 UTC windows (and on manual runs/code pushes). GitHub schedules can run late. Many data series are weekly, monthly, or quarterly, not daily. Prices may be delayed, exchange-restricted, unavailable, or affected by provider outages. Widgets may be blocked by browser privacy tools. The site preserves old successful data and displays observation dates or direct source links rather than fake live values. The new government feed starts empty; the existing Treasury data may also be unavailable until the first successful workflow refresh.

For standard public github.io project sites, the app checks the public repository default branch for newer cached feeds. Custom domains may require a Pages rebuild after automated commits. International and U.S. leader listings and research directory profiles are educational snapshots; confirm current roles and details at their official links. Official data source links include [Treasury rates](https://home.treasury.gov/resource-center/data-chart-center/interest-rates), [FRED](https://fred.stlouisfed.org/), [BLS](https://www.bls.gov/schedule/news_release/), [Federal Register API](https://www.federalregister.gov/developers/documentation/api/v1), [TradingView widget docs](https://www.tradingview.com/widget-docs/widgets/watchlists/legacy-market-quotes/), [SEC EDGAR](https://www.sec.gov/edgar/search/), and [Congress.gov](https://www.congress.gov/).

## Verification

Locally tested 8 routes (including the legacy redirect) at 340, 390, 820 and 1440 CSS pixels: five navigation destinations, Simple/Advanced, beginner search, research tabs, saved notes, SWOT comparisons, sector overview, cycle sample/checklist, stage matrix, economic history and calendar, leaders, industry maps, source fallback, and news filters. Additional offline browser fixtures exercised Treasury readings, the policy-feed view and mobile selectors, and quick company search. Four feed unit tests cover official Treasury XML parsing and calculated spread, Federal Register validation and cache retention, world news classification, and FRED CSV parsing.

External providers were disabled in local browser tests; live provider delivery and scheduled GitHub Actions cannot be confirmed until the update is installed and the workflow runs. Use the Actions job logs and site timestamps to check this after upload.

## Hidden workflow setup

In GitHub, open the repository, then choose **Add file → Create new file** if the workflow doesn't already exist. If it exists, open and edit the existing file. Name/path must be exactly `.github/workflows/research.yml`. Paste the block (without backticks) and commit on the default branch.


```yaml
name: Streams research feeds and checks
on:
  workflow_dispatch:
  schedule:
    - cron: '27 * * * *'
  push:
    paths: ['*.html', '*.js', '*.css', '*.py', '.github/workflows/research.yml']
permissions:
  contents: read
concurrency:
  group: streams-research
  cancel-in-progress: false
jobs:
  refresh:
    if: github.ref_name == github.event.repository.default_branch
    runs-on: ubuntu-latest
    permissions:
      contents: write
    timeout-minutes: 12
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.repository.default_branch }}
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - name: Refresh feeds and retain successful results
        run: |
          status=0
          python refresh_news.py || status=1
          if [ "${{ github.event_name }}" != "schedule" ] || [ "$(date -u +%H)" = "22" ] || [ "$(date -u +%H)" = "23" ]; then
            python refresh_economy.py || status=1
            python refresh_policy.py || status=1
          fi
          git add news-feed.json economy.json
          if [ -f policy-feed.json ]; then git add policy-feed.json; fi
          if ! git diff --cached --quiet; then
            git config user.name "github-actions[bot]"
            git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
            git commit -m "Refresh Streams data"
            git push
          fi
          exit "$status"
  layout:
    if: github.event_name != 'schedule'
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: pip install playwright && python -m playwright install --with-deps chromium
      - run: python test_feeds.py
      - run: python verify.py
      - if: always()
        uses: actions/upload-artifact@v4
        with:
          name: site-previews
          path: previews
```
