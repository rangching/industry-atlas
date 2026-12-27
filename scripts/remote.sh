#!/bin/bash
# 把截圖與檢查派到 M5／M4，都忙或連不上就回本機。用法同 job.sh 但不必給埠：
#   bash scripts/remote.sh near <輸出名> <欄數> .shots/<工作>.json   → .shots/<輸出名>.png 會拉回來
#   bash scripts/remote.sh check [slug…]                             → 結果直接印出，離開碼 0＝全過
# HOSTS="m5" 可限定主機；HOSTS="" 只跑本機。M5 同時 3 件、M4 1 件、本機 1 件，滿了會排隊
cd "$(dirname "$0")/.." || exit 2
LOCK=/tmp/atlas-remote; mkdir -p $LOCK .shots; KEY=$(pwd | cksum | cut -d' ' -f1); mine=
free() { [ -n "$mine" ] && rm -rf "$mine"; mine=; }; trap free EXIT; trap 'exit 130' INT TERM
take() { # 取得槽位；持有者已不在就收回
  for n in $(seq $2); do d=$LOCK/$1.$n; if [ -d $d ] && [ -f $d/pid ] && ! kill -0 "$(cat $d/pid)" 2>/dev/null; then rm -rf $d; fi; if mkdir $d 2>/dev/null; then echo $$ > $d/pid; mine=$d; N=$n; return 0; fi; done; return 1; }
reach() { for a in $1tb $1; do ssh -o BatchMode=yes -o ConnectTimeout=3 $a true 2>/dev/null && { A=$a; return 0; }; done; return 1; }
up=; for h in ${HOSTS-m5 m4}; do reach $h && up="$up $h:$A" || echo "⚠ $h 連不上，略過"; done
for try in $(seq 300); do
  for e in $up; do h=${e%%:*}; A=${e#*:}; take $h $([ $h = m5 ] && echo 3 || echo 1) || continue
    D=atlas-remote.noindex/$KEY-$N; PORT=$((5300 + N)); args=$(printf ' %q' "$@"); s=$(date +%s); echo "→ $h 槽 $N"
    if ssh $A "mkdir -p $D" && rsync -a --delete --exclude /.git --exclude /node_modules/.vite --exclude /node_modules/.vite-temp --exclude /node_modules/.tmp --exclude /dist --exclude '/.shots/*.png' --exclude '/.shots/log-*' --exclude /.claude ./ $A:$D/; then
      ssh -o ServerAliveInterval=15 -o ServerAliveCountMax=4 $A "cd $D && bash scripts/job.sh $PORT$args"; rc=$?
      if [ $rc != 255 ]; then [ "$1" = near ] && [ $rc = 0 ] && { rsync -a "$A:$D/.shots/$2.png" .shots/ || rc=98; }; echo "$h 完成，$(($(date +%s) - s)) 秒，離開碼 $rc"; exit $rc; fi
    fi
    echo "⚠ $h 中斷，換下一台"; free; up=${up/ $e/}
  done
  if [ -z "$up" ]; then take m6 1 && { echo "→ 本機 M6"; bash scripts/job.sh 5311 "$@"; exit $?; }; fi
  sleep 2
done
echo "等不到空槽"; exit 75
