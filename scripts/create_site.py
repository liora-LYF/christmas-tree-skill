"""Create a standalone Christmas tree site using only the Python standard library."""
import argparse
import json
import shutil
import sys
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="A new directory for the website")
    parser.add_argument("--name", help="Default recipient name")
    parser.add_argument("--wish", help="Default greeting")
    args = parser.parse_args()
    source = Path(__file__).resolve().parents[1] / "assets" / "site"
    output = args.output.resolve()
    if source == output or source in output.parents:
        parser.error("Choose an output directory outside the source template.")
    output.mkdir(parents=True, exist_ok=False)
    try:
        shutil.copytree(source, output, dirs_exist_ok=True)
        updates = {k: v for k, v in vars(args).items() if k in ("name", "wish") and v}
        if updates:
            with (output / "config.js").open("a", encoding="utf-8") as config:
                config.write("\nObject.assign(finaleConfig.defaults, " + json.dumps(updates) + ")\n")
    except BaseException:
        shutil.rmtree(output)
        raise
    print(output)


if __name__ == "__main__":
    try:
        main()
    except OSError as error:
        sys.exit(str(error))
