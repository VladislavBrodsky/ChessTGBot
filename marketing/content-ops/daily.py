#!/usr/bin/env python3
"""Daily content operations. Run from the repo root:  python3 marketing/content-ops/daily.py <command>

  plan [--days N] [--date YYYY-MM-DD]   create configured Telegram, X, and article slots
  briefs [--date ...]                   write a brief into every planned slot (agents/API fill them)
  write [--date ...]                    fill planned slots through the Anthropic API (needs ANTHROPIC_API_KEY)
  submit <id> <file.json>               attach a drafted post/article to its slot and run the QA gates
  qa [--date ...]                       re-run the gates on every draft; approve passes (mode=auto)
  approve <id>... | reject <id>...      manual decision (mode=review); approval is bound to the copy and canvas reviewed
  cmo-review [--date ...] [--dry-run]   run the CMO's release review now (cmo mode approves drafts automatically; the daemon does this every tick)
  review [--date ...] [--days N]        write a review sheet (state/review/<date>.html) of every unpublished draft
  doctor [--fix] [--dry-run]            daemon freshness, what blocks each draft; --fix archives legacy items and re-renders
  health                                full content-engine health report (platforms, catalog, queue, disk, errors)
  render [--date ...]                   render creative images (marketing/templates/tg) for drafted/approved posts
  stage                                 stage approved articles into website/src/content/articles
  publish [--dry-run]                   send due approved Telegram posts
  youtube-auth [--code ...] [--status]  authenticate with YouTube OAuth 2.0
  youtube-upload -f FILE -t TITLE [...] upload YouTube Short or Long video
  youtube-analytics [--days N]          fetch YouTube audience and video analytics
  meta-auth [--local | --code ... | --exchange-token ... | --status]
                                        authenticate with Meta Graph (Facebook Page + Instagram)
  meta-post [--platform ...] [...]      autopost to Facebook Page, Instagram, or both
  meta-analytics [--days N]             fetch Facebook Page and Instagram analytics
  meta-community --action ...           handle FB/IG comments, spam moderation, and DMs
  status [--date ...]                   table of the day
"""
from __future__ import annotations
import argparse, json, os, sys
from datetime import date, datetime, timedelta
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pipeline import (
    gate,
    hygiene,
    meta_analytics,
    meta_auth,
    meta_community,
    meta_publisher,
    qa,
    queue,
    renderer,
    review,
    shorts_renderer,
    site_publisher,
    telegram_publisher,
    writer,
    youtube_analytics,
    youtube_auth,
    youtube_publisher,
)

def _day(args) -> date:
    return date.fromisoformat(args.date) if getattr(args, "date", None) else queue.utcnow().date()

def _published_corpus(kind: str) -> list[str]:
    out = []
    for e in queue.all_entries(kind):
        if e.get("status") in {"approved", "published", "publishing"}:
            if kind in {"telegram", "x_post"}:
                text = qa.plain(e.get("text", ""))
            elif kind == "x_thread":
                text = " ".join(str(tweet.get("text", "")) for tweet in e.get("tweets", []))
            else:
                article = e.get("article") or {}
                text = " ".join(str(block.get("text", "")) for block in article.get("content", []))
            if text.strip():
                out.append(text)
    return out

def cmd_plan(args):
    start = _day(args)
    for offset in range(args.days):
        for kind in ("telegram", "x_post", "article"):
            queue.plan_day(start + timedelta(days=offset), kind)
    print(f"Planned {args.days} day(s) from {start}.")

def cmd_briefs(args):
    research = None
    research_file = Path(__file__).resolve().parent / "state" / "latest-discovery.json"
    if research_file.exists():
        try:
            candidate = json.loads(research_file.read_text())
            captured = datetime.fromisoformat(candidate["captured_at"].replace("Z", "+00:00"))
            if timedelta(0) <= queue.utcnow() - captured <= timedelta(hours=36):
                research = candidate
        except (ValueError, KeyError, TypeError):
            pass
    for entry in queue.all_entries(day=_day(args).isoformat()):
        if entry["status"] == "planned":
            entry["brief"] = writer.brief_for(entry, research=research); queue.save(entry)
    print("Briefs written.")

def cmd_intel(args):
    from discovery import build_report
    output = Path(__file__).resolve().parent / "state" / "latest-discovery.json"
    report = build_report(args.gsc_csv, args.vidiq_csv, not args.offline)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({"report": str(output), "news": len(report["news"]), "youtube": len(report["youtube"]), "failures": report["failures"]}, indent=2))

def cmd_write(args):
    for entry in queue.all_entries(status="planned", day=_day(args).isoformat()):
        draft = writer.api_write(entry.get("brief") or writer.brief_for(entry))
        _attach(entry, draft)

def _attach(entry: dict, draft: dict):
    if entry["kind"] in ("telegram", "x_post"):
        entry.update({k: v for k, v in draft.items() if k in {"hook", "text", "cta", "extra_buttons", "creative", "chess", "sources", "format", "hashtags", "reveal", "docked_reply"}})
    else:
        entry["article"] = draft.get("article", draft)
    queue.set_status(entry, "draft")
    _gate(entry)

