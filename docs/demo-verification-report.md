# Demo Verification Report (26 December 2026)

**No demo video has been produced yet.** The recording environment could not open the live site in a browser. The health endpoint and homepage were read with a separate page reader, which cannot click or record.

"Local" means a local build of `origin/main`. It had no database, so scenario storage was simulated during the recorder test. That is not evidence that production saving works.

| Feature | Tested in production? | Result | Evidence | Safe to demonstrate? |
|---|---|---|---|---|
| Homepage | Partly (page content only) | Loads | Page text read | Yes |
| Cloud Advisor | No | Works locally | Browser run | After production run |
| IaaS / PaaS / SaaS | No | All three returned locally | `/api/recommend` | Only PaaS is shown |
| Public / Private / Hybrid / Community | No | All four returned locally | `/api/recommend` | Only Public and Private are shown |
| Cost comparison | No | Works locally | Browser run | After production run |
| Elasticity simulator | No | Works locally | Browser run | After production run |
| Usage chart | No | Renders locally | Recorder test frames | After production run |
| Save scenario | No | Not verified | Simulated storage only | Only if the run succeeds |
| View saved scenarios | No | Not verified | Simulated storage only | Only if the run succeeds |
| Compare scenarios | No | Not verified | Simulated storage only | Only if the run succeeds |
| Neon PostgreSQL | Connectivity only | Connected | Health response | Saving still unproven |
| `/api/health` | Yes | `status: ok`, database `connected` | Commit `202920c`, 2026-12-26 11:19 UTC | Yes (not in the video) |

## Notes

- Production reports commit `202920c`, which was not found in the GitHub branches fetched here (`main` is at `19222e8`). Check which deployment the domain serves.
- The homepage shows Phase 6 as "Active" and Phase 7 as "Planned". This will be visible in the video.
- Recorder test on the local build: finished and produced a 2:45 file with silent audio. Scene minimums were shortened afterwards. Voice generation was not tested.
