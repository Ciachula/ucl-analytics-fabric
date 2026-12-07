-- SILVER: match events (goals, cards, substitutions...)
-- One row = one event. posexplode adds the event position (event_number),
-- so we keep the order in which things happened in the match.

with raw as (

    select
        match_id,
        from_json(
            raw_json,
            'keyEvents ARRAY<STRUCT<
                type: STRUCT<text: STRING>,
                text: STRING,
                clock: STRUCT<value: DOUBLE, displayValue: STRING>,
                scoringPlay: BOOLEAN,
                team: STRUCT<id: STRING>,
                participants: ARRAY<STRUCT<athlete: STRUCT<id: STRING, displayName: STRING>>>
            >>'
        ) as data
    from {{ source('bronze', 'bronze_match_details') }}

),

events as (

    select
        match_id,
        posexplode(data.keyEvents) as (position, ev)
    from raw

)

select
    concat(match_id, '_', position + 1)          as event_id,
    match_id,
    position + 1                                 as event_number,
    ev.type.text                                 as event_type,
    ev.clock.displayValue                        as minute_text,
    cast(ceil(ev.clock.value / 60) as int)       as minute,
    coalesce(ev.scoringPlay, false)              as is_goal,
    ev.team.id                                   as team_id,
    ev.participants[0].athlete.id                as player_id,
    ev.participants[0].athlete.displayName       as player_name,
    ev.participants[1].athlete.displayName       as second_player_name,
    ev.text                                      as description
from events
