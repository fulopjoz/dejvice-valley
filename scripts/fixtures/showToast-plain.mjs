// Fixture: plain non-literal-but-plain-literal case — the F1 depth-accounting
// regression. The reviewer's isolated probe must fail with exit 1 and name
// its sentinel; if this file ever passes, the scanner's arg splitting is
// broken again.
showToast('UNKEYED_PROBE_SENTINEL_A');
