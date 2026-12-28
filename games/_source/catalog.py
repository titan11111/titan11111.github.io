"""Public metadata only; never copy local dashboard records or credentials."""
import argparse, concurrent.futures, datetime, json, pathlib, re, urllib.parse, urllib.request
from collect import collect, get, OWNER
ROOT=pathlib.Path(__file__).parent
BASE=f'https://{OWNER}.github.io/'
# New public releases in the separate GitHub-game repository. Earlier directories
# include prototypes or duplicate releases: keep their existing catalog entries.
ARCHIVE_REPO='GitHub-game'
ARCHIVE_MIN_RELEASE=373
# Confirmed public utilities and portfolio pages, outside the game catalog.
EXCLUDED={'187-shooting-prompt-maker','185-oil-painting-portfolio','161-pptbilder','157-sharepoint','143-spriteplayer','138-Bookshot','124-wakuwakutrips','113-business','223-nikkisakusei','101-nikkisakusei'}
def seed_rows():
    text=(ROOT/'seed-games.js').read_text()
    return json.loads(text[text.index('['):text.rindex(']')+1])
def safe_url(url):
    p=urllib.parse.urlparse(url)
    return p.scheme=='https' and p.netloc==f'{OWNER}.github.io'
def archive_candidates(folders):
    if not isinstance(folders,list) or len(folders)>=1000:
        raise RuntimeError("Invalid public archive folder listing; preserving published catalog")
    for f in folders:
        if not isinstance(f,dict) or f.get("type")!="dir": continue
        name=f.get("name","")
        match=re.fullmatch(r"(\d{3,})[-_][A-Za-z0-9][A-Za-z0-9._-]*",name)
        if match and int(match.group(1))>=ARCHIVE_MIN_RELEASE and name not in EXCLUDED:
            yield name,BASE+ARCHIVE_REPO+"/"+urllib.parse.quote(name,safe="")+"/"
def candidates(repos, folders, seeds, archive_folders=None):
    rows={}
    def add(name,url,title='',created='',updated='',source=''):
        if name in EXCLUDED or not safe_url(url): return
        key=url.rstrip('/')+'/'
        old=rows.get(key,{})
        rows[key]={'name':name,'url':key,'title':old.get('title') or title or name,
                   'created':old.get('created') or created,'updated':updated or old.get('updated',''),
                   'source':','.join(filter(None,[old.get('source'),source]))}
    for s in seeds: add(s['repo'],s['url'],s['title'],s.get('created',''),source='既存目次')
    for r in repos:
        name=r['name']
        # Numbering is only a candidate heuristic: do not call every numbered repo a game.
        if r.get('private') or r.get('fork') or (not re.match(r'^(?:\d{3}[-_]|unity-day\d)',name) and 'titan-game' not in r.get('topics',[])) or name.startswith('000'): continue
        if r.get('has_pages'):
            url=r.get('homepage')
            if not url or not safe_url(url): url=BASE+urllib.parse.quote(name)+'/'
            add(name,url,created=r.get('created_at',''),updated=r.get('pushed_at',''),source='個別リポジトリ候補')
    for f in folders:
        if f['type']=='dir' and re.match(r'^\d{3}[-_]',f['name']):
            add(f['name'],BASE+urllib.parse.quote(f['name'])+'/',source='まとめ内フォルダ候補')
    if archive_folders is not None:
        known_names={row['name'].casefold() for row in rows.values()}
        for name,url in archive_candidates(archive_folders):
            # Existing canonical links take precedence for identical slugs.
            if name.casefold() in known_names: continue
            add(name,url,source='GitHub-game公開フォルダ候補')
            known_names.add(name.casefold())
    return sorted(rows.values(),key=lambda x:(x['created'],x['name']),reverse=True)
