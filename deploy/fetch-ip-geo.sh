#!/usr/bin/env bash
# IP 위치 DB(DB-IP Lite 도시판, CC BY 4.0)를 받아 둠. 관리실 '접속 지역'과 '이상 징후'의 나라, 시도에 씀
# 쓰는 법: deploy/fetch-ip-geo.sh <저장할 폴더>   (deploy.sh 가 파일이 없거나 한 달 넘게 묵었을 때 부름. 로컬은 손으로)
# 매달 초 새 판이 나와서 이번 달 판을 먼저, 아직 없으면 지난달 판을 받음. 실패하면 있던 파일을 그대로 둠
set -euo pipefail

DIR=${1:?저장할 폴더를 넘겨 주세요}
FILE="$DIR/dbip-city-lite.mmdb"
mkdir -p "$DIR"
TMP=$(mktemp "$DIR/.download.XXXXXX")
trap 'rm -f "$TMP" "$TMP.gz"' EXIT

this_month=$(date -u +%Y-%m)
# GNU date(서버)와 BSD date(Mac) 둘 다 받음
last_month=$(date -u -d "$(date -u +%Y-%m-15) -1 month" +%Y-%m 2>/dev/null || date -u -v-1m +%Y-%m)

for month in "$this_month" "$last_month"; do
  url="https://download.db-ip.com/free/dbip-city-lite-$month.mmdb.gz"
  if curl -fsSL --max-time 300 -o "$TMP.gz" "$url" && gunzip -c "$TMP.gz" > "$TMP"; then
    # 너무 작거나 mmdb 끝 표식이 없으면 깨진 파일로 봄
    if [[ $(wc -c < "$TMP") -gt 50000000 ]] && tail -c 131072 "$TMP" | LC_ALL=C grep -aq $'\xab\xcd\xefMaxMind.com'; then
      chmod 644 "$TMP"
      mv -f "$TMP" "$FILE"
      echo "[ip-geo] $month 판을 $FILE 에 받음"
      exit 0
    fi
    echo "[ip-geo] $month 판이 깨져 있어 버림" >&2
  fi
done
echo "[ip-geo] 위치 DB 를 받지 못함. 있던 파일을 그대로 씀" >&2
exit 1
