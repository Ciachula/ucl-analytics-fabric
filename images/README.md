# images

Screenshots and diagrams used in the project documentation.

Suggested files:

| File | What it shows |
| --- | --- |
| `architecture.png` | End-to-end pipeline: ESPN API → Lakehouse → dbt → semantic model → app |
| `fabric_workspace.png` | Fabric workspace with the Lakehouse, notebooks and semantic model |
| `lakehouse_tables.png` | Bronze, Silver and Gold tables in the Lakehouse |
| `dbt_lineage.png` | dbt lineage graph (Silver → Gold) |
| `dbt_build.png` | Result of `dbt build` with passing tests |
| `semantic_model.png` | Relationships in the semantic model |
| `app_league_table.png` | Fabric App – league phase table |
| `app_matches.png` | Fabric App – league phase matches |
| `app_top_scorers.png` | Fabric App – top scorers |

Conventions:

- PNG for screenshots, SVG for diagrams; lowercase names with underscores.
- Crop out workspace IDs, e-mail addresses and other personal data before committing.
- Reference images with relative paths, e.g. `![League table](images/app_league_table.png)`.
