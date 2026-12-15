import json, urllib.request, concurrent.futures, pathlib, datetime, re
ROOT=pathlib.Path(__file__).parent
OWNER='titan11111'
def get(url):
 req=urllib.request.Request(url,headers={'User-Agent':'Titan-Game-Catalog-Verification','Accept':'application/vnd.github+json'})
 with urllib.request.urlopen(req,timeout=55) as r: return json.load(r)
def collect():
 repos=[]
 for page in range(1,30):
  batch=get(f'https://api.github.com/users/{OWNER}/repos?per_page=100&page={page}&sort=full_name')
  repos.extend(batch)
  if len(batch)<100: break
 else: raise RuntimeError('Pagination limit reached; retaining previous catalog required')
 return repos
if __name__=='__main__':
 data=collect()
 (ROOT/'repos.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8')
 print(json.dumps({'repositories':len(data),'pages_enabled':sum(x['has_pages'] for x in data),'non_numbered':[x['name'] for x in data if not re.match(r'^\d',x['name'])]},ensure_ascii=False))
