#!/bin/sh
set -eu
cd /workspace/builds/questlog
echo "=== QuestLog publish (shop untouched, no second repos, leave 5173) ==="
rm -rf .vercel
if [ -d .git ] && git remote get-url origin 2>/dev/null | grep -Eq 'charcard|promiselog|lifevault|civicdrill|microcard|prooflog'; then
  echo 'ERROR: origin points at another product' >&2
  rm -rf .git
fi
grep -q dist-pages .gitignore || printf '\ndist-pages\ntokens\n.wrangler\n.vercel\n' >> .gitignore
./node_modules/.bin/vite build
cp -f public/favicon.svg dist/favicon.svg
test -f public/apple-touch-icon.png && cp -f public/apple-touch-icon.png dist/apple-touch-icon.png || true
python3 -c 'from pathlib import Path; Path("wrangler.jsonc").write_text("{\n  \"name\": \"questlog\",\n  \"account_id\": \"c9ecd43e5e7edfb300f05096b7966e06\",\n  \"compatibility_date\": \"2026-08-26\",\n  \"workers_dev\": true,\n  \"assets\": { \"directory\": \"./dist\", \"not_found_handling\": \"single-page-application\" },\n  \"routes\": [{ \"pattern\": \"quest.premiumrewards.vip/*\", \"zone_name\": \"premiumrewards.vip\" }]\n}\n")'
EMAIL=$(sed -n '1p' /home/box/cf.global.token)
KEY=$(sed -n '2p' /home/box/cf.global.token)
export CLOUDFLARE_EMAIL="$EMAIL"
export CLOUDFLARE_API_KEY="$KEY"
export CLOUDFLARE_ACCOUNT_ID=c9ecd43e5e7edfb300f05096b7966e06
npx --yes wrangler@3.114.15 deploy
echo "=== worker hosts ==="
curl -sS -o /dev/null -w 'worker %{http_code}\n' --max-time 12 -A 'MoneyMaker/1.0' https://questlog.audiemedhurstcre.workers.dev/
curl -sS -o /dev/null -w 'wfav %{http_code} %{size_download}\n' --max-time 12 -A 'MoneyMaker/1.0' https://questlog.audiemedhurstcre.workers.dev/favicon.svg
curl -sS -4 --resolve quest.premiumrewards.vip:443:104.21.18.200 -o /dev/null -w 'host %{http_code}\n' --max-time 12 -A 'MoneyMaker/1.0' https://quest.premiumrewards.vip/
curl -sS -o /dev/null -w 'api %{http_code}\n' --max-time 10 -A 'MoneyMaker/1.0' https://api.premiumrewards.vip/fx
curl -sS -o /dev/null -w 'charcard %{http_code}\n' --max-time 10 -A 'MoneyMaker/1.0' https://charcard.audiemedhurstcre.workers.dev/
echo "=== GitHub Pages ==="
./node_modules/.bin/vite build --base /questlog/ --outDir dist-pages
cp -f public/favicon.svg dist-pages/favicon.svg
test -f public/apple-touch-icon.png && cp -f public/apple-touch-icon.png dist-pages/apple-touch-icon.png || true
grep -E 'questlog/assets|/assets' dist/index.html dist-pages/index.html
wc -c public/favicon.svg dist/favicon.svg dist-pages/favicon.svg
git init -b main
git -c user.name='Audie-glitch' -c user.email='Audie-glitch@users.noreply.github.com' add .
git -c user.name='Audie-glitch' -c user.email='Audie-glitch@users.noreply.github.com' commit -m "Initial public source for QuestLog."
export GH_TOKEN="$(sed -n '2p' /home/box/gh)"
gh api repos/Audie-glitch/questlog --jq .html_url 2>/dev/null || gh repo create Audie-glitch/questlog --public --source=. --remote=origin --description "QuestLog"
git remote remove origin 2>/dev/null || true
git remote add origin https://github.com/Audie-glitch/questlog.git
if git remote get-url origin | grep -Eq 'charcard|promiselog|lifevault|prooflog'; then
  echo 'ERROR: origin is another product' >&2
  exit 1
fi
printf '%s\n' '#!/bin/sh' 'case "$1" in' '  *Username*) echo x-access-token ;;' '  *Password*) sed -n "2p" /home/box/gh ;;' 'esac' > /tmp/gh-askpass.sh
chmod 700 /tmp/gh-askpass.sh
export GIT_ASKPASS=/tmp/gh-askpass.sh
export GIT_TERMINAL_PROMPT=0
git -c credential.helper= push -u origin main
rm -rf /tmp/questlog-pages
mkdir -p /tmp/questlog-pages
cp -a dist-pages/. /tmp/questlog-pages/
cd /tmp/questlog-pages
git init -b gh-pages
git -c user.name='Audie-glitch' -c user.email='Audie-glitch@users.noreply.github.com' add .
git -c user.name='Audie-glitch' -c user.email='Audie-glitch@users.noreply.github.com' commit -m "QuestLog GitHub Pages"
git remote add origin https://github.com/Audie-glitch/questlog.git
git -c credential.helper= push -f origin gh-pages
gh api -X POST repos/Audie-glitch/questlog/pages -f 'source[branch]=gh-pages' -f 'source[path]=/' || true
gh api repos/Audie-glitch/questlog/pages --jq '{url:.html_url,status:.status}'
echo "=== Vercel ==="
cd /workspace/builds/questlog
rm -rf .vercel
export VERCEL_TOKEN="$(python3 -c 'from pathlib import Path; print(Path("/home/box/vercel").read_text().strip().split(":")[-1])')"
npx --yes vercel@latest --yes --prod --name questlog || echo VERCEL_FAIL
rm -f /tmp/gh-askpass.sh
echo DONE
