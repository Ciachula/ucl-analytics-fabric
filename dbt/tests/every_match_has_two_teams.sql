-- Custom test: every finished match must have exactly 2 rows in fact_team_match.
-- The test passes when this query returns NO rows.

select
    match_id,
    count(*) as number_of_rows
from {{ ref('fact_team_match') }}
group by match_id
having count(*) <> 2
