# UEFA Champions League 2026/27 – Analytics with Microsoft Fabric and dbt

This project shows a complete data pipeline: from the public ESPN API, through a medallion architecture
(Bronze → Silver → Gold) in Microsoft Fabric and transformations in dbt, to a semantic model and a
Fabric App (React) - a dashboard with the league table and qualification zones, matches, players and team analyses.

**dbt documentation (models, tests, lineage):** https://ciachula.github.io/ucl-analytics-fabric/

## Architecture

```mermaid
flowchart LR
    ESPN[ESPN API] -->|Notebook 01| RAW[Lakehouse: Files/raw<br/>JSON files]
    RAW -->|Notebook 02| BRONZE[Bronze<br/>raw JSON in Delta tables]
    BRONZE -->|dbt| SILVER[Silver<br/>parsed, clean data]
    SILVER -->|dbt| GOLD[Gold<br/>dimensions, facts, league table]
    GOLD --> MODEL[Semantic model]
    MODEL -->|DAX via Rayfin connector| APP[Fabric App<br/>ucl-app]
```

## Layers

| Layer | Tool | Objects |
| --- | --- | --- |
| Raw | Notebook 01 (Python) | `Files/raw/scoreboard/*.json`, `Files/raw/match_details/*.json` |
| Bronze | Notebook 02 (PySpark) | `bronze_scoreboard`, `bronze_match_details` |
| Silver | dbt (Spark SQL) | `silver_matches`, `silver_teams`, `silver_team_stats`, `silver_match_events`, `silver_lineups`, `silver_player_stats` |
| Gold | dbt (Spark SQL) | `dim_team`, `dim_player`, `fact_match`, `fact_team_match`, `fact_player_match`, `fact_match_event`, `league_table` |
| Semantic model | Fabric (Power BI) | Gold tables with relationships |
| App | React + Rayfin (`ucl-app`) | Dashboard: league table with qualification zones, matches, players, team stats analyses |

## Data quality

dbt tests check unique keys, missing values, relationships between tables, accepted values
(match status, result) and business rules (every match has two teams, a match awards 2 or 3 points).

## Repository structure

```
ucl_project/
├── notebooks/   # Fabric notebooks: ESPN ingest (Raw) and Bronze load
├── dbt/         # dbt project: Silver and Gold models, tests, uv environment
├── ucl-app/     # Fabric App (React + Vite + Rayfin) on top of the semantic model
├── docs/        # dbt documentation as a single static page (lineage, models, columns, tests)
└── images/      # Screenshots used in the documentation
```

See [repository_structure.md](repository_structure.md) for a file-by-file description.

## Setup

### dbt (data pipeline)

Requirements: [uv](https://docs.astral.sh/uv/) and access to a Microsoft Fabric workspace with a Lakehouse.

```bash
cd dbt
uv sync                                   # Python 3.12 + dbt-fabricspark + Azure CLI in dbt/.venv
source .venv/Scripts/activate             # Windows Git Bash (PowerShell: .venv\Scripts\Activate.ps1)
az login --allow-no-subscriptions         # sign in with your Fabric account
cp profiles.yml.example ~/.dbt/profiles.yml   # then fill in WORKSPACE_ID, LAKEHOUSE_ID and the Lakehouse name
dbt debug                                 # checks the connection
```

`dbt-fabricspark` works with dbt Core 1.x only; dbt v2 does not support Fabric Lakehouse yet.

### App (ucl-app)

Requirements: Node.js 22 and access to the semantic model built on the Gold tables.

```bash
cd ucl-app
npm install
npx rayfin login                          # sign in with your Fabric account
npm run dev                               # local dev server on http://localhost:5173
```

The app talks to the semantic model through the Rayfin connector `ucl`, registered in
`ucl-app/rayfin/rayfin.yml`. To point it at your own model, register a new connector:

```bash
npx rayfin connector add --type fabric-semanticmodel --name ucl --workspace-id <WORKSPACE_ID> --item-id <SEMANTIC_MODEL_ID>
```

## How to run

1. Notebook `01_ingest_espn` – downloads the season data into the Lakehouse.
2. Notebook `02_bronze` – loads the files into Bronze tables.
3. `dbt build` in the `dbt` folder – builds Silver and Gold and runs the tests.
   Optional: `dbt docs generate --static` and copy `target/static_index.html` to `docs/index.html`.
4. Create a semantic model on the Gold tables in Fabric.
5. `npm run dev` in `ucl-app` – preview the app; `npx rayfin up --workspace-uri "<workspace-uri>"` – publish it to Fabric.

## dbt documentation

The dbt documentation is published with GitHub Pages: **https://ciachula.github.io/ucl-analytics-fabric/**

It is a single page with every model, column description, test and the lineage graph, generated with
`dbt docs generate --static` and stored in [docs/index.html](docs/index.html).

## Screenshots

All screenshots are in [images/](images/).

### Fabric App

League table with the qualification zones, form of the last 5 matches and the season KPI row:

![Fabric App – league table with qualification zones](images/app_league_table.png)

Matches with matchday, team and result filters and a summary of the selection:

![Fabric App – matches with filters](images/app_matches.png)

Player rankings with search and team filters, plus goals by team:

![Fabric App – top scorers](images/app_top_scorers.png)

Team stats: scatter chart with ready-made analyses, metric ranking and home advantage:

![Fabric App – team stats analyses](images/app_stats.png)

### Lakehouse

Bronze, Silver and Gold tables in the `ucl_lh` Lakehouse:

![Lakehouse tables](images/lakehouse_tables.png)

### dbt lineage

Example lineage from the dbt docs: raw match details → Silver match events → Gold event fact:

![dbt lineage – match events](images/dbt_lineage.png)

### Semantic model

Star schema on the Gold tables: `dim_team` and `dim_player` with match, team, player and event facts,
plus the `league_table` standings.

![Semantic model – relationships between Gold tables](images/semantic_model.png)

## Data source

Public, unofficial ESPN endpoints. This is an educational project and is not affiliated with UEFA or ESPN.
