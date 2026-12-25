#!/usr/bin/env python3
"""
The summer of 1974 over New York as it was observed, hour by hour, for src/world/climate.ts (weather, 2026-12-24).

Sources (NOAA, US government, public domain; read from https://www.ncei.noaa.gov/access/services/data/v1):
  dataset=global-hourly   stations=72503014732   LaGuardia Airport: sky, ceiling, visibility, present weather, rain, wind, temperature
  dataset=daily-summaries stations=USW00094728   Central Park: the day's high and low
Times in the first are UTC; New York kept summer time (UTC-4) all through 1974.

    python3 tools/weather/climate.py <folder for the downloads>     writes src/world/summer1974.json
"""
import csv, datetime as dt, json, os, subprocess, sys

BASE = 'https://www.ncei.noaa.gov/access/services/data/v1?format=csv&startDate=%s&endDate=%s&dataset=%s&stations=%s'
FIRST, LAST = dt.date(1974, 6, 15), dt.date(1974, 9, 9)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'world', 'summer1974.json')
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'


def get(folder, name, url):
    p = os.path.join(folder, name)
    if not os.path.exists(p): subprocess.run(['curl', '-sSfL', '-m', '180', '-o', p, url], check=True)
    return list(csv.DictReader(open(p)))


def main():
    folder = sys.argv[1]; os.makedirs(folder, exist_ok=True)
    hourly = get(folder, 'hourly.csv', BASE % ('1974-06-15', '1974-09-11', 'global-hourly', '72503014732'))
    daily = {r['DATE']: r for r in get(folder, 'daily.csv', BASE % (FIRST, LAST, 'daily-summaries', 'USW00094728') + '&units=standard')}
    slots = {}
    for r in hourly:
        t = dt.datetime.fromisoformat(r['DATE']) - dt.timedelta(hours=4)
        s = slots.setdefault((t.date(), t.hour), {'codes': set(), 'mm': 0.0})
        on_hour = t.minute == 0
        s['codes'] |= {int(r[k].split(',')[0]) for k in ('MW1', 'MW2', 'MW3') if (r.get(k) or '').strip()}
        if on_hour or 'okta' not in s:
            o = int(r['GF1'].split(',')[0]); s['okta'] = o if o < 9 else s.get('okta', 0)
            c = int(r['CIG'].split(',')[0]); s['cig'] = c if c < 99999 else 22000
            v = int(r['VIS'].split(',')[0]); s['vis'] = v if v < 999999 else None
            T = r['TMP'].split(',')[0]; s['c'] = int(T) / 10 if T != '+9999' else None
            w = r['WND'].split(','); s['wind'] = int(w[3]) / 10 if w[3] != '9999' else 0.0
        a = (r.get('AA1') or '').split(',')
        if on_hour and len(a) > 1 and a[0] == '01' and a[1] != '9999':  # what fell in the hour before
            p = t - dt.timedelta(hours=1); slots.setdefault((p.date(), p.hour), {'codes': set(), 'mm': 0.0})['mm'] = int(a[1]) / 10
    days, d, last = [], FIRST, {'okta': 2, 'cig': 22000, 'vis': 16000, 'c': 22.0, 'wind': 3.0}
    while d <= LAST:
        sky = rain = vis = wind = ''
        for h in range(24):
            s = {**last, **{k: v for k, v in slots.get((d, h), {}).items() if v is not None}}; last = {k: s[k] for k in last}
            codes, mm = s.get('codes', set()), s.get('mm', 0.0)
            thunder = bool(codes & ({17, 13, 29} | set(range(91, 100))))
            wet = mm >= 0.2 or bool(codes & (set(range(50, 70)) | set(range(80, 91))))
            # t thunderstorm, r rain, o overcast, b broken or scattered cumulus, h high thin cloud, c clear
            k = 't' if thunder and wet else 'r' if wet else 'o' if s['okta'] >= 8 and s['cig'] < 6000 else 'h' if s['okta'] >= 6 and s['cig'] >= 6000 else 'b' if s['okta'] >= 4 or (s['okta'] >= 2 and s['cig'] < 6000) or (s['okta'] >= 3 and 10 <= h <= 18) else 'c'
            sky += k
            # how hard, 0..9, on the game's scale: 0.2 mm/h drizzle, 3 mm/h the usual rain (0.7), 14 and more a cloudburst
            hard = 0 if not wet else max(3, min(9, round(9 * (0.7 * (max(mm, 0.2) / 3) ** 0.27 if mm < 3 else 0.7 + 0.3 * min(1, (mm - 3) / 11)))))
            rain += str(hard); vis += B36[min(35, round(s['vis'] / 800))]; wind += B36[min(35, round(s['wind']))]
        q = daily[d.isoformat()]
        days.append([sky, rain, vis, wind, int(q['TMAX']), int(q['TMIN'])]); d += dt.timedelta(days=1)
    json.dump({'from': FIRST.isoformat(), 'days': days}, open(OUT, 'w'), separators=(',', ':'))
    n = ''.join(x[0] for x in days); print(len(days), 'days', os.path.getsize(OUT), 'bytes', {k: n.count(k) for k in 'cbhort'})
    for i, x in enumerate(days): print(FIRST + dt.timedelta(days=i), x[0], x[1], x[2], x[4], x[5])


if __name__ == '__main__':
    main()
