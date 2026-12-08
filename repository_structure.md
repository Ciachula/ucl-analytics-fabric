# Repository structure

```
ucl_project/
├── README.md                     # Project overview, setup and run instructions
├── repository_structure.md       # This file
├── .gitignore                    # Ignores generated files, local environments and secrets
│
├── notebooks/                    # Microsoft Fabric notebooks (Raw and Bronze layers)
│   ├── 01_ingest_espn.ipynb      # Downloads scoreboard, match details from the ESPN API to Files/raw
│   ├── 01_ingest_espn.py         # Same notebook as a plain Python file (readable diffs)
│   ├── 02_bronze.ipynb           # Loads the raw JSON files into Bronze Delta tables
│   └── 02_bronze.py              # Same notebook as a plain Python file
│
├── dbt/                          # dbt project ucl_analytics (Silver and Gold layers)
│   ├── dbt_project.yml           # Project config: models are Delta tables, tagged silver / gold
│   ├── profiles.yml.example      # Connection template for the Fabric Lakehouse (copy to ~/.dbt/profiles.yml)
│   ├── pyproject.toml            # uv project: Python 3.12, dbt-fabricspark[cli]
│   ├── uv.lock                   # Locked Python dependency versions
│   ├── .python-version           # Python version used by uv
│   ├── models/
│   │   ├── sources.yml           # Bronze tables as dbt sources
│   │   ├── silver/               # Parsed, cleaned data
│   │   │   ├── silver.yml        # Column descriptions and tests
│   │   │   ├── silver_matches.sql
│   │   │   ├── silver_teams.sql
│   │   │   ├── silver_team_stats.sql
│   │   │   ├── silver_match_events.sql
│   │   │   ├── silver_lineups.sql
│   │   │   └── silver_player_stats.sql
│   │   └── gold/                 # Star schema for reporting
│   │       ├── gold.yml          # Column descriptions and tests
│   │       ├── dim_team.sql
│   │       ├── dim_player.sql    # Player, team, position and position group
│   │       ├── fact_match.sql
│   │       ├── fact_team_match.sql
│   │       ├── fact_player_match.sql
│   │       ├── fact_match_event.sql
│   │       └── league_table.sql  # League phase standings
│   └── tests/                    # Singular tests (business rules)
│       ├── every_match_has_two_teams.sql
│       └── points_per_match_are_valid.sql
│
├── ucl-app/                      # Fabric App: React + Vite + Rayfin (created from the "dataapp" template)
│   ├── package.json              # npm scripts: dev, build, build:fabric, test, lint
│   ├── package-lock.json         # Locked npm dependency versions
│   ├── index.html                # Vite entry page
│   ├── vite.config.ts            # Vite build config
│   ├── vitest.config.ts          # Unit test config
│   ├── tsconfig.json             # TypeScript config
│   ├── eslint.config.js          # Lint rules
│   ├── components.json           # UI component config
│   ├── README.md                 # App overview: views, stack, how to run and publish
│   ├── LICENSE                   # MIT notice for the Microsoft template code (credit, not a project license)
│   ├── rayfin/
│   │   ├── rayfin.yml            # App config: auth, static hosting, "ucl" connector (IDs are placeholders)
│   │   ├── .lockfile.json        # Rayfin scaffolding versions
│   │   └── connectors/ucl/schema.ts   # Generated typed schema of the "ucl" connector
│   ├── scripts/                  # Helpers: run DAX against the model, validate visuals
│   └── src/
│       ├── main.tsx              # App entry point
│       ├── App.tsx               # Dashboard shell: season KPIs and tabs
│       ├── queries.ts            # DAX queries sent to the semantic model
│       ├── views/                # League table, Matches, Players, Team stats, team profile, match details
│       ├── components/           # Shared UI (cards, KPIs, filters, bar list), scatter chart, auth gate
│       ├── hooks/                # Auth, theme and semantic model query hooks
│       ├── lib/                  # Rayfin client, query hook, qualification zones, team metrics, data helpers
│       ├── services/             # Auth and language services
│       └── *.spec.tsx / *.spec.ts   # Unit tests (Vitest)
│
├── docs/
│   └── index.html                # dbt docs as one static page (dbt docs generate --static)
│
└── images/                       # Screenshots for the documentation
    ├── README.md                 # What every image shows
    ├── app_league_table.png      # App: league table with qualification zones
    ├── app_matches.png           # App: matches with filters
    ├── app_top_scorers.png       # App: player rankings
    ├── app_stats.png             # App: team stats analyses
    ├── lakehouse_tables.png      # Lakehouse tables (Bronze, Silver, Gold)
    ├── dbt_lineage.png           # dbt lineage example
    └── semantic_model.png        # Semantic model relationships
```

## Not in the repository

These files exist locally but are ignored by `.gitignore`:

| Path | Why |
| --- | --- |
| `dbt/.venv/` | Python environment; recreate with `uv sync` |
| `dbt/target/`, `dbt/logs/` | dbt build output and logs; recreated on every run (the shareable docs page is copied to `docs/`) |
| `~/.dbt/profiles.yml` | Real connection settings with workspace and Lakehouse IDs |
| `ucl-app/node_modules/` | npm packages; recreate with `npm install` |
| `ucl-app/dist/` | Built app; recreate with `npm run build` |
| `ucl-app/.env.local`, `ucl-app/rayfin/.env*` | Local environment settings and secrets |
| `ucl-app/rayfin/.deployments.json` | Deployment state of your Fabric App |
| `ucl-app/.agents/`, `ucl-app/AGENTS.md`, `ucl-app/.mcp.json` | AI coding-agent tooling from the template |
| `ucl-app/.github/`, `ucl-app/SECURITY.md`, `ucl-app/CODE_OF_CONDUCT.md`, `ucl-app/README.template.md` | Microsoft template boilerplate |
| `ucl-app/test-query.json` | Local scratch query for testing the connector |
| `.vscode/` | Personal editor settings |