def _gate(entry: dict):
    corpus = [c for c in _published_corpus(entry["kind"])]
    if entry["kind"] == "telegram":
        result = qa.check_telegram(entry, corpus)
    elif entry["kind"] == "x_post":
        result = qa.check_x_post(entry, corpus)
    elif entry["kind"] == "x_thread":
        result = qa.check_x_thread(entry, corpus)
    else:
        refs = [s.get("excerpt", "") for s in entry.get("references", []) if s.get("excerpt")]
        result = qa.check_article({**entry["article"], "category": entry["article"].get("category", entry["category"])}, corpus, refs)
    entry["qa"] = {**result, "checked_at": queue.iso(queue.utcnow())}
    if result["passed"] and entry["kind"] in ("telegram", "x_post") and entry.get("creative"):
        renderer.render(entry)
        rendered = entry.get("render", {})
        if not rendered.get("ok") and not rendered.get("skipped"):
            result = {"passed": False, "issues": result["issues"] + ["creative render failed: " + rendered.get("error", "unknown")]}
            entry["qa"] = {**result, "checked_at": queue.iso(queue.utcnow())}
    kind_key = "telegram" if entry["kind"] == "telegram" else "x" if entry["kind"] in ("x_post", "x_thread") else "site"
    mode = queue.CONFIG["mode"].get(kind_key, "review")
    if not result["passed"]:
        queue.set_status(entry, "rejected")
    elif mode == "auto":
        queue.set_status(entry, "approved", approved_by="auto-qa")
    else:
        queue.set_status(entry, "draft")
    return entry

def cmd_submit(args):
    entry = queue.load(args.id)
    _attach(entry, json.loads(Path(args.file).read_text()))
    entry = queue.load(args.id)
    print(json.dumps({"id": entry["id"], "status": entry["status"], "issues": entry["qa"]["issues"]}, indent=2))

def cmd_qa(args):
    for entry in queue.all_entries(day=_day(args).isoformat()):
        if entry["status"] in {"draft", "rejected"} and (entry.get("text") or entry.get("article") or entry.get("tweets")):
            _gate(entry)
    cmd_status(args)

def cmd_decide(args):
    reviewer = "human:" + (args.by or os.environ.get("USER") or "reviewer")
    failures = 0
    for entry_id in args.ids:
        entry = queue.load(entry_id)
        if args.command == "reject":
            entry.pop("approval", None)
            queue.set_status(entry, "rejected", approved_by=reviewer)
            continue
        problems = [] if entry["status"] in {"draft", "approved"} else [f"it is {entry['status']}"]
        problems += [] if (entry.get("qa") or {}).get("passed") else ["its QA gates have not passed"]
        problems += gate.content_blockers(entry)
        if problems:
            print(f"{entry_id}: refusing to approve: " + "; ".join(problems))
            failures += 1
            continue
        entry["approval"] = gate.approval(entry, reviewer)
        queue.set_status(entry, "approved", approved_by=reviewer)
        late = " (its slot has passed, so it will not send; reschedule it)" if gate.window_blockers(entry, queue.utcnow(), due=False) else ""
        print(f"{entry_id}: approved by {reviewer} for {entry['scheduled_at']}{late}")
    if failures:
        sys.exit(1)

def cmd_render(args):
    for entry in queue.all_entries(day=_day(args).isoformat()):
        if entry.get("kind") in ("telegram", "x_post") and entry.get("creative") and entry["status"] in {"draft", "approved", "rejected", "published"}:
            renderer.render(entry); queue.save(entry)
            print(entry["id"], entry.get("render"))

def cmd_stage(args):
    print(json.dumps(site_publisher.stage_approved(), indent=2))

def cmd_publish(args):
    dry = True if args.dry_run else None
    day = _day(args).isoformat()
    post_id = getattr(args, "id", None)
    if post_id:
        res = telegram_publisher.publish_post_by_id(post_id, dry_run=dry)
        print(json.dumps({"posts": [res], "reveals": []}, indent=2))
    else:
        limit = getattr(args, "limit", 1) or 1
        print(json.dumps({
            "posts": telegram_publisher.publish_due(dry_run=dry, limit=limit, day=day),
            "reveals": telegram_publisher.publish_reveals(dry_run=dry)
        }, indent=2))

def cmd_publish_x(args):
    from agents.publisher import PublisherAgent
    agent = PublisherAgent()
    day = _day(args).isoformat()
    res = agent.dispatch_x_posts(
        day=day,
        post_id=getattr(args, "id", None),
        dry_run=args.dry_run,
        due_only=not getattr(args, "all_approved", False),
        limit=getattr(args, "limit", None) or 1,
    )
    print(json.dumps(res, indent=2))

def cmd_cmo_report(args):
    from agents.cmo import CmoAgent
    cmo = CmoAgent()
    day = _day(args).isoformat()
    entries = queue.all_entries(day=day)
    print(cmo.generate_executive_report(entries))

def cmd_cmo_morning_routine(args):
    from agents.cmo_routine import CmoDailyRoutine
    target_d = _day(args)
    routine = CmoDailyRoutine(target_date=target_d)
    res = routine.run_full_routine(force=getattr(args, "force", False))
    print(res["report"])

