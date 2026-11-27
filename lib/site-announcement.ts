/** The one announcement shown in the banner above the top bar, to everyone who
 * is signed in. It is fixed here in code: edit the text and redeploy. There is
 * no read or unread, and no way to dismiss it. Set it to `null` to hide the
 * banner. */
export const SITE_ANNOUNCEMENT: {
  /** One short line. On a phone, a line too long to fit scrolls sideways. */
  text: string
  /** Optional link at the end, e.g. to a form or a page in the app. */
  href?: string
  linkLabel?: string
} | null = null
