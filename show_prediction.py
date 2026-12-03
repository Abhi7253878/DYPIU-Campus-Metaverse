"""Show the training data and a simple supervised wait prediction."""
import argparse

from data.generate_data import CAFETERIAS, SLOT, clock, fit_wait, load_rows, predict_wait


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cafe", choices=CAFETERIAS, default="C1")
    parser.add_argument("--time", default="12:45", help="campus time in HH:MM")
    parser.add_argument("--all", action="store_true", help="print the full dataset")
    args = parser.parse_args()

    try:
        hour, minute = map(int, args.time.split(":"))
        if not (0 <= hour < 24 and 0 <= minute < 60):
            raise ValueError
    except ValueError:
        parser.error("--time must be a valid 24-hour time, such as 12:45")

    rows = load_rows()
    samples = [row for row in rows if row["cafeteria_id"] == args.cafe]
    time = hour * 60 + minute
    slot = time - time % SLOT
    sample = next((row for row in samples if int(row["time_minutes"]) == slot), None)
    if sample is None:
        parser.error("no dataset row for that time; choose 07:00 to 19:00")

    print(f"{len(rows)} synthetic rows. Feature: queue length. Label: wait in minutes.")
    print("Cafe  Time   Queue  Training wait (min)")
    for row in rows if args.all else samples[:4] + ([sample] if sample not in samples[:4] else []):
        print(f"{row['cafeteria_id']:4}  {clock(int(row['time_minutes']))}  "
              f"{row['queue_length']:>5}  {row['wait_minutes']:>19}")

    slope, intercept = fit_wait(samples)
    queue = int(sample["queue_length"])
    wait = predict_wait(queue, slope, intercept)
    print(f"\n{args.cafe} at {args.time}, using the {clock(slot)} dataset row")
    print(f"Predicted wait = {slope:.3f} x {queue} + {intercept:.3f}")
    print(f"Rounded and kept within 2–25 minutes: {wait} min. Pickup: {clock(time + wait)}.")


if __name__ == "__main__":
    main()
