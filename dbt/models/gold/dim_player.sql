-- GOLD: player dimension
-- A player appears in many matches, so we group by player_id.
-- max_by(column, date) returns the value from the most recent match (e.g. the current team).

select
    l.player_id,
    max_by(l.player_name, m.kickoff_utc)  as player_name,
    max_by(l.team_id, m.kickoff_utc)      as team_id,
    max_by(l.position, m.kickoff_utc)     as position
from {{ ref('silver_lineups') }} as l
join {{ ref('silver_matches') }} as m
    on l.match_id = m.match_id
group by l.player_id
