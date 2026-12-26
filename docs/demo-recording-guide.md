# Recording Guide (Windows, PowerShell)

No OBS or microphone is needed. The script drives a real Chromium browser on the live site, records it, adds a synthetic Indian English voice (Microsoft `en-IN-PrabhatNeural`) and builds the MP4. An internet connection and Python 3.10 or newer are required.

1. Put `record_demo.py` in `D:\Desktop\cloudwise\demo\`.
2. Run:

```powershell
cd D:\Desktop\cloudwise
py -m pip install playwright edge-tts imageio-ffmpeg
py -m playwright install chromium
py demo\record_demo.py
```

3. If it lists other saved scenarios, check that their names are safe to show before typing `y`.
4. Wait about 4 to 5 minutes. The result is `demo-output\CloudWise_Final_Demo.mp4`.

**Database:** each run adds one `Demo - Campus Exam` record, and adds `Demo - Startup App` only if it is missing. It does not edit or delete records. Delete extra copies from the Scenarios page if you run it more than once.

**If it stops with an error:** no final video is produced by that run (an older one may still be in the folder). Copy the error message and send it for a fix.

**Git:** do not commit `demo-output\`; it holds the video and audio files.
