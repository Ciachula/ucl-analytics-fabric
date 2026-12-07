-- SILVER: match lineups
-- One row = one player in the matchday squad of one team.

with raw as (

    select
        match_id,
        from_json(
            raw_json,
            'rosters ARRAY<STRUCT<
                team: STRUCT<id: STRING>,
                roster: ARRAY<STRUCT<
                    starter: BOOLEAN,
                    jersey: STRING,
                    athlete: STRUCT<id: STRING, displayName: STRING>,
                    position: STRUCT<abbreviation: STRING>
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
        r.team.id as team_id,
        explode(r.roster) as p
    from teams

)

select
    concat(match_id, '_', p.athlete.id)  as lineup_id,
    match_id,
    team_id,
    p.athlete.id                         as player_id,
    p.athlete.displayName                as player_name,
    p.jersey                             as shirt_number,
    p.position.abbreviation              as position,
    coalesce(p.starter, false)           as is_starter
from players
