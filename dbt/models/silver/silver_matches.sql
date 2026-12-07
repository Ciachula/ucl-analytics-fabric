-- SILVER: matches
-- One row = one match. Built from the daily schedules (bronze_scoreboard).

-- Step 1: turn the JSON text into a structure. We only list the fields we need.
with raw as (

    select
        from_json(
            raw_json,
            'events ARRAY<STRUCT<
                id: STRING,
                date: STRING,
                name: STRING,
                season: STRUCT<year: INT, slug: STRING>,
                competitions: ARRAY<STRUCT<
                    venue: STRUCT<fullName: STRING, address: STRUCT<city: STRING>>,
                    status: STRUCT<type: STRUCT<state: STRING>>,
                    competitors: ARRAY<STRUCT<homeAway: STRING, score: STRING, team: STRUCT<id: STRING>>>
                >>
            >>'
        ) as data
    from {{ source('bronze', 'bronze_scoreboard') }}

),

-- Step 2: one file contains many matches - explode splits the list into separate rows.
events as (

    select explode(data.events) as e
    from raw

),

-- Step 3: pick the fields and give them readable names.
-- competitors[0] is the home team, competitors[1] is the away team (checked by a test in silver.yml).
matches as (

    select
        e.id                                                    as match_id,
        e.name                                                  as match_name,
        to_timestamp(e.date, "yyyy-MM-dd'T'HH:mm'Z'")           as kickoff_utc,
        e.season.year                                           as season_year,
        e.season.slug                                           as phase,
        e.competitions[0].status.type.state                     as status,
        e.competitions[0].competitors[0].homeAway               as first_competitor_side,
        e.competitions[0].competitors[0].team.id                as home_team_id,
        e.competitions[0].competitors[1].team.id                as away_team_id,
        cast(e.competitions[0].competitors[0].score as int)     as home_score,
        cast(e.competitions[0].competitors[1].score as int)     as away_score,
        e.competitions[0].venue.fullName                        as stadium,
        e.competitions[0].venue.address.city                    as city
    from events

)

select
    match_id,
    match_name,
    kickoff_utc,
    season_year,
    phase,
    status,
    first_competitor_side,
    home_team_id,
    away_team_id,
    -- ESPN returns 0:0 for matches that have not started yet, so we clear the score
    case when status = 'pre' then null else home_score end    as home_score,
    case when status = 'pre' then null else away_score end    as away_score,
    stadium,
    city
from matches
