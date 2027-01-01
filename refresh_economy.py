"""Refresh selected public US economic histories and the BLS release calendar."""
import csv, datetime as dt, json, math, re, time, urllib.request
import xml.etree.ElementTree as ETXML
from pathlib import Path
from zoneinfo import ZoneInfo

OUT = Path(__file__).with_name('economy.json')
IDS = 'CPIAUCSL CPILFESL PPIACO PCEPI PCEPILFE UNRATE PAYEMS ICSA GDPC1 INDPRO RSAFS FEDFUNDS DGS10 DGS2 T10Y2Y HOUST JTSJOL PCEC96 PERMIT HSN1F USSTHPI AMTMNO CFNAIMA3 DFEDTARU'.split()
ET = ZoneInfo('America/New_York')

def retrieve(url):
    req = urllib.request.Request(url, headers={'User-Agent':'StreamsIntoWealth research dashboard (daily economic data refresh)'})
    with urllib.request.urlopen(req,timeout=12) as r:
        return r.read(2_000_000).decode('utf-8-sig')

def history(text, code, today):
    lines = csv.reader(text.splitlines())
    if next(lines)[1] != code:
        raise ValueError('Unexpected series')
    rows = {}
    for row in lines:
        if len(row) < 2 or row[1] in ('','.'):
            continue
        day = dt.date.fromisoformat(row[0])
        val = float(row[1])
        if math.isfinite(val) and day <= today:
            rows[day.isoformat()] = val
    if len(rows)<8:
        raise ValueError('Insufficient history')
    return [[k,rows[k]] for k in sorted(rows)[-120:]]

def calendar(text,today):
    items=[]
    for item in re.sub(r'\r?\n[ \t]','',text).split('BEGIN:VEVENT')[1:]:
        m=re.search(r'DTSTART[^:\n]*:(\d{8}T\d{6})(Z?)',item)
        n=re.search(r'SUMMARY[^:\n]*:([^\n\r]+)',item)
        if not m or not n or 'STATUS:CANCELLED' in item: continue
        t=dt.datetime.strptime(m[1],'%Y%m%dT%H%M%S')
        if m[2]: t=t.replace(tzinfo=dt.timezone.utc).astimezone(ET)
        if today<=t.date()<=today+dt.timedelta(days=120):
            items.append(dict(date=t.date().isoformat(),time=t.strftime('%H:%M'),name=n[1].strip()[:180]))
    return sorted(items,key=lambda x:(x['date'],x['time']))

def treasury_history(payload, today):
    """Official Treasury daily par yield curve XML; no proxy or keys."""
    result={}
    root=ETXML.fromstring(payload)
    for props in root.iter():
        if props.tag.rsplit('}',1)[-1]!='properties':
            continue
        fields={x.tag.rsplit('}',1)[-1]:x.text for x in props}
        try:
            day=dt.date.fromisoformat(fields['NEW_DATE'][:10])
            two,ten=float(fields['BC_2YEAR']),float(fields['BC_10YEAR'])
            if day<=today and math.isfinite(two) and math.isfinite(ten):
                result[day.isoformat()]=(two,ten)
        except (TypeError,ValueError,KeyError):
            continue
    return result

def treasury_fallback(d,today,now):
    observations={}
    years=[today.year] if today.month>6 else [today.year-1,today.year]
    for year in years:
        try:
            url=f'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value={year}'
            observations.update(treasury_history(retrieve(url),today))
        except Exception as err:
            print(f'::warning::Treasury {year} source unavailable ({err})')
    if not observations:
        return 0
    data={'DGS2':[[day,row[0]] for day,row in sorted(observations.items())],
          'DGS10':[[day,row[1]] for day,row in sorted(observations.items())],
          'T10Y2Y':[[day,round(row[1]-row[0],4)] for day,row in sorted(observations.items())]}
    count=0
    for code,rows in data.items():
        old=d['series'].get(code,[])
        if old and old[-1][0]>=rows[-1][0]:
            continue
        combined=dict(old);combined.update(dict(rows))
        d['series'][code]=[[k,combined[k]] for k in sorted(combined)[-120:]]
        d.setdefault('series_source',{})[code]='U.S. Treasury'
        d.setdefault('checked',{})[code]=now.isoformat()
        count+=1
    return count

def main():
    d=json.loads(OUT.read_text()) if OUT.exists() else {'series':{},'events':[]}
    now=dt.datetime.now(dt.timezone.utc)
    today=now.astimezone(ET).date()
    if all(d.get('checked',{}).get(code,'')[:10]==now.date().isoformat() for code in IDS) and d.get('calendar_updated','')[:10]==now.date().isoformat():return 0
    count=0
    for code in IDS:
        try:
            text=retrieve(f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={code}')
            data=history(text,code,today)
            old=d['series'].get(code,[])
            if old and old[-1][0]>data[-1][0]:raise ValueError('Older than saved series')
            d['series'][code]=data
            d.setdefault('series_source',{})[code]='FRED'
            d.setdefault('checked',{})[code]=now.isoformat()
            count+=1
        except Exception as err:
            print(f'::warning::{code} retained prior readings ({err})')
        time.sleep(0.6)
    # The official Treasury source can have same-day readings before FRED refreshes.
    count+=treasury_fallback(d,today,now)
    try:
        events=calendar(retrieve('https://www.bls.gov/schedule/news_release/bls.ics'),today)
        if not events:raise ValueError('No upcoming releases')
        d['events']=events
        d['calendar_updated']=now.isoformat()
    except Exception as err:
        print('::warning::BLS calendar retained prior schedule',err)
    if count or d.get('calendar_updated')==now.isoformat():
        d['updated_utc']=now.isoformat()
        OUT.write_text(json.dumps(d,allow_nan=False)+'\n')
    print(f'{count} successful series updates (FRED and Treasury fallback)')
    return 0 if count else 1

if __name__=='__main__':
    raise SystemExit(main())
