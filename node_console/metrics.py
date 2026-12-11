#!/usr/bin/env python3
"""Read-only telemetry for Node Console."""
import csv, json, math, os, platform, shutil, socket, subprocess, threading, time
from pathlib import Path
from .config import load_config
from .platform_tools import IS_WINDOWS, WINDOWS_DASHBOARD, command, executable, windows_service_state, windows_task_info
from functools import lru_cache
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import build_opener, HTTPRedirectHandler, ProxyHandler, Request
from urllib.parse import urlencode
import psutil

CONFIG = load_config()
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

OPENER = build_opener(ProxyHandler({}), NoRedirect())
MODEL_URL = f"http://127.0.0.1:{CONFIG['model_port']}"
MIB = 1024**2
lock = threading.Lock()
snapshot = {'updated':None,'error':'Collecting telemetry'}
hist_cache = {'cpu':[],'ram':[],'gpu':[],'vram':[]}
hist_at = 0
last_network = None
local_history = {key:deque(maxlen=180) for key in ('cpu','gpu','ram','vram')}

def get_json(url, timeout=2):
    try:
        headers = {'Accept':'application/json','User-Agent':'NodeConsole/1'}
        if url.startswith(MODEL_URL + '/') and CONFIG['model_api_key']:
            headers['Authorization'] = 'Bearer ' + CONFIG['model_api_key']
        with OPENER.open(Request(url, headers=headers), timeout=timeout) as r:
            return json.loads(r.read(8*1024*1024))
    except (OSError, ValueError): return None

def cmd(argv, timeout=3):
    return command(argv, timeout=timeout)

def asnum(v):
    try:
        number = float(v.strip())
        return number if math.isfinite(number) else None
    except (ValueError, AttributeError): return None

def gpu_info():
    fields='name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw,fan.speed,driver_version,pstate'
    raw=cmd([executable('nvidia-smi'),'--query-gpu='+fields,'--format=csv,noheader,nounits'])
    out=[]
    for row in csv.reader(raw.splitlines()):
        if len(row)!=9: continue
        out.append(dict(name=row[0].strip(), utilization=asnum(row[1]), memoryUsedMiB=asnum(row[2]),memoryTotalMiB=asnum(row[3]),temperature=asnum(row[4]),power=asnum(row[5]),fan=asnum(row[6]),driver=row[7].strip(),state=row[8].strip()))
    return out

@lru_cache(maxsize=1)
def cpu_model():
    if IS_WINDOWS:
        try:
            import winreg
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"HARDWARE\DESCRIPTION\System\CentralProcessor\0") as key:
                return winreg.QueryValueEx(key, "ProcessorNameString")[0].strip()
        except OSError:
            return platform.processor() or "CPU"
    try:
        with open('/proc/cpuinfo') as cpuinfo:
            for line in cpuinfo:
                if line.startswith('model name'): return line.split(':',1)[1].strip()
    except OSError: pass
    return platform.processor() or 'CPU'

def cpu_temp():
    try:
        values=psutil.sensors_temperatures()
        for key in ('k10temp','coretemp','acpitz'):
            for item in values.get(key,[]):
                if 0 < item.current < 150: return item.current
    except (AttributeError,OSError): pass
    return None

def disks():
    out=[]
    root = os.environ.get('SystemDrive', Path.home().drive) + '\\' if IS_WINDOWS else '/'
    automatic = {
        part.mountpoint for part in psutil.disk_partitions()
        if (IS_WINDOWS and part.fstype and 'cdrom' not in part.opts.lower())
        or (not IS_WINDOWS and part.mountpoint.startswith(('/mnt/', '/media/')))
    }
    mounts = sorted(set(CONFIG['mounts']) | automatic)
    for name,path in [('系统盘',root)] + [(Path(p).name or p,p) for p in mounts if os.path.normcase(p) != os.path.normcase(root)]:
        is_system = path == root
        if not is_system and not os.path.ismount(path):
            out.append(dict(name=name,path=path,system=is_system,mounted=False)); continue
        try:
            d=shutil.disk_usage(path)
            out.append(dict(name=name,path=path,system=is_system,mounted=True,total=d.total,used=d.used,free=d.free,percent=100*d.used/d.total if d.total else None))
        except OSError: out.append(dict(name=name,path=path,system=is_system,mounted=False))
    return out

