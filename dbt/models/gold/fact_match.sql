-- GOLD: match fact - one row per match, with the result and the matchday number

with matches as (

    select * from {{ ref('silver_matches') }}

),

-- League phase matchday number: consecutive weeks in which league phase matches were played.
matchdays as (

    select
        match_id,
        dense_rank() over (order by date_trunc('week', kickoff_utc)) as matchday
    from matches
    where phase = 'league-phase'

)

select
    m.match_id,
    m.match_name,
    m.kickoff_utc,
    to_date(from_utc_timestamp(m.kickoff_utc, 'Europe/Warsaw'))  as match_date,
    m.phase,
    d.matchday,
    m.status,
    m.home_team_id,
    m.away_team_id,
    m.home_score,
    m.away_score,
    case
        when m.status <> 'post'           then null
        when m.home_score > m.away_score  then 'Home win'
        when m.home_score < m.away_score  then 'Away win'
        else 'Draw'
    end                                   as result,
    m.home_score + m.away_score           as total_goals,
    m.stadium,
    m.city
from matches as m
left join matchdays as d
    on m.match_id = d.match_id
