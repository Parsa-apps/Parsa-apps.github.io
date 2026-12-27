#!/usr/bin/env python3
"""Add a bounded, single-endpoint analytics gateway; never proxy the dashboard."""
import os, pathlib, datetime, subprocess, stat, sys, urllib.request, urllib.error, json
from harden_nginx import locate, parse, write_atomic, command
MARK="# PARSA_ANALYTICS_V1"
ENDPOINT="/parsa-analytics/collect"
PAUSE="/run/parsa-analytics.paused"
HOST="https://parsa-apps.ir"
ZONES="""limit_req_zone $binary_remote_addr zone=parsa_analytics_ip:1m rate=12r/m;
limit_req_zone $server_name zone=parsa_analytics_total:1m rate=1r/s;
"""
LOC=r"""
    # PARSA_ANALYTICS_V1
    location = /parsa-analytics { return 404; }
    location ^~ /parsa-analytics/ { return 404; }
    location = /parsa-analytics/collect {
        if ($request_method != POST) { return 405; }
        if ($http_origin != "https://parsa-apps.ir") { return 403; }
        if (-f /run/parsa-analytics.paused) { return 503; }
        client_max_body_size 4k;
        limit_req zone=parsa_analytics_ip burst=8 nodelay;
        limit_req zone=parsa_analytics_total burst=20 nodelay;
        limit_req_status 429;
        proxy_connect_timeout 3s;
        proxy_read_timeout 8s;
        proxy_send_timeout 8s;
        proxy_set_header Host 127.0.0.1:13000;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header Cookie "";
        proxy_set_header Authorization "";
        proxy_set_header Referer "";
        proxy_hide_header Set-Cookie;
        access_log off;
        proxy_pass http://127.0.0.1:13000/api/send;
    }
"""
def http(url, method="GET", headers=None, body=None):
    op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with op.open(urllib.request.Request(url,method=method,headers=headers or {},data=body),timeout=15) as r:
            return r.status,r.headers
    except urllib.error.HTTPError as e:return e.code,e.headers
def verify():
    assert http(HOST+"/")[0]==200
    s,h=http(HOST+"/downloads/Jazire-Fandoqi-9.2.0-BAZAAR.apk","HEAD")
    assert s==200 and int(h["Content-Length"])==145756798
    assert http(HOST+ENDPOINT)[0]==405
    assert http(HOST+ENDPOINT,"POST",{"Content-Type":"application/json"},b"{}")[0]==403
    assert http(HOST+"/parsa-analytics/api/auth/login")[0]==404
def parent(root,target):
    for c in root.children:
        if c.opening==target.opening and c.names==target.names:return root
        p=parent(c,target)
        if p:return p
def guard():
    d=pathlib.Path("/etc/systemd/system")
    service=d/"parsa-analytics-reserve.service"
    timer=d/"parsa-analytics-reserve.timer"
    code='import os,pathlib;s=os.statvfs("/");p=pathlib.Path("/run/parsa-analytics.paused");p.touch() if s.f_bavail*s.f_frsize<1800000000 else p.unlink(missing_ok=True)'
    files={service:"[Unit]\nDescription=Protect disk reserve for analytics\n[Service]\nType=oneshot\nExecStart=/usr/bin/python3 -c '"+code+"'\n",timer:"[Unit]\nDescription=Check analytics disk reserve\n[Timer]\nOnBootSec=15s\nOnUnitActiveSec=2min\nAccuracySec=15s\n[Install]\nWantedBy=timers.target\n"}
    for f,body in files.items():
        if f.exists():
            assert not f.is_symlink() and f.read_text()==body,"Existing guard unit differs"
        else:
            with f.open("x") as out:out.write(body)
            os.chmod(f,0o644)
    command("systemctl","daemon-reload")
    command("systemctl","start",service.name)
    command("systemctl","enable","--now",timer.name)
    command("systemctl","is-active",timer.name)
    print("DISK RESERVE GUARD ACTIVE")
def run():
    assert os.geteuid()==0
    assert os.statvfs("/").f_bavail*os.statvfs("/").f_frsize>=1900000000
    assert http("http://127.0.0.1:13000/api/heartbeat")[0]==200
    guard()
    path,server,s=locate()
    if MARK in s:
        verify();print("ANALYTICS PROXY ALREADY VERIFIED");return
    assert "parsa_analytics_" not in s and ENDPOINT not in s
    p=parent(parse(s),server)
    assert p is not None
    if p.names==("http",): zone_offset=p.opening
    elif p.names==(): zone_offset=0
    else: raise RuntimeError("Unexpected nginx configuration context")
    new=s[:server.opening]+LOC+s[server.opening:]
    # Zone is always before the TLS server opening.
    assert zone_offset<server.opening
    new=new[:zone_offset]+"\n"+ZONES+new[zone_offset:]
    command("nginx","-t")
    st=path.stat()
    d=pathlib.Path("/var/backups/parsa-nginx")
    d.mkdir(mode=0o700,parents=True,exist_ok=True)
    backup=d/(path.name+".analytics."+datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f")+".bak")
    with backup.open("x") as f:
        os.chmod(backup,0o600);f.write(s)
    assert path.read_text()==s
    write_atomic(path,new,st)
    try:
        command("nginx","-t");command("systemctl","reload","nginx")
        verify()
    except BaseException:
        write_atomic(path,s,st);command("nginx","-t");command("systemctl","reload","nginx")
        raise SystemExit("ANALYTICS PROXY ROLLED BACK")
    print("ANALYTICS PROXY VERIFIED | ADMIN PRIVATE | DOWNLOAD UNCHANGED")
if __name__=="__main__":run()
