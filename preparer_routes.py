# Usage : python preparer_routes.py   (crée routes.json pour Bamako)
import json, urllib.request, urllib.parse
BBOX = "12.50,-8.15,12.75,-7.85"  # sud,ouest,nord,est
q = f'[out:json][timeout:240];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|track)(_link)?$"]({BBOX});out body;>;out skel qt;'
req = urllib.request.Request("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": q}).encode(), {"User-Agent": "Sira-Mali/2"})
els = json.load(urllib.request.urlopen(req, timeout=300))["elements"]
pos = {e["id"]: [round(e["lat"], 6), round(e["lon"], 6)] for e in els if e["type"] == "node"}
ids, nodes, edges = {}, [], []
def idx(n):
    if n not in ids:
        ids[n] = len(nodes); nodes.append(pos[n])
    return ids[n]
for w in (e for e in els if e["type"] == "way"):
    t = w.get("tags", {})
    if t.get("access") in ("no", "private"): continue
    one = t.get("oneway") in ("yes", "1", "true", "-1") or t.get("junction") == "roundabout" or t.get("highway") == "motorway"
    pts = w["nodes"][::-1] if t.get("oneway") == "-1" else w["nodes"]
    edges += [[idx(a), idx(b), int(one)] for a, b in zip(pts, pts[1:])]
json.dump({"nodes": nodes, "edges": edges}, open("routes.json", "w"), separators=(",", ":"))
print(len(nodes), "points,", len(edges), "tronçons")
