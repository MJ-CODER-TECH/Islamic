import requests, json, sys

BASE = "https://hetchyy-quranic-universal-aligner.hf.space/api/v1"
path = sys.argv[1]
model = sys.argv[2] if len(sys.argv) > 2 else "Base"

with open(path, "rb") as f:
    r = requests.post(
        f"{BASE}/align/audio",
        files={"audio": f},
        data={"model_name": model, "riwayah": "hafs"},
        timeout=900,
    )

print("STATUS:", r.status_code, "| MODEL:", model)
data = r.json()

with open(f"qua_response_{model}.json", "w", encoding="utf-8") as out:
    json.dump(data, out, ensure_ascii=False, indent=2)

for s in data.get("segments", []):
    print(
        s.get("segment"), s.get("time_from"), s.get("time_to"),
        repr(s.get("ref_from")), repr(s.get("ref_to")),
        s.get("kind"), s.get("confidence"), s.get("error"),
    )