def _probe_once(row):
    item=dict(row)
    try:
        req=urllib.request.Request(item['url'],headers={'User-Agent':'Titan-Catalog-Verification'})
        with urllib.request.urlopen(req,timeout=18) as r:
            content=r.read(32768).decode('utf-8','replace')
            valid=r.status==200 and 'html' in r.headers.get('Content-Type','') and safe_url(r.url)
            item.update(status='reachable' if valid else 'unconfirmed',http=r.status)
            title=re.search(r'<title[^>]*>(.*?)</title>',content,re.I|re.S)
            if title and item['title']==item['name']:
                import html
                item['title']=html.unescape(title.group(1)).strip()
    except Exception as e:
        item.update(status='unconfirmed',http=getattr(e,'code',None))
    item['checked_at']=datetime.datetime.now(datetime.timezone.utc).isoformat()
    return item
def probe(row):
    item=_probe_once(row)
    if item['status']!='reachable' and (item.get('http') is None or item.get('http',0)>=500):
        item=_probe_once(row)
    return item
def build(rows, output):
    output.mkdir(exist_ok=True)
    payload={'generated_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'items':rows}
    encoded=json.dumps(payload,ensure_ascii=False).replace('<','\\u003c')
    template=(ROOT/'template.html').read_text()
    (output/'index.html').write_text(template.replace('__CATALOG_JSON__',encoded),encoding='utf-8')
    (output/'catalog.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding='utf-8')
def retain_dates(rows, previous):
    """Undated existing folders stay unknown; newly discovered folders get discovery time."""
    old={x['url']:x for x in previous.get('items',[])} if previous else {}
    now=datetime.datetime.now(datetime.timezone.utc).isoformat()
    for row in rows:
        prior=old.get(row['url'])
        first_seen=prior.get('first_seen','') if prior else (now if previous else '')
        row['first_seen']=first_seen
        if not row['created'] and first_seen:
            row['created']=first_seen
            row['date_type']='一覧への初回検出日'
    return rows
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--offline',action='store_true');p.add_argument('--verify',type=int,default=0,help='0: no HTTP checks, -1: all, N: first N');p.add_argument('--previous-url')
    a=p.parse_args()
    repos=json.loads((ROOT/'repos.json').read_text()) if a.offline else collect()
    folders=json.loads((ROOT/'root-contents.json').read_text()) if a.offline else get(f'https://api.github.com/repos/{OWNER}/{OWNER}.github.io/contents/')
    archive_folders=json.loads((ROOT/'archive-contents.json').read_text()) if a.offline else get(f'https://api.github.com/repos/{OWNER}/{ARCHIVE_REPO}/contents/')
    rows=candidates(repos,folders,seed_rows(),archive_folders)
    previous=None
    if a.previous_url:
        try: previous=get(a.previous_url)
        except urllib.error.HTTPError as e:
            if e.code!=404: raise
    elif (ROOT/'dist/catalog.json').exists(): previous=json.loads((ROOT/'dist/catalog.json').read_text())
    if previous:
        old_archive={x['name'].casefold() for x in previous.get('items',[]) if 'GitHub-game公開フォルダ候補' in x.get('source','') and x.get('status')=='reachable'}
        missing_archive=old_archive-{x['name'].casefold() for x in rows}
        if missing_archive:
            raise RuntimeError('Previously reachable archive entries missing; preserving published catalog: '+', '.join(sorted(missing_archive)))
    rows=retain_dates(rows,previous)
    n=len(rows) if a.verify<0 else a.verify
    checked=rows[:n]
    if checked:
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex: checked=list(ex.map(probe,checked))
    rows=checked+[dict(x,status='unchecked') for x in rows[n:]]
    previous_items={x['url']:x for x in (previous or {}).get('items',[])}
    for item in rows:
        prior=previous_items.get(item['url'])
        temporary=item['status']=='unconfirmed' and (item.get('http') is None or item.get('http',0)>=500)
        if temporary and prior and prior.get('status')=='reachable':
            for key in ('status','http','checked_at'):
                if key in prior: item[key]=prior[key]
            if item['title']==item['name']: item['title']=prior['title']
            item['stale']=True
    if a.verify<0:
        reachable=sum(x['status']=='reachable' for x in rows)
        if not reachable or reachable<len(rows)*0.5:
            raise RuntimeError('Too many link checks failed; preserving published catalog')
    build(rows,ROOT/'dist')
    print(json.dumps({'candidates':len(rows),'checked':len(checked),'reachable':sum(x['status']=='reachable' for x in checked)},ensure_ascii=False))
