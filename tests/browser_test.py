"""Optional local UI smoke test. Requires Playwright and local Chromium."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(**({"executable_path":os.environ["CHROMIUM_PATH"]} if os.getenv("CHROMIUM_PATH") else {}))
    for width,height in [(1280,900),(390,844)]:
        context=browser.new_context(viewport={"width":width,"height":height},accept_downloads=True)
        page=context.new_page()
        errors=[]; requests=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("request",lambda r: requests.append(r.url))
        page.goto((ROOT/"index.html").as_uri())
        page.get_by_role("button",name="Try sample data").click()
        expect(page.get_by_role("checkbox",name="code")).to_be_checked()
        page.get_by_role("button",name="Compare",exact=True).click()
        expect(page.locator("#results")).to_be_visible()
        assert page.locator(".metric strong").all_text_contents()==["6","4","1","1","1","1","1","1","0"]
        with page.expect_download() as download:
            page.get_by_role("button",name="Save JSON report").click()
        report=json.loads(Path(download.value.path()).read_text())
        assert report["changed"][0]["key"]==["0002"]
        assert report["duplicateKeys"][0]["key"]==["0004"]
        assert report["added"][0]["key"]==["0005"]
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        page.get_by_role("checkbox",name="code").uncheck()
        expect(page.locator("#results")).to_be_hidden()
        page.get_by_role("button",name="Compare",exact=True).click()
        expect(page.get_by_role("alert")).to_contain_text("Choose one")
        page.locator("#before").set_input_files(str(ROOT/"examples/before.csv"))
        page.locator("#after").set_input_files(str(ROOT/"examples/after.csv"))
        page.get_by_role("button",name="Read headers").click()
        page.get_by_role("button",name="Compare",exact=True).click()
        expect(page.locator("#results")).to_be_visible()
        assert page.locator(".metric strong").all_text_contents()==["6","4","1","1","1","1","1","1","0"]
        screenshot=ROOT.parent/f"csv-diff-{width}.png"
        page.screenshot(path=str(screenshot),full_page=True)
        page.locator("#before").set_input_files({"name":"bad.csv","mimeType":"text/csv","buffer":b'id,val\n1,"unclosed'})
        page.get_by_role("button",name="Read headers").click()
        expect(page.get_by_role("alert")).to_contain_text("Unclosed quoted field")
        expect(page.locator("#results")).to_be_hidden()
        assert not errors,errors
        assert all(x.startswith("file:") for x in requests),requests
        print(f"PASS {width}x{height}: sample, actual upload, JSON, missing key, invalid CSV, no overflow/network/JS errors")
        context.close()
    browser.close()
