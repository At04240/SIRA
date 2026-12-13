# Crée lieux.json (Bamako) : OpenStreetMap + Overture si overture.geojson existe
import json, os, urllib.request, urllib.parse
BBOX = "12.50,-8.15,12.75,-7.85"
q = f'[out:json][timeout:240];nwr["name"]({BBOX});out center tags;'
req = urllib.request.Request("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": q}).encode(), {"User-Agent": "Sira-Mali/4"})
out, seen = [], set()
def add(name, typ, lat, lng):
    k = (name.lower(), round(lat, 3), round(lng, 3))
    if k not in seen:
        seen.add(k); out.append({"name": name, "type": typ, "lat": round(lat, 6), "lng": round(lng, 6)})
def kind(t):
    a = t.get("amenity", "")
    if "highway" in t and t["highway"] != "bus_stop": return "Rue"
    if "place" in t: return "Quartier ou village"
    if a == "marketplace": return "Marché"
    if a in ("school", "university", "college", "kindergarten"): return "École"
    if a in ("hospital", "clinic", "pharmacy", "doctors"): return "Santé"
    if a == "place_of_worship": return "Mosquée ou église"
    if "historic" in t or t.get("tourism") == "attraction": return "Monument"
    if "shop" in t: return "Commerce"
    if a == "drinking_water" or "waterway" in t: return "Eau ou forage"
    return "Autre"
for e in json.load(urllib.request.urlopen(req, timeout=300))["elements"]:
    p, t = e.get("center", e), e["tags"]
    if "lat" in p: add(t["name"], kind(t), p["lat"], p["lon"])
if os.path.exists("overture.geojson"):
    for f in json.load(open("overture.geojson", encoding="utf-8"))["features"]:
        pr = f["properties"]; name = (pr.get("names") or {}).get("primary")
        if name and (pr.get("confidence") or 0) >= 0.6:
            lng, lat = f["geometry"]["coordinates"]; add(name, "Autre", lat, lng)
json.dump(out, open("lieux.json", "w", encoding="utf-8"), ensure_ascii=False)
print(len(out), "lieux")
