// pinkmane.site/privacy : what the site keeps about you, in plain words.

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PRIVACY · PINKMANE",
  description: "What pinkmane.site keeps when you log in, and how to delete it.",
};

const box: React.CSSProperties = { maxWidth: 680, margin: "0 auto", padding: "40px 20px 80px", fontFamily: "ui-monospace, monospace", color: "#ece6ff", lineHeight: 1.7, fontSize: 14 };
const h: React.CSSProperties = { color: "#ff46c8", fontSize: 16, margin: "28px 0 8px", letterSpacing: 1 };

export default function PrivacyPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#12041c" }}>
      <div style={box}>
        <h1 style={{ color: "#ff8ce0", fontSize: 22, letterSpacing: 2 }}>PRIVACY</h1>
        <p>You can play everything on pinkmane.site as a guest, without an account. Logging in is optional.</p>

        <h2 style={h}>IF YOU LOG IN WITH DISCORD</h2>
        <p>The site asks Discord only for who you are. It keeps:</p>
        <ul>
          <li>your Discord account number and your Discord display name;</li>
          <li>what you save in PINKMANE WORLD: your character&apos;s look, your nickname and your reward orb;</li>
          <li>when the account was made and last used.</li>
        </ul>
        <p>It does not ask for or keep your email, your password, your friends, your servers or your messages.</p>

        <h2 style={h}>IF YOU LOG IN WITH (OR CONNECT) SOUNDCLOUD</h2>
        <p>The site keeps:</p>
        <ul>
          <li>your SoundCloud account number and your SoundCloud username;</li>
          <li>a SoundCloud access pass, used only when you press <b>♥ LIKE</b> on one of PINKMANE&apos;s songs, to like that song for you.</li>
        </ul>
        <p>It never likes, follows, posts or changes anything on your SoundCloud unless you press ♥ LIKE. Connecting SoundCloud unlocks the headphones in PINKMANE WORLD; nothing is given for liking or following.</p>
        <p>Press <b>DISCONNECT</b> next to SoundCloud on the start screen to throw the pass away.</p>

        <h2 style={h}>THE LOGIN COOKIE</h2>
        <p>One small cookie keeps you logged in for 90 days on the browser you used. Logging out removes it.</p>

        <h2 style={h}>WHO SEES IT</h2>
        <p>Other players see your nickname and your character, like any player. Your Discord or SoundCloud name and account number are not shown to them. Nothing is sold or shared for advertising.</p>

        <h2 style={h}>DELETE IT</h2>
        <p>
          In PINKMANE WORLD, open the start screen and press <b>DELETE MY ACCOUNT</b>. That removes the account and everything saved on it straight away. You can also remove the site from your Discord settings under
          Authorized Apps, and from your SoundCloud settings under Connected apps.
        </p>

        <h2 style={h}>QUESTIONS</h2>
        <p>Message PINKMANE on the socials linked on the home page.</p>

        <p style={{ marginTop: 32 }}>
          <a href="/" style={{ color: "#3ce8f0" }}>
            ← BACK TO PINKMANE.SITE
          </a>
        </p>
      </div>
    </main>
  );
}
