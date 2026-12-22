// Which origins may show this site inside a frame (clickjacking protection).
//
// The Comwit console shows a project's live site inside its project overview, so
// a deployed site may be framed by itself and by that one origin. Every other
// origin stays refused. Never widen this to `*`; remove the console origin if the
// site is not managed there.
export const COMWIT_CONSOLE_ORIGIN = "https://comwit.io";

const CONTENT_SECURITY_POLICY = "Content-Security-Policy";

/**
 * Header rules for `headers()` in next.config.ts.
 *
 * @param {object} options
 * @param {boolean} options.development `next dev`: no rule, so preview hosts can embed the dev server.
 * @param {readonly string[]} options.selfOnlyPaths Path prefixes that only the site itself may frame.
 */
export function frameHeaderRules({ development, selfOnlyPaths }) {
  if (development) return [];

  return [
    {
      source: "/:path*",
      // No X-Frame-Options here: it has no allow-list (only DENY and SAMEORIGIN
      // work in current browsers), so wherever it is still read on its own,
      // SAMEORIGIN would refuse the console that frame-ancestors lets in.
      headers: [
        { key: CONTENT_SECURITY_POLICY, value: `frame-ancestors 'self' ${COMWIT_CONSOLE_ORIGIN}` },
      ],
    },
    // Keep these after the site-wide rule: when two rules set the same header
    // for a path, the later one replaces the earlier one.
    ...selfOnlyPaths.flatMap(pathSources).map((source) => ({
      source,
      headers: [
        { key: CONTENT_SECURITY_POLICY, value: "frame-ancestors 'self'" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
      ],
    })),
  ];
}

// A rule is matched against the request path as the browser sends it, so a path
// outside ASCII (the default admin path) needs its percent-encoded form. The
// written form stays for a runtime that decodes the path first.
function pathSources(path) {
  return [...new Set([path, encodeURI(path)])].map((prefix) => `${prefix}/:path*`);
}
