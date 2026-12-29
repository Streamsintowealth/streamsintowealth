# Streams Into Wealth

## Upload once

1. Unzip the archive. Open the folder and upload the contents to the existing GitHub repository, on the branch that serves your site. Keep index.html at the same level as your current index.html. Replace matching files together. You can leave unrelated files alone.
2. Include the hidden file `.github/workflows/research.yml` in that exact location. If your upload screen hides it, follow the instructions below. The old news-refresh.yml at the top level is unused. If you already have a different scheduled workflow writing news-feed.json, disable the duplicate schedule.
3. Commit your changes. Confirm that the GitHub Pages publishing source still points to your site. With branch publishing, the package expects the repository root.
4. Open the Actions tab and select **Streams research feeds and checks**. The default branch runs on a code push. You can also choose **Run workflow** on that branch. Check both jobs. The layout job tests the site at 340, 390, 820 and 1440 pixels with external providers disabled. Download **site-previews** from the run to inspect screenshots. Refresh needs permission to commit the two JSON feeds to the default branch. If your branch disallows automated pushes, the site can display saved data until your repository maintainer sets up an approved way to update the feeds.

## Check your public site

- Reload after Pages publishes. Search for Delta, open Charts and try Full screen. Check Financials and a direct provider link. Live widgets require Internet access and provider support for the selected exchange. If blocked, use Retry or the external links.
- Save a company, type a research note and reopen it. Add two peers in Compare. The optional financial comparison table uses your own figures in matching periods. Saved items, notes and inputs are local to that browser. Local data in the footer clears them.
- Try Markets → Cycle checklist → sample scenario. Clear the example and enter your own observations to use the model. The guide is educational. Company profiles and industry prompts have different coverage. Confirm company-specific details in the filings.
- Open Economy to inspect dates and original sources. The package includes saved histories for 16 of 33 indicators, plus publisher links. Refresh attempts 22 series daily and a BLS calendar. Data can be revised. The chart skips missing observations. The release calendar also links to other official schedules.
- Check News after the first successful refresh. The initial release links are dated December 2026. The workflow attempts RSS updates hourly. An outage can leave saved links in place. Publication dates appear with each headline. Topic and company matches use keywords. On standard public github.io project sites the app checks for newer default-branch feed files. Custom domains may need a Pages redeploy after automated feed commits.
- The site uses public providers including TradingView, Wikidata and the congressional directory. Company symbols or names you look up may be sent to the relevant provider. Check current officeholders with official sources.

## If the .github folder is hidden

On the GitHub website, open your repository and choose **Add file → Create new file**. Name it exactly `.github/workflows/research.yml`. Paste the entire block below, starting with the name line. Omit the backtick lines. Commit to the site branch. Only one copy is needed.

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
          fi
          git add news-feed.json economy.json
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
      - run: python verify.py
      - if: always()
        uses: actions/upload-artifact@v4
        with:
          name: site-previews
          path: previews
```
