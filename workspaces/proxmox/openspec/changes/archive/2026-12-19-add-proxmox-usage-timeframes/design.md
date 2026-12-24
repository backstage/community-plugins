# Design

## Context

`GET …/rrddata?timeframe=&cf=AVERAGE` returns about 70 points for each of `hour` (one a minute), `day` (30 minutes), `week` (3 hours), `month` (12 hours) and `year` (a week), checked against the dev instance (Proxmox VE 8.4). The backend passes a fixed `hour` and the route rejects anything else; the type says `timeframe: 'hour'`. The frontend keeps a series that merges the history with a point per live reading and trims it to an hour.

## Goals / Non-Goals

**Goals:** see a day, week, month or year in the graphs that exist.

**Non-Goals:** maxima instead of averages (`cf=MAX`); custom ranges; zooming; remembering the choice between visits; the sparklines of the entity card, which stay with the hour.

## Decisions

1. **Common:** `ProxmoxUsageTimeframe = 'hour' | 'day' | 'week' | 'month' | 'year'` with the list `PROXMOX_USAGE_TIMEFRAMES`; `ProxmoxUsageHistory.timeframe` is of that type.

2. **Backend:** `getHistory(target, { timeframe })` passes it to every `rrddata` request and returns it. The router reads `?timeframe=` once per route, defaults to `hour`, and rejects other values before anything is asked. The aggregation of nodes and group members is unchanged: Proxmox aligns the points of a timeframe to its step, so they still meet in the same bucket.

3. **Frontend API:** the five history methods take an optional timeframe and append `?timeframe=` unless it is the hour.

4. **Section state:** `useUsageSection` holds the chosen timeframe and its fetcher takes it. A history that was read for another timeframe is not shown (placeholder instead). The live series keeps running in the background and is used only for the hour, so switching back continues where the readings are; longer timeframes show the points of the history as they are.

5. **Selector:** a toggle button group "Hour, Day, Week, Month, Year" at the top of the usage section, labelled "Timeframe".

6. **Axis:** hour and day show the time of day (a day spans 35 hours, so with the weekday), week and month the day and month, year the month and year; the tooltip shows date and time for everything but the hour.

7. **No data:** for longer timeframes the note is "Proxmox has recorded no data for the last week" (or day, month, year); "stopped" explains only the hour, because a guest that is stopped now may have run last week. The note about the disk usage of virtual machines stays for every timeframe.

## Risks / Trade-offs

- [The type widening breaks code that compares `timeframe` to the literal] → named in the changeset; the plugins are the only known users.
- [Averages over 12 hours hide peaks] → documented; `MAX` is a possible later option.