def cmd_clean_media(args):
    from pipeline import cleanup
    res = {
        "published_media": cleanup.purge_published_media(dry_run=args.dry_run),
        "video_artifacts": cleanup.purge_old_video_artifacts(dry_run=args.dry_run),
    }
    print(json.dumps(res, indent=2))


def cmd_health(args):
    import collections, re, shutil, subprocess
    from pipeline import idea_bank

    here = Path(__file__).resolve().parent
    state_dir = here / "state"
    now = queue.utcnow()

    # 1. Daemon status
    daemon_info: dict = {"loaded": False}
    try:
        lc = subprocess.run(["launchctl", "list", "com.web3chess.autopilot"], capture_output=True, text=True, timeout=5)
        if lc.returncode == 0:
            pid_m = re.search(r'"PID"\s*=\s*(\d+);', lc.stdout)
            daemon_info = {"loaded": True, "pid": int(pid_m.group(1)) if pid_m else None}
    except Exception as exc:
        daemon_info = {"loaded": False, "error": str(exc)[:120]}

    # 2. Recent autopilot.log error aggregation
    log_file = state_dir / "autopilot.log"
    top_errors: list[dict] = []
    if log_file.exists():
        try:
            lines = log_file.read_text(encoding="utf-8", errors="replace").splitlines()[-2000:]
            counts: collections.Counter[str] = collections.Counter()
            for line in lines:
                if any(tok in line for tok in (" ERROR ", " WARNING ", "[ERROR]", "[WARNING]")):
                    msg = line.split("] ", 1)[-1] if "] " in line else line
                    # Collapse timestamps, IDs, and numbers for grouping
                    norm = re.sub(r"20\d{2}-\d{2}-\d{2}-[a-z0-9-]+", "<ID>", msg)
                    norm = re.sub(r"\s+", " ", norm).strip()[:120]
                    counts[norm] += 1
            top_errors = [{"pattern": p, "count": c} for p, c in counts.most_common(8)]
        except Exception:
            pass

    yt_recent_401 = any("401" in e["pattern"] and "YouTube" in e["pattern"] for e in top_errors)

    # 2b. Playwright browser readiness (both Python & Node renderers)
    py_pw_path: str | None = None
    py_pw_ok = False
    fallback_pw = shorts_renderer._find_fallback_chromium()
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as _p:
            py_pw_path = _p.chromium.executable_path
            py_pw_ok = bool(py_pw_path and renderer._headless_shell_exists(py_pw_path))
    except Exception:
        pass
    node_pw_path: str | None = None
    node_pw_ok = False
    try:
        node_bin = shutil.which("node") or "/usr/local/bin/node"
        pw_mod = str(here.parent.parent / "frontend" / "node_modules" / "playwright")
        out = subprocess.run(
            [node_bin, "-e", f"const {{ chromium }} = require({json.dumps(pw_mod)}); console.log(chromium.executablePath());"],
            capture_output=True, text=True, timeout=10,
        )
        if out.returncode == 0:
            node_pw_path = out.stdout.strip() or None
            node_pw_ok = bool(node_pw_path and renderer._headless_shell_exists(node_pw_path))
    except Exception:
        pass
    playwright_info = {
        "python_ok": py_pw_ok or bool(fallback_pw),
        "python_native_ok": py_pw_ok,
        "python_executable": py_pw_path,
        "node_ok": node_pw_ok or bool(fallback_pw),
        "node_native_ok": node_pw_ok,
        "node_executable": node_pw_path,
        "fallback_executable": fallback_pw,
    }

    # 3. Platform readiness (never prints secret values)
    meta_cfg = queue.CONFIG.get("meta") or {}
    ig_ready = meta_auth.is_configured(require_ig=True)
    yt_health = youtube_auth.token_health()
    platforms = {
        "telegram": {
            "enabled": queue.enabled("telegram"),
            "configured": bool(all(telegram_publisher._credentials())),
            "slots_per_day": len((queue.CONFIG.get("telegram") or {}).get("slots_utc") or [])
            + (1 if (queue.CONFIG.get("telegram_video") or {}).get("enabled") else 0),
        },
        "youtube": {
            "enabled": queue.enabled("youtube"),
            **yt_health,
            "recent_401_warning": yt_recent_401,
        },
        "meta_facebook": {
            "enabled": bool(meta_cfg.get("enabled") and (meta_cfg.get("facebook") or {}).get("enabled")),
            "configured": meta_auth.is_configured(),
        },
        "meta_instagram": {
            "enabled": bool(meta_cfg.get("enabled") and (meta_cfg.get("instagram") or {}).get("enabled")),
            "configured": ig_ready,
            "warning": None if ig_ready else "Instagram Professional account not linked to Facebook Page (ig_user_id is null).",
        },
        "x": {
            "enabled": queue.enabled("x"),
        },
    }

    # 3b. Discovery & viral YouTube radar freshness
    disc_file = state_dir / "latest-discovery.json"
    discovery_info: dict = {"available": False}
    if disc_file.exists():
        try:
            d_raw = json.loads(disc_file.read_text(encoding="utf-8"))
            cap = datetime.fromisoformat(str(d_raw["captured_at"]).replace("Z", "+00:00"))
            age_h = round((now - cap).total_seconds() / 3600, 1)
            discovery_info = {
                "available": True,
                "captured_at": d_raw.get("captured_at"),
                "age_hours": age_h,
                "stale": age_h > 12,
                "youtube_videos": len(d_raw.get("youtube") or []),
                "news_items": len(d_raw.get("news") or []),
                "failures": (d_raw.get("failures") or [])[:5],
            }
        except Exception as exc:
            discovery_info = {"available": False, "error": str(exc)[:120]}

    # 4. Idea catalog & content supply verification
    catalog_issues = idea_bank.verify_catalog()
    from pipeline import library, spotlight, videos
    cat_counts = collections.Counter(i.get("category") or "unset" for i in idea_bank.IDEAS)

    # 5. Today + tomorrow queue snapshot
    queue_summary: dict[str, list[dict]] = {}
    today_str = now.date().isoformat()
    for offset in (0, 1):
        d = (now.date() + timedelta(days=offset)).isoformat()
        day_items = []
        for entry in queue.all_entries(day=d):
            st = entry.get("status")
            if st == "published":
                b = []
            elif st == "approved":
                b = (
                    gate.blockers(entry, now, due=False)
                    if d == today_str
                    else (gate.approval_blockers(entry) + gate.content_blockers(entry))
                )
            else:
                b = gate.content_blockers(entry)
            day_items.append({
                "id": entry.get("id"),
                "kind": entry.get("kind"),
                "format": entry.get("format"),
                "status": st,
                "qa_passed": bool((entry.get("qa") or {}).get("passed")),
                "blockers": b[:5],
            })
        queue_summary[d] = day_items

    # 6. Disk usage (MB)
    def _dir_mb(path: Path) -> float:
        if not path.exists():
            return 0.0
        if path.is_file():
            return round(path.stat().st_size / (1024 * 1024), 2)
        total = 0
        for p in path.rglob("*"):
            try:
                if p.is_file():
                    total += p.stat().st_size
            except OSError:
                pass
        return round(total / (1024 * 1024), 2)

    disk_mb = {
        "state_total_mb": _dir_mb(state_dir),
        "shorts_mb": _dir_mb(state_dir / "shorts"),
        "audio_cache_mb": _dir_mb(state_dir / "audio-cache"),
        "autopilot_log_mb": _dir_mb(log_file),
    }

    report = {
        "checked_at": queue.iso(now),
        "daemon": daemon_info,
        "playwright": playwright_info,
        "platforms": platforms,
        "discovery": discovery_info,
        "idea_bank": {
            "ideas_count": len(idea_bank.IDEAS),
            "by_category": dict(sorted(cat_counts.items())),
            "vault_count": len(videos.vault()),
            "academy_lessons_count": len(library.lessons()),
            "spotlight_facts_count": len(spotlight.FACTS),
            "issue_count": len(catalog_issues),
            "issues": catalog_issues[:20],
        },
        "queue": queue_summary,
        "disk_mb": disk_mb,
        "recent_log_errors": top_errors,
    }
    print(json.dumps(report, indent=2))

