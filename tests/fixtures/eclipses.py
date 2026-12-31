"""Standalone validation only. pyswisseph 2.10.3.2, scipy 1.17.0, no ephemeris files."""
import swisseph as s
import json
from scipy.optimize import brentq
from pathlib import Path

flags=s.FLG_MOSEPH
def ms(t):
    return round((t-2440587.5)*86400000)

def horizontal(t,lon,lat,body=s.MOON):
    s.set_topo(lon,lat,0)
    v=s.calc_ut(t,body,flags|s.FLG_TOPOCTR|s.FLG_EQUATORIAL)[0]
    return s.azalt(t,s.EQU2HOR,(lon,lat,0),0,10,v)[1]

def lunar(t):
    out=[]
    for lon,lat in [(0,0),(113,23),(-74,41),(151,-34),(179.99,-60),(-179.99,65),(0,90),(0,-90)]:
        def alt(jd):
            return horizontal(jd,lon,lat)
        a=t[6]
        hits=[]
        while a<t[7]:
            b=min(a+1/288,t[7])
            if alt(a)*alt(b)<0:
                hits.append(ms(brentq(alt,a,b)))
            a=b
        out.append([lon,lat,round(alt(t[0]),5),hits])
    edges=[]
    for lat in (-65,-35,0,25,67):
        def edge(lon):
            return horizontal(t[0],lon,lat)
        for l in range(-180,180,15):
            if edge(l)*edge(l+15)<0:
                edges.append([lat,round(brentq(edge,l,l+15),6)])
    return [out,edges]

def catalog(solar=False):
    d=s.julday(1899,12,30)
    rows=[]
    while True:
        r,t=(s.sol_eclipse_when_glob if solar else s.lun_eclipse_when)(d,flags)
        if t[0]>=s.julday(2101,1,2,0):break
        kind=next(k for k,v in dict(hybrid=s.ECL_HYBRID,partial=s.ECL_PARTIAL,penumbral=s.ECL_PENUMBRAL,total=s.ECL_TOTAL,annular=s.ECL_ANNULAR).items() if r&v)
        row=[kind,ms(t[0])]
        if not solar:
            row.append([ms(t[i]) for i in [6,2,4,5,3,7] if t[i]])
            if 2022<=s.revjul(t[0])[0]<=2025:row.extend(lunar(t))
        rows.append(row)
        d=t[0]+10
    return rows

Path(__file__).with_suffix('.json').write_text(json.dumps(dict(lunar=catalog()),separators=(',',':'))+'\n')
