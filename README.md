# UEFA Champions League 2026/27 – Analytics with Microsoft Fabric and dbt

This project shows a complete data pipeline: from the public ESPN API, through a medallion architecture
(Bronze → Silver → Gold) in Microsoft Fabric and transformations in dbt, to a semantic model and an app.

## Architecture

```mermaid
flowchart LR
    ESPN[ESPN API] -->|Notebook 01| RAW[Lakehouse: Files/raw<br/>JSON files]
    RAW -->|Notebook 02| BRONZE[Bronze<br/>raw JSON in Delta tables]
    BRONZE -->|dbt| SILVER[Silver<br/>parsed, clean data]
    SILVER -->|dbt| GOLD[Gold<br/>dimensions, facts, league table]
    GOLD --> MODEL[Semantic model]
    MODEL --> APP[Report / Fabric App]
```

## Layers

| Layer | Tool | Tables |
| --- | --- | --- |
| Raw | Notebook 01 (Python) | `Files/raw/scoreboard/*.json`, `Files/raw/match_details/*.json` |
| Bronze | Notebook 02 (PySpark) | `bronze_scoreboard`, `bronze_match_details` |
| Silver | dbt (Spark SQL) | `silver_matches`, `silver_teams`, `silver_team_stats`, `silver_match_events`, `silver_lineups`, `silver_player_stats` |
| Gold | dbt (Spark SQL) | `dim_team`, `dim_player`, `fact_match`, `fact_team_match`, `fact_player_match`, `fact_match_event`, `league_table` |

## Data quality

dbt tests check unique keys, missing values, relationships between tables, accepted values
(match status, result) and business rules (every match has two teams, a match awards 2 or 3 points).

## Setup

Requirements: [uv](https://docs.astral.sh/uv/) and access to a Microsoft Fabric workspace with a Lakehouse.

```bash
cd dbt
uv sync                                   # Python 3.12 + dbt-fabricspark + Azure CLI in dbt/.venv
source .venv/Scripts/activate             # Windows Git Bash (PowerShell: .venv\Scripts\Activate.ps1)
az login --allow-no-subscriptions         # sign in with your Fabric account
cp profiles.yml.example ~/.dbt/profiles.yml   # then fill in WORKSPACE_ID, LAKEHOUSE_ID and the Lakehouse name
dbt debug                                 # checks the connection
```

## How to run

1. Notebook `01_ingest_espn` – downloads the season data into the Lakehouse.
2. Notebook `02_bronze` – loads the files into Bronze tables.
3. `dbt build` in the `dbt` folder – builds Silver and Gold and runs the tests.

## Data source

Public, unofficial ESPN endpoints. This is an educational project and is not affiliated with UEFA or ESPN.
