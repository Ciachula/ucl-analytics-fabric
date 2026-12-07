# ucl-app – Champions League Fabric App

A React web app published as a Microsoft Fabric App. It reads the Gold layer through the
Power BI semantic model and shows three views of the UEFA Champions League 2026/27 league phase:

- **League phase table** – position, results, goals and points per team (`league_table`)
- **League phase matches** – fixtures and scores with team names (`fact_match` + `dim_team`)
- **Top scorers** – top 15 players by goals, with assists (`fact_player_match` + `dim_player`)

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
| `src/queries.ts` | DAX queries: league table, matches, top scorers |
| `src/App.tsx` | Page layout and the three sections |
| `src/hooks/use-semantic-model-query.ts` | Runs a DAX query through the connector and returns rows |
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

Publish to Fabric:

```bash
npx rayfin up --workspace-uri "<workspace-uri>"
```

## Credits

Created from the Microsoft Fabric Apps "dataapp" template (`npx @microsoft/rayfin-cli init --template dataapp`).
Template code is © Microsoft Corporation under the MIT License – see [LICENSE](LICENSE).
