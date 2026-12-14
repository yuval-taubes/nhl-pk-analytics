"""Offline, read-only inputs. Reproduce the screened 5v4 cohort and export local review clips."""
import argparse
import csv
import hashlib
import json
import math
import re
import statistics
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
EXPECTED = {2023: 664, 2024: 575, 2025: 593}


def require(ok, label):
    if not ok:
        raise ValueError(label)


def sec(value):
    m, s = value.split(':')
    return int(m)*60 + int(s)


def xy(entity):
    return entity['x']/12-100, 42.5-entity['y']/12


def roster_at(read,season,g,roster):
    gid=g['id']
    shifts=json.loads(read(f'shifts/{season}/{gid}.json'))['data']
    out=[]
    if shifts:
        for s in shifts:
            if s['typeCode']==517 and s.get('startTime') and s.get('endTime'):
                out.append((s['period'],sec(s['startTime']),sec(s['endTime']),s['playerId']))
    else:
        for code,key in [('TH','homeTeam'),('TV','awayTeam')]:
            mapping={p['sweaterNumber']:i for i,p in roster.items() if p['teamId']==g[key]['id']}
            body=read(f'shifts_html/{season}/{gid}_{code}.HTM').decode('latin1')
            who=None
            for tr in re.findall(r'<tr[^>]*>(.*?)</tr>',body,re.S|re.I):
                cells=[re.sub('<[^>]*>','',x).strip() for x in re.findall('<td[^>]*>(.*?)</td>',tr,re.S|re.I)]
                if 'playerHeading' in tr and cells:
                    who=mapping.get(int(cells[0].split()[0]))
                elif len(cells)>=5 and cells[0].isdigit() and who:
                    period=4 if cells[1]=='OT' else int(cells[1])
                    out.append((period,sec(cells[2].split()[0]),sec(cells[3].split()[0]),who))
    return out,('json' if shifts else 'html')

def near_net(frame, sign):
    puck = frame['onIce'].get('1',{})
    if not {'x','y'} <= puck.keys():
        return False
    x,y = xy(puck)
    return 88 <= sign*x <= 94 and abs(y)<=4


def table(path):
    with path.open(encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))


def save(path, value):
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(value, allow_nan=False, separators=(',', ':')), encoding='utf-8')
    tmp.replace(path)


def on_ice(frame, ids, roster, sign):
    entities = frame['onIce']
    if len(entities) != 12 or '1' not in entities:
        return None
    lookup = {}
    for tag, entity in entities.items():
        if not {'x', 'y'} <= entity.keys():
            return None
        pid = entity['playerId']
        if tag != '1' and (pid not in roster or roster[pid]['teamId'] != entity['teamId']):
            return None
        x, y = xy(entity)
        if not math.hypot(max(0, abs(x)-72), max(0, abs(y)-14.5)) <= 29:
            return None
        lookup[pid] = (x*sign, y*sign)
    if set(lookup) != set(ids) | {''}:
        return None
    return [lookup[pid] for pid in [*ids, '']]


def continuous(a, b):
    return all(math.dist(x, y) <= (18 if j == 11 else 6) for j, (x, y) in enumerate(zip(a, b)))


def finish_frames(frames, ids, roster, sign, i, end):
    """Optional playback only. Never append these samples to the analysis window."""
    previous = on_ice(frames[i], ids, roster, sign)
    result = []
    for j in range(i+1, min(len(frames), end+6, i+11)):
        if frames[j]['timeStamp'] != frames[i]['timeStamp'] + j-i:
            break
        points = on_ice(frames[j], ids, roster, sign)
        if points is None or not continuous(previous, points):
            break
        result.append([[round(v, 3) for v in pt] for pt in points])
        x, y = points[11]
        if 89 <= x <= 94 and abs(y) <= 3:
            return result if abs(j-end) <= 5 else []
        previous = points
    return []


def replay(frames, ids, roster, sign, i, release, shifts, period):
    # Do not bridge tracking gaps, clock jumps or substitutions.
    by_index = {}
    for j in range(i, -1, -1):
        if frames[j]['timeStamp'] != frames[i]['timeStamp'] + j-i:
            break
        points = on_ice(frames[j], ids, roster, sign)
        if points is None or (j < i and not continuous(points, by_index[j+1])):
            break
        if j < i-20:
            t = release + (j-i)/10
            if t < 0 or {p for per,s,e,p in shifts if per == period and s < t <= e} != set(ids):
                break
        by_index[j] = points
    if len(by_index) < 21:
        return None
    start = min(by_index)
    return start, [[[round(v,3) for v in pt] for pt in by_index[k]] for k in range(start, i+1)]


def movement(points):
    last = points[-21:]
    dx, dy = [sum(abs(a[11][k]-b[11][k]) for a,b in zip(last,last[1:])) for k in (0,1)]
    return round(dx,1), round(dy,1)


