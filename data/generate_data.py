"""Fit a simple linear regression for each cafeteria and export it for React."""
import csv
import json
from pathlib import Path
from statistics import linear_regression

DATA = Path(__file__).resolve().parent
CAFETERIAS = {"C1": 120, "C2": 60, "C3": 45, "C4": 40}
RUSH_WINDOWS = [
    {"label": "Morning bump", "start": 510, "end": 570},
    {"label": "Break rush", "start": 645, "end": 690},
    {"label": "Lunch rush", "start": 750, "end": 840},
    {"label": "Evening snack", "start": 960, "end": 1020},
]
OPENS, CLOSES, SLOT = 420, 1140, 5


def load_rows():
    with (DATA / "cafeteria_dataset.csv").open(newline="", encoding="utf-8") as file:
        return list(csv.DictReader(file))


def fit_wait(rows):
    queues = [int(row["queue_length"]) for row in rows]
    waits = [int(row["wait_minutes"]) for row in rows]
    return linear_regression(queues, waits)  # slope and intercept


def predict_wait(queue, slope, intercept):
    return max(2, min(25, round(slope * queue + intercept)))


def clock(minute):
    return f"{minute // 60:02d}:{minute % 60:02d}"


def main():
    rows = load_rows()
    cafes = {}
    for cafe_id, capacity in CAFETERIAS.items():
        samples = [row for row in rows if row["cafeteria_id"] == cafe_id]
        slope, intercept = fit_wait(samples)
        slots = {}
        for row in samples:
            queue = int(row["queue_length"])
            slots[int(row["time_minutes"])] = {
                "crowd": int(row["crowd_count"]),
                "queue": queue,
                "wait": predict_wait(queue, slope, intercept),
                "rush": row["is_rush"] == "True",
            }

        # The app uses the same forecasts to recommend a slot in the next hour.
        for minute, slot in slots.items():
            upcoming = (time for time in range(minute, minute + 61, SLOT) if time in slots)
            best = min(upcoming, key=lambda time: slots[time]["wait"])
            slot["bestOrderTime"] = clock(best)
            slot["saveMinutes"] = slot["wait"] - slots[best]["wait"]

        cafes[cafe_id] = {"name": f"Cafeteria {cafe_id[1:]}", "capacity": capacity, "slots": slots}
        print(f"{cafe_id}: {len(samples)} rows, wait = {slope:.3f} x queue + {intercept:.3f}")

    result = {"opens": OPENS, "closes": CLOSES, "slotMinutes": SLOT,
              "cafeterias": cafes, "rushWindows": RUSH_WINDOWS}
    (DATA / "predictions.json").write_text(json.dumps(result, separators=(",", ":")) + "\n",
                                           encoding="utf-8")


if __name__ == "__main__":
    main()
