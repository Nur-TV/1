"""Publish only selections from an immutable, previously public Git snapshot."""
import hashlib,json,re,subprocess,sys,urllib.parse, pathlib,os
BASE='8b1031e56ba844b4b247ea673513a5fafde8e8dc'
FILES={'live1':'live1-test.m3u','live2':'live2.m3u','live18':'live18.m3u'}
HASH=re.compile(r'^[0-9a-f]{64}$')
def parse(data):
    lines=data.decode('utf-8-sig').splitlines()
    if not lines or not lines[0].strip().startswith('#EXTM3U'):raise ValueError('Invalid M3U')
    header=[lines[0]];entries=[];block=[]
    for raw in lines[1:]:
        x=raw.strip()
        if x.upper().startswith('#EXT-X-'):raise ValueError('HLS manifest')
        if x.upper().startswith('#EXTINF:'):block=[raw]
        elif x.startswith('#') or not x:
            if block:block.append(raw)
            elif not entries and x:header.append(raw)
        elif block:
            if re.match(r'^[a-z][a-z0-9+.-]*://',x,re.I):entries.append((tuple(block),x))
            block=[]
    return header,entries
def key(entry):
    block,url=entry;opts={};unsupported=False
    for line in block[1:]:
        s=line.strip();low=s.lower()
        if low.startswith('#extvlcopt:'):
            k,sep,v=s[11:].partition('=');k=k.lower()
            if sep and k in ('http-user-agent','http-referrer','http-referer'):
                if '\r' in v or '\n' in v:unsupported=True
                else:opts['referer' if k!='http-user-agent' else 'user_agent']=v
            else:unsupported=True
        elif low.startswith(('#kodiprop:','#exthttp:','#extxyz:')):unsupported=True
    if '|' in url:unsupported=True
    try:
        p=urllib.parse.urlsplit(url);supported=p.scheme.lower() in ('http','https') and bool(p.hostname) and not (p.username or p.password)
    except ValueError:supported=False
    return hashlib.sha256(json.dumps((url,tuple(sorted(opts.items())),unsupported or not supported),ensure_ascii=False).encode()).hexdigest()
def render(header,entries):
    return ('\n'.join(header)+'\n'+''.join('\n'.join((*b,u))+'\n' for b,u in entries)).encode()
def validate(m,cycle):
    if not isinstance(m,dict) or set(m)!={'schema','cycle','completed','lists'} or m['schema']!=1 or m['cycle']!=cycle or not re.fullmatch('[0-9a-f]{32}',cycle):raise ValueError('Invalid manifest')
    if not isinstance(m['completed'],(float,int)) or not 1e9<m['completed']<3e9:raise ValueError('Invalid completion time')
    if not isinstance(m['lists'],dict) or not m['lists'] or set(m['lists'])-set(FILES):raise ValueError('Invalid selection')
    for n,ids in m['lists'].items():
        if not isinstance(ids,list) or len(ids)>100000 or len(set(ids))!=len(ids) or any(not isinstance(k,str) or not HASH.fullmatch(k) for k in ids):raise ValueError('Invalid stream identities')
def publish(m,cycle,root,baseline):
    validate(m,cycle)
    root=pathlib.Path(root);statefile=root/'reports'/'monitor-publication.json'
    state=json.loads(statefile.read_text()) if statefile.exists() else {}
    output={};pending={}
    for n,ids in m['lists'].items():
        prior=state.get(n,{})
        if prior.get('completed',0)>=m['completed']:
            print(n,'already published or stale; skipped');continue
        header,entries=parse(baseline(n))
        known={key(e):e for e in entries}
        # Preserve original public playlist order and metadata, not local URLs.
        selected=set(ids);missing=selected-known.keys()
        if missing:raise ValueError(f'{n}: {len(missing)} IDs outside approved public baseline; refusing partial publication.')
        chosen=[e for k,e in known.items() if k in selected]
        output[n]=render(header,chosen)
        pending[n]={'cycle':cycle,'completed':m['completed'],'published_entries':len(chosen)}
    for n,data in output.items():
        dest=root/FILES[n];tmp=dest.with_suffix('.tmp');tmp.write_bytes(data);tmp.replace(dest)
        print(n,len(parse(data)[1]),'published entries')
    if pending:
        state.update(pending);statefile.parent.mkdir(exist_ok=True)
        statefile.write_text(json.dumps(state,indent=2)+'\n')
    return pending
if __name__=='__main__':
    manifest=pathlib.Path(sys.argv[1]);cycle=sys.argv[2]
    m=json.loads(manifest.read_bytes())
    publish(m,cycle,pathlib.Path('.'),lambda n:subprocess.check_output(['git','show',BASE+':'+FILES[n]]))
