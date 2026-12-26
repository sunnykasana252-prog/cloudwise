"""Records the LIVE CloudWise site and builds demo-output/CloudWise_Final_Demo.mp4.

Run from the project folder (see docs/demo-recording-guide.md).
Each run saves one "Demo - Campus Exam" scenario (and "Demo - Startup App"
once, if missing) in the production database. Nothing is edited or deleted.
If any step fails the script stops; it never substitutes fake results.
"""
import asyncio, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

import edge_tts
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

BASE = os.environ.get("CLOUDWISE_URL", "https://cloudwise-amber.vercel.app").rstrip("/")
GITHUB = "https://github.com/sunnykasana252-prog/cloudwise"
VOICE = "en-IN-PrabhatNeural"
OUT = Path("demo-output")
WORK = OUT / "work"
FF = imageio_ffmpeg.get_ffmpeg_exe()
STARTUP, CAMPUS = "Demo - Startup App", "Demo - Campus Exam"

# (key, minimum seconds, narration)
SCENES = [
    ("intro", 18, "Hello, I am Sunny Kasana, from ABES Engineering College, C S E 36. My project is CloudWise, developed under Problem Statement 2. Selecting the right cloud service and estimating infrastructure costs can be difficult. CloudWise helps users make better cloud decisions through recommendations, cost estimation, and workload simulation."),
    ("advisor", 25, "CloudWise provides a cloud advisor that evaluates the selected workload and recommends a service model, such as Infrastructure, Platform, or Software as a Service. It also recommends a deployment model. For this startup web application, the result is shown on screen, with the reasons behind it."),
    ("cost", 25, "The cost comparison feature estimates monthly expenses for different infrastructure options, helping users compare the choices. These calculations use a fictional ABES Cloud academic rate card. They are for educational purposes, not actual provider quotations."),
    ("elastic", 25, "The elasticity simulator shows how resource requirements change over 24 hours. In this morning peak example, resources scale up when demand increases and scale down when it decreases. The one hour scaling delay can cause service level breaches, which the results show."),
    ("scenario", 28, "CloudWise also supports workload scenario management. I save a campus exam workload, reload the saved list to check that it persists, open its details, and compare it with the startup scenario."),
    ("end", 15, "CloudWise combines recommendations, cost estimation, elasticity simulation and scenario comparison in one platform. It is built with Next.js, JavaScript, Tailwind CSS, Recharts and Neon PostgreSQL, and deployed on Vercel. Thank you."),
]

OVERLAY = """
addEventListener('DOMContentLoaded', () => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;width:22px;height:22px;border-radius:50%;background:rgba(234,88,12,.55);border:2px solid #fff;left:-50px;top:-50px';
  document.body.appendChild(d);
  addEventListener('mousemove', e => { d.style.left = e.clientX - 11 + 'px'; d.style.top = e.clientY - 11 + 'px'; });
});
"""


def duration(path):
    log = subprocess.run([FF, "-i", str(path)], capture_output=True, text=True).stderr
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", log).groups()
    return int(h) * 3600 + int(m) * 60 + float(s)


def make_audio():
    async def run():
        for key, _, text in SCENES:
            await edge_tts.Communicate(text, VOICE).save(str(OUT / f"narration_{key}.mp3"))
    asyncio.run(run())
    return {key: duration(OUT / f"narration_{key}.mp3") for key, _, _ in SCENES}


def click(page, locator):
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2, steps=30)
    page.wait_for_timeout(350)
    locator.click()


def button(page, name):
    return page.get_by_role("button", name=name).first


def scroll(page, steps=6, dy=350, pause=900):
    for _ in range(steps):
        page.mouse.wheel(0, dy)
        page.wait_for_timeout(pause)


def top(page):
    page.evaluate("window.scrollTo({top:0,behavior:'smooth'})")
    page.wait_for_timeout(900)


def advise(page, preset):
    page.goto(BASE + "/advisor", wait_until="networkidle")
    click(page, button(page, preset))
    click(page, button(page, "Get Recommendation"))
    page.get_by_text("Recommended Service Model").first.wait_for()


def costs(page):
    click(page, button(page, "Calculate Cloud Costs"))
    page.get_by_text("Monthly Cost Comparison Chart").first.wait_for()


def save(page, name):
    click(page, button(page, "Save Scenario"))
    page.locator("#scenarioName").fill(name)
    click(page, button(page, "Confirm Save"))
    page.get_by_text(f"Saved \u201c{name}\u201d").first.wait_for(timeout=30000)


def nav(page, label):
    link = page.locator("header").get_by_role("link", name=label, exact=True)
    target = link.get_attribute("href")
    click(page, link)
    page.wait_for_url(BASE + target)
    page.wait_for_load_state("networkidle")


