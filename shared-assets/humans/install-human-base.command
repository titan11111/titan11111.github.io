#!/bin/bash
# macOS Bash 3.2 compatible; installs a checked snapshot, never edits existing assets.
set -euo pipefail

titan_archive_root="$HOME/Desktop/ゲームアーカイブ"
titan_local_archive=''
titan_open_finder=1
titan_stage=''
titan_source_commit='70212c4b1de70c10d5523d4d5b07bfd976e96111'
titan_zip_sha='6dbccb82d26e96c7cdb65312e102acba123eaef0b63d974197f6f86954e8fbd8'
titan_zip_url="https://raw.githubusercontent.com/titan11111/titan11111.github.io/$titan_source_commit/shared-assets/humans/titan-human-v1/titan-human-base-v1.zip"

titan_fail() { printf '\n停止: %s\n' "$*" >&2; exit 1; }
titan_cleanup() {
    if [ -n "$titan_stage" ] && [ -d "$titan_stage" ]; then
        rm -rf -- "$titan_stage"
    fi
}
trap titan_cleanup EXIT

while [ "$#" -gt 0 ]; do
    case "$1" in
        --archive-root)
            [ "$#" -ge 2 ] || titan_fail '--archive-root の後に保存先を指定してください。'
            titan_archive_root="$2"; shift 2 ;;
        --archive)
            [ "$#" -ge 2 ] || titan_fail '--archive の後にZIPを指定してください。'
            titan_local_archive="$2"; shift 2 ;;
        --no-open) titan_open_finder=0; shift ;;
        --help)
            printf '%s\n' '使用法: bash install-human-base.command [--archive-root ゲームアーカイブの場所] [--archive ZIP] [--no-open]'
            exit 0 ;;
        *) titan_fail "不明なオプション: $1" ;;
    esac
done

