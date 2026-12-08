# images

Screenshots used in the project documentation ([README](../README.md)).

| File | What it shows |
| --- | --- |
| `app_league_table.png` | Fabric App – league table with qualification zones, form and the season KPI row |
| `app_matches.png` | Fabric App – matches with matchday, team and result filters |
| `app_top_scorers.png` | Fabric App – player rankings and goals by team |
| `app_stats.png` | Fabric App – team stats: scatter chart, metric ranking, home advantage |
| `lakehouse_tables.png` | Bronze, Silver and Gold tables in the `ucl_lh` Lakehouse |
| `dbt_lineage.png` | dbt lineage example: `bronze_match_details` → `silver_match_events` → `fact_match_event` |
| `semantic_model.png` | Relationships between the Gold tables in the semantic model |

Ideas for more screenshots: the Fabric workspace (`fabric_workspace.png`), the result of `dbt build`
with passing tests (`dbt_build.png`), a match details view (`app_match_details.png`).

Conventions:

- PNG for screenshots; lowercase names with underscores.
- Crop out workspace IDs, e-mail addresses and other personal data before committing.
- Reference images with relative paths, e.g. `![League table](images/app_league_table.png)`.
