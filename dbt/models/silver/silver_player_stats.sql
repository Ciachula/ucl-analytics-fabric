-- SILVER: player stats per match (goals, assists, shots, cards...)
-- "Long" format, same as silver_team_stats: one row = one stat.

with raw as (

    select
        match_id,
        from_json(
            raw_json,
            'rosters ARRAY<STRUCT<
                roster: ARRAY<STRUCT<
                    athlete: STRUCT<id: STRING>,
                    stats: ARRAY<STRUCT<name: STRING, displayValue: STRING>>
                >>
            >>'
        ) as data
    from {{ source('bronze', 'bronze_match_details') }}

),

teams as (

    select
        match_id,
        explode(data.rosters) as r
    from raw

),

players as (

    select
        match_id,
        explode(r.roster) as p
    from teams

),

stats as (

    select
        match_id,
        p.athlete.id as player_id,
        explode(p.stats) as s
    from players

)

select
    match_id,
    player_id,
    s.name                          as stat_name,
    cast(s.displayValue as double)  as stat_value
from stats
