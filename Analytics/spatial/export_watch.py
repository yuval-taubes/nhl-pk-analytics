"""Add local watch-only 5v4 sequences alongside, never inside, the research index."""
import argparse
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile

from export_replay import ROOT, EXPECTED, continuous, on_ice, require, save, sec, table


def segment(frames, roster, owner, scorer, sign, anchor):
    """Select one uninterrupted sequence. Don't splice jumps or replace missing positions."""
    runs = []
    ids = None
    for j, frame in enumerate(frames[:anchor+1]):
        tags = frame['onIce']
        people = [p.get('playerId') for k, p in tags.items() if k != '1']
        if (len(people) != 11 or len(set(people)) != 11 or scorer not in people
                or any(pid not in roster for pid in people)):
            ids = None
            continue
        lineup = sorted(people)
        if lineup != ids:
            counts = Counter((roster[p]['teamId'] == owner, roster[p]['positionCode'] == 'G') for p in lineup)
            if counts != {(True, False): 5, (False, False): 4, (True, True): 1, (False, True): 1}:
                ids = None
                continue
        points = on_ice(frame, lineup, roster, sign)
        if not points:
            ids = None
            continue
        if (ids != lineup or frame['timeStamp'] != frames[j-1]['timeStamp']+1
                or not continuous(runs[-1][2][-1], points)):
            runs.append((j, lineup, []))
        runs[-1][2].append(points)
        ids = lineup

    # Prefer the latest useful stretch, not a long stretch far from the goal.
    useful = [r for r in runs if len(r[2]) >= 6]
    if not useful:
        return None
    return max(useful, key=lambda r: (r[0]+len(r[2])+min(20, len(r[2])), len(r[2])))


def season_clips(work, year, known, out, counts, hashes):
    season = f'{year}{year+1}'
    payload_path = ROOT / f'Frontend/public/data/plays-{year}.json'
    manifest_path = work / f'manifest-{season}.jsonl'
    for p in [payload_path, manifest_path]:
        hashes[p.name] = hashlib.sha256(p.read_bytes()).hexdigest()
    payload = json.loads(payload_path.read_bytes())
    ids = defaultdict(list)
    for row in payload['rows']:
        if row[6] == 'GOAL':
            ids[year*1000000+row[9], row[1], row[2], row[10], 1200-row[11], int(payload['playerIds'][row[7]])].append(row[0])
    manifest = {r['path']: r['sha256'] for r in map(json.loads, manifest_path.read_bytes().splitlines())}
    with ZipFile(work / f'nhl-tracking-raw-{season}.zip') as archive:
        def read(name):
            data = archive.read(name)
            require(hashlib.sha256(data).hexdigest() == manifest[name], name)
            return json.loads(data)

        game = None
        for a in table(work / 'ph0/quality.csv'):
            home = a['scoring_team_id'] == a['home_team_id']
            if a['season'] != season or a['situation_code'] != ('1451' if home else '1541'):
                continue
            gid, eid = int(a['game_id']), int(a['event_id'])
            key = f'{gid}-{eid}'
            counts['events'] += 1
            if key in known:
                counts['research'] += 1
                continue
            path = f'sprites/{season}/{gid}/ev{eid}.json'
            if path not in manifest or a['parsed'] != 'true':
                counts['missing tracking'] += 1
                continue
            if game is None or game['id'] != gid:
                game = read(f'pbp/{season}/{gid}.json')
                roster = {p['playerId']: p for p in game['rosterSpots']}
            play = next(p for p in game['plays'] if p['eventId'] == eid and p['typeDescKey'] == 'goal')
            attack, defend = game['homeTeam'], game['awayTeam']
            if not home:
                attack, defend = defend, attack
            d = play['details']
            scorer, period = int(a['pbp_scorer_id']), int(a['period'])
            require(game['id'] == gid and play['situationCode'] == a['situation_code']
                    and play['periodDescriptor']['number'] == period and play['timeInPeriod'] == a['time_in_period']
                    and d['eventOwnerTeamId'] == attack['id'] and d['scoringPlayerId'] == scorer, key)
            if play.get('homeTeamDefendingSide') not in ('left', 'right') or not a['goalframe_index']:
                counts['unknown direction or anchor'] += 1
                continue
            sign = 1 if (play['homeTeamDefendingSide'] == 'left') == home else -1
            frames = read(path)
            anchor = int(float(a['goalframe_index']))
            require(0 <= anchor < len(frames), key)
            span = segment(frames, roster, attack['id'], scorer, sign, anchor)
            if not span:
                counts['no continuous half second'] += 1
                continue
            first, lineup, rows = span
            pp, pk = attack['abbrev'], defend['abbrev']
            matches = ids[gid, pp, pk, period, sec(play['timeInPeriod']), scorer]
            # NHL-only links cannot collide with positive MoneyPuck IDs.
            shot = matches[0] if len(matches) == 1 else -(gid*10000+eid)
            link = d.get('highlightClipSharingUrl') or ''
            players = [dict(id=p, number=roster[p]['sweaterNumber'], name=roster[p]['lastName']['default'],
                            attack=roster[p]['teamId'] == attack['id'], goalie=roster[p]['positionCode'] == 'G')
                       for p in lineup]
            name = ' '.join(roster[scorer][k]['default'] for k in ('firstName','lastName'))
            meta = dict(key=key, year=year, id=shot, pp=pp, pk=pk, name=name, scorer=scorer,
                        date=game['gameDate'], period=period, clock=play['timeRemaining'],
                        length=len(rows)-1, watch=True, gap=anchor-(first+len(rows)-1),
                        video=link if re.fullmatch(r'https://(?:www\.)?nhl\.com/video/[a-zA-Z0-9_-]+', link) else '')
            save(out / f'{key}.json', dict(**meta, players=players, first=first,
                 spots=[[[round(v, 3) for v in pt] for pt in row] for row in rows]))
            counts['watch'] += 1
            yield meta

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('work', type=Path)
    work = parser.parse_args().work.resolve()
    out = work / 'replay-v2' / 'watch'
    require(not out.resolve().is_relative_to(ROOT), 'Keep clips outside the repository')
    out.mkdir(exist_ok=True)
    base = out.parent / 'index.json'
    research = json.loads(base.read_bytes())
    require(Counter(c['year'] for c in research) == EXPECTED, 'Expected replay-v2 research index')
    known = {c['key'] for c in research}
    hashes = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in
              (base, work / 'ph0/quality.csv', Path(__file__), Path(__file__).with_name('export_replay.py'))}
    index, audit = [], {}
    for year in EXPECTED:
        counts = Counter()
        index.extend(season_clips(work, year, known, out, counts, hashes))
        require(counts['research'] == EXPECTED[year], year)
        audit[year] = counts
        print(year, counts, flush=True)
    all_rows = research + index
    for identity in [lambda c: c['key'], lambda c: (c['year'], c['id'])]:
        require(len({identity(c) for c in all_rows}) == len(all_rows), 'Duplicate goal')
    save(out / 'provenance.json', dict(inputs=hashes, counts=audit))
    save(out / 'index.json', index)
    print('Total playable', len(all_rows), 'EDM PP 2025', sum(
        c['year'] == 2025 and c['pp'] == 'EDM' for c in all_rows))


if __name__ == '__main__':
    main()
