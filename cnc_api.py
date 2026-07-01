import requests
import json
from datetime import datetime

url = "https://stationapiserver.azurewebsites.net/stationpostgresapi/sm_wheeler_station_twin/get"

headers = {
    "Accept": "application/json, text/plain, */*",
    "Content-Type": "application/json",
    "Origin": "https://sm-cnc-v3.azurewebsites.net",
    "Referer": "https://sm-cnc-v3.azurewebsites.net/",
    "legal_entities": "ISEPL",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0",
}

payload = {
    "$query": {
        "station_serial_number": "WMQISXM1V1-00605",
        "sunmccu_recordtype": "BP-PERIODIC-METRICS"
    }
}

response = requests.post(url, headers=headers, json=payload)
response.raise_for_status()
data = response.json()

# Save to a JSON file
filename = f"wheeler_station_{payload['$query']['station_serial_number']}.json"
with open(filename, "w") as f:
    json.dump(data, f, indent=2)

print(f"Saved {len(data) if isinstance(data, list) else 1} record(s) to {filename}")