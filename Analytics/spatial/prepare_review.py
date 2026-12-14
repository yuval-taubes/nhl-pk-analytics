"""Prepare a blinded film-review exercise from private Phase 0 inputs. No downloads."""
import argparse
from collections import Counter, defaultdict
import csv
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZipFile

from export_replay import EXPECTED, ROOT, require, table

# Published examples, UI smoke-test cases and EDM counterexamples inspected in development.
TEACHING = {2025020585, 2025020473, 2025020650, 2025020151,
            2025020552, 2025021023, 2025021034}
SEED = 'pk-review-v1'
TASK = ['case', 'game', 'event', 'pp', 'pk', 'period', 'elapsed', 'highlight']
QUESTIONS = ['correct_goal', 'manpower', 'direction', 'play_type', 'visible_puck_2s',
             'visible_release_to_goal_s', 'visible_goalie', 'uncertainty', 'notes']


def rank(label):
    return sha256(f'{SEED}:{label}'.encode()).hexdigest()


def candidates(work, library, exclude, y):
    season = f'{y}{y+1}'
    manifest = {r['path']: r['sha256'] for r in map(
        json.loads, (work/f'manifest-{season}.jsonl').read_bytes().splitlines())}
    quality = {(r['game_id'], r['event_id']): r for r in table(work/'ph0/quality.csv')
               if r['season'] == season}
    windows = {(r['game'], r['event']): r for r in table(work/f'retake/current-{y}.csv')}
    games = defaultdict(list)
    with (work/f'ph0/accepted-{y}.csv').open(encoding='utf-8-sig') as f:
        for r in csv.reader(f):
            games[r[0]].append(r)
    with ZipFile(work/f'nhl-tracking-raw-{season}.zip') as archive:
        for gid, rows in games.items():
            if int(gid) in exclude:
                continue
            name = f'pbp/{season}/{gid}.json'
            data = archive.read(name)
            require(sha256(data).hexdigest() == manifest[name], name)
            g = json.loads(data)
            goals = {str(p['eventId']): p for p in g['plays'] if p['typeDescKey'] == 'goal'}
            for r in rows:
                eid = r[1]
                p = goals[eid]
                q, w = quality[gid, eid], windows[gid, eid]
                key = f'{gid}-{eid}'
                d = p['details']
                url = d.get('highlightClipSharingUrl') or ''
                if not re.fullmatch(r'https://(?:www\.)?nhl\.com/video/[a-zA-Z0-9_-]+', url):
                    continue
                side = p.get('homeTeamDefendingSide')
                require(side in ('left', 'right') and p['timeInPeriod'] == q['time_in_period']
                        and d['scoringPlayerId'] == int(q['pbp_scorer_id']), key)
                right = (side == 'left') == (d['eventOwnerTeamId'] == g['homeTeam']['id'])
                lag = (int(float(q['goalframe_index'])) - int(r[5])) / 10
                link = w['kind'] if w['terminal'] == 'GOAL' and int(w['elapsed']) >= 2+lag else ''
                if key in library:
                    require((library[key]['window'] or '') == link and library[key]['id'] == int(r[2]), key)
                yield dict(game=gid, event=eid, pp=r[3], pk=r[4], period=q['period'],
                           elapsed=p['timeInPeriod'], highlight=url, year=y, key=key,
                           status='included' if key in library else 'excluded',
                           direction='right' if right else 'left', shot=q['shot_type'] or 'unknown',
                           span=link or 'none', lag=lag, shot_id=r[2])

def sample(pool):
    # Allocate season/screen quotas. Cycle through combinations so rare strata
    # get a look. This is intentionally not a representative probability sample.
    used = set()
    picked = []
    for y, rejected in zip(EXPECTED, [17, 17, 16]):
        for status, n in [('excluded', rejected), ('included', 50)]:
            cells = defaultdict(list)
            for r in pool:
                if r['year'] == y and r['status'] == status:
                    cells[r['direction'], r['shot'], r['span']].append(r)
            for cell in cells.values():
                cell.sort(key=lambda r: rank(r['key']))
            while n:
                before = n
                for k in sorted(cells, key=lambda k: rank(str(k))):
                    bucket = cells[k]
                    while bucket and bucket[-1]['game'] in used:
                        bucket.pop()
                    if bucket:
                        r = bucket.pop()
                        picked.append(r)
                        used.add(r['game'])
                        n -= 1
                    if not n:
                        break
                require(n < before, f'insufficient independent games {y} {status}')
    picked.sort(key=lambda r: rank('mix'+r['key']))
    return [dict(case=f'R{i:03d}', **r) for i, r in enumerate(picked, 1)]


def write_csv(path, fields, rows):
    with path.open('x', newline='', encoding='utf-8-sig') as f:
        writer = csv.DictWriter(f, fields, extrasaction='ignore')
        writer.writeheader()
        writer.writerows(rows)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('work', type=Path)
    parser.add_argument('pilot', type=Path)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    work, out = args.work.resolve(), args.out.resolve()
    require(not out.is_relative_to(ROOT) and not out.exists(), 'Use a fresh private folder outside repo')
    pilot = table(args.pilot)
    require(len(pilot) == 30, 'Wrong pilot')
    exclude = TEACHING | {int(r['game']) for r in pilot}
    index = work/'replay-v1/index.json'
    library = {r['key']: r for r in json.loads(index.read_bytes())}
    require(Counter(r['year'] for r in library.values()) == EXPECTED, 'Unexpected library')
    pool = [r for y in EXPECTED for r in candidates(work, library, exclude, y)]
    require(len({r['key'] for r in pool}) == len(pool), 'Duplicate event')
    rows = sample(pool)
    require(len({r['game'] for r in rows}) == 200 and not exclude.intersection(
        int(r['game']) for r in rows), 'Unexpected overlap')
    require(len({r['highlight'] for r in rows}) == 200, 'Duplicate highlight')
    out.mkdir()
    # Project onto neutral fields only. The key also contains "direction".
    def blank(order):
        return [{k:r[k] for k in TASK} for r in order]

    write_csv(out/'review-A.csv', TASK+QUESTIONS, blank(rows))
    write_csv(out/'review-B.csv', TASK+QUESTIONS, blank(sorted(rows, key=lambda r: rank('B'+r['key']))))
    write_csv(out/'coordinator-key.csv', list(rows[0]), rows)
    for label in ('A', 'B'):
        sheet = table(out/f'review-{label}.csv')
        require(len(sheet) == 200 and all(not r[k] for k in QUESTIONS for r in sheet),
                'Contaminated sheet')
    counts = {status: {field: dict(Counter(r[field] for r in rows if r['status']==status))
                       for field in ['year','direction','shot','span']}
              for status in ['included','excluded']}
    summary = dict(seed=SEED, eligible=len(pool), excluded_games=sorted(exclude), counts=counts,
                   index_sha256=sha256(index.read_bytes()).hexdigest(),
                   script_sha256=sha256(Path(__file__).read_bytes()).hexdigest())
    (out/'coordinator.json').write_text(json.dumps(summary, indent=2), encoding='utf-8')
    print(len(pool), counts)


if __name__ == '__main__':
    main()
