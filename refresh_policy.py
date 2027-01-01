"""Publish public Federal Register document metadata, retaining the last good feed."""
import datetime as dt, json, urllib.parse, urllib.request
from pathlib import Path
OUT=Path(__file__).with_name('policy-feed.json')
def parse(payload):
    rows=payload.get('results')
    if not isinstance(rows,list) or not rows:
        raise ValueError('No documents returned')
    items=[]
    for row in rows:
        url=row.get('html_url','')
        title=row.get('title','')
        day=row.get('publication_date','')
        if not title or not url.startswith('https://www.federalregister.gov/') or not day:
            continue
        dt.date.fromisoformat(day)
        agencies=', '.join(a.get('name','') for a in row.get('agencies',[]) if isinstance(a,dict) and a.get('name'))
        items.append(dict(title=title[:400],date=day,type=row.get('type','Notice'),agency=agencies[:160],url=url))
    if not items:
        raise ValueError('No valid document links')
    return items
def main():
    now=dt.datetime.now(dt.timezone.utc)
    params={'per_page':30,'order':'newest','conditions[publication_date][lte]':now.date().isoformat(),'fields[]':['title','publication_date','type','agencies','html_url']}
    req=urllib.request.Request('https://www.federalregister.gov/api/v1/documents.json?'+urllib.parse.urlencode(params,doseq=True),headers={'User-Agent':'Streams Into Wealth public policy dashboard','Accept':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=20) as r:
            payload=json.loads(r.read(3000000))
        items=parse(payload)
        temp=OUT.with_suffix('.tmp')
        temp.write_text(json.dumps({'updated_utc':now.isoformat(),'items':items},ensure_ascii=False)+'\n')
        temp.replace(OUT)
        print(f'Published {len(items)} Federal Register document links')
        return 0
    except Exception as err:
        print('::warning::Federal Register refresh failed; previous data retained:',err)
        return 1
if __name__=='__main__':raise SystemExit(main())
