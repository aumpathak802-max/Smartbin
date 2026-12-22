# Smart Bin

The current prototype lives in [legacy](legacy/README.md). Run it from that directory so the Python server can find the original HTML, CSS and JavaScript.

```sh
cd legacy
python3 server.py
```

Open [localhost:8000](http://localhost:8000). On Windows, use `py server.py` if needed. For static previews, use `legacy/` as the site root. The demo uses local data. Use test accounts and simulated points only.

## Repository map

| Directory | Purpose |
| --- | --- |
| [legacy](legacy/) | Original website, Python server, AWS prototype and original README |
| [machine-learning/models](machine-learning/models/) | Original Edge Impulse export, still under development |
| [machine-learning/training](machine-learning/training/) and [evaluation](machine-learning/evaluation/) | Training and evaluation work |
| [frontend](frontend/) | Planned mobile dashboard and QR claim flow |
| [backend/supabase](backend/supabase/) | Planned database migrations, policies and server functions |
| [raspberry-pi](raspberry-pi/) | Planned hardware control, inference, signing, display, storage and sync |
| [simulator](simulator/) | Planned laptop simulation of offline deposits |
| [tests](tests/) and [docs](docs/) | Tests and project documentation |

Only the prototype and model export are populated. The other directories reserve space for future work.

## First integration test

Generate one receipt offline, claim it from a phone, then reconnect the bin. The same deposit ID must produce one deposit and one points credit regardless of upload order or retries.
