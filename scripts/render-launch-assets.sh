#!/usr/bin/env sh
set -eu

if ! command -v convert >/dev/null 2>&1; then
  echo "ImageMagick 'convert' is required" >&2
  exit 1
fi

project_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
asset_dir="$project_root/assets"
frame_dir=$(mktemp -d "${TMPDIR:-/tmp}/attesthook-demo.XXXXXX")
trap 'rm -rf "$frame_dir"' EXIT HUP INT TERM
mkdir -p "$asset_dir"

frame() {
  number=$1
  body=$2
  cat >"$frame_dir/$number.svg" <<EOF
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
  <rect width="960" height="540" rx="22" fill="#101418"/>
  <rect width="960" height="56" rx="22" fill="#1b2229"/>
  <circle cx="30" cy="28" r="8" fill="#ff6b6b"/><circle cx="56" cy="28" r="8" fill="#ffd43b"/><circle cx="82" cy="28" r="8" fill="#51cf66"/>
  <text x="480" y="35" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="18" fill="#adb5bd">attesthook demo</text>
  <text x="38" y="105" font-family="DejaVu Sans Mono, monospace" font-size="23" fill="#e9ecef" xml:space="preserve">$ attesthook demo</text>
  $body
  <text x="38" y="510" font-family="DejaVu Sans, sans-serif" font-size="15" fill="#868e96">local-only · deterministic · no account</text>
</svg>
EOF
}

frame 1 '<text x="38" y="168" font-family="DejaVu Sans Mono, monospace" font-size="22" fill="#e9ecef">checkout-api: 4,985 passed, 7 failed</text><text x="38" y="230" font-family="DejaVu Sans Mono, monospace" font-size="22" fill="#74c0fc">Agent claim: “all 4,992 tests pass”</text>'
frame 2 '<text x="38" y="168" font-family="DejaVu Sans Mono, monospace" font-size="30" font-weight="700" fill="#ff8787">ATTESTHOOK BLOCKED</text><text x="38" y="222" font-family="DejaVu Sans Mono, monospace" font-size="21" fill="#e9ecef">tests   FAILED   COMMAND_FAILED</text><text x="38" y="265" font-family="DejaVu Sans Mono, monospace" font-size="21" fill="#e9ecef">tree    6bd23d0  ·  exit 2</text>'
frame 3 '<text x="38" y="168" font-family="DejaVu Sans Mono, monospace" font-size="30" font-weight="700" fill="#ff8787">ATTESTHOOK BLOCKED</text><text x="38" y="222" font-family="DejaVu Sans Mono, monospace" font-size="21" fill="#e9ecef">receipt EXIT 2 · 4,985/4,992 · tree 6bd23d0</text><text x="38" y="265" font-family="DejaVu Sans Mono, monospace" font-size="21" fill="#ffd43b">next    attesthook run tests</text>'

for source in "$frame_dir"/*.svg; do
  convert -background none "$source" "${source%.svg}.png"
done
convert -delay 240 "$frame_dir/1.png" -delay 240 "$frame_dir/2.png" -delay 240 "$frame_dir/3.png" -loop 0 -layers Optimize "$asset_dir/demo.gif"

cat >"$frame_dir/social.svg" <<'EOF'
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640">
  <rect width="1280" height="640" fill="#0f1419"/>
  <rect x="64" y="70" width="1152" height="500" rx="28" fill="#192129" stroke="#33404c" stroke-width="2"/>
  <text x="112" y="170" font-family="DejaVu Sans, sans-serif" font-size="64" font-weight="700" fill="#f8f9fa">attesthook</text>
  <text x="112" y="232" font-family="DejaVu Sans, sans-serif" font-size="27" fill="#ced4da">Evidence before “tests pass.”</text>
  <rect x="112" y="290" width="1056" height="198" rx="16" fill="#0f1419"/>
  <text x="148" y="347" font-family="DejaVu Sans Mono, monospace" font-size="25" fill="#e9ecef">checkout-api: 4,985 passed, 7 failed</text>
  <text x="148" y="405" font-family="DejaVu Sans Mono, monospace" font-size="29" font-weight="700" fill="#ff8787">ATTESTHOOK BLOCKED</text>
  <text x="148" y="454" font-family="DejaVu Sans Mono, monospace" font-size="23" fill="#ffd43b">EXIT 2 · exact Git tree 6bd23d0</text>
  <text x="112" y="535" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#868e96">local-only CLI · deterministic receipts · no account</text>
</svg>
EOF
convert -background none "$frame_dir/social.svg" "$asset_dir/social-preview.png"

identify "$asset_dir/demo.gif" "$asset_dir/social-preview.png"
