-- GOLD: team dimension (used for filters and labels in the report)

select
    team_id,
    team_name,
    team_code,
    logo_url
from {{ ref('silver_teams') }}
