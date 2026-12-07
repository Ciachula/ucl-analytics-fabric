-- Custom test: in one match the two teams get 3 points in total (win) or 2 points (draw).

select
    match_id,
    sum(points) as total_points
from {{ ref('fact_team_match') }}
group by match_id
having sum(points) not in (2, 3)
