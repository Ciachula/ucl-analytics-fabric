-- GOLD: player dimension
-- A player appears in many matches, so we group by player_id.
-- max_by(column, date) returns the value from the most recent match (e.g. the current team).

with from_lineups as (

    select
        l.player_id,
        max_by(l.player_name, m.kickoff_utc)  as player_name,
        max_by(l.team_id, m.kickoff_utc)      as team_id,
        -- "SUB" only says the player came off the bench, so we prefer the last real position
        coalesce(
            max_by(l.position, case when l.position <> 'SUB' then m.kickoff_utc end),
            max_by(l.position, m.kickoff_utc)
        )                                     as position
    from {{ ref('silver_lineups') }} as l
    join {{ ref('silver_matches') }} as m
        on l.match_id = m.match_id
    group by l.player_id

)

select
    f.player_id,
    f.player_name,
    f.team_id,
    f.position,
    case
        when f.position = 'G'                                           then 'Goalkeeper'
        when f.position in ('CD', 'CD-L', 'CD-R', 'LB', 'RB', 'SW')     then 'Defender'
        when f.position in ('DM', 'CM', 'CM-L', 'CM-R', 'AM', 'AM-L', 'AM-R', 'LM', 'RM') then 'Midfielder'
        when f.position in ('F', 'LF', 'RF', 'CF', 'CF-L', 'CF-R')      then 'Forward'
        else 'Unknown'
    end                                   as position_group
from from_lineups as f