def cmd_youtube_auth(args):
    if args.code:
        tokens = youtube_auth.exchange_code_for_tokens(args.code)
        print("YouTube tokens exchanged and saved successfully.")
        print(f"Obtained refresh token: {tokens.get('refresh_token', '')[:8]}...")
    elif getattr(args, "local", False):
        try:
            tokens = youtube_auth.run_local_server_auth(port=getattr(args, "port", 8080) or 8080)
            print("\nYouTube tokens exchanged and saved successfully.")
            print(f"Obtained refresh token: {tokens.get('refresh_token', '')[:8]}...")
        except Exception as e:
            print(f"Authorization error: {e}")
    elif args.status:
        configured = youtube_auth.is_configured()
        client_id, _ = youtube_auth.get_client_credentials()
        has_refresh = bool(youtube_auth.get_refresh_token())
        print(json.dumps({
            "configured": configured,
            "has_client_id": bool(client_id),
            "has_refresh_token": has_refresh,
            "token_file": str(youtube_auth.TOKEN_CACHE_FILE),
        }, indent=2))
    else:
        try:
            url = youtube_auth.get_authorization_url()
            print("1. Open the following URL in Brave to authorize Web3Chess YouTube publishing & analytics:")
            print(f"\n   {url}\n")
            print("2. Once authorized, copy the code provided and run:")
            print("   python3 marketing/content-ops/daily.py youtube-auth --code YOUR_CODE_HERE")
            print("\nOr run automatic browser authorization with:")
            print("   python3 marketing/content-ops/daily.py youtube-auth --local")
        except ValueError as e:
            print(f"Configuration error: {e}")
            print("Please ensure YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET are set in marketing/.env")


