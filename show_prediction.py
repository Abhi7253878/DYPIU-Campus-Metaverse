"""Show the cafeteria dataset and reproduce a prediction used by the campus game."""
import argparse
import csv
import json
from pathlib import Path

from data.generate_data import CAFETERIAS, CLOSES, OPENS, SLOT, neighboring_rows, predict, raw_wait_minutes

DATA = Path(__file__).resolve().parent / "data"
NUMERIC_COLUMNS = (
    "time_minutes", "hour", "crowd_count", "queue_length", "avg_service_sec", "wait_minutes"
)


def clock(minute):
    minute %= 24 * 60
    return f"{minute // 60:02d}:{minute % 60:02d}"


def parse_time(text):
    try:
        hours, minutes = map(int, text.split(":"))
    except ValueError:
        raise argparse.ArgumentTypeError("use a 24-hour time such as 12:45") from None
    if not (0 <= hours < 24 and 0 <= minutes < 60):
        raise argparse.ArgumentTypeError("use a 24-hour time such as 12:45")
    value = hours * 60 + minutes
    if not OPENS <= value <= CLOSES:
        raise argparse.ArgumentTypeError(f"the dataset covers {clock(OPENS)} to {clock(CLOSES)}")
    return value


def load_rows(path):
    with path.open(newline="", encoding="utf-8") as file:
        rows = list(csv.DictReader(file))
    for row in rows:
        for column in NUMERIC_COLUMNS:
            row[column] = int(row[column])
        row["is_rush"] = row["is_rush"] == "True"
    return rows


def print_rows(rows):
    print(f"{'Cafe':<5} {'Time':<6} {'Crowd':>5} {'Queue':>5} {'Service (s)':>11} {'Raw wait (m)':>12} {'Rush':>5}")
    for row in rows:
        print(
            f"{row['cafeteria_id']:<5} {clock(row['time_minutes']):<6} "
            f"{row['crowd_count']:>5} {row['queue_length']:>5} {row['avg_service_sec']:>11} "
            f"{row['wait_minutes']:>12} {'Yes' if row['is_rush'] else 'No':>5}"
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cafe", choices=CAFETERIAS, default="C1", help="cafeteria code (default: C1)")
    parser.add_argument("--time", type=parse_time, default="12:45", help="24-hour time (default: 12:45)")
    parser.add_argument("--all", action="store_true", help="print all dataset rows before the walkthrough")
    args = parser.parse_args()

    csv_path = DATA / "cafeteria_dataset.csv"
    json_path = DATA / "predictions.json"
    if not csv_path.is_file() or not json_path.is_file():
        parser.exit(1, "Generate the dataset first with python data/generate_data.py.\n")

    rows = load_rows(csv_path)
    cafe_rows = [row for row in rows if row["cafeteria_id"] == args.cafe]
    name, capacity, counters, _, _ = CAFETERIAS[args.cafe]
    slot_minute = args.time - args.time % SLOT
    index = next(i for i, row in enumerate(cafe_rows) if row["time_minutes"] == slot_minute)
    row = cafe_rows[index]
    nearby = neighboring_rows(cafe_rows, index)
    slots = predict(cafe_rows)
    estimate = slots[slot_minute]
    exported = json.loads(json_path.read_text(encoding="utf-8"))
    saved = exported["cafeterias"][args.cafe]["slots"][str(slot_minute)]
    if estimate != saved:
        parser.exit(1, "CSV and JSON predictions differ. Rerun python data/generate_data.py.\n")

    print(f"DATASET: {csv_path.name} ({len(rows)} synthetic rows, {len(CAFETERIAS)} cafeterias)")
    print(f"{args.cafe} ({name}): {len(cafe_rows)} slots, {capacity} capacity, {counters} counters\n")
    print("Full dataset:" if args.all else "Dataset rows used to predict the selected slot:")
    print_rows(rows if args.all else nearby)

    if args.all:
        print("\nRows used for this prediction:")
        print_rows(nearby)

    queue = row["queue_length"]
    service = row["avg_service_sec"]
    raw = raw_wait_minutes(queue, service, counters)
    terms = [str(item["wait_minutes"]) for item in nearby]
    print(f"\nPREDICTION for {args.cafe} at {clock(args.time)}")
    print(f"1. Round down to the {SLOT}-minute slot at {clock(slot_minute)}.")
    print(f"2. Raw wait = clamp(ceil({queue} x {service} / (60 x {counters})), 2, 25) = {raw} min.")
    print(f"3. Smooth adjacent slots: round(({ ' + '.join(terms) }) / {len(terms)}) = {estimate['wait']} min.")
    print(f"4. Estimated pickup = {clock(args.time)} + {estimate['wait']} min = {clock(args.time + estimate['wait'])}.")
    print(f"5. Earliest lowest-wait slot in the next hour: {estimate['bestOrderTime']} ({estimate['saveMinutes']} min saved).")
    print(f"\nThe result matches {json_path.name}, which the browser imports.")


if __name__ == "__main__":
    main()
