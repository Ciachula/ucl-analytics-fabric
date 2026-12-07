-- GOLD: player in a match - one row per player in the matchday squad, with stats as columns

with player_stats as (

    select
        match_id,
        player_id,
        cast(max(case when stat_name = 'subIns'        then stat_value end) as int) as sub_ins,
        cast(max(case when stat_name = 'totalGoals'    then stat_value end) as int) as goals,
        cast(max(case when stat_name = 'goalAssists'   then stat_value end) as int) as assists,
        cast(max(case when stat_name = 'totalShots'    then stat_value end) as int) as shots,
        cast(max(case when stat_name = 'shotsOnTarget' then stat_value end) as int) as shots_on_target,
        cast(max(case when stat_name = 'yellowCards'   then stat_value end) as int) as yellow_cards,
        cast(max(case when stat_name = 'redCards'      then stat_value end) as int) as red_cards,
        cast(max(case when stat_name = 'saves'         then stat_value end) as int) as saves
    from {{ ref('silver_player_stats') }}
    group by match_id, player_id

)

select
    l.lineup_id                         as player_match_id,
    l.match_id,
    m.match_date,
    m.phase,
    l.team_id,
    l.player_id,
    l.position,
    l.is_starter,
    -- a player played if he started the match or came on as a substitute
    (l.is_starter or coalesce(s.sub_ins, 0) > 0)  as played,
    coalesce(s.goals, 0)                as goals,
    coalesce(s.assists, 0)              as assists,
    coalesce(s.shots, 0)                as shots,
    coalesce(s.shots_on_target, 0)      as shots_on_target,
    coalesce(s.yellow_cards, 0)         as yellow_cards,
    coalesce(s.red_cards, 0)            as red_cards,
    s.saves
from {{ ref('silver_lineups') }} as l
join {{ ref('fact_match') }} as m
    on l.match_id = m.match_id
left join player_stats as s
    on l.match_id = s.match_id
   and l.player_id = s.player_id