def cmd_youtube_upload(args):
    tags = [t.strip() for t in args.tags.split(",") if t.strip()] if args.tags else None
    res = youtube_publisher.publish_video(
        video_path=args.file,
        title=args.title,
        description=args.description or "",
        tags=tags,
        category_id=args.category,
        privacy_status=args.privacy,
        is_short=args.short,
        thumbnail_path=args.thumbnail,
        publish_at=args.publish_at,
        dry_run=args.dry_run,
    )
    print(json.dumps(res, indent=2))


def cmd_youtube_analytics(args):
    res = youtube_analytics.get_full_youtube_analytics(days=args.days)
    print(json.dumps(res, indent=2))


def cmd_publish_youtube(args):
    if args.id:
        res = [youtube_publisher.publish_entry_by_id(args.id, dry_run=args.dry_run, due=not args.force)]
    else:
        day = _day(args).isoformat()
        entries = queue.all_entries(kind="youtube", status="approved", day=day)
        res = [
            youtube_publisher.publish_entry_by_id(e["id"], dry_run=args.dry_run, due=not args.force)
            for e in entries[: (args.limit or 1)]
        ]
    print(json.dumps(res, indent=2))


def cmd_youtube_render(args):
    script = shorts_renderer.build_script_from_idea(getattr(args, "idea", None))
    manifest = shorts_renderer.render_short(script)
    if args.upload:
        upload_res = youtube_publisher.publish_video(
            video_path=manifest["video_path"],
            title=manifest["title"],
            description=manifest["description"],
            tags=manifest["tags"],
            privacy_status=args.privacy,
            is_short=True,
            dry_run=args.dry_run,
        )
        manifest["upload"] = upload_res
    print(json.dumps(manifest, indent=2))


def cmd_meta_auth(args):
    if args.exchange_token:
        bundle = meta_auth.bootstrap_from_user_token(
            token=args.exchange_token,
            target_page_id=args.page_id,
        )
        print(json.dumps({
            "status": "authenticated",
            "page_id": bundle.get("page_id"),
            "page_name": bundle.get("page_name"),
            "ig_user_id": bundle.get("ig_user_id"),
            "ig_username": bundle.get("ig_username"),
            "token_file": str(meta_auth.TOKEN_CACHE_FILE),
        }, indent=2))
    elif args.code:
        redirect_uri = f"http://localhost:{args.port or 8080}/callback"
        bundle = meta_auth.complete_oauth_flow(
            code=args.code,
            redirect_uri=redirect_uri,
            target_page_id=args.page_id,
        )
        print(json.dumps({
            "status": "authenticated",
            "page_id": bundle.get("page_id"),
            "page_name": bundle.get("page_name"),
            "ig_user_id": bundle.get("ig_user_id"),
            "ig_username": bundle.get("ig_username"),
            "token_file": str(meta_auth.TOKEN_CACHE_FILE),
        }, indent=2))
    elif args.local:
        bundle = meta_auth.run_local_server_auth(
            port=args.port or 8080,
            target_page_id=args.page_id,
            include_messaging=args.include_messaging,
        )
        print(json.dumps({
            "status": "authenticated",
            "page_id": bundle.get("page_id"),
            "page_name": bundle.get("page_name"),
            "ig_user_id": bundle.get("ig_user_id"),
            "ig_username": bundle.get("ig_username"),
            "token_file": str(meta_auth.TOKEN_CACHE_FILE),
        }, indent=2))
    elif args.status:
        app_id, app_secret = meta_auth.get_app_credentials()
        creds = meta_auth.get_page_credentials()
        print(json.dumps({
            "configured": meta_auth.is_configured(),
            "ig_configured": meta_auth.is_configured(require_ig=True),
            "graph_version": meta_auth.get_graph_version(),
            "has_app_id": bool(app_id),
            "has_app_secret": bool(app_secret),
            "page_id": creds.get("page_id"),
            "page_name": creds.get("page_name"),
            "ig_user_id": creds.get("ig_user_id"),
            "ig_username": creds.get("ig_username"),
            "has_page_token": bool(creds.get("page_access_token")),
            "token_file": str(meta_auth.TOKEN_CACHE_FILE),
        }, indent=2))
    else:
        try:
            redirect_uri = f"http://localhost:{args.port or 8080}/callback"
            url = meta_auth.get_authorization_url(
                redirect_uri=redirect_uri,
                include_messaging=args.include_messaging,
            )
            print("1. Open the following URL in your browser to authorize Meta Graph (Facebook Page + Instagram):")
            print(f"\n   {url}\n")
            print("2. Copy the `code` query param from the redirect URL and run:")
            print("   python3 marketing/content-ops/daily.py meta-auth --code YOUR_CODE_HERE")
            print("\nOr run automatic local callback capture:")
            print("   python3 marketing/content-ops/daily.py meta-auth --local")
            print("\nOr bootstrap directly from a Graph API Explorer User Token:")
            print("   python3 marketing/content-ops/daily.py meta-auth --exchange-token YOUR_USER_TOKEN")
        except ValueError as e:
            print(f"Configuration error: {e}")
            print("Please ensure META_APP_ID and META_APP_SECRET are set in marketing/.env (or use --exchange-token).")