def network():
    global last_network
    io=psutil.net_io_counters(pernic=True)
    physical=[] if IS_WINDOWS else [name for name in io if os.path.exists('/sys/class/net/'+name+'/device')]
    if not physical:
        interfaces=psutil.net_if_stats()
        physical=[name for name in io if interfaces.get(name) and interfaces[name].isup
                  and name.lower()!='lo' and not name.lower().startswith(('loopback','tailscale','docker','veth','br-'))]
    now=time.monotonic(); rx=sum(io[n].bytes_recv for n in physical); tx=sum(io[n].bytes_sent for n in physical)
    if last_network:
        dt=max(.1,now-last_network[0]); rates=(max(0,(rx-last_network[1])/dt), max(0,(tx-last_network[2])/dt))
    else: rates=(None,None)
    last_network=(now,rx,tx)
    return dict(rx=rates[0],tx=rates[1],interfaces=physical)

def unit_statuses(names,user=False):
    vals=cmd(['/usr/bin/systemctl']+(['--user'] if user else [])+['is-active']+names).splitlines()
    return dict(zip(names,vals))

def netdata_series(chart, value):
    d=get_json('http://127.0.0.1:19999/api/v1/data?'+urlencode(dict(chart=chart,after=-900,points=45,format='json')), timeout=2)
    if not d or not d.get('data'): return []
    points=[]; labels=d.get('labels',[])
    for row in reversed(d['data']):
        try:
            v=value(labels,row)
            if v is not None: points.append([int(row[0]),round(float(v),2)])
        except (ValueError,TypeError,IndexError,ZeroDivisionError): pass
    return points

def hist():
    global hist_at,hist_cache
    if time.monotonic()-hist_at<20 and hist_at: return hist_cache
    charts=get_json('http://127.0.0.1:19999/api/v1/charts') or {}
    ids=charts.get('charts',{})
    gpu=next((k for k in ids if k.startswith('nvidia_smi.gpu_') and k.endswith('_gpu_utilization')),None)
    vram=next((k for k in ids if k.startswith('nvidia_smi.gpu_') and k.endswith('_frame_buffer_memory_usage')),None)
    def mem(l,r):
        vals=dict(zip(l,r)); used=vals.get('used'); total=sum(x for x in r[1:] if isinstance(x,(float,int)))
        return used/total*100 if total and used is not None else None
    def gpuval(l,r): return r[1] if len(r)>1 else None
    new={'cpu':netdata_series('system.cpu',lambda l,r:sum(x for x in r[1:] if isinstance(x,(int,float)))), 'ram':netdata_series('system.ram',mem), 'gpu':netdata_series(gpu,gpuval) if gpu else [], 'vram':netdata_series(vram,lambda l,r:next((r[i] for i,name in enumerate(l) if name.lower()=='used'),None)) if vram else []}
    hist_cache=new;hist_at=time.monotonic();return new

@lru_cache(maxsize=1)
def system_identity():
    if IS_WINDOWS:
        board=''
        try:
            import winreg
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"HARDWARE\DESCRIPTION\System\BIOS") as key:
                board=' '.join(winreg.QueryValueEx(key,n)[0] for n in ('BaseBoardManufacturer','BaseBoardProduct'))
        except OSError:
            pass
        return platform.platform(),board
    try:
        os_name=platform.freedesktop_os_release().get('PRETTY_NAME','Linux')
    except OSError:
        os_name='Linux'
    try:
        board=Path('/sys/class/dmi/id/board_name').read_text().strip()
    except OSError:
        board=''
    return os_name,board

