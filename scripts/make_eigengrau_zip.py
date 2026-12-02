import os, re, zipfile

ROOT = "/app"
OUT = "/app/frontend/public/eigengrau.zip"
DIRS = ["frontend", "backend", "mobile", "docs"]
TOP_FILES = ["README.md"]
SKIP_DIRS = {"node_modules", "build", "dist", "web-build", ".expo", ".metro-cache", "__pycache__", ".ruff_cache",
             ".pytest_cache", ".git", ".cache", ".next", "coverage", "app-store-screenshots", "tests", "data", "db"}
SKIP_FILES = {"eigengrau.zip"}

README = """eigengrau: app code
====================

What's inside
- frontend/  the website (React, built with yarn and craco). Start: yarn install, then yarn start. Build: yarn build.
- backend/   the server (Python FastAPI with MongoDB). Start: pip install -r requirements.txt, then
             uvicorn server:app --host 0.0.0.0 --port 8001. Every API route starts with /api.
- mobile/    the iPhone app (Expo / React Native). Start: yarn install, then npx expo start.
- docs/      the picture used by README.md (the GitHub front page).

What's left out on purpose
No .env files, keys, passwords or tokens. Also no node_modules, build folders, caches, git history,
database data, test files or the App Store screenshots.

Settings to fill in (environment variables, names only)

backend/.env
- MONGO_URL                 MongoDB connection string
- DB_NAME                   MongoDB database name
- CORS_ORIGINS              website address(es) allowed to call the server, comma separated
- STRIPE_SECRET_KEY         Stripe secret key (donations)
- STRIPE_WEBHOOK_SECRET     Stripe webhook signing secret
- STRIPE_PUBLISHABLE_KEY, STRIPE_ACCOUNT_ID, STRIPE_MODE   Stripe account details
- TIGRIS_ENDPOINT, TIGRIS_ACCESS_KEY_ID, TIGRIS_SECRET_ACCESS_KEY, TIGRIS_BUCKET   file storage
- NOTES_OWNER_EMAIL         email of the owner who approves Night Notes
- EMERGENT_EMAIL_KEY        key for the email service that sends owner note alerts
- EMAIL_FROM_NAME           sender name on those emails

frontend/.env
- REACT_APP_BACKEND_URL     address of the backend server (without /api)
- REACT_APP_GA_ID           Google Analytics ID (optional)

mobile/.env
- EXPO_PUBLIC_BACKEND_URL   address of the backend server

Sign-in uses Emergent-managed Google login, and the email alerts use an Emergent email key. On another host,
these two may need to be swapped for that host's own login and email services.
"""


def files():
    for d in DIRS:
        for base, dirs, names in os.walk(os.path.join(ROOT, d)):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
            for n in names:
                if not n.isprintable():
                    continue
                if n.startswith(".env") or n in SKIP_FILES or n.endswith((".log", ".pyc", ".sqlite", ".db")):
                    continue
                yield os.path.join(base, n)


with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("eigengrau/README.txt", README)
    for f in TOP_FILES:
        z.write(os.path.join(ROOT, f), "eigengrau/" + f)
    for f in files():
        arc = "eigengrau/" + os.path.relpath(f, ROOT)
        if f.endswith(".py"):
            # drop hard-coded key fallbacks such as `or "sk_test_..."`
            z.writestr(arc, re.sub(r'\s*or\s*"sk_[^"]*"', "", open(f).read()))
        else:
            z.write(f, arc)

# scan: no .env files and no secret values from any .env or secret-looking environment variable
secrets = set()
for d in DIRS:
    p = os.path.join(ROOT, d, ".env")
    if os.path.exists(p):
        for line in open(p):
            if "=" in line and re.search(r"KEY|SECRET|TOKEN|PASSWORD|MONGO_URL", line.split("=", 1)[0]):
                v = line.split("=", 1)[1].strip().strip('"\'')
                if len(v) >= 8:
                    secrets.add(v)
for k, v in os.environ.items():
    if re.search(r"KEY|SECRET|TOKEN|PASSWORD", k) and len(v) >= 8:
        secrets.add(v)
patterns = [re.compile(rb"[sr]k_(live|test)_[0-9A-Za-z]{6,}"), re.compile(rb"whsec_[0-9A-Za-z]{10,}"),
            re.compile(rb"sk-emergent-[0-9A-Za-z]+"), re.compile(rb"-----BEGIN [A-Z ]*PRIVATE KEY")]
bad = []
with zipfile.ZipFile(OUT) as z:
    names = z.namelist()
    bad += [n for n in names if os.path.basename(n).startswith(".env")]
    for n in names:
        data = z.read(n)
        bad += [f"{n}: env value" for s in secrets if s.encode() in data]
        bad += [f"{n}: {p.pattern[:20]}" for p in patterns if p.search(data)]
print("files:", len(names), "size MB:", round(os.path.getsize(OUT) / 1e6, 1), "secret values checked:", len(secrets))
print("PROBLEMS:", bad if bad else "none")