def cmd_meta_post(args):
    carousel_items = [c.strip() for c in args.carousel.split(",") if c.strip()] if args.carousel else None
    res = meta_publisher.publish_crosspost(
        platform=args.platform,
        text=args.text or "",
        image=args.image,
        video=args.video,
        carousel=carousel_items,
        is_reel=args.reel,
        is_story=args.story,
        link=args.link,
        publish_at=args.publish_at,
        dry_run=args.dry_run,
    )
    print(json.dumps(res, indent=2))


def cmd_meta_analytics(args):
    res = meta_analytics.get_full_meta_analytics(days=args.days)
    print(json.dumps(res, indent=2))


def cmd_meta_community(args):
    action = args.action
    if action == "inbox":
        res = meta_community.fetch_unanswered_inbox(
            platform=args.platform,
            limit=args.limit,
            include_replied=args.include_replied,
        )
    elif action == "moderate-spam":
        res = meta_community.auto_moderate_spam(
            platform=args.platform,
            dry_run=args.dry_run,
        )
    elif action == "reply":
        if not args.comment_id or not args.message:
            raise SystemExit("--comment-id and --message are required for --action reply")
        if args.platform == "instagram":
            res = meta_community.reply_instagram_comment(args.comment_id, args.message, dry_run=args.dry_run)
        elif args.platform == "facebook":
            res = meta_community.reply_facebook_comment(args.comment_id, args.message, dry_run=args.dry_run)
        else:
            raise SystemExit("--platform must be 'facebook' or 'instagram' for --action reply")
    elif action in {"hide", "unhide"}:
        if not args.comment_id:
            raise SystemExit("--comment-id is required for hide/unhide")
        hidden = action == "hide"
        if args.platform == "instagram":
            res = meta_community.hide_instagram_comment(args.comment_id, hidden=hidden, dry_run=args.dry_run)
        elif args.platform == "facebook":
            res = meta_community.hide_facebook_comment(args.comment_id, hidden=hidden, dry_run=args.dry_run)
        else:
            raise SystemExit("--platform must be 'facebook' or 'instagram' for hide/unhide")
    elif action == "delete":
        if not args.comment_id:
            raise SystemExit("--comment-id is required for delete")
        if args.platform == "instagram":
            res = meta_community.delete_instagram_comment(args.comment_id, dry_run=args.dry_run)
        elif args.platform == "facebook":
            res = meta_community.delete_facebook_comment(args.comment_id, dry_run=args.dry_run)
        else:
            raise SystemExit("--platform must be 'facebook' or 'instagram' for delete")
    elif action == "messages":
        dm_plat = "instagram" if args.platform == "instagram" else "messenger"
        res = meta_community.fetch_conversations(platform=dm_plat, limit=args.limit)
    elif action == "send-dm":
        if not args.recipient_id or not args.message:
            raise SystemExit("--recipient-id and --message are required for send-dm")
        dm_plat = "instagram" if args.platform == "instagram" else "messenger"
        res = meta_community.send_direct_message(
            recipient_id=args.recipient_id,
            message=args.message,
            platform=dm_plat,
            dry_run=args.dry_run,
        )
    else:
        raise SystemExit(f"Unsupported community action: {action}")
    print(json.dumps(res, indent=2))


def cmd_status(args):
    now = queue.utcnow()
    for entry in queue.all_entries(day=_day(args).isoformat()):
        issues = len((entry.get("qa") or {}).get("issues", []))
        state, reasons = hygiene.review_state(entry, now) if entry["status"] in {"approved", "draft"} else ("", [])
        note = f"  {state}" + (f": {reasons[0]}" if reasons else "") if state else ""
        print(f"{entry['id']:<22} {entry.get('scheduled_at', '2026-10-12T00:00:00Z')[11:16]}Z {entry.get('category', 'General'):<14} {entry['status']:<10} issues={issues}{note}")

def cmd_doctor(args):
    print("\n".join(hygiene.daemon_report()))
    if args.fix:
        print(json.dumps(hygiene.repair(dry_run=args.dry_run), indent=2))
    for offset in range(args.days):
        day = _day(args) + timedelta(days=offset)
        print(f"\n== {day} ==")
        cmd_status(argparse.Namespace(date=day.isoformat()))

def cmd_cmo_review(args):
    from agents.cmo import CmoAgent
    now = datetime.combine(_day(args), queue.utcnow().timetz()) if getattr(args, "date", None) else queue.utcnow()
    for decision in CmoAgent().release_day(now, dry_run=args.dry_run):
        print(f"{decision['id']:<22} {decision['decision']:<14}" + ("  " + "; ".join(decision["reasons"]) if decision["reasons"] else ""))

def cmd_review(args):
    start = _day(args)
    out = Path(__file__).resolve().parent / "state" / "review" / f"{start}.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    page, ready = review.build(out.parent, start, args.days)
    out.write_text(page)
    print(f"Review sheet: {out}")
    print(f"{len(ready)} draft(s) ready for a person to approve" + (f":\n  python3 marketing/content-ops/daily.py approve {' '.join(ready)}" if ready else "."))