def main():
    WORK.mkdir(parents=True, exist_ok=True)
    print("1/4 Creating narration...")
    lengths = make_audio()

    with sync_playwright() as p:
        browser = p.chromium.launch()
        size = {"width": 1920, "height": 1080}

        print("2/4 Checking the live site (not recorded)...")
        prep = browser.new_page(viewport=size)
        prep.set_default_timeout(30000)
        health = prep.request.get(BASE + "/api/health").json()
        if health.get("database", {}).get("status") != "connected":
            sys.exit(f"Database is not connected, stopping: {health.get('database')}")
        listing = prep.request.get(BASE + "/api/scenarios?limit=50").json()
        names = [s["scenarioName"] for s in listing["scenarios"]]
        others = [n for n in names if n not in (STARTUP, CAMPUS)]
        if others:
            print("These other saved scenarios may appear on screen:", others)
            if input("Continue? (y/n) ").strip().lower() != "y":
                sys.exit("Stopped. Nothing was changed.")
        if STARTUP not in names:
            advise(prep, "Startup Web App")
            costs(prep)
            save(prep, STARTUP)
        prep.close()

        print("3/4 Recording (about 3 minutes)...")
        context = browser.new_context(viewport=size, record_video_dir=str(WORK), record_video_size=size)
        context.add_init_script(OVERLAY)
        born = time.monotonic()
        page = context.new_page()
        page.set_default_timeout(30000)
        page.goto(BASE + "/", wait_until="networkidle")
        start = time.monotonic()
        offsets = {}

        def scene(key, actions):
            began = time.monotonic()
            offsets[key] = began - start
            actions()
            minimum = dict((k, s) for k, s, _ in SCENES)[key]
            left = max(minimum, lengths[key] + 1) - (time.monotonic() - began)
            if left > 0:
                page.wait_for_timeout(left * 1000)
            print("    done:", key)

        def intro():
            page.evaluate("""() => {
              const t = document.createElement('div'); t.id = 'demo-title';
              t.style.cssText = 'position:fixed;left:32px;bottom:32px;z-index:99999;background:#0f172a;color:#fff;padding:18px 26px;border-radius:12px;font:20px/1.5 Arial';
              t.innerHTML = '<b style="font-size:30px">CloudWise</b><br>Cloud Decision &amp; Cost Optimization Platform<br>Problem Statement 2<br>Sunny Kasana | Roll No. 2500320101200<br>ABES Engineering College<br>cloudwise-amber.vercel.app';
              document.body.appendChild(t); setTimeout(() => t.remove(), 12000);
            }""")
            page.wait_for_timeout(13000)
            scroll(page, 3)
            top(page)

        def advisor():
            nav(page, "Advisor")
            click(page, button(page, "Startup Web App"))
            scroll(page, 2)
            click(page, button(page, "Get Recommendation"))
            page.get_by_text("Recommended Service Model").first.wait_for()
            page.wait_for_timeout(5000)
            scroll(page, 3, 300, 1800)

        def cost():
            top(page)
            costs(page)
            page.get_by_text("Monthly Cost Comparison Chart").first.scroll_into_view_if_needed()
            page.wait_for_timeout(6000)
            scroll(page, 5, 300, 2000)

        def elastic():
            nav(page, "Elasticity")
            click(page, button(page, "Morning Peak"))
            click(page, button(page, "Run Simulation"))
            page.wait_for_timeout(3000)
            page.get_by_text("Fixed Provisioning Cost").first.scroll_into_view_if_needed()
            page.wait_for_timeout(6000)
            page.get_by_text("Traffic & Instance Scaling Chart").first.scroll_into_view_if_needed()
            page.wait_for_timeout(7000)

        def scenario():
            advise(page, "Campus Exam Portal")
            costs(page)
            top(page)
            save(page, CAMPUS)
            page.wait_for_timeout(2000)
            nav(page, "Scenarios")
            page.reload(wait_until="networkidle")
            card = page.locator("article").filter(has_text=CAMPUS).first
            card.wait_for()
            page.wait_for_timeout(2500)
            click(page, card.get_by_role("link", name="View Details"))
            page.wait_for_url(re.compile(r"/scenarios/.+"))
            page.wait_for_load_state("networkidle")
            scroll(page, 3)
            nav(page, "Compare")
            for name in (STARTUP, CAMPUS):
                click(page, page.locator("label").filter(has_text=name).first.locator("input[type=checkbox]"))
            page.wait_for_timeout(2500)
            scroll(page, 6, 420, 1200)

        def end():
            nav(page, "Overview")
            page.wait_for_timeout(8000)
            page.goto(GITHUB, wait_until="domcontentloaded")

        for key, actions in zip([s[0] for s in SCENES], [intro, advisor, cost, elastic, scenario, end]):
            scene(key, actions)

        total = time.monotonic() - start
        video = page.video
        context.close()
        webm = video.path()
        browser.close()

    print("4/4 Editing...")
    cmd = [FF, "-y", "-loglevel", "error", "-ss", f"{start - born:.2f}", "-i", str(webm)]
    for key, _, _ in SCENES:
        cmd += ["-i", str(OUT / f"narration_{key}.mp3")]
    parts = [f"[{i}:a]adelay={int((offsets[k] + 0.4) * 1000)}:all=1[a{i}]" for i, (k, _, _) in enumerate(SCENES, 1)]
    mix = "".join(f"[a{i}]" for i in range(1, len(SCENES) + 1))
    graph = ";".join(parts) + f";{mix}amix=inputs={len(SCENES)}:normalize=0,apad[a];" \
        f"[0:v]fps=30,fade=in:d=0.6,fade=out:st={total - 0.8:.2f}:d=0.8[v]"
    final = OUT / "CloudWise_Final_Demo.mp4"
    cmd += ["-filter_complex", graph, "-map", "[v]", "-map", "[a]", "-t", f"{total:.2f}",
            "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(final)]
    subprocess.run(cmd, check=True)

    length = duration(final)
    for label, at in (("start", 3), ("middle", length / 2), ("end", length - 3)):
        subprocess.run([FF, "-y", "-loglevel", "error", "-ss", f"{at:.1f}", "-i", str(final),
                        "-frames:v", "1", str(OUT / f"check_{label}.png")], check=True)
    (OUT / "run-log.json").write_text(json.dumps(
        {"site": BASE, "commit": health.get("commit"), "seconds": length, "scene_starts": offsets}, indent=2))
    shutil.rmtree(WORK)
    print(f"Done: {final} ({int(length // 60)}:{int(length % 60):02d}). Watch it fully before submitting.")


if __name__ == "__main__":
    main()
