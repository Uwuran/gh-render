#!/usr/bin/env bash
# Render lokal dengan timer — pasangan benchmark untuk workflow GitHub
# Actions (.github/workflows/render.yml). Merender komposisi yang sama,
# spesifikasi final yang sama (H.264, CRF sama, 1080x1920), satu proses
# utuh di mesin lokal ini, lalu mencetak waktu totalnya.
#
# Pakai:
#   ./render-local-timed.sh --composition DemoFinal
#   ./render-local-timed.sh --composition DemoFinal --crf 18 --out hasil.mp4
#
# Baseline acuan: komposisi ~60 detik 1080x1920 30fps ≈ 4 menit di VM ini.
set -euo pipefail

COMPOSITION=""
CRF="18"
OUT=""

while [ $# -gt 0 ]; do
  case "$1" in
    --composition) COMPOSITION="$2"; shift 2 ;;
    --crf) CRF="$2"; shift 2 ;;
    --out) OUT="$2"; shift 2 ;;
    *) echo "Argumen tidak dikenal: $1" >&2; exit 1 ;;
  esac
done

if [ -z "$COMPOSITION" ]; then
  echo "Wajib: --composition <id>" >&2
  exit 1
fi

cd "$(dirname "$0")"

if [ -z "$OUT" ]; then
  OUT="$PWD/out/${COMPOSITION}-local.mp4"
fi
mkdir -p "$(dirname "$OUT")"

echo "Render LOKAL: $COMPOSITION (H.264, CRF $CRF, satu proses utuh)"
START=$(date +%s)
npx remotion render src/index.js "$COMPOSITION" "$OUT" --codec h264 --crf "$CRF"
END=$(date +%s)
echo ""
echo "=== HASIL BENCHMARK LOKAL ==="
echo "File keluaran : $OUT"
echo "TOTAL         : $((END - START)) detik"
