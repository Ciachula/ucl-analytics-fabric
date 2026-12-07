-- SILVER: teams
-- One row = one team. Teams appear in many matches,
-- so after unpacking we remove the duplicates (distinct).

with raw as (

    select
        from_json(
            raw_json,
            'events ARRAY<STRUCT<
                competitions: ARRAY<STRUCT<
                    competitors: ARRAY<STRUCT<
                        team: STRUCT<id: STRING, displayName: STRING, abbreviation: STRING, logo: STRING>
                    >>
                >>
            >>'
        ) as data
    from {{ source('bronze', 'bronze_scoreboard') }}

),

events as (

    select explode(data.events) as e
    from raw

),

competitors as (

    select explode(e.competitions[0].competitors) as c
    from events

)

select distinct
    c.team.id           as team_id,
    c.team.displayName  as team_name,
    c.team.abbreviation as team_code,
    c.team.logo         as logo_url
from competitors
