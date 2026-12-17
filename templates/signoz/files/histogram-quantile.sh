(
    target=/var/lib/clickhouse/user_scripts/histogramQuantile
    [ -x "$target" ] && exit 0
    case "$(uname -m)" in
        x86_64) arch=amd64 sum=33997073eb6d82b7be4f27f9fc8ec9e28a395e0f20674d5d54bb2fa28a75488d ;;
        aarch64) arch=arm64 sum=e5605ebffa82a450ebbcdf6cf19dad546e1e40d52dbf3e03cfd2d2d5b7394211 ;;
        *) echo "histogramQuantile has no build for $(uname -m)" >&2; exit 1 ;;
    esac
    tmp=$(mktemp -d)
    wget -q -O "$tmp/hq.tar.gz" "https://github.com/SigNoz/signoz/releases/download/histogram-quantile%2Fv0.0.1/histogram-quantile_linux_${arch}.tar.gz"
    echo "$sum  $tmp/hq.tar.gz" | sha256sum -c -
    tar -xzf "$tmp/hq.tar.gz" -C "$tmp" histogram-quantile
    mkdir -p "$(dirname "$target")"
    install -m 755 "$tmp/histogram-quantile" "$target"
    rm -rf "$tmp"
)