[ -n "$titan_archive_root" ] || titan_fail '保存先が空です。'
case "$titan_archive_root" in /*) ;; *) titan_fail '保存先は / で始まるフルパスで指定してください。' ;; esac
command -v shasum >/dev/null 2>&1 || titan_fail 'shasum コマンドが見つかりません。'
titan_parent="$titan_archive_root/共通素材/人体"
titan_target="$titan_parent/titan-human-v1"
mkdir -p "$titan_parent"
titan_stage=$(mktemp -d "$titan_parent/.titan-human-install.XXXXXX")

# Expected bytes come from the verified v1 manifest, not from an unverified download.
cat > "$titan_stage/SHA256SUMS" <<'TITAN_HASHES'
bf81daf65ff70287d7293f9f8f2b8488b915d185eae5706ac762baf015f03013  AGENTS.md
239e77c2ff6e7aad5a96f6fa9c609fc48e699a753b6926f830fd555f6debfe43  HUMAN-MOTION-NOTES.md
e5238783a4cb07163c3468cffc0af3a0fb1fc17986deada6a6c64b2139b3926c  README.md
dd16c268edcab8f04bda4fa75973cc17126372e1a5443f6baca1e04ea4b96086  append-validation.json
0947676ec8b2354eb02c76687fdc78fd9f1e88d225db19db9adaa84d9454a85f  motion.mp4
efa5e1c2e3089d2f2a82163ea76fe6d586c3d41ead93c1e7d07b334a51b50b9b  preview.png
3daefe24ccd9a2e3f529cfca6c6e0cc257173b217a3c14c82b3b23ceeac1c1aa  scripts/build_human.py
4e4419386720ff7a8b8d4bd3d20116a0f19e0f34ca6a4522cb162aba8ee6005e  scripts/prepare_reusable_human.py
4c9ff2b94973dc041e7d0424c0d45d96377df144dcbdd532d06c3cf0fbf02d84  scripts/render_motion.py
c43f159c308e9e2c7205d7c146421b13473c04278160e900cb25d215a266bdf6  scripts/validate_render.py
8a83bf577ecf3ff1b7bbb172d3d8cf328e48a5e84b92619ba05749ae1c25101d  titan-human.blend
91f87899fa0ef8b429d48139a66dc93bacae6dc7c2392da77f1fd369fed1fe74  validation.json
72f392cf1e1d40431aebfc1c7c4a411ec2ec5c06be3462e91e55964fbaa94997  manifest.json
TITAN_HASHES

titan_verify() {
    (cd "$1" && shasum -a 256 -c "$titan_stage/SHA256SUMS") > "$titan_stage/verify.log" 2>&1
}

if [ -e "$titan_target" ] || [ -L "$titan_target" ]; then
    [ -d "$titan_target" ] && [ ! -L "$titan_target" ] || titan_fail "保存先が通常のフォルダではありません: $titan_target"
    if titan_verify "$titan_target"; then
        printf '%s\n' '人体ベースは保存済みです。原本13ファイルの一致を確認しました。'
    else
        titan_fail "保存済みの人体ベースに変更または不足があります。上書きせず停止しました。別の --archive-root を指定するか、変更したファイルを作品側へ退避してください。場所: $titan_target"
    fi
else
    if [ -n "$titan_local_archive" ]; then
        [ -f "$titan_local_archive" ] || titan_fail "ZIPがありません: $titan_local_archive"
        cp "$titan_local_archive" "$titan_stage/human.zip"
    else
        command -v curl >/dev/null 2>&1 || titan_fail 'curl コマンドが見つかりません。'
        printf '%s\n' 'GitHubから人体ベース一式を取得しています。'
        curl --fail --location --show-error --retry 2 --connect-timeout 20 --max-time 180 \
            "$titan_zip_url" --output "$titan_stage/human.zip"
    fi
    titan_actual_sha=$(shasum -a 256 "$titan_stage/human.zip")
    titan_actual_sha=${titan_actual_sha%% *}
    [ "$titan_actual_sha" = "$titan_zip_sha" ] || titan_fail 'ZIPの内容が確認済みの原本と一致しません。配置せず停止しました。'
    mkdir "$titan_stage/unpacked"
    if command -v ditto >/dev/null 2>&1; then
        ditto -x -k "$titan_stage/human.zip" "$titan_stage/unpacked"
    elif command -v unzip >/dev/null 2>&1; then
        unzip -q "$titan_stage/human.zip" -d "$titan_stage/unpacked"
    else
        titan_fail 'ZIPを展開するコマンドが見つかりません。'
    fi
    titan_source="$titan_stage/unpacked/titan-human-v1"
    [ -d "$titan_source" ] || titan_fail 'ZIP内に人体ベースのフォルダがありません。'
    titan_verify "$titan_source" || titan_fail '展開したファイルの確認に失敗しました。'
    [ ! -e "$titan_target" ] && [ ! -L "$titan_target" ] || titan_fail '作業中に保存先が作られたため、上書きせず停止しました。'
    mv "$titan_source" "$titan_target"
    printf '%s\n' '人体ベースを保存しました。原本13ファイルの一致を確認しました。'
fi

# Convenience files are added only if their names are unused.
titan_launcher="$titan_parent/人体ベースを開く.command"
if [ ! -e "$titan_launcher" ] && [ ! -L "$titan_launcher" ]; then
    cat > "$titan_launcher" <<'TITAN_LAUNCH'
#!/bin/bash
set -eu
titan_here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
open "$titan_here/titan-human-v1/titan-human.blend"
TITAN_LAUNCH
    chmod 755 "$titan_launcher"
fi

titan_guide="$titan_parent/人体ベースの使い方.md"
if [ ! -e "$titan_guide" ] && [ ! -L "$titan_guide" ]; then
    {
        printf '# 人体ベースの取り出し方\n\n'
        printf '人体モデル: %s/titan-human.blend\n\n' "$titan_target"
        printf '%s\n\n' 'Blenderで新しい作品を開き、ファイル → アペンド → titan-human.blend → Collection → TITAN_Human_Base を選びます。'
        printf '%s\n\n' '「人体ベースを開く.command」をダブルクリックすると、関連付けされたアプリで模型を開きます。Blenderが未導入なら、先にBlenderを用意してください。'
        printf '%s\n\n' '制作するときは原本を上書きせず、作品フォルダに別名で保存してください。'
        printf '%s\n\n' '次のAIには「下記GitHubの人体ベースから人物を作って。READMEと制作メモを確認し、原本は残して」と、このURLを渡してください。'
        printf '%s\n\n' 'https://github.com/titan11111/titan11111.github.io/tree/main/shared-assets/humans/titan-human-v1'
        printf '%s\n' 'これは必要なときに取得するローカルコピーです。バックグラウンドの自動同期は設定していません。'
    } > "$titan_guide"
fi

titan_receipt="$titan_parent/人体ベースの保存確認.txt"
if [ ! -e "$titan_receipt" ] && [ ! -L "$titan_receipt" ]; then
    {
        printf 'asset_id=titan-human-v1\nsource_commit=%s\n' "$titan_source_commit"
        printf 'verified_files=13\narchive_sha256=%s\n' "$titan_zip_sha"
        printf 'local_directory=%s\n' "$titan_target"
        printf 'checked_at=%s\n' "$(date '+%Y-%m-%dT%H:%M:%S%z')"
    } > "$titan_receipt"
fi

printf '\n完了: %s\n' "$titan_target"
printf '%s\n' '「人体ベースを開く.command」から模型を開けます。'
if [ "$titan_open_finder" -eq 1 ] && [ "$(uname -s)" = Darwin ]; then
    open "$titan_parent" || printf '%s\n' 'Finderを開けなかったため、上記の保存先を手動で開いてください。'
fi
