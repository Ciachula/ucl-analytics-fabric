-- SILVER: team stats per match (possession, shots, corners...)
-- "Long" format: one row = one stat of one team in one match.
-- We turn them into columns later, in the Gold layer.

with raw as (

    select
        match_id,
        from_json(
            raw_json,
            'boxscore STRUCT<teams: ARRAY<STRUCT<
                team: STRUCT<id: STRING>,
                statistics: ARRAY<STRUCT<name: STRING, displayValue: STRING>>
            >>>'
        ) as data
    from {{ source('bronze', 'bronze_match_details') }}

),

teams as (

    select
        match_id,
        explode(data.boxscore.teams) as t
    from raw

),

stats as (

    select
        match_id,
        t.team.id as team_id,
        explode(t.statistics) as s
    from teams

)

select
    match_id,
    team_id,
    s.name                          as stat_name,
    cast(s.displayValue as double)  as stat_value
from stats
