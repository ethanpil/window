import sys,json,urllib.request,os,concurrent.futures as cf
UA={'User-Agent':'asset-fetch/1.0'}
def j(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
def get(u,p):
    if os.path.exists(p) and os.path.getsize(p)>0: return p
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=300) as r, open(p+'.part','wb') as f:
                while True:
                    b=r.read(1<<20)
                    if not b: break
                    f.write(b)
            os.rename(p+'.part',p); return p
        except Exception as e: err=e
    raise err
def pool(jobs,n=8):
    with cf.ThreadPoolExecutor(n) as ex: return list(ex.map(lambda a:get(*a),jobs))
