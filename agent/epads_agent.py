"""TenderScout EPADS assistant.

Attaches to the user's OWN Chrome (already logged in to EPADS), finds the tender,
fills the upload slots from the local vault folder, and STOPS before Submit.
It never asks for, reads or stores an EPADS password.

Start Chrome with:  chrome --remote-debugging-port=9222
Install:           pip install playwright
Run:               python epads_agent.py --job job.json --vault ./vault --url https://dr-islo.github.io/tenderscout/epads-sandbox/
"""
import argparse, json, pathlib, sys
from playwright.sync_api import sync_playwright


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cdp", default="http://localhost:9222")
    ap.add_argument("--job", required=True, help="job JSON exported from TenderScout")
    ap.add_argument("--vault", default="./vault", help="folder with your documents as <slug>.pdf")
    ap.add_argument("--url", required=True, help="EPADS bid page (sandbox for demos)")
    a = ap.parse_args()
    job = json.loads(pathlib.Path(a.job).read_text())
    vault = pathlib.Path(a.vault)

    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp(a.cdp)  # the user's own browser and session
        page = browser.contexts[0].new_page()
        page.goto(a.url)
        if page.locator("text=Sign in").count() and not page.locator("text=Signed in").count():
            print("Not logged in to EPADS. Log in yourself, then run again.")
            sys.exit(2)
        print("EPADS session detected (no password used)")
        for doc in job["docs"]:
            slug = "".join(c if c.isalnum() else "_" for c in doc.lower()).strip("_")
            f = vault / f"{slug}.pdf"
            slot = page.locator(f"input[type=file][data-doc='{doc}']")
            if f.exists() and slot.count():
                slot.set_input_files(str(f))
                print(f"attached {doc}")
            else:
                print(f"skipped {doc} (no file or slot)")
        print("Stopped before Submit. Review the page and submit it yourself.")
        # Intentionally never clicks Submit.


if __name__ == "__main__":
    main()
