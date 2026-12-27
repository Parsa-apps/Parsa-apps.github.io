# Parsa Apps magazine — editorial pipeline

Run `python3 tools/build_magazine.py` after editing `tools/magazine_content.json`, then `python3 tools/test_magazine.py`. The build is static, uses original, AI-assisted editorial cover images and keeps existing product pages and sitemap entries. The three category cover images are reused for future articles (until an editor supplies a new properly licensed image). All article copy must add genuine value. Do not publish medical, developmental diagnoses, fabricated research, manipulative SEO or repetitive filler.

## Server activation (site owner, not root)

```sh
cd /var/www/parsa-apps/site
git pull --ff-only origin main
bash tools/install_magazine_ai.sh
```

The installer requests the Z.ai key locally with hidden input, and checks both models before enabling the user timer. It does not require a new paid service. The user needs current free quota and GitHub write credentials already available to git or GitHub CLI. The scheduler publishes at 09:10 and 19:10 Asia/Tehran, up to **two attempts** per day. Confirm free pricing and disable the timer if terms change: https://docs.z.ai/guides/overview/pricing .

- Writer: GLM-4.7-Flash, reviewer: GLM-4.5-Flash; both currently listed free by Z.ai. No automatic model routing, paid fallback or paid image API. Review score must be at least 90, but independent model checks cannot guarantee truth.
- A curated queue of 60 practical low-risk activity topics is selected deterministically; it stops when exhausted. Add genuinely different subjects to `tools/magazine_topics.json` after editorial review.
- Exact JSON schema, Persian length and duplication checks, and a second-model review must pass before publication. Invalid responses and failed reviews stop immediately; there is no blind retry. The key and drafts are stored privately in `~/.config/parsa-magazine`, never in the web root or repo.
- A detached temporary worktree is used to generate/test the article before a non-forced push. The live checkout is updated only via fast-forward when clean. Existing local edits or branch conflicts halt safely. Site and API are not restarted.
- For a reviewed draft without publication: `python3 tools/magazine_ai.py --draft` (counts toward the daily limit).
- Check: `systemctl --user list-timers parsa-magazine-ai.timer`; logs: `journalctl --user -u parsa-magazine-ai.service -n 35 --no-pager`.
- Start once: `systemctl --user start parsa-magazine-ai.service`. Stop recurrence: `systemctl --user disable --now parsa-magazine-ai.timer`.
- No user secret, model response body or API error body is printed. Never post the private key or state file in chat.
- Qwen/ModelScope integration can be added after confirming a specific model's free quota and Persian quality; do not assume an arbitrary routing endpoint is free.