def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    for name, fn in (("plan", cmd_plan), ("briefs", cmd_briefs), ("write", cmd_write), ("qa", cmd_qa), ("status", cmd_status), ("render", cmd_render), ("stage", cmd_stage), ("publish", cmd_publish), ("cmo-report", cmd_cmo_report)):
        p = sub.add_parser(name); p.add_argument("--date"); p.set_defaults(run=fn)
        if name == "plan": p.add_argument("--days", type=int, default=1)
        if name == "publish":
            p.add_argument("--dry-run", action="store_true")
            p.add_argument("--id")
            p.add_argument("--limit", type=int, default=None)
    p_x = sub.add_parser("publish-x")
    p_x.add_argument("--date")
    p_x.add_argument("--id")
    p_x.add_argument("--dry-run", action="store_true")
    p_x.add_argument("--due-only", action="store_true")
    p_x.add_argument("--all-approved", action="store_true", help="Explicitly dispatch future approved entries as well")
    p_x.add_argument("--limit", type=int, default=None)
    p_x.set_defaults(run=cmd_publish_x)
    p_intel = sub.add_parser("intel", help="Refresh read-only keyword, news, competitor, and video discovery")
    p_intel.add_argument("--gsc-csv")
    p_intel.add_argument("--vidiq-csv")
    p_intel.add_argument("--offline", action="store_true")
    p_intel.set_defaults(run=cmd_intel)
    p_clean = sub.add_parser("clean-media")
    p_clean.add_argument("--dry-run", action="store_true")
    p_clean.set_defaults(run=cmd_clean_media)
    p_cmo = sub.add_parser("cmo-morning-routine")
    p_cmo.add_argument("--date")
    p_cmo.add_argument("--force", action="store_true")
    p_cmo.set_defaults(run=cmd_cmo_morning_routine)
    p = sub.add_parser("submit"); p.add_argument("id"); p.add_argument("file"); p.set_defaults(run=cmd_submit)
    for name in ("approve", "reject"):
        p = sub.add_parser(name); p.add_argument("ids", nargs="+"); p.add_argument("--by", help="reviewer name recorded on the approval"); p.set_defaults(run=cmd_decide)
    p_doctor = sub.add_parser("doctor", help="Check the daemon and every draft; --fix archives legacy entries and re-renders drafts")
    p_doctor.add_argument("--date"); p_doctor.add_argument("--days", type=int, default=2)
    p_doctor.add_argument("--fix", action="store_true"); p_doctor.add_argument("--dry-run", action="store_true")
    p_doctor.set_defaults(run=cmd_doctor)
    p_health = sub.add_parser("health", help="Full content-engine health report (platforms, catalog, queue, disk, errors)")
    p_health.set_defaults(run=cmd_health)
    p_cmo_review = sub.add_parser("cmo-review", help="Run the CMO release review (approves or refuses drafts)")
    p_cmo_review.add_argument("--date"); p_cmo_review.add_argument("--dry-run", action="store_true")
    p_cmo_review.set_defaults(run=cmd_cmo_review)
    p_review = sub.add_parser("review", help="Write an HTML review sheet of unpublished drafts")
    p_review.add_argument("--date"); p_review.add_argument("--days", type=int, default=2)
    p_review.set_defaults(run=cmd_review)

    p_yt_auth = sub.add_parser("youtube-auth", help="Authenticate with YouTube Data & Analytics API via OAuth 2.0")
    p_yt_auth.add_argument("--code", help="Authorization code received from Google consent screen")
    p_yt_auth.add_argument("--local", action="store_true", help="Launch local temporary webserver on localhost:8080 to auto-capture redirect")
    p_yt_auth.add_argument("--port", type=int, default=8080, help="Local redirect port (default: 8080)")
    p_yt_auth.add_argument("--status", action="store_true", help="Display current YouTube authentication status")
    p_yt_auth.set_defaults(run=cmd_youtube_auth)

    p_yt_upload = sub.add_parser("youtube-upload", help="Autopost a YouTube Short or Long video via resumable upload")
    p_yt_upload.add_argument("-f", "--file", required=True, help="Path to the video file (.mp4, .mov)")
    p_yt_upload.add_argument("-t", "--title", required=True, help="Video title")
    p_yt_upload.add_argument("-d", "--description", default="", help="Video description")
    p_yt_upload.add_argument("--tags", help="Comma-separated tags (e.g. 'chess,blitz,tactics')")
    p_yt_upload.add_argument("--short", action="store_true", help="Flag as YouTube Short (ensures #Shorts formatting)")
    p_yt_upload.add_argument("--privacy", default="public", choices=["public", "unlisted", "private"], help="Privacy status")
    p_yt_upload.add_argument("--category", default="20", help="YouTube Category ID (default: 20 Gaming)")
    p_yt_upload.add_argument("--thumbnail", help="Path to custom thumbnail image (JPEG/PNG, long videos)")
    p_yt_upload.add_argument("--publish-at", help="Scheduled publish time in UTC ISO 8601 (privacy set to private until then)")
    p_yt_upload.add_argument("--dry-run", action="store_true", help="Validate video file and metadata without uploading")
    p_yt_upload.set_defaults(run=cmd_youtube_upload)

    p_yt_analytics = sub.add_parser("youtube-analytics", help="Fetch YouTube channel performance and top video analytics")
    p_yt_analytics.add_argument("--days", type=int, default=28, help="Period in days (default: 28)")
    p_yt_analytics.set_defaults(run=cmd_youtube_analytics)

    p_pub_yt = sub.add_parser("publish-youtube", help="Dispatch due approved YouTube queue entries")
    p_pub_yt.add_argument("--date")
    p_pub_yt.add_argument("--id", help="Specific queue entry ID to publish")
    p_pub_yt.add_argument("--dry-run", action="store_true")
    p_pub_yt.add_argument("--force", action="store_true", help="Ignore scheduled_at window check")
    p_pub_yt.add_argument("--limit", type=int, default=1)
    p_pub_yt.set_defaults(run=cmd_publish_youtube)

    p_yt_render = sub.add_parser("youtube-render", help="Render an Obsidian Chess YouTube Short with voiceover, subtitles, and beat")
    p_yt_render.add_argument("--idea", help="Specific idea_bank ID (e.g. legals-mate, anastasia-mate, kramnik-blunder-mate)")
    p_yt_render.add_argument("--upload", action="store_true", help="Upload rendered Short immediately to YouTube")
    p_yt_render.add_argument("--privacy", default="public", choices=["public", "unlisted", "private"])
    p_yt_render.add_argument("--dry-run", action="store_true")
    p_yt_render.set_defaults(run=cmd_youtube_render)

    p_meta_auth = sub.add_parser("meta-auth", help="Authenticate Meta Graph API for Facebook Page & Instagram")
    p_meta_auth.add_argument("--local", action="store_true", help="Launch local HTTP server on localhost:<port>/callback")
    p_meta_auth.add_argument("--port", type=int, default=8080, help="Local redirect port (default: 8080)")
    p_meta_auth.add_argument("--code", help="OAuth authorization code from Facebook Login redirect")
    p_meta_auth.add_argument("--exchange-token", help="Bootstrap Page + IG tokens from a User Access Token")
    p_meta_auth.add_argument("--page-id", help="Specific Facebook Page ID to select (overrides auto-selection)")
    p_meta_auth.add_argument("--include-messaging", action="store_true", help="Include Messenger & Instagram DM scopes")
    p_meta_auth.add_argument("--status", action="store_true", help="Display current Meta Graph authentication status")
    p_meta_auth.set_defaults(run=cmd_meta_auth)

    p_meta_post = sub.add_parser("meta-post", help="Autopost to Facebook Page, Instagram, or both")
    p_meta_post.add_argument("--platform", default="both", choices=["facebook", "instagram", "both"], help="Target platform")
    p_meta_post.add_argument("--text", default="", help="Post message / caption")
    p_meta_post.add_argument("--image", help="Public HTTPS image URL or local path (FB supports local; IG requires HTTPS URL)")
    p_meta_post.add_argument("--video", help="Video URL or local path (.mp4/.mov)")
    p_meta_post.add_argument("--carousel", help="Comma-separated image/video URLs (2-10 items)")
    p_meta_post.add_argument("--reel", action="store_true", help="Publish video as an Instagram Reel")
    p_meta_post.add_argument("--story", action="store_true", help="Publish media as an Instagram Story")
    p_meta_post.add_argument("--link", help="Optional link URL for Facebook text posts")
    p_meta_post.add_argument("--publish-at", help="Facebook scheduled publish time (ISO 8601 UTC or Unix timestamp)")
    p_meta_post.add_argument("--dry-run", action="store_true", help="Validate payload and media without publishing")
    p_meta_post.set_defaults(run=cmd_meta_post)

    p_meta_analytics = sub.add_parser("meta-analytics", help="Fetch Facebook Page and Instagram Business analytics")
    p_meta_analytics.add_argument("--days", type=int, default=28, help="Period in days (default: 28)")
    p_meta_analytics.set_defaults(run=cmd_meta_analytics)

    p_meta_comm = sub.add_parser("meta-community", help="Manage Facebook Page & Instagram comments, spam, and DMs")
    p_meta_comm.add_argument(
        "--action",
        required=True,
        choices=["inbox", "reply", "hide", "unhide", "delete", "messages", "send-dm", "moderate-spam"],
        help="Community action to run",
    )
    p_meta_comm.add_argument("--platform", default="both", choices=["facebook", "instagram", "both"], help="Target platform")
    p_meta_comm.add_argument("--comment-id", help="Comment ID for reply/hide/unhide/delete")
    p_meta_comm.add_argument("--recipient-id", help="Recipient PSID/IGSID for send-dm")
    p_meta_comm.add_argument("--message", help="Reply or DM message text")
    p_meta_comm.add_argument("--limit", type=int, default=10, help="Number of recent posts/media/threads to inspect")
    p_meta_comm.add_argument("--include-replied", action="store_true", help="Include comments already replied to")
    p_meta_comm.add_argument("--dry-run", action="store_true", help="Preview action without mutating Meta state")
    p_meta_comm.set_defaults(run=cmd_meta_community)
    args = parser.parse_args(); args.run(args)

if __name__ == "__main__":
    main()
