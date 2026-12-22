"""Refresh the shared archive catalogue and temporary direct-download resolver.
Only public file metadata is collected, never the contents of the archive.
Run from the main checkout: python tools/auto_catalog/refresh.py DATA_CHECKOUT.
"""
import argparse, concurrent.futures as cf, hashlib, json, os, time, urllib.parse as P, urllib.request as U
from pathlib import Path
ROOT='RiNt/JAGmbYraM/База прошивок новая'
def get(url):
    req=U.Request(url,headers={'User-Agent':'AUTO catalogue/1.0'})
    with U.urlopen(req,timeout=18) as res: return json.load(res)
def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    tmp.replace(path)
def utc():return time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
def folder(path):
    out=[];offset=0
    while True:
        d=get('https://cloud.mail.ru/api/v2/folder?'+P.urlencode({'weblink':path,'offset':offset,'limit':500}))['body']
        raw=d.get('list',[])
        current=[{'name':i['name'],'path':i.get('weblink',path+'/'+i['name']),'type':'dir' if i['type']=='folder' else 'file','size':i.get('size',0)} for i in raw]
        expected=sum(d.get('count',{}).get(k,0) for k in ('files','folders'))
        if offset and current and current[0]['path']==out[0]['path']:raise RuntimeError('pagination is not supported for this folder')
        out.extend(current)
        if len(out)>=expected or not raw:break
        offset+=len(raw)
    if len(out)<expected:raise RuntimeError('folder returned incomplete listing')
    return out
def load_index(data):
    all_folders={}
    for path in (data/'mail').glob('*.json'):
        all_folders.update(json.loads(path.read_text(encoding='utf8')))
    return all_folders
def save_index(data,folders, pending, failures):
    shards={}
    for path,entries in folders.items():
        key=hashlib.sha256(path.encode()).hexdigest()[:2]
        shards.setdefault(key,{})[path]=entries
    for key, entries in shards.items():write(data/'mail'/f'{key}.json',entries)
    write(data/'index-status.json',{'updated':utc(),'folders':len(folders),'files':sum(sum(i['type']=='file' for i in v) for v in folders.values()),'pending':pending,'failures':failures})
def refresh_links(data):
    d=get('https://cloud.mail.ru/api/v2/dispatcher?api=2')['body']
    result={'updated':utc(),'get':d['weblink_get'][0]['url'],'view':d['weblink_view'][0]['url']}
    for url in (result['get'],result['view']):
        p=P.urlparse(url)
        if p.scheme!='https' or not any(p.hostname.endswith('.'+host) for host in ('cloud.mail.ru','datacloudmail.ru','cldmail.ru')):raise RuntimeError('unexpected dispatcher host')
    write(data/'mail-links.json',result)
def scan(data,seconds,refresh):
    folders=load_index(data)
    if refresh:
        fresh={}
        queue=[ROOT]
    else:
        fresh=folders
        queue=[ROOT] if ROOT not in fresh else list(dict.fromkeys(i['path'] for entries in fresh.values() for i in entries if i['type']=='dir' and i['path'] not in fresh))
    if not queue:return
    seen=set(fresh)|set(queue)
    deadline=time.monotonic()+seconds
    failures=[]
    with cf.ThreadPoolExecutor(max_workers=8) as pool:
        running={}
        while (queue or running) and time.monotonic()<deadline:
            while queue and len(running)<8:
                path=queue.pop(0);running[pool.submit(folder,path)]=path
            if not running:break
            done,_=cf.wait(running,timeout=2,return_when=cf.FIRST_COMPLETED)
            for future in done:
                path=running.pop(future)
                try:
                    entries=future.result();fresh[path]=entries
                    for i in entries:
                        if i['type']=='dir' and i['path'] not in seen:
                            seen.add(i['path']);queue.append(i['path'])
                except Exception as e:failures.append({'path':path,'error':str(e)[:160]})
        pending=len(queue)+len(running)
    # A reset is not published unless complete; it must never erase a working catalogue.
    if refresh and (pending or failures):
        print('Full refresh incomplete; preserve previous catalogue.')
        return
    save_index(data,fresh,pending,failures)
    print(f'Folders: {len(fresh)}; pending: {pending}; failed: {len(failures)}')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('checkout',type=Path);parser.add_argument('--seconds',type=int,default=120);parser.add_argument('--refresh-all',action='store_true');parser.add_argument('--links-only',action='store_true')
    a=parser.parse_args();data=a.checkout/'auto-data';data.mkdir(exist_ok=True,parents=True)
    refresh_links(data)
    if not a.links_only:scan(data,a.seconds,a.refresh_all)