def collect():
    if IS_WINDOWS:
        sm={'cockpit.socket':'unconfigured','netdata.service':'unconfigured','tailscaled.service':windows_service_state('Tailscale')}
        dashboard_state=windows_task_info(WINDOWS_DASHBOARD)[0]
    else:
        sm=unit_statuses(['cockpit.socket','netdata.service','tailscaled.service'])
        dashboard_state=unit_statuses(['node-console.service'],True).get('node-console.service','unknown')
    tailscale_raw=cmd([executable('tailscale'),'status','--json'])
    try: tailscale=json.loads(tailscale_raw)
    except ValueError: tailscale={}
    try: prefs=json.loads(cmd([executable('tailscale'),'debug','prefs']))
    except ValueError:prefs={}
    self_info=tailscale.get('Self') or {}; ipv4=next((i for i in self_info.get('TailscaleIPs',[]) if ':' not in i),None)
    # Narrow read-only Tailnet summary: never expose credentials, keys, or underlay endpoints.
    peers=(tailscale.get('Peer') or {}).values()
    peer_summary=[dict(name=str(peer.get('HostName') or peer.get('DNSName') or 'Unknown')[:120],
                       os=str(peer.get('OS') or '')[:40],
                       ip=next((ip for ip in peer.get('TailscaleIPs',[]) if ':' not in ip),None),
                       online=bool(peer.get('Online'))) for peer in peers]
    peer_summary.sort(key=lambda p:(not p['online'],p['name'].lower()))
    model=get_json(MODEL_URL+'/v1/models',timeout=1.2)
    model_ids=[]
    if isinstance(model,dict):
        for m in model.get('data',[])[:30]:
            if isinstance(m,dict) and isinstance(m.get('id'),str):model_ids.append(m['id'][:160])
    alarms=get_json('http://127.0.0.1:19999/api/v1/alarms?active') or {}; alert_list=[]
    for a in alarms.get('alarms',{}).values():
        if a.get('status') in ('WARNING','CRITICAL'):
            alert_list.append(dict(name=str(a.get('name',''))[:100],status=a['status'],chart=str(a.get('chart',''))[:100]))
    mem=psutil.virtual_memory(); load=os.getloadavg() if hasattr(os,"getloadavg") else [None,None,None]
    os_name,board=system_identity()
    try:
        serve=json.loads(cmd([executable('tailscale'),'serve','status','--json']))
    except ValueError:
        serve={}
    has_proxy=any(handler.get('Proxy') in (f"http://127.0.0.1:{CONFIG['port']}", f"http://localhost:{CONFIG['port']}")
                  for website in (serve.get('Web') or {}).values()
                  for handler in (website.get('Handlers') or {}).values())
    def system_unit(name):
        result=sm.get(name,'unknown')
        return 'unconfigured' if not IS_WINDOWS and result in ('inactive','unknown') and not cmd(['/usr/bin/systemctl','show',name,'--property=FragmentPath','--value']) else result
    return dict(updated=time.time(),host=dict(name=socket.gethostname(),os=os_name,platform='windows' if IS_WINDOWS else 'linux',board=board,uptime=max(0,time.time()-psutil.boot_time()),cpuModel=cpu_model(),cores=psutil.cpu_count(logical=False),threads=psutil.cpu_count()),cpu=dict(percent=psutil.cpu_percent(interval=.15),temp=cpu_temp(),load=list(load),perCore=psutil.cpu_percent(interval=None,percpu=True)),ram=dict(total=mem.total,used=mem.total-mem.available,available=mem.available,percent=mem.percent),gpu=gpu_info(),disks=disks(),network=network(),tailscale=dict(online=tailscale.get('BackendState')=='Running',ip=ipv4,dns=str(self_info.get('DNSName','')).rstrip('.'),onlinePeers=sum(p['online'] for p in peer_summary),peerCount=len(peer_summary),peers=peer_summary[:20],version=str(tailscale.get('Version') or '').split('-')[0][:30],ssh=(windows_service_state('sshd')=='active') if IS_WINDOWS else prefs.get('RunSSH') is True),services=dict(homepage=dashboard_state,remote='active' if has_proxy else 'unconfigured',cockpit=system_unit('cockpit.socket'),netdata=system_unit('netdata.service'),tailscale=system_unit('tailscaled.service'),model='active' if model is not None else 'inactive'),model=dict(online=model is not None,ids=model_ids,port=CONFIG['model_port']),alerts=alert_list,history=dict(hist()))

def loop():
    global snapshot
    while True:
        start=time.monotonic()
        try:
            data=collect()
            gpu=(data['gpu'] or [{}])[0]
            for key,value in {'cpu':data['cpu']['percent'],'ram':data['ram']['percent'],
                              'gpu':gpu.get('utilization'),'vram':gpu['memoryUsedMiB']*1024**2 if gpu.get('memoryUsedMiB') is not None else None}.items():
                if isinstance(value,(int,float)) and math.isfinite(value):
                    local_history[key].append([int(data['updated']),value])
                if not data['history'].get(key):
                    data['history'][key]=list(local_history[key])
            with lock:snapshot=data
        except Exception as e:
            print('Collector retry:',type(e).__name__,flush=True)
        time.sleep(max(.5,5-(time.monotonic()-start)))

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path!='/snapshot': self.send_error(404); return
        with lock: body=json.dumps(snapshot,ensure_ascii=False,allow_nan=False).encode()
        self.send_response(200); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
    def log_message(self,*args): pass

if __name__=='__main__':
    threading.Thread(target=loop,daemon=True).start()
    ThreadingHTTPServer(('127.0.0.1',CONFIG['metrics_port']), Handler).serve_forever()
