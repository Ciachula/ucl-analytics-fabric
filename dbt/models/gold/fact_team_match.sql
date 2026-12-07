-- GOLD: match from the team's point of view - 2 rows for every finished match
-- (one for the home team, one for the away team). Used for the league table and team stats.

with finished as (

    select * from {{ ref('fact_match') }}
    where status = 'post'

),

-- Step 1: every match "twice" - union all stacks the home rows and the away rows.
both_sides as (

    select match_id, match_date, phase, matchday,
           home_team_id as team_id, away_team_id as opponent_id,
           'Home' as venue_type, home_score as goals_for, away_score as goals_against
    from finished

    union all

    select match_id, match_date, phase, matchday,
           away_team_id as team_id, home_team_id as opponent_id,
           'Away' as venue_type, away_score as goals_for, home_score as goals_against
    from finished

),

-- Step 2: turn the long-format stats into columns (pivot with max + case).
team_stats as (

    select
        match_id,
        team_id,
        max(case when stat_name = 'possessionPct' then stat_value end)                 as possession_pct,
        cast(max(case when stat_name = 'totalShots'     then stat_value end) as int)   as shots,
        cast(max(case when stat_name = 'shotsOnTarget'  then stat_value end) as int)   as shots_on_target,
        cast(max(case when stat_name = 'wonCorners'     then stat_value end) as int)   as corners,
        cast(max(case when stat_name = 'foulsCommitted' then stat_value end) as int)   as fouls,
        cast(max(case when stat_name = 'yellowCards'    then stat_value end) as int)   as yellow_cards,
        cast(max(case when stat_name = 'redCards'       then stat_value end) as int)   as red_cards,
        cast(max(case when stat_name = 'totalPasses'    then stat_value end) as int)   as passes,
        cast(max(case when stat_name = 'accuratePasses' then stat_value end) as int)   as accurate_passes
    from {{ ref('silver_team_stats') }}
    group by match_id, team_id

)

-- Step 3: result and points (3 for a win, 1 for a draw) + stats.
select
    concat(b.match_id, '_', b.team_id)  as team_match_id,
    b.match_id,
    b.match_date,
    b.phase,
    b.matchday,
    b.team_id,
    b.opponent_id,
    b.venue_type,
    b.goals_for,
    b.goals_against,
    case
        when b.goals_for > b.goals_against then 'W'
        when b.goals_for = b.goals_against then 'D'
        else 'L'
    end                                 as result,      -- W = win, D = draw, L = loss
    case
        when b.goals_for > b.goals_against then 3
        when b.goals_for = b.goals_against then 1
        else 0
    end                                 as points,
    s.possession_pct,
    s.shots,
    s.shots_on_target,
    s.corners,
    s.fouls,
    s.yellow_cards,
    s.red_cards,
    s.passes,
    s.accurate_passes
from both_sides as b
left join team_stats as s
    on b.match_id = s.match_id
   and b.team_id = s.team_id
