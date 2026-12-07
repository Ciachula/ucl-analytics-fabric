-- GOLD: match events with a simple category for the report (match timeline)

select
    event_id,
    match_id,
    event_number,
    minute,
    minute_text,
    event_type,
    case
        when lower(event_type) like '%own goal%'     then 'Own goal'
        when is_goal                                 then 'Goal'
        when lower(event_type) like '%red card%'     then 'Red card'
        when lower(event_type) like '%yellow card%'  then 'Yellow card'
        when lower(event_type) like '%substitution%' then 'Substitution'
        else 'Other'
    end                 as event_category,
    team_id,
    player_id,
    player_name,
    second_player_name,
    description
from {{ ref('silver_match_events') }}
