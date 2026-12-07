-- GOLD: league phase table (36 teams)
-- Ranking: points, goal difference, goals scored (a simplified version of the UEFA rules).

with league_phase as (

    select * from {{ ref('fact_team_match') }}
    where phase = 'league-phase'

),

totals as (

    select
        team_id,
        count(*)                                      as played,
        sum(case when result = 'W' then 1 else 0 end) as wins,
        sum(case when result = 'D' then 1 else 0 end) as draws,
        sum(case when result = 'L' then 1 else 0 end) as losses,
        sum(goals_for)                                as goals_for,
        sum(goals_against)                            as goals_against,
        sum(goals_for) - sum(goals_against)           as goal_difference,
        sum(points)                                   as points
    from league_phase
    group by team_id

)

select
    row_number() over (
        order by points desc, goal_difference desc, goals_for desc
    )                                                 as position,
    t.team_id,
    d.team_name,
    d.logo_url,
    t.played,
    t.wins,
    t.draws,
    t.losses,
    t.goals_for,
    t.goals_against,
    t.goal_difference,
    t.points
from totals as t
left join {{ ref('dim_team') }} as d
    on t.team_id = d.team_id
