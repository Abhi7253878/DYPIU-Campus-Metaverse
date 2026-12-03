"""Build the offline cafeteria dataset and five-minute wait predictions."""
import csv
import json
from math import ceil
from pathlib import Path
from random import Random

DATA = Path(__file__).resolve().parent
OPENS, CLOSES, SLOT = 420, 1140, 5
TIMES = range(OPENS, CLOSES + 1, SLOT)
# Capacity, parallel counters, queue turnover time and lunch utilization.
CAFETERIAS = {
    "C1": ("Cafeteria 1", 120, 5, 94, .94),
    "C2": ("Cafeteria 2", 60, 3, 100, .88),
    "C3": ("Cafeteria 3", 45, 3, 99, .78),
    "C4": ("Cafeteria 4", 40, 2, 93, .74),
}
RUSH_WINDOWS = [
    {"label": "Morning bump", "start": 510, "end": 570, "strength": .23},
    {"label": "Break rush", "start": 645, "end": 690, "strength": .51},
    {"label": "Lunch rush", "start": 750, "end": 840, "strength": .86},
    {"label": "Evening snack", "start": 960, "end": 1020, "strength": .36},
]


def raw_wait_minutes(queue, service_sec, counters):
    return min(25, max(2, ceil(queue * service_sec / (60 * counters))))


def neighboring_rows(rows, index):
    return rows[max(index - 1, 0):index + 2]


def raw_rows(cafeteria_id, rng):
    _, capacity, counters, service, utilization = CAFETERIAS[cafeteria_id]
    for minute in TIMES:
        active = next((w for w in RUSH_WINDOWS if w["start"] <= minute < w["end"]), None)
        intensity = .11
        if active:
            phase = (minute - active["start"]) / (active["end"] - active["start"])
            intensity += active["strength"] * (1 - abs(2 * phase - 1) * .5)
        crowd = max(1, min(capacity, round(capacity * (intensity * utilization + rng.uniform(-.035, .035)))))
        queue = min(crowd, max(1, round(crowd * (.20 + intensity * .45))))
        service_sec = service + rng.randint(-9, 9)
        wait = raw_wait_minutes(queue, service_sec, counters)
        yield dict(cafeteria_id=cafeteria_id, time_minutes=minute, hour=minute // 60,
                   crowd_count=crowd, queue_length=queue, avg_service_sec=service_sec,
                   wait_minutes=wait, is_rush=bool(active and active["strength"] >= .5))


def predict(rows):
    slots = {}
    for index, row in enumerate(rows):
        nearby = neighboring_rows(rows, index)
        wait = round(sum(item["wait_minutes"] for item in nearby) / len(nearby))
        slots[row["time_minutes"]] = dict(crowd=row["crowd_count"], queue=row["queue_length"],
                                         wait=wait, rush=row["is_rush"])
    for minute, slot in slots.items():
        horizon = (future for future in range(minute, minute + 61, SLOT) if future in slots)
        best = min(horizon, key=lambda future: slots[future]["wait"])
        slot["bestOrderTime"] = f"{best // 60:02d}:{best % 60:02d}"
        slot["saveMinutes"] = slot["wait"] - slots[best]["wait"]
    return slots


def main():
    rng = Random(460)
    all_rows = []
    predictions = {}
    print("Café   Slots   Peak crowd   Max predicted wait")
    for cafe_id, (name, capacity, _, _, _) in CAFETERIAS.items():
        rows = list(raw_rows(cafe_id, rng))
        all_rows.extend(rows)
        slots = predict(rows)
        predictions[cafe_id] = dict(name=name, capacity=capacity, slots=slots)
        print(f"{cafe_id:4}   {len(rows):5}   {max(s['crowd'] for s in slots.values()):10}   "
              f"{max(s['wait'] for s in slots.values()):18} min")

    with (DATA / "cafeteria_dataset.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, all_rows[0].keys())
        writer.writeheader()
        writer.writerows(all_rows)
    result = dict(opens=OPENS, closes=CLOSES, slotMinutes=SLOT,
                  cafeterias=predictions, rushWindows=RUSH_WINDOWS)
    (DATA / "predictions.json").write_text(json.dumps(result, separators=(",", ":")) + "\n",
                                           encoding="utf-8")


if __name__ == "__main__":
    main()
