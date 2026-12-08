# ucl-app – Champions League Fabric App

A React web app published as a Microsoft Fabric App. It reads the Gold layer through the
Power BI semantic model and works as a dashboard for the UEFA Champions League 2026/27 league phase.

A KPI row on top shows the season status (matchday progress, matches, goals per match, leader, top scorer).
Below it are four tabs:

- **League table** – standings with qualification zones (1-8 Round of 16, 9-16 seeded play-off,
  17-24 unseeded play-off, 25-36 eliminated), zone filter, form of the last 5 matches and the
  points gap at each cut-off line
- **Matches** – filters by matchday, team and result, summary of the selection, match details
  with a timeline and stats comparison
- **Players** – rankings by goals, assists, shots or cards, with search, team and position filters
  and breakdowns by team and position
- **Team stats** – filters by venue, matchday range and table zone; scatter chart with ready-made
  analyses (possession vs shots, attack vs defence, shots vs conversion...) or any two of 14 metrics;
  metric ranking, home advantage and a sortable table of all teams

Clicking a team opens its profile (form, matches, goals and assists).

![League table with qualification zones](../images/app_league_table.png)

![Team stats analyses](../images/app_stats.png)

More screenshots: [matches](../images/app_matches.png), [players](../images/app_top_scorers.png).

## Stack

- React, TypeScript, Vite, Tailwind CSS
- [Rayfin](https://learn.microsoft.com/fabric/apps/data-apps-template) – Fabric sign-in, hosting and the semantic model connector
- DAX queries against the semantic model (`src/queries.ts`)
- Vitest for unit tests

## How it works

```mermaid
flowchart LR
    GOLD[Gold tables<br/>Lakehouse] --> MODEL[Semantic model]
    MODEL -->|DAX, connector "ucl"| APP[ucl-app<br/>React]
    APP -->|npx rayfin up| FABRIC[Fabric App<br/>static hosting]
```

| File | Role |
| --- | --- |
| `src/queries.ts` | DAX queries sent to the semantic model |
| `src/App.tsx` | Dashboard shell: season KPIs and tabs |
| `src/views/` | League table, Matches, Players, Team stats, team profile, match details |
| `src/lib/zones.ts` | Qualification zones of the league phase |
| `src/lib/team-metrics.ts` | Team metrics (per match and %) calculated in the browser, so filters need no new query |
| `src/lib/use-rows.ts` | Runs a DAX query through the connector and returns simple row objects |
| `rayfin/rayfin.yml` | App config: Fabric auth, static hosting, `ucl` connector (IDs are placeholders) |
| `rayfin/connectors/ucl/schema.ts` | Generated typed schema of the connector |

## Run locally

Requirements: Node.js 22 and access to the semantic model in Fabric.

```bash
npm install
npx rayfin login
# put your workspace and semantic model IDs in rayfin/rayfin.yml, or register the connector again:
npx rayfin connector add --type fabric-semanticmodel --name ucl --workspace-id <WORKSPACE_ID> --item-id <SEMANTIC_MODEL_ID>
npm run dev            # http://localhost:5173
```

The position filter in Players uses `dim_player[position_group]`. It appears after `dbt build`
and a refresh of the semantic model; until then the view works without it.

Publish to Fabric:

```bash
npx rayfin up --workspace-uri "<workspace-uri>"
```

## Credits

Created from the Microsoft Fabric Apps "dataapp" template (`npx @microsoft/rayfin-cli init --template dataapp`).
Template code is © Microsoft Corporation under the MIT License – see [LICENSE](LICENSE).
