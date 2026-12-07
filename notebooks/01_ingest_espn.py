# Notebook 01 - Ingest raw data from ESPN into the Lakehouse (Files)
#
# What this notebook does:
#   1. For every day from the start of the season until today, it downloads the match schedule (scoreboard).
#   2. It saves the schedule as a JSON file in the Lakehouse: Files/raw/scoreboard/YYYY-MM-DD.json
#   3. For every finished match it downloads the match details (stats, events, lineups)
#      and saves them as: Files/raw/match_details/<match_id>.json
#
# The data is stored exactly as received - this is the raw copy of the source.
# Before running: attach the Lakehouse as the default (Explorer panel on the left).

# Cell 1: Settings
import json
from datetime import date, timedelta

import requests

LEAGUE = "uefa.champions"
SCOREBOARD_URL = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{LEAGUE}/scoreboard"
MATCH_URL = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{LEAGUE}/summary"

RAW_FOLDER = "Files/raw"
SEASON_START = date(2026, 7, 1)   # collect matches from this day (qualifying rounds included)
TODAY = date.today()


# Cell 2: Helper functions
def get_json(url, params):
    """Send a request to ESPN and return the response as a Python dictionary."""
    response = requests.get(url, params=params, timeout=30)
    response.raise_for_status()          # stop the notebook if ESPN returns an error
    return response.json()


def save_json(path, data):
    """Save a dictionary as a JSON file in the Lakehouse (overwrite if the file exists)."""
    text = json.dumps(data, ensure_ascii=False)
    notebookutils.fs.put(path, text, True)


# Cell 3: Loop over the days of the season
days_with_matches = 0
new_match_files = 0

day = SEASON_START
while day <= TODAY:
    scoreboard = get_json(SCOREBOARD_URL, {"dates": day.strftime("%Y%m%d")})
    matches = scoreboard.get("events", [])

    if matches:
        save_json(f"{RAW_FOLDER}/scoreboard/{day}.json", scoreboard)
        days_with_matches += 1

        for match in matches:
            status = match["status"]["type"]["state"]     # 'pre' = scheduled, 'in' = live, 'post' = finished
            match_path = f"{RAW_FOLDER}/match_details/{match['id']}.json"

            # Download details only for finished matches we do not have yet
            if status == "post" and not notebookutils.fs.exists(match_path):
                details = get_json(MATCH_URL, {"event": match["id"]})
                save_json(match_path, details)
                new_match_files += 1

        print(f"{day}: {len(matches)} matches")

    day += timedelta(days=1)

print(f"Done. Days with matches: {days_with_matches}, new match files: {new_match_files}")