def season_export(work, out, year):
    season = f'{year}{year+1}'
    payload = json.loads((ROOT/f'Frontend/public/data/plays-{year}.json').read_bytes())
    goals = {row[0]:row for row in payload['rows'] if row[6]=='GOAL'}
    quality = {(int(r['game_id']),int(r['event_id'])):r for r in table(work/'ph0/quality.csv') if r['season']==season}
    windows = {(int(r['game']),int(r['event'])):r for r in table(work/f'retake/current-{year}.csv')}
    accepted = defaultdict(list)
    with (work/f'ph0/accepted-{year}.csv').open() as f:
        for row in csv.reader(f):
            accepted[int(row[0])].append(row)
    index = []
    seen = set()
    inputs = [work/'ph0/quality.csv',work/f'ph0/accepted-{year}.csv',work/f'retake/current-{year}.csv',
              work/f'manifest-{season}.jsonl',ROOT/f'Frontend/public/data/plays-{year}.json']
    manifest = {r['path']:r['sha256'] for r in map(json.loads, inputs[3].read_bytes().splitlines())}
    with ZipFile(work/f'nhl-tracking-raw-{season}.zip') as archive:
        def read(name):
            data = archive.read(name)
            require(hashlib.sha256(data).hexdigest()==manifest[name],name)
            return data

        for gid, rows in accepted.items():
            game = json.loads(read(f'pbp/{season}/{gid}.json'))
            roster = {p['playerId']:p for p in game['rosterSpots']}
            shifts, source = roster_at(read,season,game,roster)
            for r in rows:
                eid, mid = int(r[1]), int(r[2])
                a, win = quality[gid,eid], windows[gid,eid]
                goal = goals[mid]
                i, end = int(r[5]), int(float(a['goalframe_index']))
                scorer, period = int(a['pbp_scorer_id']), int(a['period'])
                play = next(p for p in game['plays'] if p['eventId']==eid and p['typeDescKey']=='goal')
                d = play['details']
                owner = d['eventOwnerTeamId']
                home = owner == game['homeTeam']['id']
                require(play.get('homeTeamDefendingSide') in ('left','right'),gid)
                sign = 1 if (play['homeTeamDefendingSide']=='left')==home else -1
                require(mid not in seen and goal[1:3]==r[3:5] and goal[9]+year*1000000==gid and goal[10]==period
                        and 1200-goal[11]==sec(a['time_in_period'])==sec(play['timeInPeriod'])
                        and int(payload['playerIds'][goal[7]])==scorer==d['scoringPlayerId']
                        and play['situationCode']==('1451' if home else '1541')
                        and play['periodDescriptor']['number']==period and a['shot_confidence']=='high'
                        and i==int(float(a['shotframe_index'])) and 20<=i<=end, (gid,eid))
                seen.add(mid)
                frames = json.loads(read(f'sprites/{season}/{gid}/ev{eid}.json'))
                ids = sorted(s['playerId'] for k,s in frames[i]['onIce'].items() if k!='1')
                release = sec(a['time_in_period'])-(end-i)/10
                active = {p for per,s,e,p in shifts if per==period and s<release-2<=e}
                change = any(per==period and (release-2<s<=release or release-2<e<release) for per,s,e,p in shifts)
                if (active!=set(ids) or change or release<2
                        or any(frames[j]['timeStamp']!=frames[i]['timeStamp']+j-i for j in range(i,end+1))):
                    continue
                gate = next((j for j in range(i,min(i+11,len(frames))) if near_net(frames[j],sign)),None)
                if gate is None or abs(gate-end)>5:
                    continue
                segment = replay(frames, ids, roster, sign, i, release, shifts, period)
                if not segment:
                    continue
                start, spots = segment
                players = [dict(id=pid,number=roster[pid]['sweaterNumber'],name=roster[pid]['lastName']['default'],
                                attack=roster[pid]['teamId']==owner,goalie=roster[pid]['positionCode']=='G') for pid in ids]
                require(len(set(ids))==11 and scorer in ids and sum(p['attack'] for p in players)==6
                        and all(sum(p['goalie'] and p['attack']==side for p in players)==1 for side in [True,False])
                        and math.dist(xy(frames[i]['onIce']['1']), (d['xCoord'], d['yCoord']))<=10, mid)
                spans = win['terminal']=='GOAL' and int(win['elapsed'])>=2+(end-i)/10
                link = d.get('highlightClipSharingUrl','')
                ns, ew = movement(spots)
                key = f'{gid}-{eid}'
                meta = dict(key=key,year=year,id=mid,pp=r[3],pk=r[4],date=game['gameDate'],
                            name=payload['players'][goal[7]],scorer=scorer,period=period,clock=play['timeRemaining'],
                            window=win['kind'] if spans else None,ns=ns,ew=ew,length=i-start,
                            video=link if re.fullmatch(r'https://(?:www\.)?nhl\.com/video/[a-zA-Z0-9_-]+',link) else '')
                index.append(meta)
                credits = [d.get(f'assist{n}PlayerId') for n in (1, 2)]
                assists = [dict(id=pid, name=roster[pid]['lastName']['default'])
                           for pid in credits if pid in roster and roster[pid]['teamId'] == owner]
                save(out/f'{key}.json',dict(**meta,players=players,spots=spots,first=start,release=i,
                                             finish=finish_frames(frames, ids, roster, sign, i, end),
                                             assists=assists if len(assists) == sum(bool(pid) for pid in credits) else None,
                                             shiftSource=source,error=float(a['shot_pbp_err_ft']),sign=sign))
    require(len(index)==EXPECTED[year], (year,len(index)))
    print(year, len(index), 'median seconds', statistics.median(c['length'] for c in index)/10,
          'over 2s',sum(c['length']>20 for c in index),flush=True)
    return index, {p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in inputs}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('work',type=Path,help='Private Phase 0 staging folder outside the repository')
    work = parser.parse_args().work.resolve()
    require(not work.is_relative_to(ROOT), 'Keep review data outside the repository')
    out = work/'replay-v2'
    out.mkdir(exist_ok=True)
    index, provenance = [], {}
    for year in EXPECTED:
        items, hashes = season_export(work,out,year)
        index.extend(items)
        provenance.update(hashes)
    require(len({c['key'] for c in index})==len(index),'Duplicate NHL identities')
    require(sum(bool(c['window']) for c in index)==809,'Unexpected possession revision')
    print('spans',Counter(c['window'] for c in index))
    save(out/'provenance.json',dict(inputs=provenance,exporter=hashlib.sha256(Path(__file__).read_bytes()).hexdigest()))
    save(out/'index.json',index)


if __name__ == '__main__':
    main()
