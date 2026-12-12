// PINKMANE WORLD: the psychedelic island you walk, skate, ride and fly round, with the character creator, online.
// (Built from the standalone world file by the update tool: change it there, not here.)
// startWorld(box, { net }) fills the box with the world; net = the online helper from game/world/online.ts.
/* eslint-disable */
export function startWorld(root, opts = {}) {
  root.classList.add("pw-root");
  root.innerHTML = `<style>
  :root { --pw-font: "Pixelify Sans", monospace; }   /* the blocky pixel font (on the site it comes with the page) */
  .pw-root { margin: 0; height: 100%; background: #000; overflow: hidden; font-family: var(--pw-font, monospace); color: #ffe6f7; }
  #c { position: absolute; inset: 0; margin: auto; width: 100%; height: 100%; object-fit: contain; display: block; }
  #logo { position: absolute; left: 14px; top: 10px; pointer-events: none; z-index: 2; display: flex; flex-direction: row; align-items: center; gap: 10px; }
  #logo img { display: block; height: 78px; width: auto; filter: drop-shadow(0 0 6px rgba(255, 70, 200, 0.8)) drop-shadow(0 0 2px rgba(0, 0, 0, 0.6)); }
  #volBox { pointer-events: auto; display: flex; align-items: center; gap: 6px; background: rgba(20, 8, 30, 0.7); border: 2px solid #ff4fb8; padding: 3px 8px; cursor: pointer; }
  #volBox span { font-size: 14px; user-select: none; } #vol { width: 96px; accent-color: #ff4fb8; cursor: pointer; }
  /* ---- the HOTBAR (always there, bottom middle) and the MENU (H) */
  #bMenu { position: absolute; left: 14px; top: 96px; z-index: 3; font-family: var(--pw-font, monospace); font-weight: bold; font-size: 15px; letter-spacing: 1px; color: #fff; background: rgba(10, 4, 20, 0.85); border: 2px solid #ff46c8; padding: 8px 12px; cursor: pointer; box-shadow: 0 0 10px rgba(255, 70, 200, 0.45); }
  #bMenu.nudge { animation: nudge 1.2s ease-in-out 3; }
  @keyframes nudge { 50% { transform: scale(1.12); box-shadow: 0 0 22px rgba(255, 70, 200, 0.95); } }
  #bMenu kbd, #ui .mh kbd { font-family: var(--pw-font, monospace); font-size: 12px; color: #12041c; background: #ffd84a; border-radius: 3px; padding: 0 5px; margin-left: 5px; }
  #hot { position: absolute; left: 50%; bottom: 12px; transform: translateX(-50%); z-index: 3; display: flex; gap: 6px; padding: 6px; background: rgba(10, 4, 20, 0.72); border: 2px solid rgba(255, 70, 200, 0.6); border-radius: 12px; }
  #hot button, #ui .mgrid button { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-family: var(--pw-font, monospace); font-weight: bold; color: #fff; background: rgba(255, 255, 255, 0.07); border: 2px solid rgba(255, 70, 200, 0.5); border-radius: 9px; cursor: pointer; transition: background 0.15s, transform 0.1s, box-shadow 0.15s; text-shadow: 0 1px 0 #000; }
  #hot button { width: 76px; height: 68px; font-size: 12px; }
  #hot button i, #ui .mgrid button i { font-style: normal; font-size: 26px; line-height: 1.1; }
  #hot button kbd, #ui .mgrid button kbd { position: absolute; right: -5px; top: -7px; min-width: 16px; font-family: var(--pw-font, monospace); font-size: 13px; font-weight: bold; color: #12041c; background: #ffd84a; border-radius: 4px; padding: 0 4px; box-shadow: 0 1px 0 #000; }
  #hot button:hover, #ui .mgrid button:hover { background: rgba(255, 70, 200, 0.28); transform: translateY(-2px); box-shadow: 0 0 12px rgba(255, 70, 200, 0.6); }
  #hot button.on, #ui .mgrid button.on { background: #ff46c8; color: #12041c; text-shadow: none; box-shadow: 0 0 14px rgba(255, 70, 200, 0.85); border-color: #fff; }
  .touch #hot { display: none; }
  @media (max-width: 1080px) { #hot button { width: 58px; height: 56px; font-size: 0; } #hot button i { font-size: 24px; } }
  #ui { position: absolute; left: 12px; top: 140px; z-index: 4; width: 372px; max-height: calc(100% - 238px); overflow-y: auto; font-size: 13px; background: linear-gradient(160deg, rgba(42, 8, 52, 0.95), rgba(10, 4, 20, 0.95)); border: 2px solid #ff46c8; box-shadow: 0 0 24px rgba(255, 70, 200, 0.4); padding: 12px 14px 12px; animation: menuIn 0.22s ease-out; scrollbar-width: thin; }
  @keyframes menuIn { from { opacity: 0; transform: translateX(-14px) scale(0.97); } to { opacity: 1; transform: none; } }
  #ui .mh { display: flex; justify-content: space-between; align-items: center; font-size: 17px; font-weight: bold; letter-spacing: 2px; color: #ff8ce0; text-shadow: 0 0 8px rgba(255, 70, 200, 0.8); margin-bottom: 8px; }
  #ui .mh button { background: rgba(255, 70, 200, 0.2); border: 1px solid #ff46c8; color: #fff; font-family: var(--pw-font, monospace); font-size: 13px; font-weight: bold; letter-spacing: 1px; cursor: pointer; padding: 5px 8px; }
  #ui .mh button:hover { background: #ff46c8; color: #12041c; }
  #ui .mtabs { display: none; gap: 6px; margin-bottom: 10px; } #ui.isBoss .mtabs, #ui.isMod .mtabs { display: flex; }
  #ui .mtabs button { flex: 1; font-family: var(--pw-font, monospace); font-size: 13px; font-weight: bold; letter-spacing: 1px; padding: 8px 4px; color: #fff; background: rgba(255, 255, 255, 0.06); border: 2px solid rgba(60, 232, 240, 0.5); border-radius: 8px; cursor: pointer; }
  #ui .mtabs button.on { background: #3ce8f0; color: #12041c; border-color: #fff; }
  #ui .mpage { display: none; } #ui[data-tab="a"] .mpage[data-page="a"], #ui[data-tab="b"] .mpage[data-page="b"] { display: block; }
  #ui .mmove { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 10px; color: #ffe6f7; line-height: 1.5; margin-bottom: 12px; padding: 8px 10px; background: rgba(0, 0, 0, 0.3); border-radius: 8px; } #ui .mmove b, #ui .mnote b, #ui .mfoot b { color: #12041c; background: #ffd84a; border-radius: 3px; padding: 0 4px; }
  #ui .mgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px 10px; padding-top: 4px; }
  #ui .mgrid button { height: 74px; font-size: 13px; letter-spacing: 0.5px; }
  #ui .mnote { margin-top: 12px; text-align: center; color: #ffe6f7; }
  #ui .boss, #ui .deckonly, #ui .mgrid button.boss, #ui .mgrid button.deckonly { display: none; }
  #ui.isBoss .mgrid button.boss, #ui.isBoss .mgrid button.deckonly, #ui.isMod .mgrid button.deckonly { display: flex; }
  #loopPick { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 45; width: min(420px, 92%); max-height: 80%; overflow-y: auto; box-sizing: border-box; padding: 14px; font-family: var(--pw-font, monospace); color: #fff; background: rgba(14, 4, 26, 0.96); border: 2px solid #ff46c8; box-shadow: 0 0 30px rgba(255, 70, 200, 0.5); }
  #loopPick.hidden { display: none; } #loopPick b { display: block; color: #ffd84a; margin-bottom: 8px; }
  #loopPick button { display: block; width: 100%; margin: 4px 0; padding: 9px; text-align: left; font-family: inherit; font-size: 12px; color: #fff; background: rgba(255, 255, 255, 0.07); border: 2px solid rgba(255, 70, 200, 0.5); cursor: pointer; }
  #loopPick button.on { background: #ff46c8; color: #12041c; } #loopPick i { display: block; font-style: normal; font-size: 10px; color: #9fe8ff; margin: 6px 0; }
  #ui .mgrid button.vdrop.over { background: rgba(255, 70, 200, 0.45); border-style: dashed; }
  #ui .mfoot { margin-top: 10px; text-align: center; font-size: 12px; color: rgba(255, 230, 247, 0.75); }
  #status { color: #9fe8ff; margin-top: 8px; min-height: 14px; font-size: 13px; }
  #rec { position: absolute; right: 14px; top: 12px; font-size: 14px; color: #ff4060; display: none; }
  #hint { position: absolute; bottom: 96px; width: 100%; text-align: center; font-size: 12px; color: rgba(255,230,247,0.7); pointer-events: none; }
  .hidden { display: none !important; }
  #labels { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .gplabel { position: absolute; left: 0; top: 0; display: flex; flex-direction: column; align-items: stretch; font-size: 14px; font-weight: bold; color: #fff; background: rgba(10, 4, 20, 0.82); border: 2px solid #ff46c8; border-radius: 10px; padding: 5px; white-space: nowrap; letter-spacing: 1px; transform-origin: 50% 100%; text-shadow: 0 0 8px rgba(255, 70, 200, 0.8); box-shadow: 0 0 18px rgba(255, 70, 200, 0.35); }
  .gplabel .gpv { display: none; width: 240px; height: 136px; border-radius: 6px; overflow: hidden; background: #000; margin-bottom: 5px; }
  .gplabel.near .gpv { display: block; }
  .gplabel .gpv img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .gplabel .gpn { display: flex; align-items: center; gap: 6px; padding: 0 5px; }
  .gplabel .gpn img { width: 26px; height: 26px; image-rendering: pixelated; }
  .gplabel .gpn b { display: none; margin-left: auto; font-size: 10px; color: #ffd84a; }
  .gplabel.near .gpn b { display: inline; }
  .plabel { position: absolute; left: 0; top: 0; font-size: 12px; color: #fff; background: rgba(10, 4, 20, 0.6); border: 1px solid #d63cc8; padding: 1px 6px; white-space: nowrap; }
  #welcome { position: absolute; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center; background: radial-gradient(ellipse at center, rgba(60, 6, 70, 0.55), rgba(6, 2, 12, 0.88)); backdrop-filter: blur(3px); }
  #welcome .wbox { width: min(420px, 90%); display: flex; flex-direction: column; gap: 6px; padding: 24px 24px 18px; background: linear-gradient(160deg, rgba(42, 8, 52, 0.95), rgba(10, 4, 20, 0.95)); border: 2px solid #ff46c8; box-shadow: 0 0 40px rgba(255, 70, 200, 0.5); animation: menuIn 0.35s ease-out; }
  #welcome .wt { font-size: 30px; font-weight: bold; letter-spacing: 4px; text-align: center; color: #fff; text-shadow: 0 0 14px #ff46c8, 0 3px 0 #a3238d; }
  #welcome .ws { font-size: 11px; text-align: center; color: rgba(255, 230, 247, 0.75); margin-bottom: 10px; }
  #welcome label { font-size: 11px; letter-spacing: 2px; color: #3ce8f0; margin-top: 6px; } #welcome label i { color: rgba(255, 230, 247, 0.55); font-style: normal; letter-spacing: 0; }
  #welcome input { font-family: var(--pw-font, monospace); background: rgba(0, 0, 0, 0.5); color: #fff; border: 2px solid rgba(255, 70, 200, 0.6); padding: 10px 12px; font-size: 14px; outline: none; }
  #welcome #wName { font-size: 24px; font-weight: bold; letter-spacing: 3px; text-align: center; text-transform: uppercase; padding: 12px; }
  #welcome input:focus { border-color: #ff46c8; box-shadow: 0 0 14px rgba(255, 70, 200, 0.6); }
  #welcome #wGo { margin-top: 12px; font-family: var(--pw-font, monospace); font-size: 18px; font-weight: bold; letter-spacing: 2px; padding: 12px; color: #12041c; background: #ff46c8; border: none; cursor: pointer; box-shadow: 0 0 18px rgba(255, 70, 200, 0.7); }
  #welcome #wGo:hover { background: #ff8ce0; }
  #welcome #wMsg { min-height: 14px; text-align: center; font-size: 12px; color: #ffd84a; }
  #wAcc { margin-top: 10px; padding-top: 12px; border-top: 1px solid rgba(255, 70, 200, 0.3); display: flex; flex-direction: column; gap: 6px; align-items: center; font-size: 11px; }
  #wLogin { display: block; width: 100%; box-sizing: border-box; text-align: center; font-size: 14px; font-weight: bold; letter-spacing: 1px; padding: 10px; color: #fff; background: #5865f2; text-decoration: none; }
  #wLogin:hover { background: #6f7bff; }
  #wLoginSc, #wScConnect { display: block; width: 100%; box-sizing: border-box; text-align: center; font-size: 14px; font-weight: bold; letter-spacing: 1px; padding: 10px; color: #fff; background: #ff5500; text-decoration: none; }
  #wLoginSc:hover, #wScConnect:hover { background: #ff7a33; } #wScConnect { font-size: 11px; padding: 7px; }
  #likeBox { position: absolute; right: 14px; top: 14px; z-index: 3; display: flex; align-items: center; gap: 6px; max-width: 46vw; font-size: 11px; color: #ffe6f7; background: rgba(18, 4, 28, 0.75); border: 1px solid rgba(255, 70, 200, 0.5); padding: 4px 6px; }
  #likeBox.hidden { display: none; } #likeBox.lower { top: 64px; } .touch #likeBox.lower { top: 112px; } .touch #likeBox { top: 62px; right: auto; left: 10px; max-width: calc(100% - 20px); } .portrait #likeBox { top: 62px; } #likeBox span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  #likeBox button { font-family: var(--pw-font, monospace); font-size: 11px; padding: 3px 7px; cursor: pointer; background: #ff5500; color: #fff; border: 0; white-space: nowrap; } #likeBox button.done { background: #3a1c4c; color: #ff8ce0; }
  #wAccNote { color: rgba(255, 230, 247, 0.7); text-align: center; }
  #wAccIn { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: center; color: #7dff6a; font-size: 12px; }
  #wAccIn button { font-family: var(--pw-font, monospace); font-size: 10px; padding: 4px 7px; background: none; color: #ffe6f7; border: 1px solid rgba(255, 230, 247, 0.5); cursor: pointer; }
  #wPriv { color: rgba(255, 230, 247, 0.55); font-size: 10px; }
  #welcome #wSolo { background: none; border: none; color: rgba(255, 230, 247, 0.6); font-family: var(--pw-font, monospace); font-size: 11px; text-decoration: underline; cursor: pointer; }
  #net { position: absolute; right: 12px; bottom: 12px; width: 250px; background: rgba(10, 4, 20, 0.8); border: 2px solid #3ce8f0; padding: 10px; font-size: 12px; }
  #net { max-height: calc(100% - 76px); overflow-y: auto; scrollbar-width: thin; }   /* (it never reaches up to the FULL SCREEN button in the top right corner) */
  #net.gone { display: none !important; }
  #net .nt #netHide { float: right; margin: -3px 0 0; padding: 2px 7px; font-size: 10px; background: #2a2e36; color: #fff; border: 1px solid #3ce8f0; }
  #netPill { position: absolute; right: 12px; bottom: 12px; z-index: 5; font-family: var(--pw-font, monospace); font-size: 11px; padding: 7px 12px; cursor: pointer; color: #fff; background: rgba(14, 4, 26, 0.85); border: 2px solid #3ce8f0; border-radius: 999px; }
  #netPill.hidden { display: none; } .touch #netPill { bottom: auto; top: 60px; right: 10px; }
  #net .nt { color: #3ce8f0; margin-bottom: 6px; letter-spacing: 1px; }
  #net input { display: block; width: 100%; box-sizing: border-box; margin: 4px 0; padding: 6px; font-family: var(--pw-font, monospace); font-size: 12px; background: rgba(0,0,0,0.5); color: #fff; border: 1px solid #ece6ff; }
  #net button { font-family: var(--pw-font, monospace); font-size: 12px; background: #3ce8f0; color: #12041c; border: none; padding: 6px 10px; margin-top: 4px; cursor: pointer; font-weight: bold; }
  #netMsg { color: #ff8ce0; margin-top: 4px; }
  #net .nsl { color: #ffd84a; margin-top: 8px; font-size: 10px; }
  #netSongMsg { color: #9fe8ff; font-size: 10px; min-height: 12px; }
  #showHost button { background: #ff46c8; margin-right: 4px; }
  #showHost button.on { background: #ffd84a; }
  #net .vj label { display: flex; align-items: center; justify-content: space-between; font-size: 10px; gap: 6px; }
  #net .vj input[type=range] { display: inline-block; width: 150px; margin: 2px 0; padding: 0; border: none; background: none; accent-color: #ff46c8; }
  #hStage, #hChill { background: #2a1438 !important; color: #fff !important; border: 1px solid #3ce8f0 !important; }
  #showBar { position: absolute; left: 50%; top: 10px; transform: translateX(-50%); background: rgba(10, 4, 20, 0.85); border: 2px solid #ff46c8; padding: 8px 14px; font-size: 13px; color: #fff; text-align: center; line-height: 1.6; width: max-content; max-width: min(92%, 760px); }
  #showBar b { color: #ffd84a; } #showBar span { opacity: 0.8; margin-left: 6px; } #showBar a { color: #3ce8f0; }
  #toast { position: absolute; left: 50%; top: 58px; transform: translateX(-50%); font-size: 15px; font-weight: bold; color: #fff; text-shadow: 0 0 10px #ff46c8, 0 2px 0 #4a1447; pointer-events: none; white-space: nowrap; opacity: 0; transition: opacity 0.3s; z-index: 4; }
  #toast.on { opacity: 1; }
  /* ---- the DJ desk: at the deck, PINKMANE and his mods get the VJ sliders */
  #deckVj { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); z-index: 6; width: 210px; display: flex; flex-direction: column; gap: 6px; padding: 10px; background: rgba(14, 4, 26, 0.88); border: 2px solid #3ce8f0; border-radius: 10px; box-shadow: 0 0 18px rgba(60, 232, 240, 0.4); color: #fff; font-size: 10px; }
  #deckVj.hidden { display: none; }
  #deckVj b { color: #9ff8ff; font-size: 10px; letter-spacing: 1px; }
  #deckVj label { display: flex; flex-direction: column; gap: 2px; } #deckVj input { width: 100%; accent-color: #ff46c8; }
  #deckVj button { font-family: var(--pw-font, monospace); font-size: 11px; padding: 6px; cursor: pointer; color: #fff; background: #ff46c8; border: 2px solid #12041c; border-radius: 999px; }
  .touch #deckVj { top: auto; bottom: 150px; transform: none; width: 170px; }
  /* ---- FULL SCREEN: the song / video playing now, filling your whole screen */
  #fsBtn { position: absolute; right: 12px; top: 10px; z-index: 34; font-family: var(--pw-font, monospace); font-size: 12px; padding: 8px 12px; cursor: pointer; color: #fff; background: rgba(14, 4, 26, 0.85); border: 2px solid #3ce8f0; border-radius: 999px; }
  /* phones / iPads: the video sits in a clean little player on the right (not stuck onto the 3D screen) */
  #screen.dock { left: auto !important; right: 12px !important; top: 37vh !important; width: min(36vw, 400px, 60vh) !important; height: auto !important; aspect-ratio: 640 / 353; transform: none !important; opacity: 1 !important; z-index: 33 !important; border-radius: 10px; -webkit-mask: none !important; mask: none !important; }
  #screen.dock.mini { width: 4px !important; opacity: 0.01 !important; pointer-events: none !important; }
  #dockBar { position: absolute; right: 12px; top: calc(37vh - 38px); width: min(36vw, 400px, 60vh); display: flex; gap: 6px; align-items: center; z-index: 34; font-family: var(--pw-font, monospace); }
  #dockBar.hidden { display: none; } #dockBar.mini { width: auto; } #dockBar.mini #dockMsg, #dockBar.mini #dockFull { display: none; }
  #escMenu { position: absolute; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: rgba(10, 2, 20, 0.6); backdrop-filter: blur(4px); font-family: var(--pw-font, monospace); }
  #escMenu.hidden { display: none; }
  #escMenu .escBox { width: min(440px, 92%); max-height: 88%; overflow-y: auto; box-sizing: border-box; padding: 18px; color: #fff; background: rgba(18, 4, 30, 0.97); border: 3px solid #ff46c8; box-shadow: 0 0 40px rgba(255, 70, 200, 0.5); }
  #escMenu .escT { display: block; text-align: center; font-size: 22px; color: #ffd84a; margin-bottom: 10px; }
  #escMenu .escSec { margin: 14px 0 4px; font-size: 11px; color: #3ce8f0; border-bottom: 1px solid rgba(60, 232, 240, 0.3); padding-bottom: 3px; }
  #escMenu label { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 11px; margin: 7px 0; }
  #escMenu input[type=range] { width: 50%; accent-color: #ff46c8; }
  #escMenu button { font-family: inherit; font-size: 11px; padding: 6px 12px; color: #fff; background: rgba(255, 255, 255, 0.08); border: 2px solid rgba(255, 70, 200, 0.6); cursor: pointer; }
  #escMenu button.on { background: #ff46c8; color: #12041c; }
  #escMenu > .escBox > button { display: block; width: 100%; margin: 6px 0; padding: 10px; }
  #escMenu button.big { font-size: 15px; background: #ff46c8; color: #12041c; }
  #escKeyList { font-size: 10px; line-height: 1.7; color: #cfe; padding: 6px 2px; } #escKeyList.hidden { display: none; }
  #tapSound { position: absolute; left: 50%; top: 22%; transform: translateX(-50%); z-index: 46; font-family: var(--pw-font, monospace); font-size: 16px; font-weight: bold; padding: 16px 26px; color: #12041c; background: #ffd84a; border: 3px solid #fff; border-radius: 999px; box-shadow: 0 0 30px #ffd84a; cursor: pointer; animation: tapPulse 1s ease-in-out infinite; }
  #tapSound.hidden { display: none; }
  @keyframes tapPulse { 50% { transform: translateX(-50%) scale(1.07); } }
  #dockMsg { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 11px; color: #fff; padding: 6px 10px; background: rgba(14, 4, 26, 0.85); border: 2px solid #3ce8f0; border-radius: 999px; }
  #dockMsg.go { background: #ff46c8; border-color: #fff; color: #12041c; font-weight: bold; }
  #dockBar button { font-family: inherit; font-size: 12px; padding: 6px 11px; color: #fff; background: rgba(14, 4, 26, 0.85); border: 2px solid #3ce8f0; border-radius: 999px; }
  #fsBtn.hidden { display: none; } #fsBtn.on { background: #ff46c8; border-color: #fff; }
  /* the screens sit UNDER the 3D picture (it's see-through where they are): people in front of a screen are really in front */
  /* (the screens' layer is moved in front of the 3D canvas in the page, so the canvas paints over it) */
  #screen.fullv { left: 0 !important; top: 0 !important; width: 100% !important; height: 100% !important; transform: none !important; opacity: 1 !important; z-index: 33 !important; -webkit-mask: none !important; mask: none !important; }
  /* ---- BASSQUAKE: the screen's corners thump dark pink with the bass */
  #quake { position: absolute; inset: 0; pointer-events: none; z-index: 6; opacity: 0;
    background: radial-gradient(circle at 0 0, rgba(255, 30, 160, 0.85), transparent 32%), radial-gradient(circle at 100% 0, rgba(255, 30, 160, 0.85), transparent 32%), radial-gradient(circle at 0 100%, rgba(120, 20, 255, 0.85), transparent 32%), radial-gradient(circle at 100% 100%, rgba(120, 20, 255, 0.85), transparent 32%); }
  #quake.on { animation: quake 2.5s ease-out forwards; }
  body.calm #quake { display: none; }
  #quake { filter: opacity(calc(var(--qk, 0.3) * 1.7)); }   /* (the QUAKE slider: how strong the corners thump) */
  @keyframes quake { 0% { opacity: 1; transform: scale(1.08); } 8% { opacity: 0.35; transform: scale(1); } 16% { opacity: 1; transform: scale(1.07); } 26% { opacity: 0.3; } 36% { opacity: 0.9; transform: scale(1.05); } 48% { opacity: 0.25; } 60% { opacity: 0.7; transform: scale(1.03); } 75% { opacity: 0.2; } 85% { opacity: 0.45; } 100% { opacity: 0; transform: scale(1); } }
  /* ---- shout-outs from the DJ deck */
  #shoutLayer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 7; }
  .shoutFly { position: absolute; left: 100%; white-space: nowrap; font-size: 26px; font-weight: bold; color: #fff; text-shadow: 0 0 12px #ff46c8, 3px 3px 0 #12041c; animation: shoutFly 8s linear forwards; }
  @keyframes shoutFly { to { transform: translateX(calc(-100vw - 100%)); } }
  #shoutBox { position: absolute; left: 50%; bottom: 120px; transform: translateX(-50%); z-index: 33; display: flex; flex-direction: column; gap: 6px; padding: 10px; background: #170622; border: 2px solid #3ce8f0; border-radius: 10px; color: #9ff8ff; font-size: 11px; }
  #shoutBox.hidden { display: none; } #shoutBox div { display: flex; gap: 6px; }
  #shoutBox input { width: 260px; font-family: var(--pw-font, monospace); font-size: 13px; padding: 6px; background: #12041c; color: #fff; border: 1px solid #ff46c8; }
  #shoutBox button { font-family: var(--pw-font, monospace); font-size: 12px; padding: 6px 10px; cursor: pointer; color: #fff; background: #ff46c8; border: 2px solid #12041c; border-radius: 999px; }
  /* ---- you won a round: pick where your song gets played */
  #winPick { position: absolute; inset: 0; z-index: 32; display: flex; align-items: center; justify-content: center; padding: 12px; box-sizing: border-box; background: rgba(8, 2, 16, 0.6); }
  #winPick.hidden { display: none; }
  #winPick .wpIn { width: min(760px, 100%); text-align: center; padding: 18px; box-sizing: border-box; background: #170622; border: 3px solid #ffd84a; border-radius: 14px; box-shadow: 0 0 40px rgba(255, 216, 74, 0.45); color: #fff; }
  #winPick h2 { margin: 0; font-size: 34px; color: #ffd84a; text-shadow: 0 0 16px rgba(255, 216, 74, 0.8); }
  #winPick p { margin: 6px 0 14px; color: #ffc6ef; font-size: 14px; }
  #winPick .wpBtns { display: flex; gap: 14px; }
  #winPick button { flex: 1; font-family: var(--pw-font, monospace); color: #fff; cursor: pointer; padding: 8px; display: flex; flex-direction: column; gap: 6px; background: rgba(255, 255, 255, 0.05); border: 3px solid rgba(60, 232, 240, 0.55); border-radius: 12px; transition: transform 0.15s, box-shadow 0.15s; }
  #winPick button:hover, #winPick button:focus-visible { transform: translateY(-4px) scale(1.02); box-shadow: 0 0 24px rgba(60, 232, 240, 0.8); border-color: #fff; outline: none; }
  #winPick button img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 8px; background: #000; }
  #winPick button b { font-size: 20px; } #winPick button span { font-size: 11px; color: #9ff8ff; }
  @media (max-width: 560px) { #winPick .wpBtns { flex-direction: column; } #winPick h2 { font-size: 26px; } }
  /* ---- 8-ball pool in the chill room */
  #poolBox { position: absolute; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; padding: 8px; box-sizing: border-box; background: rgba(8, 2, 16, 0.6); }
  #poolBox.hidden { display: none; }
  #poolBox .plIn { width: min(1000px, 100%); display: flex; flex-direction: column; gap: 8px; padding: 10px; box-sizing: border-box; background: #170622; border: 3px solid #ff46c8; border-radius: 12px; color: #fff; }
  #poolBox .plTop { display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; } #poolBox .plTop b { color: #ff9be2; font-size: 16px; } #poolBox .plTop span { color: #9ff8ff; font-size: 13px; }
  #poolCv { width: 100%; height: auto; display: block; touch-action: none; cursor: crosshair; border-radius: 6px; }
  #poolBox .plBar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  #poolBox .plPowW { flex: 1; min-width: 120px; height: 12px; background: rgba(255, 255, 255, 0.1); border-radius: 6px; overflow: hidden; } #poolPow { height: 100%; width: 0; background: linear-gradient(90deg, #3ce8f0, #ff46c8); }
  #poolBox button { font-family: var(--pw-font, monospace); font-size: 12px; padding: 8px 12px; cursor: pointer; color: #fff; background: #ff46c8; border: 2px solid #12041c; border-radius: 999px; }
  #poolBox i { font-style: normal; font-size: 11px; color: #c9a8e0; }
  /* ---- the video screen in the gallery's bottom room: a list of PINKMANE's videos to put on the big screen */
  #gtvBox { position: absolute; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; padding: 10px; box-sizing: border-box; background: rgba(8, 2, 16, 0.45); }
  #gtvBox.hidden { display: none; }
  #gtvBox .gtvIn { width: min(560px, 96%); max-height: 86%; display: flex; flex-direction: column; gap: 10px; padding: 14px; box-sizing: border-box; background: #170622; border: 3px solid #ff46c8; border-radius: 12px; box-shadow: 0 0 30px rgba(255, 70, 200, 0.5); color: #fff; }
  #gtvBox b { color: #ff9be2; font-size: 15px; letter-spacing: 1px; }
  #gtvList { overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
  #gtvList button, #gtvBox .gtvBtns button { font-family: var(--pw-font, monospace); font-size: 13px; text-align: left; padding: 9px 12px; cursor: pointer; color: #fff; background: rgba(255, 255, 255, 0.05); border: 2px solid rgba(60, 232, 240, 0.45); border-radius: 8px; }
  #gtvList button:hover, #gtvList button.on { border-color: #fff; box-shadow: 0 0 14px rgba(60, 232, 240, 0.7); }
  #gtvBox .gtvBtns { display: flex; gap: 8px; justify-content: flex-end; }
  #gtvBox .gtvBtns button { text-align: center; background: #ff46c8; border-color: #12041c; }
  /* ---- the arcade machine by the dance floor: play the games without leaving the world (the stage's song keeps playing) */
  /* the overlay is an ARCADE CABINET standing in front of you: the world stays visible all around it, the games play on its screen */
  #arcade { position: absolute; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; padding: 10px; box-sizing: border-box; background: radial-gradient(ellipse at center, rgba(8, 2, 16, 0.55), rgba(8, 2, 16, 0.25) 70%); backdrop-filter: blur(1.5px); -webkit-backdrop-filter: blur(1.5px); }
  .arCab { position: relative; width: min(1060px, 96vw, 132vh); height: min(96vh, 760px); display: flex; flex-direction: column; background: linear-gradient(90deg, #2a0a46, #4a1678 12%, #3a1060 50%, #4a1678 88%, #2a0a46); border: 4px solid #12041c; border-radius: 26px 26px 14px 14px; box-shadow: 0 0 0 3px #ff46c8, 0 0 60px rgba(255, 70, 200, 0.55), inset 0 0 40px rgba(0, 0, 0, 0.5); padding: 0 22px; box-sizing: border-box; }
  .arCab::before, .arCab::after { content: ""; position: absolute; top: 70px; bottom: 90px; width: 5px; background: linear-gradient(#ff46c8, #3ce8f0, #ffd84a, #ff46c8); background-size: 100% 300%; animation: arStripe 3s linear infinite; border-radius: 3px; box-shadow: 0 0 12px #ff46c8; }
  .arCab::before { left: 7px; } .arCab::after { right: 7px; }
  @keyframes arStripe { to { background-position: 0 300%; } }
  .arMarq { margin: 10px 0 8px; height: 50px; flex: none; display: flex; align-items: center; justify-content: center; gap: 14px; border-radius: 14px; background: linear-gradient(180deg, #ff8ce0, #ff46c8 55%, #b0127e); border: 3px solid #12041c; box-shadow: 0 0 24px rgba(255, 70, 200, 0.8), inset 0 2px 0 rgba(255, 255, 255, 0.6); }
  .arMarq b { font-size: clamp(16px, 3.2vw, 28px); letter-spacing: 4px; color: #fff; text-shadow: 3px 3px 0 #5a0a3a, 0 0 14px #fff; }
  .arMarq i { font-style: normal; font-size: clamp(14px, 2.4vw, 22px); filter: drop-shadow(0 0 6px #fff); animation: arBlink 1.2s steps(2) infinite; }
  @keyframes arBlink { 50% { opacity: 0.35; } }
  .arBezel { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #0a0410; border: 3px solid #12041c; border-radius: 16px; padding: 12px; box-shadow: inset 0 0 0 4px #24103a, inset 0 0 30px #000; }
  .arScreen { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; border-radius: 10px; overflow: hidden; background: radial-gradient(ellipse at center, #1a0830, #06020c); box-shadow: inset 0 0 40px rgba(60, 232, 240, 0.25), 0 0 18px rgba(60, 232, 240, 0.25); }
  .arScreen::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.18) 0 1px, transparent 1px 3px), radial-gradient(ellipse at center, transparent 60%, rgba(0, 0, 0, 0.45)); border-radius: 10px; }
  #arcade .arBar { display: flex; align-items: center; gap: 10px; padding: 7px 10px; font-size: 13px; background: rgba(0, 0, 0, 0.35); flex: none; }
  #arcade .arBar span { flex: 1; color: #9ff8ff; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-shadow: 0 0 8px #3ce8f0; }
  #arPick { flex: 1; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(190px, 40%), 1fr)); gap: 12px; padding: 14px; align-content: start; }
  #arPick button { font-family: var(--pw-font, monospace); color: #fff; background: rgba(255, 255, 255, 0.05); border: 2px solid rgba(60, 232, 240, 0.45); border-radius: 8px; padding: 6px; cursor: pointer; display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: bold; letter-spacing: 1px; transition: transform 0.1s, box-shadow 0.15s; }
  #arPick button:hover, #arPick button:focus-visible { transform: translateY(-3px) scale(1.02); box-shadow: 0 0 18px rgba(60, 232, 240, 0.8); border-color: #fff; outline: none; }
  #arPick img { width: 100%; aspect-ratio: 32 / 15; object-fit: cover; border-radius: 5px; background: #000; }
  #arFrame { flex: 1; width: 100%; min-height: 0; border: 0; background: #000; }
  .arPanel { flex: none; height: 84px; margin: 10px -10px 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 22px; background: linear-gradient(180deg, #5a1a8a, #2a0a46); border: 3px solid #12041c; border-radius: 10px 10px 18px 18px; box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.18), 0 6px 0 #12041c; }
  .arStick { position: relative; width: 54px; height: 54px; flex: none; }
  .arStick::before { content: ""; position: absolute; left: 50%; bottom: 6px; width: 46px; height: 14px; margin-left: -23px; border-radius: 50%; background: #12041c; }
  .arStick::after { content: ""; position: absolute; left: 50%; bottom: 12px; width: 8px; height: 34px; margin-left: -4px; background: #d8d0e8; border-radius: 4px; box-shadow: 0 -16px 0 6px #ff3b5c, -2px -19px 0 2px #ff9aac; }
  .arBtns { display: flex; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
  #arcade .arBtns button { font-family: var(--pw-font, monospace); font-size: 13px; font-weight: bold; padding: 10px 16px; cursor: pointer; border: 3px solid #12041c; border-radius: 999px; background: #ff46c8; color: #fff; text-shadow: 1px 1px 0 #5a0a3a; box-shadow: 0 5px 0 #7a0f52, 0 0 14px rgba(255, 70, 200, 0.6); }
  #arcade .arBtns button:active { transform: translateY(4px); box-shadow: 0 1px 0 #7a0f52; }
  #arcade #arBack { background: #3ce8f0; color: #12041c; text-shadow: none; box-shadow: 0 5px 0 #127a80, 0 0 14px rgba(60, 232, 240, 0.6); }
  .arDots { display: flex; gap: 8px; } .arDots i { width: 22px; height: 22px; border-radius: 50%; border: 3px solid #12041c; box-shadow: inset 0 -4px 0 rgba(0, 0, 0, 0.3); }
  @media (max-width: 700px), (max-height: 520px) { .arCab { padding: 0 10px; border-radius: 16px; } .arMarq { height: 36px; margin: 6px 0; } .arBezel { padding: 6px; } .arPanel { height: 58px; margin: 6px -4px 8px; padding: 0 10px; } .arStick, .arDots { display: none; } .arCab::before, .arCab::after { display: none; } }
  .arlabel { position: absolute; left: 0; top: 0; pointer-events: auto; cursor: pointer; font-size: 14px; font-weight: bold; color: #12041c; background: #ffd84a; border: 2px solid #fff; border-radius: 10px; padding: 6px 12px; white-space: nowrap; box-shadow: 0 0 16px rgba(255, 216, 74, 0.8); }
  /* ---- the chat (bottom left; on phones it opens with the 💬 button) */
  #chat { position: absolute; left: 12px; bottom: 54px; width: 300px; z-index: 3; font-size: 12px; }
  #chatLog { max-height: 150px; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; margin-bottom: 4px; text-shadow: 0 1px 0 #000, 0 0 6px #000; }
  #chatLog div { background: rgba(10, 4, 20, 0.55); padding: 2px 6px; width: fit-content; max-width: 100%; overflow-wrap: anywhere; transition: opacity 1s; }
  #chatLog div.old { opacity: 0.25; } #chat:focus-within #chatLog div.old, #chat:hover #chatLog div.old { opacity: 1; }
  #chatLog b { color: #3ce8f0; cursor: default; } #chatLog b.host { color: #ff46c8; } #chatLog b.mod { color: #ffd84a; } #chatLog i { color: #c9a8ff; font-style: normal; }
  #chat.canMute #chatLog b { cursor: pointer; } #chat.canMute #chatLog b:hover { text-decoration: line-through; }
  #chatRow { display: flex; gap: 4px; }
  #chatEmo { display: flex; gap: 4px; margin-top: 4px; } #chatEmo button { flex: 1; font-size: 16px; line-height: 1; padding: 4px 0; cursor: pointer; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 70, 200, 0.5); border-radius: 6px; }
  #chatEmo button:hover { background: rgba(255, 70, 200, 0.3); }
  #chatIn { flex: 1; min-width: 0; font-family: var(--pw-font, monospace); font-size: 12px; background: rgba(10, 4, 20, 0.7); color: #fff; border: 1px solid rgba(255, 70, 200, 0.6); padding: 6px 8px; outline: none; }
  #chatIn:focus { border-color: #ff46c8; box-shadow: 0 0 10px rgba(255, 70, 200, 0.5); }
  #chatGo { font-family: var(--pw-font, monospace); background: #ff46c8; color: #12041c; border: none; padding: 0 10px; cursor: pointer; }
  #chatBtn { display: none; }
  .touch #chat { left: 10px; right: 10px; width: auto; top: 108px; bottom: auto; z-index: 5; } .touch #chat.shut { display: none; }
  .touch #chatBtn { display: block; position: absolute; left: 10px; top: 60px; z-index: 4; width: 42px; height: 42px; border-radius: 50%; font-size: 17px; background: rgba(10, 4, 20, 0.55); border: 2px solid #3ce8f0; padding: 0; }
  .touch #chatBtn.new { border-color: #ffd84a; box-shadow: 0 0 12px #ffd84a; }
  #hMods button { padding: 3px 6px; font-size: 10px; } #hMods button.mod { background: #3ce8f0; color: #12041c; } #hMods i { opacity: 0.6; }
  .touch #toast { top: 104px; font-size: 13px; }
  #hTw { display: flex; gap: 4px; align-items: center; } #hTw input { flex: 1; } #hTwGo.on { background: #9146ff !important; color: #fff; }
  #hNext { margin-top: 6px; padding: 8px; border: 2px solid #ffd84a; background: rgba(255, 216, 74, 0.08); } #hNextWho { font-size: 14px; font-weight: bold; color: #fff; }
  #hNextLink { display: inline-block; margin: 4px 0; color: #3ce8f0; font-size: 12px; } #hOk { background: #3cdc5a !important; } #hNo { background: #ff5a6e !important; color: #fff !important; }
  #screen.novid::after { content: "♪ SOUND ONLY"; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: bold; letter-spacing: 3px; color: #fff; text-shadow: 0 0 12px #ff46c8; background: radial-gradient(circle at 50% 40%, #6a1470, #12041c); }
  #vscreen { position: absolute; background: #000; border: 2px solid #ff46c8; box-shadow: 0 0 30px rgba(255, 70, 200, 0.5); overflow: hidden; pointer-events: none; }
  #vscreen canvas, #vscreen video { width: 100%; height: 100%; display: block; object-fit: cover; image-rendering: pixelated; }
  #screen > * { filter: var(--vf, none); transform: var(--vt, none); transform-origin: 50% 50%; }   /* the VJ on the videos */
  #screen video { width: 100%; height: 100%; display: block; object-fit: contain; background: #000; }
  #wheelBox { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%); z-index: 7; display: flex; flex-direction: column; align-items: center; gap: 14px; pointer-events: none; }
  #wheelBox.hidden { display: none; }
  #wheelWrap { position: relative; width: min(44vh, 70vw, 380px); aspect-ratio: 1; filter: drop-shadow(0 0 30px rgba(255, 70, 200, 0.8)); }
  #wheel { position: absolute; inset: 0; border-radius: 50%; border: 6px solid #fff; overflow: hidden; }
  #wheel span { position: absolute; left: 50%; top: 50%; width: 46%; transform-origin: 0 50%; font-size: clamp(9px, 1.7vh, 14px); font-weight: bold; color: #fff; text-shadow: 2px 2px 0 #000; text-align: right; white-space: nowrap; padding-right: 8%; box-sizing: border-box; }
  #wheelPin { position: absolute; left: 50%; top: -14px; transform: translateX(-50%); width: 0; height: 0; border: 16px solid transparent; border-top: 28px solid #ffd84a; z-index: 2; filter: drop-shadow(0 3px 0 #000); }
  .muslabel { position: absolute; left: 0; top: 0; pointer-events: auto; cursor: pointer; text-align: center; background: rgba(255, 250, 240, 0.95); color: #2a1838; border: 2px solid #2a1838; padding: 7px 12px; max-width: 280px; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4); }
  .muslabel b { display: block; font: bold 15px Georgia, serif; } .muslabel span { display: block; font: 12px Georgia, serif; margin-top: 3px; color: #5a4a62; } .muslabel i { display: block; font-style: normal; font-size: 10px; margin-top: 5px; color: #b0127e; font-weight: bold; }
  #musView { position: absolute; inset: 0; z-index: 31; background: #07040b; overflow: hidden; }
  #musView img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; cursor: zoom-in; transition: transform 0.25s ease-out; }
  #musView.art img { cursor: grab; touch-action: none; } #musView.art img:active { cursor: grabbing; }
  #musView img.zoom { transform: scale(2.8); cursor: zoom-out; transition: transform 0.25s ease-out, transform-origin 0.08s linear; }
  #musView .mvCap { position: absolute; left: 12px; bottom: 12px; padding: 8px 12px; background: rgba(10, 6, 16, 0.72); color: #fff6e0; max-width: 60vw; pointer-events: none; }
  #musView .mvCap b { display: block; font: bold 18px Georgia, serif; } #musView .mvCap span { font: 13px Georgia, serif; color: #d8c8b0; } #musView .mvCap i { display: block; font-style: normal; font-size: 10px; margin-top: 4px; color: #ff9ad8; }
  #musView .mvStages { position: absolute; left: 50%; top: 12px; transform: translateX(-50%); display: flex; gap: 6px; padding: 6px; background: rgba(10, 6, 16, 0.72); max-width: 94vw; overflow-x: auto; }
  #musView .mvStages button { padding: 3px; display: flex; flex-direction: column; align-items: center; gap: 2px; font: bold 10px Georgia, serif; border: 2px solid #5a4a62; background: #1a1024; color: #d8c8b0; }
  #musView .mvStages button img { width: 74px; height: 50px; object-fit: cover; display: block; }
  #musView .mvStages button.on { border-color: #ff4fb8; color: #fff; box-shadow: 0 0 10px #ff4fb8; }
  #musView .mvBtns { position: absolute; right: 12px; bottom: 12px; display: flex; gap: 8px; } #musView button { font: bold 14px Georgia, serif; padding: 8px 14px; cursor: pointer; border: 2px solid #c9a86a; background: rgba(42, 24, 56, 0.85); color: #fff6e0; }
  #scrWrap { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  #sboard { position: absolute; border: 2px solid #ffd84a; box-shadow: 0 0 30px rgba(255, 216, 74, 0.5); }
  #showBar { z-index: 5; } #labels { z-index: 1; }
  #atkCard { position: absolute; left: 50%; bottom: 84px; transform: translateX(-50%); z-index: 8; width: min(520px, 92vw); display: flex; flex-direction: column; gap: 7px; padding: 12px 14px; background: rgba(10, 4, 20, 0.93); border: 3px solid #ffd84a; box-shadow: 0 0 30px rgba(255, 70, 200, 0.6); text-align: center; }
  #atkCard b { color: #ffd84a; font-size: 16px; letter-spacing: 1px; } #atkCardMsg { color: #9fe8ff; font-size: 12px; min-height: 14px; }
  #atkCard input { font: inherit; font-size: 14px; padding: 9px; background: #1a0a2a; color: #fff; border: 2px solid #ff46c8; text-align: center; }
  #atkCardRow { display: flex; gap: 8px; justify-content: center; } #atkCard button { font: inherit; font-weight: bold; font-size: 15px; padding: 9px 16px; border: 0; cursor: pointer; background: #ff46c8; color: #fff; } #atkCard #atkCardNo { background: #33204a; font-size: 12px; }
  #wheelText { font-size: clamp(16px, 3.4vh, 30px); font-weight: bold; color: #ffd84a; text-shadow: 3px 3px 0 #000, 0 0 18px #ff46c8; text-align: center; background: rgba(10, 4, 20, 0.8); padding: 6px 16px; border: 2px solid #ff46c8; }
  #hVenue { display: flex; align-items: center; gap: 4px; font-size: 10px; color: #ffe6f7; margin: 0 0 6px; } #hVenue button { flex: 1; font-size: 10px; padding: 5px 4px; opacity: 0.55; } #hVenue button.on { opacity: 1; outline: 2px solid #fff; }
  #hReqRow { display: flex; gap: 4px; margin: 0 0 6px; } #hReqRow button { flex: 1; font-size: 10px; padding: 5px 4px; } #hReq.on { outline: 2px solid #fff; background: #3ce8f0 !important; color: #12041c !important; }
  #reqList { position: absolute; left: 12px; top: 150px; z-index: 5; min-width: 180px; max-width: 260px; padding: 8px 10px; background: rgba(14, 4, 26, 0.85); border: 2px solid #3ce8f0; border-radius: 8px; color: #fff; font-size: 11px; line-height: 1.6; pointer-events: none; }
  #reqList.hidden { display: none; } #reqList b { color: #9ff8ff; } #reqList i { font-style: normal; color: #ffd84a; } #reqList small { display: block; color: #c9a8e0; font-size: 9px; margin-top: 4px; }
  .touch #reqList { top: 110px; font-size: 10px; }
  #hLinkRow { display: flex; flex-direction: column; gap: 4px; margin: 0 0 6px; } #hLink { font-size: 9px; color: #3ce8f0; word-break: break-all; user-select: text; } #hLink:empty { display: none; }
  #hLinkIn { flex: 1; min-width: 0; font-size: 10px; padding: 5px; background: #12041c; color: #fff; border: 1px solid #3ce8f0; } #hLinkGo { font-size: 10px; padding: 5px 8px; }
  #hNow { font-size: 11px; color: #ffe6f7; margin: 2px 0 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  #hMusicRow { display: flex; gap: 4px; flex-wrap: wrap; }
  #hRaceRow { display: flex; gap: 4px; margin: 4px 0; } #hRaceRow select { flex: 1; min-width: 0; font: inherit; font-size: 10px; background: #12041c; color: #fff; border: 1px solid #ff46c8; }
  #hAtkRow { display: flex; gap: 4px; margin: 4px 0; } #hAtkRow select { flex: 1; min-width: 0; font: inherit; font-size: 10px; background: #12041c; color: #fff; border: 1px solid #ff46c8; }
  #hVidRow, #hVisRow { display: flex; gap: 4px; margin: 4px 0; } #hVidRow select, #hVisRow select { flex: 1; min-width: 0; font: inherit; font-size: 10px; background: #12041c; color: #fff; border: 1px solid #ff46c8; }
  #drop { position: absolute; inset: 0; z-index: 60; display: flex; gap: 14px; padding: 14px; background: rgba(10, 2, 18, 0.7); }
  #drop.hidden { display: none; }
  #drop > div { flex: 1; border: 4px dashed #ff46c8; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: #fff; font-size: 22px; text-align: center; text-shadow: 2px 2px 0 #000; }
  #drop > div span { font-size: 12px; color: #ffb4ec; } #drop > div.on { background: rgba(255, 70, 200, 0.3); border-style: solid; }
  #screen { position: absolute; background: #000; border: 2px solid #3ce8f0; box-shadow: 0 0 30px rgba(60, 232, 240, 0.5); overflow: hidden; }
  #screen .scrin, #screen iframe, #screen .scrin > div, #screen .scrin iframe { width: 100%; height: 100%; border: 0; display: block; }
  #screen .scrmsg { color: #fff; font-size: 18px; text-align: center; padding-top: 18%; } #screen .scrmsg span { color: #ff8ce0; font-size: 13px; }
  #cr { z-index: 6; position: absolute; right: 12px; top: 12px; width: 330px; max-height: calc(100% - 24px); overflow-y: auto; background: rgba(10, 4, 20, 0.86); border: 2px solid #d63cc8; padding: 12px; font-size: 12px; box-sizing: border-box; }
  #cr .crt { font-size: 15px; color: #ff8ce0; margin-bottom: 8px; letter-spacing: 1px; }
  #cr button { font-family: var(--pw-font, monospace); font-size: 11px; background: #2a1438; color: #fff; border: 1px solid #d63cc8; padding: 5px 7px; margin: 2px; cursor: pointer; }
  #cr button.on { background: #d63cc8; color: #12041c; }
  #crTabs { display: flex; flex-wrap: wrap; margin-bottom: 8px; }
  #cr .crl { color: #ffd84a; margin: 8px 0 4px; }
  #cr .crs { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
  #cr .crs button { height: 26px; margin: 0; border: 2px solid rgba(255,255,255,0.15); }
  #cr .crs button.on { border-color: #fff; box-shadow: 0 0 0 2px #d63cc8; }
  #cr .crs input { width: 100%; height: 26px; padding: 0; border: none; background: none; cursor: pointer; }
  #cr .crb { margin-top: 12px; display: flex; flex-wrap: wrap; }
  #cr #crDone { background: #d63cc8; color: #12041c; font-weight: bold; }
  #cr .crh { opacity: 0.6; margin-top: 6px; font-size: 10px; }
  /* ---- phone controls (they only show on touch screens) */
  #pad { display: none; }
  .touch #pad { display: block; }
  #stick { position: absolute; left: 22px; bottom: 58px; width: 132px; height: 132px; border-radius: 50%; background: rgba(10, 4, 20, 0.35); border: 2px solid rgba(255, 70, 200, 0.7); touch-action: none; z-index: 3; }
  #knob { position: absolute; left: 50%; top: 50%; width: 58px; height: 58px; margin: -29px 0 0 -29px; border-radius: 50%; background: rgba(255, 70, 200, 0.75); border: 2px solid #fff; box-shadow: 0 0 14px rgba(255, 70, 200, 0.8); pointer-events: none; }
  #btns { position: absolute; right: 16px; bottom: 22px; width: 172px; height: 172px; z-index: 3; }
  #btns button, #topBtns button { position: absolute; font-family: var(--pw-font, monospace); font-weight: bold; color: #fff; background: rgba(10, 4, 20, 0.55); border: 2px solid #ff46c8; border-radius: 50%; touch-action: none; -webkit-user-select: none; user-select: none; padding: 0; }
  #btns button.down { background: #ff46c8; color: #12041c; }
  #pJump { right: 0; bottom: 0; width: 82px; height: 82px; font-size: 13px; }
  #pDown { right: 92px; bottom: 0; width: 62px; height: 62px; font-size: 18px; }
  #pRide { right: 0; bottom: 94px; width: 62px; height: 62px; font-size: 10px; }
  #pDance { right: 80px; bottom: 76px; width: 56px; height: 56px; font-size: 20px; }
  #pDrink { right: 150px; bottom: 76px; width: 56px; height: 56px; font-size: 22px; }
  #pCam { right: 118px; bottom: 136px; width: 46px; height: 46px; font-size: 16px; }
  #topBtns { position: absolute; right: 10px; top: 10px; z-index: 4; display: flex; gap: 6px; }
  #topBtns button { position: static; width: 42px; height: 42px; font-size: 17px; border-color: #3ce8f0; }
  .touch #bMenu { display: none; } .touch #ui { display: none; } .touch #ui.open { display: block; top: 60px; max-height: calc(100% - 250px); width: min(372px, calc(100% - 24px)); box-sizing: border-box; }
  .touch #logo { top: 14px; } .touch #logo img { height: 64px; } .touch #vol { width: 74px; }
  .touch #net { top: 60px; bottom: auto; right: 10px; max-height: calc(100% - 270px); overflow-y: auto; z-index: 5; }
  .touch #net.shut { display: none; }
  .touch #showBar { top: 58px; font-size: 11px; white-space: normal; text-align: center; }
  .touch #cr { top: 60px; max-height: calc(100% - 270px); width: 300px; z-index: 5; }
  .touch #hint { top: 46%; bottom: auto; font-size: 15px; }
</style><canvas id="c"></canvas>
<div id="logo"><img alt="PINKMANE" src="/brand/pinkmane-logo.webp"><label id="volBox" title="VOLUME"><span id="volIcon">🔊</span><input id="vol" type="range" min="0" max="100" step="1"></label></div>
<button id="bMenu">☰ MENU <kbd>H</kbd></button>
<div id="hot">
  <button id="hRide" data-on="r3"><i>🧞</i><span>CARPET</span><kbd>4</kbd></button>
  <button data-k="Digit7" data-on="e1"><i>💃</i><span>DANCE</span><kbd>7</kbd></button>
  <button data-k="Digit8" data-on="e2"><i>👋</i><span>WAVE</span><kbd>8</kbd></button>
  <button data-k="Digit9" data-on="e3"><i>🪑</i><span>SIT</span><kbd>9</kbd></button>
  <button data-k="KeyO" data-on="cr"><i>🎨</i><span>LOOK</span><kbd>O</kbd></button>
  <button data-k="KeyV"><i>🎥</i><span>CAMERA</span><kbd>V</kbd></button>
</div>
<div id="ui" class="hidden" data-tab="a">
  <div class="mh"><span>PINKMANE WORLD</span><button id="mClose" aria-label="hide the menu">HIDE <kbd>H</kbd> ✕</button></div>
  <div class="mtabs"><button data-tab="a" class="on">CONTROLS</button><button data-tab="b" id="mTabB">★ PINKMANE</button></div>
  <div class="mpage" data-page="a">
    <div class="mmove"><div><b>MOUSE</b> look around</div><div><b>W A S D</b> move</div><div><b>SHIFT</b> run · <b>SPACE</b> jump</div><div><b>ENTER</b> chat</div></div>
    <div class="mgrid">
      <button data-k="Digit1" data-on="r0"><i>🚶</i><span>WALK</span><kbd>1</kbd></button>
      <button data-k="Digit2" data-on="r1"><i>🛹</i><span>SKATE</span><kbd>2</kbd></button>
      <button data-k="Digit4" data-on="r3"><i>🧞</i><span>CARPET</span><kbd>4</kbd></button>
      <button id="bChar" data-on="cr"><i>🎨</i><span>YOUR LOOK</span><kbd>O</kbd></button>
      <button data-k="Digit7" data-on="e1"><i>💃</i><span>DANCE</span><kbd>7</kbd></button>
      <button data-k="Digit8" data-on="e2"><i>👋</i><span>WAVE</span><kbd>8</kbd></button>
      <button data-k="Digit9" data-on="e3"><i>🪑</i><span>SIT</span><kbd>9</kbd></button>
      <button data-k="KeyE"><i>🌿</i><span>HOLD</span><kbd>E</kbd></button>
      <button data-k="KeyV"><i>🎥</i><span id="mCam">BEHIND</span><kbd>V</kbd></button>
      <button data-k="KeyN" data-on="bg"><i>🎵</i><span>MUSIC</span><kbd>N</kbd></button>
      <button data-k="KeyG"><i>✨</i><span id="mQual">AUTO</span><kbd>G</kbd></button>
      <button id="mZoomB"><i>🔍</i><span id="mZoom">ZOOM</span><kbd>Z</kbd></button>
      <button id="mFxB"><i>🌀</i><span id="mFx">VISUALS 0.6×</span><kbd>J</kbd></button>
    </div>
    <div class="mnote">HOLD <b>Z</b> TO ZOOM IN (+ <b>WHEEL</b> = how much) · <b>J</b> = how fast the visuals move</div>
    <div class="mnote">ON THE CARPET: <b>SPACE</b> up · <b>C</b> down</div>
  </div>
  <div class="mpage" data-page="b">
    <div class="mgrid">
      <button data-k="KeyQ" data-on="deck" class="deckonly"><i>🎧</i><span>DJ DECK</span><kbd>Q</kbd></button>
      <button data-k="KeyM" data-on="trip" class="boss"><i>🍄</i><span>TRIP</span><kbd>M</kbd></button>
      <button data-k="KeyK" data-on="cine" class="boss"><i>🎬</i><span>CINEMATIC</span><kbd>K</kbd></button>
      <button data-k="KeyP" data-on="port" class="boss"><i>📱</i><span>PHONE 9:16</span><kbd>P</kbd></button>
      <button data-k="KeyT" class="boss"><i>🌀</i><span>TELEPORT</span><kbd>T</kbd></button>
      <button id="bRec" class="boss"><i>⏺</i><span>RECORD</span><kbd>R</kbd></button>
      <button id="bMusic" class="hidden"></button><button id="bPlay" class="hidden"></button>
      <button id="bVidBig" class="boss vdrop" title="pick a video from your computer (or drop one here)"><i>🎬</i><span>VIDEO → BIG SCREEN</span></button>
      <button id="bVidTop" class="boss vdrop" title="pick a loop from your computer (or drop one here)"><i>✨</i><span>LOOP → TOP SCREEN</span></button>
      <button id="bVidLeft" class="boss vdrop" title="pick a loop from your computer (or drop one here)"><i>◧</i><span>LOOP → LEFT SCREEN</span></button>
      <button id="bVidRight" class="boss vdrop" title="pick a loop from your computer (or drop one here)"><i>◨</i><span>LOOP → RIGHT SCREEN</span></button>
      <button id="bVidSky" class="boss vdrop" title="a video as the whole sky"><i>🌌</i><span>VIDEO → SKY</span></button>
      <button id="bVidChill" class="boss vdrop" title="pick a video from your computer (or drop one here)"><i>🛋</i><span>VIDEO → CHILL ROOM</span></button>
      <button id="bVidStop" class="boss"><i>⏹</i><span>STOP VIDEOS</span></button>
    </div>
  </div>
  <div id="status"></div>
  <div class="mfoot">press <b>H</b> to hide / show this menu</div>
</div>
<div id="cr" class="hidden">
  <div class="crt">CHARACTER CREATOR</div>
  <div id="crTabs"></div>
  <div id="crBody"></div>
  <div class="crb"><button id="crRandom">🎲 RANDOM</button><button id="crReset">PINKMANE</button><button id="crDone">DONE</button></div>
  <div class="crh">drag the picture to spin round · saved on this device</div>
  <div class="crh" id="crMine" style="color:#ffd84a">PINK HEDGEHOG HAIR IS PINKMANE'S · YOURS SHOWS CYAN (PICK ANOTHER COLOUR OR HAIR)</div>
</div>
<div id="labels"></div>
<div id="welcome" class="hidden">
  <div class="wbox">
    <div class="wt">PINKMANE WORLD</div>
    <div class="ws">a trippy island · hang out, explore, walk into the games</div>
    <label for="wName">PICK YOUR NICKNAME</label>
    <input id="wName" maxlength="12" placeholder="NICKNAME" autocomplete="off" spellcheck="false">
    <button id="wGo">ENTER THE WORLD ▶</button>
    <div id="wMsg"></div>
    <button id="wSolo">or look around on your own</button>
    <div id="wAcc" class="hidden">
      <a id="wLogin" href="/api/auth/discord?next=/connected" target="_blank" rel="noopener">LOG IN WITH DISCORD</a>
      <a id="wLoginSc" class="hidden" href="/api/auth/soundcloud?next=/connected" target="_blank" rel="noopener">LOG IN WITH SOUNDCLOUD</a>
      <div id="wAccNote">optional · keeps your character, nickname and orb on every device</div>
      <div id="wAccIn" class="hidden"><span id="wAccName"></span><button id="wLogout">LOG OUT</button><button id="wDelete">DELETE MY ACCOUNT</button></div>
      <a id="wScConnect" class="hidden" href="/api/auth/soundcloud?next=/connected" target="_blank" rel="noopener">🎧 CONNECT SOUNDCLOUD · UNLOCKS THE HEADPHONES</a>
      <div id="wScIn" class="hidden" style="font-size:11px;color:#ffb27a">🎧 SOUNDCLOUD: <span id="wScName"></span> <button id="wScOff" style="font:inherit;font-size:9px;background:none;color:#ffe6f7;border:1px solid rgba(255,230,247,.5);cursor:pointer">DISCONNECT</button></div>
      <a id="wPriv" href="/privacy" target="_blank" rel="noopener">what's saved about you</a>
    </div>
  </div>
</div>
<button id="netPill" class="hidden">⚙ SHOW MY PANEL · U</button>
<div id="net" class="hidden">
  <div class="nt">ONLINE<button id="netHide" title="hide this panel (U)">– HIDE · U</button></div>
  <div id="netForm"><input id="netName" maxlength="12" placeholder="YOUR NAME" autocomplete="off"><input id="netRoom" maxlength="4" placeholder="ROOM CODE (EMPTY = PUBLIC WORLD)" autocomplete="off"><input id="netOwner" type="password" autocomplete="new-password" data-lpignore="true" data-1p-ignore="true" placeholder="OWNER CODE" class="hidden"><button id="netGo">GO ONLINE</button></div>
  <div id="netLive" class="hidden"><span id="netWho"></span> <button id="netLeave">LEAVE</button></div>
  <div id="songBox" class="hidden">
  <div class="nsl">🎤 SHOW'S ON · YOUR SONG FOR THE STAGE (ONLY YOUR OWN MUSIC)</div>
  <input id="netSong" maxlength="300" placeholder="SOUNDCLOUD / YOUTUBE / SPOTIFY LINK" autocomplete="off">
  <div id="netSongMsg"></div>
  </div>
  <div id="showHost" class="hidden"><div class="nsl">THE SHOW (YOU'RE THE HOST)</div><input id="hKart" maxlength="4" placeholder="PINK KART LOBBY CODE (FILLS IN BY ITSELF)" autocomplete="off"><input id="hLudo" maxlength="4" placeholder="PINK LUDO LOBBY CODE (FILLS IN BY ITSELF)" autocomplete="off"><button id="hStart">START SHOW</button><button id="hEnd">END SHOW</button><button id="hVid">VIDEO: ON</button><button id="hChat">CHAT: ON</button>
    <div class="nsl">♪ MUSIC · THE ONE PLACE FOR SONGS</div>
    <div id="hNow">NOTHING PLAYING</div>
    <div id="hLinkRow"><a id="hLink" target="_blank" rel="noopener noreferrer"></a><div style="display:flex;gap:4px"><input id="hLinkIn" placeholder="PASTE A LINK OR SOUNDCLOUD EMBED CODE" autocomplete="off" spellcheck="false"><button id="hLinkGo">▶ PLAY</button></div></div>
    <div id="hReqRow"><button id="hReq">🎵 REQUESTS: OFF</button><button id="hReqNext">⏭ NEXT REQUEST</button><button id="hReqClear">CLEAR</button></div>
    <div id="hMixRow" style="display:flex;gap:4px;margin:4px 0"><input id="hMixIn" placeholder="AUTOPLAY: PASTE YOUR YOUTUBE MIX / PLAYLIST LINK" style="flex:1;min-width:0" /><button id="hMixGo">📻 SET</button></div>
    <div id="hMixInfo" class="nsl" style="display:none"></div>
    <div id="hVenue">PLAY IN: <button data-v="" class="on">🎤 STAGE</button><button data-v="chill">🛋 CHILL ROOM</button></div>
    <div id="hMusicRow"><button id="hPause" title="pause the song / video for everyone, and carry on from the same spot">⏸ PAUSE</button><button id="hPlay">▶ PLAY</button><button id="hSkip">⏭ SKIP</button><button id="hRace" title="one of your songs, on the stage, for everyone">🎤 MINE ON STAGE</button></div>
    <div class="nsl">👻 GHOST RACE · SAME TRACK, EVERYONE AT ONCE, TOP 2 GET PLAYED</div>
    <div id="hRaceRow"><select id="hRaceGame"><option value="jungle">PINK JUNGLE</option><option value="jet">PINK JETPACK</option></select><button id="hRaceOpen" title="opens the game in a new tab with your lobby">OPEN MY LOBBY ↗</button></div>
    <div class="nsl">🎯 SCORE ATTACK · ONE LIFE EACH, HIGHEST SCORE WINS, TOP 2 GET PLAYED</div>
    <div id="hAtkRow" style="flex-wrap:wrap"><select id="hAtkGame" style="flex:1 1 100%"></select><button id="hAtkGo">▶ START</button><button id="hAtkEnd" title="count the scores now">🏁 END ROUND</button></div>
    <div class="nsl hidden">🎬 BIG SCREEN · YOUR VIDEOS (WITH SOUND)</div>
    <div id="hVidRow" style="display:none"><select id="hVidPick"></select><button id="hVidPlay">▶ PLAY</button><button id="hVidPc" title="pick a video from your computer · only on your screen">📂 PC</button></div>
    <div class="nsl hidden">✨ TOP SCREEN · VISUALS</div>
    <div id="hVisRow" style="display:none"><select id="hVisPick"></select></div>
    <div id="hNext" class="hidden"><div class="nsl">🎤 NEXT SONG · CHECK IT FIRST</div><div id="hNextWho"></div><a id="hNextLink" target="_blank" rel="noopener noreferrer">LISTEN TO IT ↗</a><div><button id="hOk">✔ APPROVE · PLAY</button><button id="hNo">✕ SKIP IT</button></div></div>
    <div class="nsl">PEOPLE HERE · TAP A NAME = MOD (DJ DECK) · ✕ = KICK</div>
    <div id="hMods" style="display:flex;flex-wrap:wrap;gap:4px;font-size:10px"></div>
    <div class="nsl">VJ · EVERYONE SEES THIS</div>
    <div class="vj"><label>TRIP<input type="range" id="vjTrip" min="0" max="1" step="0.01" value="0"></label><label>COLOUR<input type="range" id="vjHue" min="0" max="1" step="0.01" value="0"></label><label>MELT<input type="range" id="vjWarp" min="0" max="1" step="0.01" value="0"></label><label>LIGHTS<input type="range" id="vjLights" min="0" max="1" step="0.01" value="0.5"></label></div>
    <div class="vj" style="display:flex;align-items:center;gap:6px;margin:6px 0"><label style="display:flex;align-items:center;gap:6px">🎨 STAGE COLOUR<input type="color" id="vjStage" value="#7df9ff" style="width:44px;height:26px;padding:0;border:2px solid #fff;background:none;cursor:pointer"></label><button id="vjRainbow">🌈 RAINBOW</button></div>
    <div class="vj" style="display:flex;align-items:center;gap:6px;margin:6px 0"><label style="display:flex;align-items:center;gap:6px">🌌 SKY COLOUR<input type="color" id="vjSky" value="#ff46c8" style="width:44px;height:26px;padding:0;border:2px solid #fff;background:none;cursor:pointer"></label><button id="vjSkyRb">🌈</button><button id="vjSkyOff" title="the sky's own colours">ORIGINAL</button></div>
    <select id="b8Src" title="where the world hears your music from" style="width:100%;margin:4px 0"><option value="tab">📺 SHARE THIS TAB'S SOUND</option><option value="pick">🎚 AN AUDIO INPUT (STEREO MIX / VIRTUAL CABLE)…</option></select>
    <button id="b8Listen" title="lets the world hear this tab's music (YouTube, SoundCloud...), so the 808s and bass can bend everyone's screen">🎧 808 FX: HEAR THE MUSIC</button>
    <button id="vjFlash">⚡ FLASH</button><button id="vjReset">RESET VJ</button></div>
  <div style="display:flex;gap:6px"><button id="hStage" style="flex:1">GO TO THE STAGE</button><button id="hChill" style="flex:1">GO TO THE CHILL ROOM</button></div>
  <div id="netMsg"></div>
</div>
<div id="showBar" class="hidden"></div>
<div id="toast"></div>
<div id="deckVj" class="hidden"><b>🎛 DJ DESK · EVERYONE SEES IT</b><label>TRIP<input type="range" id="dkTrip" min="0" max="1" step="0.01" value="0"></label><label>COLOUR<input type="range" id="dkHue" min="0" max="1" step="0.01" value="0"></label><label>MELT<input type="range" id="dkWarp" min="0" max="1" step="0.01" value="0"></label><label>LIGHTS<input type="range" id="dkLights" min="0" max="1" step="0.01" value="0.5"></label><button id="dkFlash">⚡ FLASH</button></div>
<button id="fsBtn" class="hidden">⛶ FULL SCREEN</button>
<div id="escMenu" class="hidden"><div class="escBox">
  <b class="escT">⏸ PAUSED <small id="escVer" style="font-size:10px;color:#9fe8ff"></small></b>
  <button id="escResume" class="big">▶ RESUME</button>
  <div class="escSec">🔊 SOUND</div>
  <label>VOLUME <input id="sVol" type="range" min="0" max="100"></label>
  <label>ISLAND MUSIC <button id="sBg"></button></label>
  <div class="escSec">🖱 CONTROLS</div>
  <label>LOOK SPEED <input id="sSens" type="range" min="20" max="300"></label>
  <label>INVERT UP / DOWN <button id="sInv"></button></label>
  <label>FIELD OF VIEW <input id="sFov" type="range" min="70" max="140"></label>
  <div class="escSec">✨ PICTURE</div>
  <label>QUALITY <button id="sQual"></button></label>
  <label>CALM MODE (NO SHAKE / FLASH / 808 WOBBLE) <button id="sCalm"></button></label>
  <label>FULL SCREEN <button id="sFull"></button></label>
  <button id="escKeys">⌨ ALL THE KEYS</button>
  <div id="escKeyList" class="hidden">WASD / STICK = WALK · MOUSE = LOOK · SPACE = JUMP · SHIFT = RUN · F = USE (ZIPLINE, ARCADE, POOL, PAINTINGS, TV) · 4 = CARPET · 7 DANCE · 8 WAVE · 9 SIT · 0 LOOK · V = CAMERA · H = MENU · L = SONG LINE · U = SIDE PANEL · ALT or \` = MOUSE BACK · ENTER = CHAT · 1-5 = EMOJI IN PINK KART</div>
  <button id="escReset">↺ RESET SETTINGS</button>
  <button id="escGames">← BACK TO THE GAMES</button>
</div></div>
<button id="tapSound" class="hidden">🔊 TAP HERE FOR THE SOUND</button>
<div id="dockBar" class="hidden"><span id="dockMsg">📺 NOW PLAYING</span><button id="dockMin">–</button></div>
<div id="quake"></div>
<div id="reqList" class="hidden"></div>
<div id="shoutLayer"></div>
<div id="shoutBox" class="hidden"><b>📣 SHOUT-OUT · EVERYONE SEES IT (MAX 40)</b><div><input maxlength="40" placeholder="TYPE YOUR MESSAGE" autocomplete="off" spellcheck="false"><button id="shoutGo">SEND</button><button id="shoutNo">✕</button></div></div>
<div id="winPick" class="hidden"><div class="wpIn"><h2>🏆 YOU WIN!</h2><p>WHERE DO YOU WANT YOUR SONG PLAYED?</p><div class="wpBtns"><button data-v="chill"><img alt=""><b>🛋 CHILL ROOM</b><span>EVERYONE SITS DOWN ON CUSHIONS AND VIBES</span></button><button data-v="stage"><img alt=""><b>🎤 STAGE</b><span>THE BIG SHOW ON THE DANCE FLOOR</span></button></div></div></div>
<div id="poolBox" class="hidden"><div class="plIn"><div class="plTop"><b>🎱 8-BALL POOL</b><span id="poolMsg"></span></div><canvas id="poolCv" width="1092" height="592"></canvas><div class="plBar"><div class="plPowW"><div id="poolPow"></div></div><button id="poolCpu">NEW GAME · VS CPU</button><button id="poolTwo">NEW GAME · 2 PLAYERS</button><button id="poolClose">✕ BACK TO THE WORLD</button></div><i>AIM WITH THE MOUSE (OR FINGER) · HOLD TO CHARGE · LET GO TO SHOOT</i></div></div>
<div id="gtvBox" class="hidden"><div class="gtvIn"><b>📺 VIDEO SCREEN · PICK A VIDEO</b><div id="gtvList"></div><div class="gtvBtns"><button id="gtvStop">⏹ STOP</button><button id="gtvClose">✕ BACK TO THE WORLD</button></div></div></div>
<div id="arcade" class="hidden"><div class="arCab">
  <div class="arMarq"><i>★</i><b>PINKMANE ARCADE</b><i>★</i></div>
  <div class="arBezel"><div class="arScreen">
    <div class="arBar"><span id="arNow">PICK A GAME · THE SHOW KEEPS PLAYING</span></div>
    <div id="arPick"></div>
    <iframe id="arFrame" class="hidden" title="arcade game" allow="autoplay; fullscreen; gamepad"></iframe>
  </div></div>
  <div class="arPanel"><div class="arStick"></div><div class="arDots"><i style="background:#ffd84a"></i><i style="background:#3ce8f0"></i><i style="background:#42e08a"></i></div><div class="arBtns"><button id="arBack" class="hidden">◀ GAMES</button><button id="arClose">✕ BACK TO THE WORLD</button></div></div>
</div></div>
<div id="chat" class="hidden"><div id="chatLog"></div><div id="chatRow"><input id="chatIn" maxlength="80" placeholder="ENTER = CHAT" autocomplete="off" spellcheck="false"><button id="chatGo">▶</button></div><div id="chatEmo"><button>🔥</button><button>😎</button><button>😊</button><button>😭</button><button>💀</button></div></div>
<button id="chatBtn" class="hidden">💬</button>
<div id="scrWrap"><canvas id="sboard" class="hidden" width="640" height="353"></canvas><div id="screen" class="hidden"></div><div id="vscreen" class="hidden"><canvas id="vsCanvas" width="256" height="120"></canvas></div></div>
<div id="musView" class="hidden"><img alt=""><div class="mvCap"><b></b><span></span><i>CLICK THE PAINTING TO LOOK CLOSE · MOVE TO LOOK AROUND</i></div><div class="mvStages hidden"></div><div class="mvBtns"><button data-mv="-1">◀</button><button data-mv="0">✕ CLOSE</button><button data-mv="1">▶</button></div></div>
<div id="atkCard" class="hidden"><b id="atkCardT"></b><input id="atkSong" maxlength="300" placeholder="PASTE YOUR SONG LINK (SOUNDCLOUD / YOUTUBE / SPOTIFY)" autocomplete="off" spellcheck="false"><div id="atkCardMsg"></div><div id="atkCardRow"><button id="atkCardGo">▶ PLAY</button><button id="atkCardNo">JUST WATCH</button></div></div>
<div id="likeBox" class="hidden"><span id="likeTitle"></span><button id="likeBtn">♥ LIKE</button></div>
<div id="wheelBox" class="hidden"><div id="wheelWrap"><div id="wheelPin"></div><div id="wheel"></div></div><div id="wheelText"></div></div>
<div id="drop" class="hidden"><div id="dropBig">🎬 BIG SCREEN<span>DROP HERE · PLAYS WITH SOUND</span></div><div id="dropTop">✨ TOP SCREEN<span>DROP HERE · LOOPS, NO SOUND</span></div></div>
<div id="rec">● REC</div>
<div id="hint">click the picture to start</div>
<div id="pad">
  <div id="stick"><div id="knob"></div></div>
  <div id="btns">
    <button id="pJump" data-key="Space">JUMP</button>
    <button id="pDown" data-key="KeyC" class="hidden">▼</button>
    <button id="pRide">WALK</button>
    <button id="pDance">💃</button>
    <button id="pCam" data-key="KeyV">🎥</button>
    <button id="pDrink" class="hidden">🧪</button>
  </div>
  <div id="topBtns"><button id="pHelp">?</button><button id="pChar">✎</button><button id="pNet" class="hidden">🌐</button><button id="pFull">⛶</button><button id="pPause">⏸</button></div>
</div>
<input id="file" type="file" accept="audio/*" class="hidden" />
<input id="vidFile" type="file" accept="video/*" class="hidden" />
<div id="loopPick" class="hidden"><b id="lpTitle">LOOP → TOP SCREEN</b><div id="lpList"></div><button id="lpCam">📷 MY CAMERA (DROIDCAM, WEBCAM…) · ONLY YOU + YOUR STREAM SEE IT</button><button id="lpPc">📂 FROM MY COMPUTER · ONLY YOU SEE IT</button><button id="lpNo">CLOSE</button></div>`;
  const $ = (id) => root.querySelector("#" + id);
  let dead = false;
  const offs = [];
  const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };


const SONGS = opts.songs || [];
const VIDEOS = opts.videos || [];    // PINKMANE's mp4 clips for the big screen (public/videos)
const VISUALS = opts.visuals || [];  // looping mp4 visuals for the top screen (public/visuals)   // PINKMANE's own songs (on the site)
// =====================================================================================================================
// PINKMANE WORLD 2: a small PS2-style 3D engine (no libraries) and a psychedelic island.
// The PS2 look: a sharp-ish picture (854 x 480), smooth rounded shapes with soft lighting from the eye-sun, painted
// textures (made right here in code), swaying grass, soft smoke, fog, and GLOW (bloom) round everything bright.
// =====================================================================================================================
const C = $("c");
const gl = C.getContext("webgl", { antialias: false, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true });   // (alpha: the video screens show THROUGH the picture, so people in front of them are really in front)

// ---------------------------------------------------------------- settings you might want to change
const QUALITY = [[854, 480], [640, 360], [1280, 720]]; // G switches: AUTO / normal / softer (more retro) / sharp
let qi = -1;   // -1 = AUTO: the world watches how fast it runs and picks the sharpness itself
// AUTO's steps, sharpest first. It starts in the middle, steps down when the picture gets choppy, and back up when there's room.
const AUTO_Q = [[1280, 720], [1067, 600], [854, 480], [704, 396], [576, 324], [448, 252]];
const AQ = { i: 2, cap: 0, t: 0, n: 0, slow: 0, fast: 0, last: 0, was: 0, hold: false };
function autoQuality(now) {
  const d = now - AQ.last; AQ.last = now;
  if (qi !== -1 || d > 250 || d <= 0 || document.hidden) return;   // (not while you picked a quality yourself, or the tab was away)
  AQ.t += d; AQ.n++;
  if (AQ.t < 2000) return;
  const fps = (AQ.n * 1000) / AQ.t; AQ.t = 0; AQ.n = 0;
  AQ.slow = fps < 40 ? AQ.slow + 1 : 0; AQ.fast = fps > 56 ? AQ.fast + 1 : 0;
  // A softer step that bought no speed means the SCREEN is the limit, not the picture (an iPhone in low power mode shows 30
  // a second whatever you draw): take that step back and stop stepping down, or the world sinks to its blurriest and stays there.
  if (AQ.slow >= 2 && !AQ.hold && AQ.was && fps < AQ.was * 1.15) { AQ.i = Math.max(0, AQ.i - 1); AQ.cap = AQ.i; AQ.hold = true; AQ.slow = 0; makeTargets(); }
  else if (AQ.slow >= 2 && !AQ.hold && AQ.i < AUTO_Q.length - 1) { AQ.was = fps; AQ.i++; AQ.cap = AQ.i; AQ.slow = 0; makeTargets(); }             // choppy for 4 s: one step softer (and don't go back above it)
  else if (AQ.fast >= 5 && AQ.i > AQ.cap) { AQ.i--; AQ.fast = 0; AQ.was = 0; makeTargets(); }                                   // smooth for 10 s: one step sharper
}
// THE VISUALS' OWN CLOCK, ZOOM and MORPH: the waves and patterns run on FX.t (FX.speed = how fast, set in the menu, remembered);
// hold Z to zoom in on anything (the waves get smaller and finer as you zoom); FX.m drifts slowly so the patterns never repeat
const FX = { t: 0, speed: (() => { try { const x = parseFloat(localStorage.getItem("pw-fxspeed")); return isNaN(x) ? 0.6 : x; } catch { return 0.6; } })(),
  zoom: 1, amt: 3, lock: false, m: [0, 0, 0], zoomWant: () => ((typeof keys !== "undefined" && keys.KeyZ) || FX.lock ? FX.amt : 1) };
const FX_SPEEDS = [0.25, 0.4, 0.6, 0.8, 1, 1.4];
function fxStep(dt) {
  FX.t += dt * FX.speed;
  const u = FX.t;   // (sums of slow waves with periods that never line up: smooth, and never the same twice)
  FX.m[0] = 0.55 * Math.sin(u * 0.037) + 0.45 * Math.sin(u * 0.0161 + 1.7);
  FX.m[1] = 0.55 * Math.sin(u * 0.029 + 2.1) + 0.45 * Math.sin(u * 0.0113 + 0.4);
  FX.m[2] = 0.55 * Math.sin(u * 0.043 + 4.2) + 0.45 * Math.sin(u * 0.0137 + 2.9);
}
function fxUni(pr) { if (pr.u.uZoom) gl.uniform1f(pr.u.uZoom, FX.zoom); if (pr.u.uMorph) gl.uniform3fv(pr.u.uMorph, FX.m); }
function fxSpeedNext() {
  const i = FX_SPEEDS.findIndex((v) => Math.abs(v - FX.speed) < 0.01);
  FX.speed = FX_SPEEDS[(i + 1) % FX_SPEEDS.length]; try { localStorage.setItem("pw-fxspeed", String(FX.speed)); } catch {}
  fxLabel(); toast(`🌀 VISUALS SPEED ${FX.speed}×`);
}
function fxLabel() { const e = $("mFx"); if (e) e.textContent = `VISUALS ${FX.speed}×`; const z = $("mZoom"); if (z) z.textContent = FX.lock ? "ZOOM: ON" : "ZOOM"; }
const SET = { outW: 1280, outH: 720, fogNear: 30, fogFar: 215, bloom: 0.9 };
let emote = 0;   // 7 dance, 9 sit, 0 stop (walking stops it too)
let waveT = 0;    // 8 WAVE: on its own, so you can wave while you sit, skate or fly the carpet (it stops by itself after a few seconds)
let cine = 0 /* 0 off, 1 orbit, 2 push-in, 3 drone, 4 low side */, cineT0 = 0, cineInit = false, tripOn = false, trip = 0;
const cs = [0, 0, 0];
let portrait = false, cam = 0 /* 0 behind, 1 first person, 2 in front */, ride = 0 /* 0 walk 1 skate 2 horse */, item = 0 /* 0 joint 1 potion 2 none */, deckOn = false;

// ---------------------------------------------------------------- shaders
const VS = `
attribute vec3 aPos; attribute vec3 aNrm; attribute vec3 aCol; attribute vec2 aUv; attribute vec2 aTile; attribute float aEm; attribute vec4 aW;
uniform mat4 uP, uV, uM; uniform mat3 uN; uniform float uTime, uWind, uWater, uTrip, uMelt, uTerrain, uPulse, uWob; uniform vec3 uCamPos;
uniform float uZoom; uniform vec3 uMorph;   // ZOOM: the waves get smaller the more you zoom in · MORPH: slow drifting numbers so the patterns never repeat
varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying vec2 vTile; varying float vEm; varying vec4 vWt; varying float vD; varying vec3 vO;
void main(){
  vec4 w = uM * vec4(aPos, 1.0);
  if (uWind > 0.5) { w.y += aW.x; w.x += sin(uTime * 2.2 + w.x * 0.35 + w.z * 0.2) * 0.12 * aPos.y; w.z += cos(uTime * 1.7 + w.x * 0.2) * 0.08 * aPos.y; }
  vec3 n = uN * aNrm;
  if (uWater > 0.5) {
    float a = w.x * 0.11 + uTime * 0.9, b = w.z * 0.09 + uTime * 0.7;
    w.y += (sin(a) * 0.35 + cos(b) * 0.3) * aW.w;                  // (aW.w = how big the waves are here: small by the shore)
    n = normalize(vec3(-cos(a) * 0.04 * aW.w, 1.0, sin(b) * 0.03 * aW.w));
  }
  if (uTerrain < 0.5 && aW.y > 0.0) {   // trees and mushrooms sway: the higher up the tree, the more; they bounce a little on the bass
    float k = aW.y;
    w.x += sin(uTime * 1.3 + w.x * 0.08 + w.z * 0.05 + k * 0.35) * k * 0.035 * (1.0 + uPulse * 2.0);
    w.z += cos(uTime * 1.05 + w.z * 0.07 + w.x * 0.03 + k * 0.3) * k * 0.03 * (1.0 + uPulse * 2.0);
    w.y += sin(uTime * 2.1 + k * 1.3 + w.x * 0.5) * 0.015 * k;
  }
  if (uMelt > 0.5 && uTrip > 0.001) {   // TRIP: tall things sway and melt (the higher up, the more), the ground stays put
    float hg = max(0.0, w.y - 1.0);
    w.x += sin(w.y * 0.35 + uTime * 1.3 + w.z * 0.04) * uTrip * hg * 0.06;
    w.z += cos(w.y * 0.3 + uTime * 1.1 + w.x * 0.04) * uTrip * hg * 0.06;
  }
  if (uWob > 0.5) {   // LIQUID: every shape ripples, and the closer you are to it the more it moves
    float dc = length(w.xyz - uCamPos), nk = 1.0 - smoothstep(3.0, 32.0, dc);
    float a = 0.025 + 0.13 * nk + 0.1 * uTrip;
    vec3 nn = normalize(n);
    vec3 q = w.xyz * uZoom * (1.0 + 0.3 * uMorph.x);   // (zoomed in: smaller, finer waves; their size and direction drift)
    w.xyz += nn * sin(q.x * 2.1 + q.y * (2.7 + uMorph.y) + uTime * 2.3) * cos(q.z * (1.9 - 0.7 * uMorph.z) - q.y * 1.3 + uTime * 1.7 + uMorph.x * 3.0) * a / uZoom;
    w.xyz += vec3(sin(q.y * 1.6 + q.x * 0.5 * uMorph.z + uTime * 1.4), 0.0, cos(q.y * 1.4 - q.z * 0.5 * uMorph.y + uTime * 1.2)) * a * 0.5 / uZoom;
    w.xyz += nn * sin(q.x * 0.37 + q.z * 0.29 + uTime * 0.4 + uMorph.y * 4.0) * a * 0.6 / uZoom;   // a big slow swell under it all
  }
  vN = n; vW = w.xyz; vO = aPos; vCol = aCol; vUv = aUv; vTile = aTile; vEm = aEm; vWt = aW;
  vec4 v = uV * w; vD = -v.z;
  gl_Position = uP * v;
}`;
const FS = `precision highp float;
varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying vec2 vTile; varying float vEm; varying vec4 vWt; varying float vD; varying vec3 vO;
uniform float uZoom; uniform vec3 uMorph;
uniform vec4 uTint; uniform sampler2D uAtlas; uniform vec3 uSun, uSunCol, uSkyCol, uGndCol, uFog, uCamPos; uniform float uFogN, uFogF, uTerrain, uWater, uTime, uPulse, uFlat, uTrip, uSolid, uLightK, uLightT;
vec3 hueRot(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
vec4 tile(vec2 t, vec2 uv){ return texture2D(uAtlas, (t + 0.02 + fract(uv) * 0.96) / 4.0); }
vec3 palF(float t){ return 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }   // (a steady random number per grain cell)
void main(){
  vec4 tex;
  float em = vEm;
  // the surfaces breathe: the painted textures crawl slowly (a lot more in TRIP MODE)
  // LIQUID TEXTURES: every painted detail swirls and flows like liquid; the closer you look, the stronger
  float vis = 1.0 - uSolid;   // (PINKMANE and the crew stay solid: no visuals on them)
  float nearK = (1.0 - smoothstep(2.0, 28.0, vD)) * vis;
  float zf = uZoom * (1.0 + 0.3 * uMorph.x), zu = uZoom * (1.0 + 0.35 * uMorph.y);   // (zoom = smaller waves; the morph keeps them changing)
  vec2 w1 = vec2(sin((vW.y * (2.1 + 0.8 * uMorph.z) + vW.x * 1.3) * zf + uTime * 1.2 + vUv.y * 9.0 * zu), cos((vW.x * 1.7 - vW.z * (2.3 - 0.8 * uMorph.x)) * zf + uTime * 1.0 + vUv.x * 9.0 * zu));
  vec2 w2 = vec2(sin(vUv.y * 17.0 * zu + w1.x * (2.0 + uMorph.y) + uTime * 1.9), cos(vUv.x * 15.0 * zu + w1.y * (2.0 - uMorph.z) - uTime * 1.6));
  vec2 crawl = (w1 * 0.6 + w2 * 0.4) * (0.03 + 0.17 * nearK + 0.12 * uTrip) * vis / sqrt(uZoom);
  float blade = 1.0 - step(0.01, abs(vTile.x) + abs(vTile.y - 2.0));   // grass blades: they only sway in the wind (warping their picture showed the square cards they're drawn on)
  vec2 uvC = vUv + crawl * (1.0 - blade);
  if (uTerrain > 0.5) {
    // the ground blends 4 painted textures: grass, sand, rock, lava
    tex = tile(vec2(0.0, 0.0), uvC) * vWt.x + tile(vec2(1.0, 0.0), uvC) * vWt.y + tile(vec2(2.0, 0.0), uvC) * vWt.z;
    vec4 lv = tile(vec2(3.0, 0.0), uvC * 0.7);
    tex += lv * vWt.w;
    em += vWt.w * smoothstep(0.45, 0.85, lv.r) * (1.4 + sin(uTime * 2.0 + vW.x * 0.3) * 0.4);   // the lava cracks glow
  } else if (vTile.x < 0.0) tex = vec4(1.0);
  else tex = tile(vTile, uvC);
  if (tex.a < 0.5) discard;
  vec3 base = tex.rgb * vCol;
  if (uTint.a > 0.0) { base = uTint.rgb; em = max(em, uTint.a); }   // (the disco floor and the flames get their colour per frame)
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec3 vdir = normalize(uCamPos - vW);
  float dif = max(dot(n, uSun), 0.0);
  vec3 hemi = mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5);
  vec3 c = base * (hemi + uSunCol * dif * (1.0 - uFlat) + uFlat * 0.9);
  float rim = pow(1.0 - max(dot(n, vdir), 0.0), 3.0);
  c += rim * uSkyCol * 0.45 * (1.0 - uFlat);
  if (uWater > 0.5) {
    float fr = 0.25 + 0.75 * pow(1.0 - max(dot(n, vdir), 0.0), 4.0);
    c = mix(c, uSkyCol * 1.3 + vec3(0.25, 0.05, 0.2), fr * 0.7);
    vec3 h = normalize(uSun + vdir);
    c += uSunCol * pow(max(dot(n, h), 0.0), 120.0) * 2.0;
  }
  c += base * em * (1.0 + uPulse);
  // colour ripples rolling out across the land from the stone circle (only near you, so flying high there are no dots)
  {
    float rip = sin(length(vW.xz) * 0.25 - uTime * 1.6);
    c += palF(uTime * 0.03 + length(vW.xz) * 0.004) * smoothstep(0.93, 1.0, rip) * (0.1 + 0.25 * uTrip) * uTerrain * (1.0 - smoothstep(15.0, 45.0, vD));
  }
  // UP CLOSE: mirrored neon fractal lines bloom on whatever you look at closely (and everywhere in TRIP MODE)
  {
    float kk = (nearK * 0.6 + uTrip * 0.45 * vis) * (1.0 - blade);
    if (kk > 0.01) {
      vec2 p = (fract(uvC * 0.5 * uZoom + uTime * 0.02) - 0.5) * (2.6 + 0.5 * uMorph.z);
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 5; i++) {
        p = abs(p) / (dot(p, p) + 0.05) - vec2(0.86 + 0.05 * sin(uTime * 0.4) + 0.05 * uMorph.x, 0.62 + 0.05 * cos(uTime * 0.33) + 0.05 * uMorph.y);
        float l = length(p);
        acc += palF(l * 0.3 + float(i) * 0.15 + uTime * 0.12) * exp(-abs(l - 1.0) * 7.0);
      }
      c += acc * 0.32 * kk * (0.5 + dot(base, vec3(0.4))) * (1.0 + uPulse);
    }
  }
  // MOVING LIGHTS: three coloured spotlights sweeping slowly round the island
  for (int i = 0; i < 3; i++) {
    float fi = float(i), sp = 0.07 + fi * 0.025, rad = 35.0 + fi * 25.0;
    vec2 lp = vec2(cos(uLightT * sp + fi * 2.1), sin(uLightT * sp * 1.3 + fi * 2.1)) * rad;
    float d2 = dot(vW.xz - lp, vW.xz - lp);
    vec3 lc = i == 0 ? vec3(1.0, 0.25, 0.85) : i == 1 ? vec3(0.2, 0.9, 1.0) : vec3(1.0, 0.85, 0.2);
    c += base * lc * exp(-d2 / 600.0) * 0.42 * uLightK * (1.0 + uPulse * 0.6);
  }
  if (uTrip > 0.001) c = mix(c, hueRot(c, uTime * 0.8 + (vW.x * (1.0 + 0.5 * uMorph.y) + vW.z * (1.0 - 0.4 * uMorph.x)) * 0.04 * uZoom + sin(vW.y * 0.3 * uZoom + uTime + uMorph.z * 2.0) * 1.5), uTrip * 0.75);   // TRIP: colour waves wash over everything
  // THE SEA FLOOR is trippy: neon waves and rings crawl over the ground down there (you see them when you dive)
  if (uTerrain > 0.5 && vW.y < -1.6) {
    float dK = smoothstep(-1.6, -4.5, vW.y);
    vec2 q = vW.xz * 0.12;
    float kk = sin(q.x * 3.0 + uTime * 0.7 + sin(q.y * 2.0 + uTime * 0.5) * 2.0) + sin(length(q * 2.3) * 2.0 - uTime * 1.3);
    vec3 neon = palF(kk * 0.25 + uTime * 0.05 + vW.y * 0.03);
    c = mix(c, neon * (0.45 + 0.35 * sin(kk * 3.0)), dK * 0.7);
    c += neon * smoothstep(0.82, 1.0, sin(kk * 6.0)) * 0.7 * dK;
  }
  // GRAIN, like Procreate's noise: a fine, still speckle stuck to each thing's own surface (it moves with it), about 7% lighter/darker.
  // The specks grow with distance (always about two pixels), so it reads the same everywhere and never flickers.
  {
    float lod = log2(max(vD, 0.3) * 0.0055), l0 = floor(lod), t = lod - l0, sA = exp2(l0);   // (each speck stays about two pixels big, near or far)
    float gn = mix(h3(floor(vO / sA)), h3(floor(vO / (sA * 2.0)) + 17.0), t) - 0.5;
    c *= 1.0 + gn * 0.16 * (1.0 - smoothstep(90.0, 160.0, vD));
  }
  float f = smoothstep(uFogN, uFogF, vD);
  f = max(f, smoothstep(9.0, -1.5, vW.y) * smoothstep(45.0, 170.0, vD) * 0.55 * step(-0.6, uCamPos.y));   // a low mist over the sea and the shore, far away (hides the edge of the world)
  c = mix(c, uFog, f * 0.92);
  gl_FragColor = vec4(c, 1.0);
}`;
const SKY_VS = `attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos; gl_Position = vec4(aPos, 0.9999, 1.0); }`;
const SKY_FS = `precision highp float;
varying vec2 vUv; uniform float uTime, uYaw, uPitch, uAsp, uFov, uPulse, uTrip; uniform vec3 uFog; uniform float uZoom; uniform vec3 uMorph; uniform vec4 uSkyT; uniform sampler2D uSkyV; uniform float uVidK, uVidP;
vec3 pal(float t);
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// neon static: short diagonal streaks of green, pink, cyan, yellow and violet on black, flickering, drifting, with dark patches
vec3 dmtStatic(vec3 dir){
  vec2 q = dir.xz / (dir.y + 0.35) * 2.2;                                  // a dome over your head (no seam straight up)
  q = mat2(0.8, -0.6, 0.6, 0.8) * q;                                       // the streaks run on a diagonal
  q += vec2(uTime * 0.05, -uTime * 0.03);                                  // ...and slowly drift
  float fr = floor(uTime * 12.0);                                        // it flickers 12 times a second
  vec2 g = vec2(q.x * 11.0, q.y * 44.0);
  g.x += floor(g.y) * 0.37;                                                // stagger the rows so they don't line up
  vec2 cell = floor(g), f = fract(g);
  float h = h21(cell + fr * 1.7);
  float on = step(0.48, h) * smoothstep(0.0, 0.15, f.x) * smoothstep(1.0, 0.75, f.x);
  vec3 col = pal(h21(cell * 1.3 + fr) * 0.9 + 0.1);
  col = mix(col, vec3(0.3, 1.0, 0.35), step(0.8, h21(cell + 7.0 + fr))); // lots of acid green, like the video
  col = pow(col, vec3(0.7)) * (0.6 + 0.6 * h);
  // big slow dark patches swirling through it
  float m = sin(q.x * 3.1 + uTime * 0.4) * sin(q.y * 2.3 - uTime * 0.3) + sin((q.x + q.y) * 1.7 + uTime * 0.25);
  return col * on * smoothstep(-1.2, 0.6, m);
}
vec3 pal(float t){ return 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }
// THE DMT KALEIDOSCOPE: the sky is folded into mirrored slices round the top of the sky, then folded again and again
vec3 kaleido(float az, float el, float slices, float zoom, float spin){
  float r = (1.5708 - el) * zoom * (1.0 + 0.25 * uMorph.z);   // (the sky's patterns stay the same size when you zoom)
  float a = az + uTime * spin;
  float seg = 6.2832 / slices; a = mod(a, seg); a = abs(a - seg * 0.5);
  vec2 p = vec2(cos(a), sin(a)) * r;
  vec3 k = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    p = abs(p) / (dot(p, p) + 0.03) - vec2(0.82 + 0.07 * sin(uTime * 0.13) + 0.06 * uMorph.x, 0.55 + 0.06 * cos(uTime * 0.11) + 0.05 * uMorph.y);
    float l = length(p);
    k += pal(l * 0.22 + float(i) * 0.13 + uTime * 0.05) * exp(-abs(l - 1.0) * 4.0);
  }
  return pow(k * 0.5, vec3(1.35));
}
void main(){
  // the direction this pixel looks at
  // the real direction of this pixel (works even looking straight up)
  float th = tan(uFov / 2.0);
  vec3 F = vec3(sin(uYaw) * cos(uPitch), sin(uPitch), cos(uYaw) * cos(uPitch));
  vec3 U = vec3(-sin(uYaw) * sin(uPitch), cos(uPitch), -cos(uYaw) * sin(uPitch));
  vec3 R = vec3(-cos(uYaw), 0.0, sin(uYaw));
  vec3 rd = normalize(F + R * vUv.x * uAsp * th + U * vUv.y * th);
  float az = atan(rd.x, rd.z);
  float el = asin(clamp(rd.y, -1.0, 1.0));
  float s = sin(az * 4.0 + el * 8.0 + sin(el * 6.0 + uTime * 0.35) * 2.2 + uTime * 0.18);
  float s2 = sin(az * 9.0 - el * 12.0 + uTime * 0.45 + sin(az * 3.0) * 1.5);
  vec3 top = vec3(0.07, 0.02, 0.18), mid = vec3(0.38, 0.08, 0.55), hor = vec3(1.0, 0.42, 0.32);
  vec3 c = mix(hor, mid, smoothstep(-0.04, 0.32, el));
  c = mix(c, top, smoothstep(0.3, 1.0, el));
  c += vec3(0.38, 0.06, 0.42) * smoothstep(0.35, 1.0, s) * smoothstep(0.0, 0.3, el);   // the swirls
  c += vec3(0.05, 0.28, 0.38) * smoothstep(0.6, 1.0, s2) * smoothstep(0.12, 0.6, el);
  // THE EYE-SUN
  vec2 d = vec2(mod(az - 0.6 + 3.14159, 6.28318) - 3.14159, el - 0.22);
  float r = length(d * vec2(1.0, 1.1));
  float ang = atan(d.y, d.x);
  float flame = 0.085 + 0.018 * sin(ang * 11.0 + uTime * 3.0) + 0.01 * sin(ang * 5.0 - uTime * 2.0) + uPulse * 0.02;
  c += vec3(1.0, 0.45, 0.12) * 0.9 * smoothstep(flame + 0.22, flame, r);                // its glow
  if (r < flame) {
    c = mix(vec3(1.4, 1.1, 0.4), vec3(1.2, 0.35, 0.05), smoothstep(0.0, flame, r));
    float pw = 0.009 + 0.004 * sin(uTime * 0.8);
    if (abs(d.x) < pw * (1.0 - abs(d.y) / 0.07) && abs(d.y) < 0.07) c = vec3(0.05, 0.0, 0.0);   // the pupil
  }
  // the stars: little round dots that sit still and glow softly. Now and then, each on its own random clock (every
  // 15 to 40 seconds), one of them twinkles for about a second. (They used to all blink fast, all the time.)
  vec2 gp = vec2(az, el) * 140.0, g = floor(gp), gf = fract(gp) - 0.5;
  float h = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453);
  if (h > 0.988 && el > 0.15) {
    float h2 = fract(h * 731.7), h3 = fract(h * 1913.3);
    float ph = fract(uTime / (15.0 + 25.0 * h2) + h3);
    float tw = smoothstep(0.0, 0.025, ph) * smoothstep(0.06, 0.025, ph);
    float dotK = smoothstep(0.42, 0.12, length(gf));
    c += vec3(0.9, 0.92, 1.0) * dotK * (0.32 + 0.55 * h2 * 0.5 + 0.9 * tw);
  }
  vec3 kal = kaleido(az, el, 10.0, 1.35, 0.03);
  vec3 dir = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el));
  vec3 st = dmtStatic(dir);
  float topK = smoothstep(0.28 - 0.3 * uTrip, 0.75, el);                     // strongest straight up; in trip mode it reaches lower
  c = mix(c, st * 1.15 + kal * 0.18, topK * uTrip);   // the neon static: TRIP MODE only
  c = c * (1.0 - 0.25 * smoothstep(0.05, 0.4, el)) + kal * (0.85 + 0.35 * uTrip) * smoothstep(0.05, 0.4, el) * vec3(1.0, 0.8, 1.0);
  if (uTrip > 0.01) c = mix(c, kaleido(az * 2.0, el * 0.6 + 0.4, 6.0, 2.2, -0.06) * 1.4, uTrip * 0.35 * smoothstep(-0.02, 0.25, el));
  c = c / (1.0 + max(c - 0.8, 0.0));   // keep the brightest bits from burning out
  if (uVidK > 0.0) {   // A VIDEO AS THE SKY: folded into 6 mirrored slices round the top of the sky (a kaleidoscope dome, no seams), slowly turning
    float vr = (1.5708 - el) / 1.5708;
    float va = az + uTime * 0.025; float vseg = 6.2832 / 6.0; va = mod(va, vseg); va = abs(va - vseg * 0.5);
    vec2 vq = vec2(cos(va), sin(va)) * vr * (1.0 - 0.07 * uVidP) * vec2(0.95, 1.7) + vec2(0.06, 0.08);
    vq = 1.0 - abs(1.0 - mod(vq, 2.0));
    vec3 vid = texture2D(uSkyV, vq).rgb;
    vid = mix(vid, uFog, smoothstep(0.7, 1.0, vr) * 0.8);
    c = mix(c, vid * 0.9, uVidK * (1.0 - smoothstep(0.9, 1.06, vr)));
  }
  if (uSkyT.a > 0.0) { float L = dot(c, vec3(0.3, 0.5, 0.2)); vec3 tc = uSkyT.rgb / max(0.2, max(uSkyT.r, max(uSkyT.g, uSkyT.b))); tc = mix(vec3(dot(tc, vec3(0.33))), tc, 1.6); tc = clamp(tc, 0.0, 1.0); c = mix(c, tc * (0.1 + L * 1.6) + vec3(L * L * 0.25), uSkyT.a); }   // (pale colours get their colour pushed up, so the sky never turns flat grey)   // PINKMANE's SKY COLOUR: the same sky, in his colour   // a second, wilder layer lower down
  c = mix(uFog, c, smoothstep(-0.1, 0.06, el));
  gl_FragColor = vec4(c, 1.0);
}`;
const TEX_VS = `attribute vec3 aPos; attribute vec2 aUv; uniform mat4 uP, uV, uM; varying vec2 vUv; void main(){ gl_Position = uP * uV * uM * vec4(aPos, 1.0); vUv = aUv; }`;
const TEX_FS = `precision mediump float; varying vec2 vUv; uniform sampler2D uTex; void main(){ gl_FragColor = vec4(texture2D(uTex, vUv).rgb, 1.0); }`;   // (true colours: no extra brightness)
// soft smoke puffs (billboards that always face you)
const PUFF_VS = `attribute vec2 aPos; uniform mat4 uP, uV; uniform vec3 uC; uniform float uS; varying vec2 vUv;
void main(){ vec4 v = uV * vec4(uC, 1.0); v.xy += aPos * uS; vUv = aPos; gl_Position = uP * v; }`;
const PUFF_FS = `precision mediump float; varying vec2 vUv; uniform float uA; uniform vec3 uCol;
void main(){ float d = length(vUv); if (d > 1.0) discard; gl_FragColor = vec4(uCol, uA * (1.0 - d) * (1.0 - d)); }`;
// post: the bright parts, blurred, added back on (GLOW), plus a vignette and a bit of colour
const FULL_VS = `attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
const BRIGHT_FS = `precision mediump float; varying vec2 vUv; uniform sampler2D uTex;
void main(){ vec3 c = texture2D(uTex, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.62, 1.0, l), 1.0); }`;
const BLUR_FS = `precision mediump float; varying vec2 vUv; uniform sampler2D uTex; uniform vec2 uDir;
void main(){ vec3 c = texture2D(uTex, vUv).rgb * 0.227;
  c += (texture2D(uTex, vUv + uDir * 1.38).rgb + texture2D(uTex, vUv - uDir * 1.38).rgb) * 0.316;
  c += (texture2D(uTex, vUv + uDir * 3.23).rgb + texture2D(uTex, vUv - uDir * 3.23).rgb) * 0.07;
  gl_FragColor = vec4(c, 1.0); }`;
const COMP_FS = `precision mediump float; varying vec2 vUv; uniform sampler2D uTex, uBloom; uniform float uBloomK, uTime, uShake, uTrip, uHue, uFlash, uWarp, uUnder;
vec3 hueRot(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
void main(){
  vec2 uv = vUv + vec2(uShake * 0.003, 0.0);
  uv += vec2(sin(uv.y * 18.0 + uTime * 2.0), cos(uv.x * 14.0 + uTime * 1.6)) * (0.003 * uTrip + 0.009 * uWarp);   // TRIP: the picture breathes (VJ WARP: a lot)
  uv += vec2(sin(uv.y * 30.0 + uTime * 2.5), cos(uv.x * 24.0 + uTime * 2.0)) * 0.004 * uUnder;                       // UNDERWATER: everything wobbles
  float ab = 0.0012 * (1.0 + uTrip * 2.5);
  vec3 c = vec3(texture2D(uTex, uv + vec2(ab, 0.0)).r, texture2D(uTex, uv).g, texture2D(uTex, uv - vec2(ab, 0.0)).b);
  if (uTrip > 0.01) {
    vec3 e = texture2D(uTex, (uv - 0.5) * (0.96 + 0.02 * sin(uTime)) + 0.5).rgb;     // a zoomed echo
    c = mix(c, max(c, e), 0.14 * uTrip);
    float band = sin(length(vUv - 0.5) * 22.0 - uTime * 3.0);                         // rainbow rings rolling out from the middle
    c = mix(c, hueRot(c, band * 1.3 + uTime * 0.6), uTrip * 0.4);
  }
  c += texture2D(uBloom, uv).rgb * uBloomK;
  if (uHue > 0.001) c = hueRot(c, uHue * 6.2832);                       // VJ: shift every colour
  if (uUnder > 0.01) {   // UNDERWATER: blue-green, light rays from above, and the edge of your goggles
    c = mix(c, c * vec3(0.5, 0.95, 1.1) + vec3(0.0, 0.03, 0.08), uUnder * 0.75);
    float ray = pow(max(0.0, sin(vUv.x * 38.0 + uTime * 0.6 + sin(vUv.x * 7.0 + uTime) * 2.0)), 10.0) * smoothstep(0.35, 1.0, vUv.y);
    c += vec3(0.3, 0.75, 0.85) * ray * 0.22 * uUnder;
    vec2 g1 = (vUv - vec2(0.3, 0.52)) * vec2(1.0, 1.35), g2 = (vUv - vec2(0.7, 0.52)) * vec2(1.0, 1.35);
    float lens = min(length(g1), length(g2));
    c *= mix(1.0, 0.45 + 0.55 * smoothstep(0.5, 0.4, lens), uUnder * 0.8);   // (soft: you still see down to the floor)
  }
  c = mix(c, vec3(1.0, 0.72, 0.95), uFlash * 0.65);                    // VJ: FLASH
  c = c / (1.0 + c * 0.18);                                   // soft highlights
  c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.18);      // a touch more colour
  float v = smoothstep(1.15, 0.35, length(vUv - 0.5) * 1.4);  // the vignette
  c *= 0.55 + 0.45 * v;
  // (the grain now sits on each thing itself, in the scene: no flat grain over the whole screen)
  float A = texture2D(uTex, uv).a;   // 0 = a video screen is seen here: the picture is see-through and the real player behind it shows
  gl_FragColor = vec4(c * A, A);
}`;
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = gl.getUniformLocation(p, a.name); }
  const at = {};
  return { p, u, a: (name) => (name in at ? at[name] : (at[name] = gl.getAttribLocation(p, name))) };
}
const P = prog(VS, FS), SKY = prog(SKY_VS, SKY_FS), TEX = prog(TEX_VS, TEX_FS), PUFF = prog(PUFF_VS, PUFF_FS);
const BRIGHT = prog(FULL_VS, BRIGHT_FS), BLUR = prog(FULL_VS, BLUR_FS), COMP = prog(FULL_VS, COMP_FS);
// the "screen cutters": where a playing screen is visible (nothing in front of it), the picture becomes see-through
{ const w = $("scrWrap"); if (w && C.parentNode) C.parentNode.insertBefore(w, C); }   // the screens' layer goes UNDER the 3D picture
const CUT = prog(`attribute vec3 aPos; uniform mat4 uP, uV; void main(){ gl_Position = uP * uV * vec4(aPos, 1.0); }`, `precision mediump float; void main(){ gl_FragColor = vec4(0.0); }`);
const cutBuf = gl.createBuffer();
let SCR_UNDER = true;   // false on phones' docked player / full video: then the old way (the player on top)
function drawCutters() {
  // 1) the whole picture is solid again (only the alpha is touched: the colours stay)
  gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  const quads = [];
  if (SCR_UNDER) for (const id of ["sboard", "screen", "vscreen"]) {
    const b = $(id); if (!b || b.dataset.on !== "1" || !b._S) continue;
    const S = b._S, P = S.pts || [[S.x, S.y1, S.z0], [S.x, S.y1, S.z1], [S.x, S.y0, S.z1], [S.x, S.y0, S.z0]];
    const Q = P.map((q) => { const d = [camPos[0] - q[0], camPos[1] - q[1], camPos[2] - q[2]], l = Math.hypot(...d) || 1; return [q[0] + d[0] / l * 0.16, q[1] + d[1] / l * 0.16, q[2] + d[2] / l * 0.16]; });   // (a hair in front of the 3D screen)
    quads.push(...Q[0], ...Q[1], ...Q[2], ...Q[0], ...Q[2], ...Q[3]);
  }
  if (quads.length) {
    // 2) cut them out: only where nothing is in front (the depth test keeps people, hair and pets solid)
    gl.useProgram(CUT.p); gl.uniformMatrix4fv(CUT.u.uP, false, PROJ); gl.uniformMatrix4fv(CUT.u.uV, false, VIEW);
    gl.bindBuffer(gl.ARRAY_BUFFER, cutBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(quads), gl.DYNAMIC_DRAW);
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    const a = CUT.a("aPos"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, quads.length / 3);
    gl.depthMask(true); gl.disableVertexAttribArray(a);
    gl.useProgram(P.p); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
  }
  gl.colorMask(true, true, true, true);
}
const quadBuf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

// ---------------------------------------------------------------- maths (column-major 4x4 matrices)
const M4 = {
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; },
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  id() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  sc(x, y, z) { return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; },
};
const chain = (...ms) => ms.reduce((a, b) => M4.mul(a, b));
const T = (x, y, z, ry = 0, rx = 0, rz = 0) => chain(M4.tr(x, y, z), M4.ry(ry), M4.rx(rx), M4.rz(rz));
const apply = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const applyN = (m, x, y, z) => { const v = [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z]; const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const norm3 = (m) => [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]];

// ---------------------------------------------------------------- THE PAINTED TEXTURES (a 4 x 4 sheet, made in code)
// 0 grass · 1 sand · 2 rock · 3 lava · 4 wood planks · 5 stone bricks · 6 bark · 7 roof tiles
// 8 grass blades (see-through) · 9 plaster · 10 baggy pants · 11 the portal swirl · 12 needles · 13 skull shirt · 14 horse · 15 smooth stone
const TILE = { grass: [0, 0], sand: [1, 0], rock: [2, 0], lava: [3, 0], wood: [0, 1], brick: [1, 1], bark: [2, 1], roof: [3, 1], blades: [0, 2], plaster: [1, 2], pants: [2, 2], portal: [3, 2], needles: [0, 3], shirt: [1, 3], horse: [2, 3], stone: [3, 3], none: [-1, -1] };
const atlas = document.createElement("canvas"); atlas.width = atlas.height = 1024;
{
  const g = atlas.getContext("2d");
  let s = 1; const R = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const tileAt = (tx, ty, fn) => { g.save(); g.translate(tx * 256, ty * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); fn(); g.restore(); };
  const speck = (n, cols, size) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(R() * cols.length)]; const sz = size * (0.5 + R()); g.fillRect(R() * 256, R() * 256, sz, sz); } };
  tileAt(0, 0, () => { g.fillStyle = "#5e9a2c"; g.fillRect(0, 0, 256, 256); speck(2600, ["#4c8a22", "#73b23a", "#3e7a1c", "#86c247"], 3); for (let i = 0; i < 500; i++) { g.strokeStyle = R() < 0.5 ? "#8fd04e" : "#2f6a16"; g.beginPath(); const x = R() * 256, y = R() * 256; g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y - 6); g.stroke(); } });
  tileAt(1, 0, () => { g.fillStyle = "#d8b07a"; g.fillRect(0, 0, 256, 256); speck(3000, ["#c89c66", "#e6c48e", "#b98a58"], 2); for (let y = 0; y < 256; y += 9) { g.strokeStyle = "rgba(150,110,70,0.25)"; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3); g.stroke(); } });
  tileAt(2, 0, () => { g.fillStyle = "#7a7078"; g.fillRect(0, 0, 256, 256); speck(1800, ["#6a6068", "#8c8290", "#5a5058", "#968c98"], 6); g.strokeStyle = "#3a3238"; g.lineWidth = 2; for (let i = 0; i < 26; i++) { g.beginPath(); let x = R() * 256, y = R() * 256; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 40; y += (R() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } });
  tileAt(3, 0, () => { g.fillStyle = "#1a0616"; g.fillRect(0, 0, 256, 256); speck(1200, ["#2a0a26", "#120310", "#381034"], 8); for (let i = 0; i < 34; i++) { g.strokeStyle = R() < 0.4 ? "#ffb0f0" : "#ff2fc0"; g.lineWidth = 2 + R() * 3; g.beginPath(); let x = R() * 256, y = R() * 256; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - 0.5) * 50; y += (R() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); } });
  tileAt(0, 1, () => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#7a4e2c", "#6a4226", "#845632", "#704828"][i % 4]; g.fillRect(0, i * 32, 256, 31); g.fillStyle = "#2c1a0e"; g.fillRect(0, i * 32 + 30, 256, 2); for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(40,20,8,0.25)"; g.fillRect(R() * 256, i * 32 + R() * 28, 30 + R() * 60, 1); } g.fillStyle = "#3a2212"; g.fillRect(((i * 97) % 200) + 20, i * 32 + 12, 3, 3); } });
  tileAt(1, 1, () => { g.fillStyle = "#3a3438"; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) { const x = c * 56 - (r % 2 ? 28 : 0), y = r * 32; const k = 0.8 + R() * 0.35; g.fillStyle = `rgb(${130 * k},${122 * k},${126 * k})`; g.fillRect(x + 2, y + 2, 52, 28); } speck(900, ["rgba(0,0,0,0.2)", "rgba(255,255,255,0.12)"], 3); });
  tileAt(2, 1, () => { g.fillStyle = "#4a2e1c"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { g.strokeStyle = R() < 0.5 ? "#2c1a0e" : "#5e3c26"; g.lineWidth = 2 + R() * 3; const x = R() * 256; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (R() - 0.5) * 30, 80, x + (R() - 0.5) * 30, 170, x, 256); g.stroke(); } });
  tileAt(3, 1, () => { g.fillStyle = "#2a1630"; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) { const x = c * 30 - (r % 2 ? 15 : 0), y = r * 26; g.fillStyle = ["#4a2850", "#3c2044", "#562e5c"][(r + c) % 3]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 28, y); g.lineTo(x + 28, y + 18); g.quadraticCurveTo(x + 14, y + 28, x, y + 18); g.fill(); } });
  tileAt(0, 2, () => { g.clearRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { const x = 10 + R() * 236, h = 120 + R() * 130, lean = (R() - 0.5) * 50; g.fillStyle = ["#5e9a2c", "#73b23a", "#4c8a22", "#86c247"][i % 4]; g.beginPath(); g.moveTo(x - 4, 256); g.quadraticCurveTo(x + lean * 0.4, 256 - h * 0.6, x + lean, 256 - h); g.quadraticCurveTo(x + lean * 0.4 + 2, 256 - h * 0.6, x + 4, 256); g.fill(); } });
  tileAt(1, 2, () => { g.fillStyle = "#6a5468"; g.fillRect(0, 0, 256, 256); speck(3000, ["#5a4458", "#7a6478", "#4c3a4a"], 3); for (let i = 0; i < 10; i++) { g.strokeStyle = "rgba(30,20,30,0.5)"; g.beginPath(); let x = R() * 256, y = R() * 256; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 30; y += R() * 30; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = "#3a2a3a"; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256); });
  tileAt(2, 2, () => { g.fillStyle = "#7c7c80"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { g.fillStyle = R() < 0.5 ? "#5c5c62" : "#98989c"; g.beginPath(); g.ellipse(R() * 256, R() * 256, 6 + R() * 22, 3 + R() * 10, R() * 3, 0, 7); g.fill(); } speck(1500, ["#6a6a70", "#8a8a8e"], 2); });
  tileAt(3, 2, () => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "#fff0c0"); gr.addColorStop(0.3, "#ff8a30"); gr.addColorStop(0.7, "#e0208a"); gr.addColorStop(1, "#5a1a8a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 5; for (let k = 0; k < 4; k++) { g.beginPath(); for (let a = 0; a < 12; a += 0.1) { const r = a * 10; g.lineTo(128 + Math.cos(a + k * 1.57) * r, 128 + Math.sin(a + k * 1.57) * r); } g.stroke(); } });
  tileAt(0, 3, () => { g.fillStyle = "#14402a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.strokeStyle = ["#1c5a36", "#0c3020", "#287048"][i % 3]; g.beginPath(); const x = R() * 256, y = R() * 256; g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 10, y + 8 + R() * 6); g.stroke(); } });
  tileAt(1, 3, () => { g.fillStyle = "#111114"; g.fillRect(0, 0, 256, 256); speck(800, ["#1c1c22", "#08080a"], 3); g.fillStyle = "#f2f0ea"; g.beginPath(); g.arc(128, 116, 26, 0, 7); g.fill(); g.fillRect(110, 132, 36, 22); g.fillStyle = "#c81c28"; g.beginPath(); g.arc(118, 114, 8, 0, 7); g.arc(138, 114, 8, 0, 7); g.fill(); g.fillStyle = "#111114"; for (let i = 0; i < 4; i++) g.fillRect(114 + i * 8, 140, 3, 14); });
  tileAt(2, 3, () => { g.fillStyle = "#8a5a36"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { g.strokeStyle = R() < 0.5 ? "#7a4c2c" : "#9a6a42"; g.beginPath(); const x = R() * 256, y = R() * 256; g.moveTo(x, y); g.lineTo(x + 6, y + (R() - 0.5) * 2); g.stroke(); } });
  tileAt(3, 3, () => { g.fillStyle = "#8a8086"; g.fillRect(0, 0, 256, 256); speck(2200, ["#7c7278", "#988e94", "#6e646a"], 5); for (let i = 0; i < 8; i++) { g.strokeStyle = "rgba(50,40,46,0.6)"; g.beginPath(); let x = R() * 256, y = R() * 256; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 30; y += (R() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); } });
}
const atlasTex = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, atlasTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

// ---------------------------------------------------------------- building smooth shapes
// every vertex: position 3, normal 3, colour 3, texture coords 2, which texture 2, glow 1, ground blend 4 = 18 numbers
const STRIDE = 18;
class Mesh {
  constructor() { this.d = []; }
  v(p, n, col, uv, tile, em, w) {
    if (!w && this.sway !== undefined) w = [0, Math.max(0, p[1] - this.sway), 0, 0];   // (for swaying trees and mushrooms)
    this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], uv[0], uv[1], tile[0], tile[1], em, w ? w[0] : 0, w ? w[1] : 0, w ? w[2] : 0, w ? w[3] : 0); }
  // a flat triangle (hard edge)
  tri(a, b, c, col, tile = TILE.none, em = 0, uvs = [[0, 0], [1, 0], [1, 1]]) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
    this.v(a, n, col, uvs[0], tile, em); this.v(b, n, col, uvs[1], tile, em); this.v(c, n, col, uvs[2], tile, em);
  }
  // a box with flat sides; texture repeats per "uvs" metres
  box(m, sx, sy, sz, col, tile = TILE.none, em = 0, uvs = 1) {
    const P = (x, y, z) => apply(m, x * sx / 2, y * sy / 2, z * sz / 2);
    const faces = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], sx, sy], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], sx, sy], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], sz, sy], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], sz, sy], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], sx, sz], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], sx, sz]];
    for (const [a, b, c, d, w, h] of faces) {
      const U = w / uvs, V = h / uvs, pa = P(...a), pb = P(...b), pc = P(...c), pd = P(...d);
      this.tri(pa, pb, pc, col, tile, em, [[0, 0], [U, 0], [U, V]]); this.tri(pa, pc, pd, col, tile, em, [[0, 0], [U, V], [0, V]]);
    }
    return this;
  }
  // a smooth (stretched) ball; bump = lumpy, for rocks
  sphere(m, rx, ry, rz, seg, rings, col, tile = TILE.none, em = 0, uvs = 1, bump = 0, colFn = null) {
    const pt = (i, j) => {
      const th = (j / rings) * Math.PI, ph = (i / seg) * Math.PI * 2;
      let x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
      const k = bump ? 1 + (noise3(x * 2.3, y * 2.3, z * 2.3) - 0.5) * bump : 1;
      return { p: apply(m, x * rx * k, y * ry * k, z * rz * k), n: applyN(m, x / rx, y / ry, z / rz), uv: [(i / seg) * 2 * Math.PI * Math.max(rx, rz) / uvs, (j / rings) * Math.PI * ry / uvs] };
    };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1), cc = colFn ? colFn(i, j) : col;
      if (bump) { this.tri(a.p, b.p, c.p, cc, tile, em, [a.uv, b.uv, c.uv]); this.tri(a.p, c.p, d.p, cc, tile, em, [a.uv, c.uv, d.uv]); continue; }
      this.v(a.p, a.n, cc, a.uv, tile, em); this.v(b.p, b.n, cc, b.uv, tile, em); this.v(c.p, c.n, cc, c.uv, tile, em);
      this.v(a.p, a.n, cc, a.uv, tile, em); this.v(c.p, c.n, cc, c.uv, tile, em); this.v(d.p, d.n, cc, d.uv, tile, em);
    }
    return this;
  }
  // the top half of a ball (mushroom caps)
  dome(m, rx, ry, rz, seg, rings, col, em = 0, colFn = null) {
    const pt = (i, j) => { const th = (j / rings) * Math.PI / 2, ph = (i / seg) * Math.PI * 2, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph); return { p: apply(m, x * rx, y * ry, z * rz), n: applyN(m, x / rx, y / ry, z / rz) }; };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1), cc = colFn ? colFn(i, j) : col;
      for (const q of [a, b, c, a, c, d]) this.v(q.p, q.n, cc, [0, 0], TILE.none, em);
    }
    return this;
  }
  // a smooth tapered tube standing up (r0 at the bottom, r1 at the top); caps optional
  cyl(m, r0, r1, h, seg, col, tile = TILE.none, em = 0, uvs = 1, caps = true) {
    const slope = (r0 - r1) / h;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
      const P = (r, an, y) => apply(m, Math.cos(an) * r, y, Math.sin(an) * r), N = (an) => applyN(m, Math.cos(an), slope, Math.sin(an));
      const u0 = (i / seg) * Math.PI * 2 * Math.max(r0, r1) / uvs, u1 = ((i + 1) / seg) * Math.PI * 2 * Math.max(r0, r1) / uvs, vv = h / uvs;
      this.v(P(r0, a, 0), N(a), col, [u0, 0], tile, em); this.v(P(r1, a, h), N(a), col, [u0, vv], tile, em); this.v(P(r1, b, h), N(b), col, [u1, vv], tile, em);
      this.v(P(r0, a, 0), N(a), col, [u0, 0], tile, em); this.v(P(r1, b, h), N(b), col, [u1, vv], tile, em); this.v(P(r0, b, 0), N(b), col, [u1, 0], tile, em);
      if (caps && r1 > 0) this.tri(apply(m, 0, h, 0), P(r1, b, h), P(r1, a, h), col, tile, em);
      if (caps && r0 > 0) this.tri(apply(m, 0, 0, 0), P(r0, a, 0), P(r0, b, 0), col, tile, em);
    }
    return this;
  }
  // a smooth tube along a list of points (noodle arms, tails, manes)
  tube(pts, r, seg, col, tile = TILE.none, em = 0, rEnd = null) {
    const rings = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; t = t.map((x) => x / l);
      let up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let u = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const ul = Math.hypot(...u); u = u.map((x) => x / ul);
      const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      const rr = rEnd === null ? r : r + (rEnd - r) * (i / (pts.length - 1));
      return Array.from({ length: seg + 1 }, (_, k) => { const an = (k / seg) * Math.PI * 2, n = [u[0] * Math.cos(an) + w[0] * Math.sin(an), u[1] * Math.cos(an) + w[1] * Math.sin(an), u[2] * Math.cos(an) + w[2] * Math.sin(an)]; return { p: [p[0] + n[0] * rr, p[1] + n[1] * rr, p[2] + n[2] * rr], n }; });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) {
      const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k];
      for (const q of [a, b, c, a, c, d]) this.v(q.p, q.n, col, [k / seg, i / rings.length], tile, em);
    }
    return this;
  }
  upload() {
    this.n = this.d.length / STRIDE;
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.d), gl.STATIC_DRAW);
    this.d = null;
    return this;
  }
}

// ---------------------------------------------------------------- noise
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const noise3 = (x, y, z) => (noise(x + y * 1.7, z) + noise(z + 3.1, y - x * 0.7)) / 2;

// ---------------------------------------------------------------- the island
const SIZE = 320, HALF = SIZE / 2, WATER = -0.6;
// THE TATRAS: a wide mountain range along the north side of the island (about a fifth of the way round), green and
// wooded low down, grey rock higher up, snow in the gullies, with a mountain lake at its foot and a gorge the big
// stairway climbs through. MT = the summit at its front where the zipline starts.
const MT = [47, 88];
// THE ART GALLERY: grandad's paintings of the Tatras, INSIDE the PINKMANE head's hill. You walk in through a stone door
// in the front of the hill and you're in the hall, deep under the head. 72 long (x) by 30 wide (z), the way out in the
// middle of its west wall.
const MUS = [0, -124], MUS_W = 72, MUS_L = 30, MUS_WALL = 10, MUS_FL = -40;
// FLOORS: the entrance floor is at MUS_FL, each next one 12 lower (stairs between). As many floors as the paintings need (2 or more).
const MUS_LEV = 12, MUS_STAIR = {};
let MUS_N = 2;
const musLevel = (y) => Math.max(0, Math.min(MUS_N - 1, Math.floor((MUS_FL + MUS_WALL - y) / MUS_LEV)));   // which floor a height is on
const musFloorY = (k) => MUS_FL - k * MUS_LEV;
const MUS_BOT = () => musFloorY(MUS_N - 1);   // the lowest floor (the others are solid slabs you stand on)
const inMuseum = (x, z, pad = 0) => Math.abs(x - MUS[0]) < MUS_W / 2 + pad && Math.abs(z - MUS[1]) < MUS_L / 2 + pad;
const LAKE = [26, 52];   // the mountain lake at the foot (you can swim in it)
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function rangeK(x, z) {   // how much of the range is here (0..1), and its height
  let ang = (Math.atan2(z, x) * 180) / Math.PI; if (ang < 0) ang += 360;
  const W = smooth(42, 60, ang) * (1 - smooth(96, 112, ang));
  if (W <= 0) return 0;
  const r = Math.hypot(x, z), rise = smooth(58, 134, r), fall = 1 - smooth(138, 163, r);
  if (rise * fall <= 0) return 0;
  const gorge = 1 - (1 - smooth(9, 28, Math.abs(x - 10))) * smooth(48, 64, z);   // (the gorge the stairway climbs)
  const base = 40 * Math.pow(rise, 1.25) * fall * W * gorge;
  const lump = 0.75 + 0.5 * noise(x * 0.028 + 40, z * 0.028 + 9);
  const rid = 1 - Math.abs(2 * noise(x * 0.05 + 3, z * 0.05 + 17) - 1);                  // jagged ridges up top
  const zipPeak = 9 * Math.exp(-((x - MT[0]) ** 2 + (z - MT[1]) ** 2) / 90);                // the zipline's summit
  return base * lump + rid * rid * 15 * smooth(18, 40, base) + zipPeak * W * gorge;
}
let mtTopV = null;
const mtTop = () => (mtTopV === null ? (mtTopV = terrainH(MT[0], MT[1]) + 0.3) : mtTopV);
const SPAWN = [0, 22];   // where everyone arrives (the round stone platform in the mushroom ring)
let spawnTopV = null;
const spawnTop = () => { if (spawnTopV === null) { let m = -99; for (let a = 0; a < 6.3; a += 0.5) for (const r of [0, 1.5, 3.2]) m = Math.max(m, terrainH(SPAWN[0] + Math.cos(a) * r, SPAWN[1] + Math.sin(a) * r)); spawnTopV = m + 0.35; } return spawnTopV; };
const SPOTS = { museum: [14, -12], peak: [44, 82], stones: [0, 0], lava: [0, -85], houses: [-85, 10], shrooms: [62, -52], pier: [92, 15], portal: [10, 110] };
let HEAD_EMBER = [0, 0, 0];   // where the temple head's joint glows (it smokes)
const BMP_TREE = [-40, -38];   // BEARMANPIG hides behind the big pine here
function terrainH(x, z) { return terrainRaw(x, z); }
function terrainRaw(x, z) {
  let h = (noise(x * 0.022, z * 0.022) - 0.5) * 16 + (noise(x * 0.07, z * 0.07) - 0.5) * 3.5 + (noise(x * 0.2, z * 0.2) - 0.5) * 0.6;
  const r = Math.hypot(x, z);
  h += 6 * Math.exp(-(r * r) / 900);
  h -= Math.max(0, (r - 110) * 0.18);
  h -= 9 * Math.exp(-(((x - 110) ** 2) + ((z - 15) ** 2)) / 1400);
  h -= 10 * Math.exp(-(((x - 10) ** 2) + ((z - 95) ** 2)) / 700);
  h += 36 * Math.exp(-((x ** 2) / 2800 + ((z + 124) ** 2) / 420));   // the PINKMANE head's hill (the gallery is inside)
  h += rangeK(x, z);
  { const dl = Math.hypot(x - LAKE[0], z - LAKE[1]); if (dl < 17) { const t = smooth(8, 17, dl); h = h * t + (WATER - 4.5) * (1 - t); } }   // the mountain lake
  return h;
}
// THE GAME PORTALS: glowing roads run out from the island over the sea, each to a portal into one of PINKMANE's games.
// Walk into the swirl and you teleport to that game (and come back to the same portal with "◀ PINKMANE WORLD").
//   a = which way the road goes (degrees round the island), col = the road's lights and the portal ring
const GAME_PORTALS = [
  { name: "PINK KART", url: "/games/pink-kart", icon: "pinkkart", pv: "pinkkart", a: 40, col: [1, 0.3, 0.8] },
  { name: "PINKMANE VOID", url: "/?play=super", icon: "superpinkmane", pv: "void-zones", a: 125, col: [0.75, 0.3, 1] },
  { name: "PINK RUSH", url: "/?play=rush", icon: "pinkrush", pv: "pinkrush", a: 155, col: [0.25, 0.9, 1] },
  { name: "PINK JUNGLE", url: "/?play=jungle", icon: "pinkjungle", pv: "jungle-worlds", a: 185, col: [0.35, 1, 0.4] },
  { name: "PINK HELL", url: "/?play=hell", icon: "pinkhell", pv: "hell-maps", a: 215, col: [1, 0.25, 0.15] },
  { name: "KONG BONG", url: "/?play=kong", icon: "kongbong", pv: "kong-levels", a: 245, col: [1, 0.75, 0.2] },
  { name: "WEED NINJA", url: "/?play=ninja", icon: "pinkninja", pv: "ninja", a: 295, col: [0.6, 1, 0.3] },
  { name: "PINK DIVE", url: "/games/pink-dive", icon: "pinkdive", pv: "pinkdive", a: 335, col: [0.3, 0.6, 1] },
].map((g) => {
  const r = (g.a * Math.PI) / 180, dx = Math.cos(r), dz = Math.sin(r);
  const B = [dx * 116, dz * 116];
  // the road starts on dry land, never down in the sea: straight in towards the middle if there's land that way,
  // otherwise from the nearest dry land to the portal (then the road bends round to come from there)
  let r0 = 72; while (r0 > 40 && terrainH(dx * r0, dz * r0) < WATER + 1.3) r0--;
  let A = [dx * r0, dz * r0], ddx = dx, ddz = dz;
  if (terrainH(A[0], A[1]) < WATER + 1.3) {
    let bd = 1e9;
    for (let x = -150; x <= 150; x += 2) for (let z = -150; z <= 150; z += 2) {
      const d = Math.hypot(x - B[0], z - B[1]); if (d < 14 || d >= bd || terrainH(x, z) < WATER + 1.4 || Math.hypot(x - LAKE[0], z - LAKE[1]) < 20) continue;
      bd = d; A = [x, z];
    }
    ddx = (B[0] - A[0]) / bd; ddz = (B[1] - A[1]) / bd;
  }
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), P = [B[0] + ddx * 6, B[1] + ddz * 6];
  const hA = Math.max(WATER + 1.45, terrainH(A[0], A[1]) + 0.15), hB = Math.max(WATER + 1.8, terrainH(B[0], B[1]) + 0.25);   // (well above the waves)
  return { ...g, dx: ddx, dz: ddz, A, B, P, hA, hB, len, ry: Math.atan2(-ddx, -ddz) };
});
const ROAD_W = 2.6, PAD_R = 6;
// is this spot on (or right next to) a road out to a game portal? Nothing grows there, so the way in is always clear
const onPortalPath = (x, z, pad = 0) => GAME_PORTALS.some((g) => { const px = x - g.A[0], pz = z - g.A[1], t = px * g.dx + pz * g.dz, p = Math.abs(px * g.dz - pz * g.dx); return t > -4 && t < g.len + 24 && p < 8 + pad; });
// the road's deck height t (0 = island end, 1 = the portal pad): it follows the ground on land and slopes down over the sea
const roadDeck = (g, t) => Math.max(terrainH(g.A[0] + g.dx * g.len * t, g.A[1] + g.dz * g.len * t) + 0.15, g.hA + (g.hB - g.hA) * Math.min(1, t * 1.15), WATER + 1.45);   // (always clear of the waves)
function roadH(x, z) {
  for (const g of GAME_PORTALS) {
    const px = x - g.A[0], pz = z - g.A[1], along = px * g.dx + pz * g.dz;
    if (along < -2 || along > g.len + PAD_R + 2) continue;
    if (Math.hypot(x - g.B[0], z - g.B[1]) < PAD_R) return g.hB;
    if (Math.abs(px * g.dz - pz * g.dx) < ROAD_W && along >= 0 && along <= g.len) return roadDeck(g, along / g.len);
  }
  return -99;
}
const STAIR_N = 33, stairH = (z) => 0.8 + Math.floor((z - 78) / 1.6) * 0.45;
function extraH(x, z) {
  let h = -99;
  const [px, pz] = SPOTS.pier;
  if (x > px - 34 && x < px + 30 && Math.abs(z - pz) < 2.2) h = 0.9;
  if (Math.abs(x - 10) < 3 && z > 78 && z < 130) h = Math.max(h, stairH(z));
  if (x > 121 && x < 138.2 && Math.abs(z - 15) < 12) h = Math.max(h, 0.9);        // the dance floor (it reaches right up to the stage: no gap to fall into)
  if (x >= 136.4 && x < 138 && Math.abs(z - 15) < 2) h = Math.max(h, 1.6);         // the step
  if (x >= 138 && x < 152 && Math.abs(z - 15) < 9) h = Math.max(h, 2.2);           // the stage
  if (Math.hypot(x, z) > 38) h = Math.max(h, roadH(x, z));                          // the roads to the game portals
  if (Math.hypot(x - SPAWN[0], z - SPAWN[1]) < 3.4) h = Math.max(h, spawnTop());       // the spawn platform
  if (Math.hypot(x - MT[0], z - MT[1]) < 3.3) h = Math.max(h, mtTop());                // the platform on top of the mountain
  return h;
}
const groundH = (x, z) => Math.max(terrainH(x, z), extraH(x, z), WATER + 0.2);
const floorAt = (x, z) => Math.max(terrainH(x, z), extraH(x, z));   // the real ground (also under the sea)
// how much of each texture the ground gets: grass, sand, rock, lava (+ a colour tint)
function groundMix(x, z, h, slope) {
  const dl = Math.hypot(x - SPOTS.lava[0], z - SPOTS.lava[1]);
  const lava = Math.min(1, Math.max(0, (52 - dl) / 10));
  const sand = Math.min(1, Math.max(0, (WATER + 1.4 - h) / 0.8));
  const rock = Math.min(1, Math.max(0, (slope - 0.55) / 0.35) + Math.max(0, (-104 - z) / 6));
  const inR = rangeK(x, z) > 2, nz = noise(x * 0.18, z * 0.18);
  const snow = inR ? smooth(34, 44, h + (nz - 0.5) * 14) * smooth(0.45, 0.62, nz) : 0;   // the range: snow in patches and gullies near the top
  const mrock = inR ? smooth(21, 30, h + (noise(x * 0.11, z * 0.11) - 0.5) * 10) : 0;   // grey rock above the tree line
  let w = [1, sand, Math.min(1, (inR ? Math.max(0, (slope - 0.95) / 0.4) : rock) + mrock), lava];
  w[0] = Math.max(0, 1 - sand - rock - lava);
  const s = w[0] + w[1] + w[2] + w[3]; w = w.map((v) => v / s);
  const dh = Math.hypot(x - SPOTS.houses[0], z - SPOTS.houses[1]);
  const purple = Math.min(1, Math.max(0, (50 - dh) / 12));
  const ds = Math.hypot(x - SPOTS.shrooms[0], z - SPOTS.shrooms[1]), sh = Math.min(1, Math.max(0, (38 - ds) / 10));   // the mushroom forest: blue-violet glowing moss
  const tint = [(1 - purple * 0.35) * (1 - sh * 0.5), (1 - purple * 0.55) * (1 - sh * 0.45), (1 + purple * 0.6) * (1 + sh * 0.5)];
  const n = 0.88 + noise(x * 0.05, z * 0.05) * 0.25;
  return { w, tint: tint.map((v, i) => v * n * (1 + snow * (i === 2 ? 2.1 : 1.8))) };
}

const world = new Mesh(), water = new Mesh(), grass = new Mesh(), glass = new Mesh();
const ground = new Mesh();
{
  const N = 160, CELL = SIZE / N, H = [];
  for (let j = 0; j <= N; j++) { H.push([]); for (let i = 0; i <= N; i++) H[j].push(terrainH(-HALF + i * CELL, -HALF + j * CELL)); }
  const vert = (i, j) => {
    const x = -HALF + i * CELL, z = -HALF + j * CELL, h = H[j][i];
    const hl = H[j][Math.max(0, i - 1)], hr = H[j][Math.min(N, i + 1)], hd = H[Math.max(0, j - 1)][i], hu = H[Math.min(N, j + 1)][i];
    let n = [hl - hr, 2 * CELL, hd - hu]; const l = Math.hypot(...n); n = n.map((v) => v / l);
    const { w, tint } = groundMix(x, z, h, Math.sqrt(1 - n[1] * n[1]) / n[1]);
    return { p: [x, h, z], n, c: tint, uv: [x / 6, z / 6], w };
  };
  const V = [];
  for (let j = 0; j <= N; j++) { V.push([]); for (let i = 0; i <= N; i++) V[j].push(vert(i, j)); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i + 1], d = V[j + 1][i];
    for (const q of [a, c, b, a, d, c]) ground.v(q.p, q.n, q.c, q.uv, [0, 0], 0, q.w);
  }
}
// THE SEA: one sheet at WATER. Out at sea the waves are big; near the island they calm right down (how deep the sea
// is there decides how high the waves go), so the water laps at the beach instead of washing over the sand, and it
// never pokes up through low ground. Small squares near the island so the waterline follows the shore.
{
  const amp = (x, z) => { const h = terrainH(x, z); return h > WATER + 0.3 ? 0 : Math.min(1, Math.max(0.06, (WATER - h) / 4.5)); };
  const quad = (x0, z0, s) => {
    for (const [x, z] of [[x0, z0], [x0, z0 + s], [x0 + s, z0 + s], [x0, z0], [x0 + s, z0 + s], [x0 + s, z0]]) water.v([x, WATER, z], [0, 1, 0], [0.06, 0.12, 0.32], [0, 0], TILE.none, 0, [0, 0, 0, amp(x, z)]);
  };
  for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) {
    const s = 10, x0 = -300 + i * s, z0 = -300 + j * s;
    if (x0 >= -190 && x0 < 190 && z0 >= -190 && z0 < 190) continue;   // (the middle gets the small squares below)
    quad(x0, z0, s);
  }
  for (let j = 0; j < 95; j++) for (let i = 0; i < 95; i++) {
    const x0 = -190 + i * 4, z0 = -190 + j * 4;
    if (terrainH(x0 + 2, z0 + 2) > 2.5 && terrainH(x0, z0) > 2 && terrainH(x0 + 4, z0 + 4) > 2) continue;   // (high ground: no sea under it at all)
    quad(x0, z0, 4);
  }
}

// ---- SOLID THINGS: the temple, the flying houses, the stone circle, the speaker towers... you can't walk through
// them any more, and you can land on top of them. Each one is a box (turned by yaw) or an egg shape.
const SOLIDS = [];
const solidBox = (x, z, w, d, y0, y1, yaw = 0) => SOLIDS.push({ b: 1, x, z, hw: w / 2, hd: d / 2, y0, y1, c: Math.cos(yaw), s: Math.sin(yaw) });
const solidEgg = (x, y, z, rx, ry, rz) => SOLIDS.push({ b: 0, x, y, z, rx, ry, rz });
function solidSpans(x, z, out) {   // every solid piece of thing straight above / below this spot: [bottom, top]
  for (const o of SOLIDS) {
    const dx = x - o.x, dz = z - o.z;
    if (o.b) { const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) < o.hw && Math.abs(lz) < o.hd) out.push(o.y0, o.y1); }
    else { const q = (dx / o.rx) ** 2 + (dz / o.rz) ** 2; if (q < 1) { const hh = o.ry * Math.sqrt(1 - q); out.push(o.y - hh, o.y + hh); } }
  }
  for (const h of houses) {   // (the flying houses bob, so they're worked out from where they are right now)
    const dx = x - h.x, dz = z - h.z, c = Math.cos(h.ryNow), sn = Math.sin(h.ryNow), lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    const R2 = h.R * 0.707;
    if (Math.abs(lx) < R2 && Math.abs(lz) < R2) {
      const top = h.yNow + h.h / 2, roof = top + 3.8 * Math.max(0, 1 - Math.max(Math.abs(lx), Math.abs(lz)) / R2);
      const inWall = Math.abs(lx) < h.w / 2 && Math.abs(lz) < h.d / 2;
      out.push(inWall ? h.yNow - h.h / 2 - 2.4 : top - 0.1, roof);
    }
  }
  return out;
}
const SPAN = [];
// can you stand at (x, z) with your feet at y? -> the height to stand on there (or null if a solid thing is in the way)
function solidStand(x, z, y, bodyH, step) {
  SPAN.length = 0; solidSpans(x, z, SPAN);
  let stand = -999;
  for (let i = 0; i < SPAN.length; i += 2) {
    const b = SPAN[i], tp = SPAN[i + 1];
    if (tp <= y + step) { if (tp > stand) stand = tp; continue; }   // below your feet (or a small step up): you can stand on it
    if (b < y + bodyH) return null;                                   // in the way
  }
  return stand;
}
// ---- THE ART GALLERY: the hall (white walls, a wooden floor, the way out) and the stone door in the hill
const MUSEUM = [{"f": "1.webp", "t": "Kriváň in Spring", "y": "", "m": "oil on canvas", "w": 100, "h": 70, "a": 1.4545}, {"f": "2.webp", "t": "Kriváň", "y": "", "m": "oil on hardboard", "w": 70, "h": 50, "a": 1.4159}, {"f": "3.webp", "t": "Gerlach and Stredohrot", "y": "", "m": "oil on canvas", "w": 100, "h": 70, "a": 1.4545}, {"f": "4.webp", "t": "Vysoká and Rysy", "y": "", "m": "oil on canvas", "w": 100, "h": 70, "a": 1.4447}, {"f": "5.webp", "t": "Cold Valley", "y": "", "m": "oil on canvas", "w": 100, "h": 70, "a": 1.4496}, {"f": "6.webp", "t": "Misty Ridges of the Tatras", "y": "", "m": "oil on canvas", "w": 100, "h": 70, "a": 1.4562}, {"f": "7.webp", "t": "Ganek", "y": "", "m": "oil on canvas", "w": 100, "h": 70, "a": 1.4447}, {"f": "8.webp", "t": "Great Cold Valley (with the Yellow Tower and Stredohrot)", "y": "", "m": "oil on cardboard", "w": 70, "h": 50, "a": 1.4112}, {"f": "9.webp", "t": "Western Tatras", "y": "", "m": "oil on cardboard", "w": 70, "h": 50, "a": 1.4159}, {"f": "10.webp", "t": "Winter Forest", "y": "1990", "m": "oil on cardboard", "w": 70, "h": 50, "a": 1.4191}, {"f": "11.webp", "t": "Spring Forest", "y": "", "m": "oil on cardboard", "w": 50, "h": 35, "a": 1.4529}, {"f": "12.webp", "t": "Winter Forest Late in the Evening", "y": "", "m": "oil on cardboard", "w": 50, "h": 35, "a": 1.4545}, {"f": "13.webp", "t": "The Road of Life", "y": "", "m": "oil", "w": 50, "h": 35, "a": 1.3763}, {"f": "13a.webp", "t": "Yellow Maple", "y": "2003", "m": "oil", "w": 150, "h": 110, "a": 1.4097}, {"f": "13c.webp", "t": "Autumn Motif", "y": "1967", "m": "oil on hardboard", "w": 30, "h": 50, "a": 0.6125}, {"f": "14.webp", "t": "Ploughed Field (Day)", "y": "", "m": "oil on canvas", "w": 85, "h": 85, "a": 0.9977}, {"f": "14a.webp", "t": "Night", "y": "1980", "m": "oil on canvas", "w": 85, "h": 85, "a": 1.0111}, {"f": "15.webp", "t": "Red Kriváň (Evening)", "y": "", "m": "oil on canvas", "w": 85, "h": 85, "a": 1.0016}, {"f": "16.webp", "t": "Kriváň in the Morning", "y": "", "m": "oil on canvas", "w": 85, "h": 85, "a": 1.0031}, {"f": "17.webp", "t": "Javorové Peaks", "y": "", "m": "oil on canvas", "w": 80, "h": 140, "a": 0.5914}, {"f": "20a.webp", "t": "Kriváň – Storm", "y": "2010", "m": "oil", "w": 50, "h": 70, "a": 0.7119}, {"f": "21.webp", "t": "Stredohrot", "y": "", "m": "oil on hardboard", "w": 40, "h": 65, "a": 0.6689}, {"f": "22.webp", "t": "The Yellow Wall", "y": "", "m": "oil on hardboard", "w": 46, "h": 67, "a": 0.6692}, {"f": "23.webp", "t": "East Peak above the Iron Gate I", "y": "", "m": "oil on hardboard", "w": 40, "h": 60, "a": 0.6759}, {"f": "24.webp", "t": "East Peak above the Iron Gate II", "y": "", "m": "oil on hardboard", "w": 40, "h": 60, "a": 0.6753}, {"f": "25.webp", "t": "Diretissima (West Slab of Malý hrot)", "y": "", "m": "oil on hardboard", "w": 46, "h": 67, "a": 0.6655}, {"f": "25a.webp", "t": "Lomnický and Ľadový Peaks", "y": "1990", "m": "oil", "w": 50, "h": 70, "a": 0.7014}, {"f": "27.webp", "t": "Ždiarska vidla from Kopské Saddle", "y": "", "m": "oil", "w": 50, "h": 70, "a": 0.7051}, {"f": "28.webp", "t": "Peaks of the Winter Tatras – Day", "y": "", "m": "oil on cardboard", "w": 50, "h": 70, "a": 0.6961}, {"f": "29.webp", "t": "Peaks of the Winter Tatras – Night", "y": "1990", "m": "oil on cardboard", "w": 50, "h": 70, "a": 0.7098}, {"f": "29b.webp", "t": "Night", "y": "1968", "m": "oil on hardboard", "w": 30, "h": 50, "a": 0.6241}, {"f": "30.webp", "t": "Kysuce", "y": "1983", "m": "oil on hardboard", "w": 40, "h": 16, "a": 2.5419}, {"f": "31.webp", "t": "Brown Mountains", "y": "", "m": "oil on hardboard", "w": 40, "h": 16, "a": 2.5325}, {"f": "31a.webp", "t": "Night Landscape", "y": "1969", "m": "oil on hardboard", "w": 40, "h": 16, "a": 2.2784}, {"f": "32-7.webp", "t": "Little and Great Ľadový Peaks", "y": "2020", "m": "oil", "w": 70, "h": 50, "ns": 1, "a": 1.4475, "st": ["32-1.webp", "32-2.webp", "32-3.webp", "32-4.webp", "32-5.webp", "32-6.webp", "32-7.webp"]}, {"f": "32a.webp", "t": "On Klin", "y": "2020", "m": "oil", "a": 1.3937, "w": 70, "h": 50, "ns": 1}, {"f": "52.webp", "t": "Furkotská Valley", "y": "2025", "m": "acrylic on canvas", "a": 1.3953, "w": 70, "h": 50, "st": ["33b.webp", "52.webp"]}, {"f": "33c.webp", "t": "Skopelos", "y": "2009", "m": "oil on canvas", "a": 1.7716, "w": 140, "h": 85}, {"f": "34.webp", "t": "Hills", "y": "", "m": "oil on hardboard", "a": 5.1378, "w": 80, "h": 16}, {"f": "35.webp", "t": "High Tatras and the Liptov Hills", "y": "", "m": "oil on hardboard", "a": 5.167, "w": 80, "h": 16}, {"f": "36.webp", "t": "High and Western Tatras", "y": "", "m": "oil on hardboard", "a": 5.1035, "w": 80, "h": 16}, {"f": "37.webp", "t": "High Tatras from Štrba", "y": "", "m": "oil on hardboard", "a": 5.1475, "w": 80, "h": 16}, {"f": "38.webp", "t": "High Tatras in Winter Mist", "y": "", "m": "oil on hardboard", "a": 5.2325, "w": 80, "h": 16}, {"f": "39.webp", "t": "Blue Mountains (Tian Shan)", "y": "1976", "m": "oil on hardboard", "a": 5.183, "w": 80, "h": 16}, {"f": "40.webp", "t": "High Tatras in Winter Mist II", "y": "1991", "m": "oil on hardboard", "a": 5.4208, "w": 80, "h": 16}, {"f": "41.webp", "t": "Western Tatras", "y": "", "m": "oil on hardboard", "a": 5.1777, "w": 80, "h": 16}, {"f": "42.webp", "t": "High Tatras, Panorama in Brown", "y": "", "m": "oil on hardboard", "a": 5.441, "w": 80, "h": 16}, {"f": "43.webp", "t": "Blue Mountains (Tian Shan) II", "y": "", "m": "oil on hardboard", "a": 5.183, "w": 80, "h": 16}, {"f": "44.webp", "t": "Lynx in the Snow", "y": "1989", "m": "oil on canvas", "a": 1.4496, "w": 100, "h": 70}, {"f": "45.webp", "t": "Fallow Deer", "y": "1973", "m": "oil on hardboard", "a": 0.7411, "w": 34, "h": 45}, {"f": "46.webp", "t": "Eagle", "y": "1973", "m": "oil on hardboard", "a": 0.7525, "w": 34, "h": 45}, {"f": "47.webp", "t": "Eagle Owl", "y": "1973", "m": "oil on hardboard", "a": 0.7384, "w": 34, "h": 45}, {"f": "48.webp", "t": "Pheasants Fighting", "y": "1976", "m": "oil on canvas", "a": 0.6104, "w": 80, "h": 140}, {"f": "51.webp", "t": "Irises", "y": "1974", "m": "oil on hardboard", "a": 0.7817, "w": 50, "h": 70}, {"f": "53.webp", "t": "In the Little Carpathians", "y": "", "m": "oil on wood", "a": 2.0149, "w": 120, "h": 60}];
// PINKMANE's OWN DRAWINGS (ink on paper): on the gallery's top floor by the stairs, and on display boards round the spawn
const DRAWINGS = [
  { f: "d1.webp", t: "Hail Ants", m: "ink on paper · PINKMANE", a: 1.4931, ns: 1, draw: 1 },
  { f: "d2.webp", t: "The Serpent", m: "ink on paper · PINKMANE", a: 0.7009, ns: 1, draw: 1 },
  { f: "d3.webp", t: "Szechuan Sauce", m: "ink on paper · PINKMANE", a: 0.7057, ns: 1, draw: 1 },
  { f: "d4.webp", t: "Let's Get It", m: "ink on paper · PINKMANE", a: 0.6954, ns: 1, draw: 1 },
  { f: "d5.webp", t: "Stay High", m: "ink on paper · PINKMANE", a: 1.5366, ns: 1, draw: 1 },
];
const artSrc = (p) => SITE + (p.draw ? "/chill/" : "/museum/") + p.f, artBig = (p) => SITE + (p.draw ? "/chill/big/" : "/museum/big/") + p.f;
const GTV_AT = { x: MUS[0] - 12, z: MUS[1] + MUS_L / 2 - 0.4, dy: 4.9, w: 12, h: 6.75 };   // the bottom room's video screen (north wall, facing into the room)
const CHILL_SEATS = [];   // THE CHILL ROOM (the gallery's bottom room): cushions in rows facing the video screen; a winner's crowd sits on them
for (const dz of [15.5, 18.5, 21.5]) for (let k = 0; k < 8; k++) CHILL_SEATS.push([MUS[0] - 12 + (k - 3.5) * 2.4, MUS[1] + MUS_L / 2 - dz]);
const POOL_AT = { x: MUS[0] + 8, z: MUS[1] - 3 };   // the chill room's pool table (long side along x)
const ARC_HALL = { x: MUS[0] + MUS_W / 2 - 3.5, z: MUS[1] - 6, ry: Math.PI / 2 };          // ...and its arcade machine (by the east wall)
const MUS_HANG = [], musM = new Mesh(), musG = new Mesh();   // (its own shapes: they stay still in LIQUID mode, so the paintings stay on the walls)   // where each painting hangs: { p (the painting), x, y, z, yaw, w, h }
{
  const [mx, mz] = MUS, W2 = MUS_W / 2, L2 = MUS_L / 2, H = MUS_WALL, T2 = 0.5, DOOR = 4, LEV = MUS_LEV, PI = Math.PI;
  const WALL = [0.5, 0.48, 0.54], TRIM = [0.25, 0.2, 0.3], WOOD = [0.95, 0.9, 0.92], PINK = [1, 0.27, 0.78];
  // THE STAIRS: at the east end, along the north wall, in two lanes side by side (floor 1 → 2 in lane A going east,
  // 2 → 3 in lane B going west, 3 → 4 in lane A again...), so every flight lands on solid floor
  const SX0 = mx + W2 - 22, SX1 = mx + W2 - 4, LANE = [[mz + L2 - 4, mz + L2 - 1], [mz + L2 - 7.5, mz + L2 - 4.5]];
  Object.assign(MUS_STAIR, { SX0, SX1, LANE });
  // 1) HANG the paintings, floor by floor (that also says how many floors are needed)
  const segsFor = (k) => {
    const fl = musFloorY(k), W = [mx - W2 + 0.3, PI / 2];
    return [
      ...(k === 0 ? [[W[0], mz - DOOR / 2 - 2, W[0], mz - L2 + 1, W[1]]] : [[W[0], mz + L2 - 1, W[0], mz - L2 + 1, W[1]]]),   // west (left of the way out)
      [mx - W2 + 1, mz - L2 + 0.3, mx + W2 - 1, mz - L2 + 0.3, 0],                    // south: the long wall
      [mx + W2 - 0.3, mz - L2 + 1, mx + W2 - 0.3, mz + L2 - 1, -PI / 2],              // east (right up to the corner)
      ...(k === 0 ? [[mx + W2 - 1, mz + L2 - 0.3, SX0 + 0.5, mz + L2 - 0.3, PI]] : []),  // north, above the stairs (top floor only: below, the flight down is in the way)
      [SX0 - 1.5, mz + L2 - 0.3, mx - W2 + 1, mz + L2 - 0.3, PI],                      // north (west of the stairs)
      ...(k === 0 ? [[W[0], mz + L2 - 1, W[0], mz + DOOR / 2 + 2, W[1]]] : []),        // west (right of the way out)
    ].map((sg) => [...sg, fl]);
  };
  const K = 0.042, GAP = 2.2, sizes = MUSEUM.map((p) => { const h = p.h * K * (p.w * p.h > 6000 ? 1 : 1.25), w = h * p.a; return { p, w, h }; });   // (the small ones a bit bigger, so you can see them)
  const segs = []; let lv = 0, si = 0, used = 0, group = [];
  const more = () => { segs.push(...segsFor(lv)); lv++; };
  more();
  const flush = () => {
    const [x0, z0, x1, z1, yaw, fl] = segs[si], len = Math.hypot(x1 - x0, z1 - z0), tot = group.reduce((a, g) => a + g.w, 0), gap = (len - tot) / (group.length + 1);
    let at = gap;
    for (const g of group) { const u = (at + g.w / 2) / len; MUS_HANG.push({ ...g, x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, y: fl + 4.4, yaw, lv: musLevel(fl + 1) }); at += g.w + gap; }
    group = []; used = 0; si++;
  };
  for (const g of sizes) {
    let full = false;
    for (;;) {
      if (si >= segs.length) { if (lv >= 2) { full = true; break; } more(); }   // (grandad's paintings: the top two floors; the bottom floor is the chill room)
      const len = Math.hypot(segs[si][2] - segs[si][0], segs[si][3] - segs[si][1]);
      if (group.length && used + g.w + GAP > len - GAP) { flush(); continue; }
      if (!group.length && g.w + 2 * GAP > len) { si++; continue; }   // (too wide for this bit of wall: the next one)
      break;
    }
    if (full) break;
    group.push(g); used += g.w + GAP;
  }
  if (group.length) flush();
  MUS_N = 3;
  { // THE CHILL ROOM (bottom floor): only PINKMANE's own drawings. Four along the south wall, the big one on the west wall
    const fl = musFloorY(MUS_N - 1), y = fl + 4.4, sz = (p) => { const h = p.a > 1 ? 3.0 : 3.4; return { p, w: h * p.a, h }; };
    const south = DRAWINGS.slice(0, 4).map(sz), gap = 2.2, tot = south.reduce((a, g) => a + g.w, 0) + gap * (south.length - 1);
    let x = mx + 8 - tot / 2;
    for (const g of south) { MUS_HANG.push({ ...g, x: x + g.w / 2, z: mz - L2 + 0.3, y, yaw: 0 }); x += g.w + gap; }
    const big = sz(DRAWINGS[4]); big.h *= 1.25; big.w *= 1.25; MUS_HANG.push({ ...big, x: mx - W2 + 0.3, z: mz, y, yaw: PI / 2 });
  }
  for (const g of MUS_HANG) g.lv = Math.round((MUS_FL - (g.y - 4.4)) / LEV);
  // 2) BUILD every floor
  const slab = (fl, hole, col) => {   // a floor (2 thick) with an opening for the stairs going down from it
    const y0 = fl - 2, X0 = mx - W2 - 1, X1 = mx + W2 + 1, Z0 = mz - L2 - 1, Z1 = mz + L2 + 1;
    const part = (a, b, c, d) => { if (b - a < 0.01 || d - c < 0.01) return; musM.box(T((a + b) / 2, fl - 1, (c + d) / 2), b - a, 2, d - c, col, TILE.wood, 0, 3); solidBox((a + b) / 2, (c + d) / 2, b - a, d - c, y0, fl); };
    if (!hole) return part(X0, X1, Z0, Z1);
    const [hz0, hz1] = hole;
    part(X0, SX0, Z0, Z1); part(SX1, X1, Z0, Z1); part(SX0, SX1, Z0, hz0); part(SX0, SX1, hz1, Z1);
    for (const z of [hz0, hz1]) musG.box(T((SX0 + SX1) / 2, fl + 0.03, z), SX1 - SX0, 0.06, 0.12, PINK, TILE.none, 2.2);   // glowing edges, so you see the opening
  };
  for (let k = 0; k < MUS_N; k++) {
    const fl = musFloorY(k);
    slab(fl, k < MUS_N - 1 ? LANE[k % 2] : null, WOOD);
    const wall = (x, z, sx, sz) => { musM.box(T(x, fl + H / 2, z), sx, H, sz, WALL, TILE.none); solidBox(x, z, sx, sz, fl, fl + H); };
    wall(mx + W2, mz, T2, MUS_L); wall(mx, mz + L2, MUS_W, T2); wall(mx, mz - L2, MUS_W, T2); wall(mx - W2, mz, T2, MUS_L);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) musM.box(T(mx + sx * W2, fl + H / 2, mz + sz * L2), 0.9, H + 0.3, 0.9, TRIM, TILE.none);   // dark corners
    musM.box(T(mx, fl + H - 0.15, mz - L2 + 0.3), MUS_W, 0.3, 0.2, TRIM, TILE.none); musM.box(T(mx, fl + H - 0.15, mz + L2 - 0.3), MUS_W, 0.3, 0.2, TRIM, TILE.none);   // a dark line under the ceiling
    if (k < MUS_N - 1) {   // the flight down to the next floor: 24 floating wooden steps
      const [z0, zl] = LANE[k % 2], byWall = k % 2 === 0, z1 = byWall ? mz + L2 - 0.25 : zl, dir = k % 2 ? -1 : 1, x0 = dir > 0 ? SX0 : SX1, N = 24, dep = (SX1 - SX0) / N, rise = LEV / N;
      // (the flight along the north wall reaches right to the wall; every open side gets a solid railing, so you can't fall off)
      for (let i = 0; i < N; i++) {
        const top = fl - (i + 1) * rise, xc = x0 + dir * (i + 0.5) * dep, zc = (z0 + z1) / 2;
        musM.box(T(xc, top - 0.25, zc), dep + 0.02, 0.5, z1 - z0, WOOD, TILE.wood, 0, 1); solidBox(xc, zc, dep + 0.02, z1 - z0, top - 0.5, top);
        musG.box(T(xc, top + 0.02, z0 + 0.05), dep + 0.02, 0.04, 0.1, PINK, TILE.none, 1.6);   // a pink edge on each step
        for (const ez of byWall ? [z0] : [z0, z1]) {   // the railing
          const rz = ez + (ez === z0 ? 0.06 : -0.06);
          musM.box(T(xc, top + 0.55, rz), dep + 0.02, 1.1, 0.12, TRIM, TILE.none); solidBox(xc, rz, dep + 0.02, 0.3, top, top + 1.6);
          musG.box(T(xc, top + 1.12, rz), dep + 0.02, 0.06, 0.16, PINK, TILE.none, 1.6);   // a glowing handrail on top
        }
      }
    }
  }
  // the way out (top floor only): a dark wooden door in a stone frame with a pink glow (walk into it)
  const f0 = MUS_FL;
  musM.box(T(mx - W2 + 0.3, f0 + 2.1, mz), 0.2, 4.2, DOOR, [0.3, 0.2, 0.16], TILE.wood, 0, 1);
  musG.box(T(mx - W2 + 0.35, f0 + 4.35, mz), 0.2, 0.3, DOOR + 0.6, PINK, TILE.none, 2.2);
  for (const sz of [-1, 1]) musG.box(T(mx - W2 + 0.35, f0 + 2.1, mz + sz * (DOOR / 2 + 0.15)), 0.2, 4.5, 0.3, PINK, TILE.none, 2.2);
  musM.box(T(mx, f0 + H + 0.3, mz), MUS_W + 1.2, 0.6, MUS_L + 1.2, [0.9, 0.88, 0.92], TILE.stone, 0, 3); solidBox(mx, mz, MUS_W + 1.2, MUS_L + 1.2, f0 + H, f0 + H + 0.6);   // the roof
  for (const g of MUS_HANG) {   // a dark wooden frame and a small lamp over each
    const nx = Math.sin(g.yaw), nz = Math.cos(g.yaw);
    musM.box(T(g.x - nx * 0.02, g.y, g.z - nz * 0.02, g.yaw), g.w + 0.36, g.h + 0.36, 0.1, [0.32, 0.22, 0.16], TILE.wood, 0, 0.5);
    musG.box(T(g.x + nx * 0.35, g.y + g.h / 2 + 0.55, g.z + nz * 0.35, g.yaw), 0.7, 0.1, 0.2, [1, 0.92, 0.7], TILE.none, 2.2);
  }
  // THE BOTTOM ROOM'S LOUNGE: a big video screen on the north wall, a rug and two benches in front of it, and an arcade machine
  {
    const fl = musFloorY(MUS_N - 1), tx = GTV_AT.x, tz = GTV_AT.z, ty = fl + GTV_AT.dy;
    musM.box(T(tx, ty, tz + 0.12), GTV_AT.w + 0.6, GTV_AT.h + 0.6, 0.2, [0.06, 0.04, 0.09], TILE.none);   // the screen's black frame
    musG.box(T(tx, ty - GTV_AT.h / 2 - 0.42, tz - 0.02), GTV_AT.w + 0.6, 0.08, 0.1, PINK, TILE.none, 2.2);   // a pink glow under it
    musG.box(T(tx, ty + GTV_AT.h / 2 + 0.42, tz - 0.02), GTV_AT.w + 0.6, 0.08, 0.1, PINK, TILE.none, 2.2);
    musM.box(T(tx, fl + 0.02, tz - 9), 15, 0.04, 11, [0.42, 0.1, 0.36], TILE.none);                        // the rug
    musG.box(T(tx, fl + 0.05, tz - 9), 14.2, 0.02, 10.2, [0.75, 0.2, 0.6], TILE.none, 0.4);
    musM.box(T(tx, fl + 0.06, tz - 9), 13.4, 0.04, 9.4, [0.42, 0.1, 0.36], TILE.none);
    for (const bz of [tz - 8, tz - 12]) {   // two long benches
      musM.box(T(tx, fl + 0.5, bz), 7, 0.16, 1.1, [0.6, 0.38, 0.26], TILE.wood, 0, 1);
      for (const sx of [-3, 0, 3]) musM.box(T(tx + sx, fl + 0.21, bz), 0.3, 0.42, 0.9, TRIM, TILE.none);
      solidBox(tx, bz, 7, 1.1, fl, fl + 0.58);
    }
    solidBox(ARC_HALL.x, ARC_HALL.z, 1.5, 1.7, fl, fl + 2.6);   // (the arcade machine is solid)
    { // THE POOL TABLE: dark wood, purple felt, black pockets, the balls racked on it
      const px = POOL_AT.x, pz = POOL_AT.z, TW = 3.0, TD = 1.7, top = fl + 0.92, WOODD = [0.28, 0.14, 0.1];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) musM.box(T(px + sx * (TW / 2 - 0.2), fl + 0.4, pz + sz * (TD / 2 - 0.2)), 0.22, 0.8, 0.22, WOODD, TILE.wood, 0, 1);
      musM.box(T(px, top - 0.12, pz), TW, 0.24, TD, WOODD, TILE.wood, 0, 1);
      musM.box(T(px, top + 0.01, pz), TW - 0.3, 0.02, TD - 0.3, [0.26, 0.1, 0.36], TILE.none);
      for (const [ex, ez, w, d] of [[0, TD / 2 - 0.08, TW, 0.16], [0, -TD / 2 + 0.08, TW, 0.16], [TW / 2 - 0.08, 0, 0.16, TD], [-TW / 2 + 0.08, 0, 0.16, TD]]) musM.box(T(px + ex, top + 0.06, pz + ez), w, 0.12, d, [0.34, 0.17, 0.12], TILE.wood, 0, 1);
      for (const [ex, ez] of [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]) musM.box(T(px + ex * (TW / 2 - 0.2), top + 0.025, pz + ez * (TD / 2 - 0.2)), 0.16, 0.02, 0.16, [0.02, 0.02, 0.03], TILE.none);
      const BC = [[1, 0.8, 0.1], [0.12, 0.37, 0.84], [0.88, 0.15, 0.17], [0.42, 0.17, 0.72], [0.94, 0.48, 0.07], [0.12, 0.6, 0.29], [0.54, 0.1, 0.14], [0.05, 0.05, 0.05]];
      let k = 0; for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) musM.sphere(T(px + 0.55 + row * 0.055, top + 0.045, pz + (i - row / 2) * 0.062), 0.03, 0.03, 0.03, 8, 6, BC[k++ % 8]);
      musM.sphere(T(px - 0.75, top + 0.045, pz), 0.03, 0.03, 0.03, 8, 6, [1, 1, 1]);
      musG.box(T(px, fl + 3.6, pz), 1.6, 0.08, 0.3, [1, 0.92, 0.7], TILE.none, 2.2);   // a lamp over it
      solidBox(px, pz, TW, TD, fl, top + 0.1);
    }
    const CC = [[1, 0.27, 0.78], [0.24, 0.9, 0.95], [0.6, 0.35, 1], [1, 0.85, 0.2]];
    CHILL_SEATS.forEach(([x, z], i) => { musM.box(T(x, fl + 0.12, z), 1.3, 0.24, 1.3, CC[i % 4].map((v) => v * 0.8), TILE.none); musG.box(T(x, fl + 0.25, z), 1.0, 0.03, 1.0, CC[i % 4], TILE.none, 0.5); });   // floor cushions to sit on
  }
}
const MUS_DOOR = (() => {   // [x, z, y]: the doorway's middle, at ground level, facing +z (towards the island)
  const x = -16, base = terrainH(x, -92); let z = -92;
  while (z > -124 && terrainH(x, z) - base < 3.5) z -= 0.25;
  return [x, z, terrainH(x, z + 1.2)];
})();
const musDoorM = new Mesh(), musDoorG = new Mesh();
{
  const [x, z, y] = MUS_DOOR, STONE = [0.78, 0.8, 0.9], DK = [0.04, 0.02, 0.06];
  musDoorM.box(T(x, y + 3, z - 2.2), 7.5, 7.5, 5, STONE, TILE.brick, 0, 2);                             // the stone block it's cut into (sunk in the hill)
  musDoorM.box(T(x, y + 2.3, z + 0.35), 3.4, 4.6, 0.2, DK, TILE.none);                                   // the dark doorway
  for (const sx of [-1, 1]) { musDoorM.box(T(x + sx * 2.25, y + 2.5, z + 0.6), 1.1, 5.6, 1.1, [1.3, 1.34, 1.45], TILE.stone, 0, 1); solidBox(x + sx * 2.25, z + 0.6, 1.1, 1.1, y - 1, y + 5.3); }   // pillars
  musDoorM.box(T(x, y + 5.6, z + 0.6), 6, 1.1, 1.4, [1.3, 1.34, 1.45], TILE.stone, 0, 1); solidBox(x, z + 0.6, 6, 1.4, y + 5.05, y + 6.15);   // the lintel
  musDoorG.box(T(x, y + 4.75, z + 0.5), 3.6, 0.18, 0.2, [1, 0.27, 0.78], TILE.none, 2.4);               // pink glow round the doorway
  for (const sx of [-1, 1]) musDoorG.box(T(x + sx * 1.75, y + 2.4, z + 0.5), 0.18, 4.7, 0.2, [1, 0.27, 0.78], TILE.none, 2.4);
  for (let k = 0; k < 3; k++) { musDoorM.box(T(x, y - 0.25 + k * 0.0, z + 1.6 + k * 0.9), 5, 0.5 - k * 0.12, 0.9, STONE, TILE.brick, 0, 1); }   // a little stone step out front
}
SPOTS.museum = [MUS_DOOR[0], MUS_DOOR[1] + 6];
function museumGo(inside) {
  if (inside) { Object.assign(me, { x: MUS[0] - MUS_W / 2 + 3.5, z: MUS[1], y: MUS_FL + 0.05, yaw: Math.PI / 2, vy: 0, speed: 0, swim: false, dive: 0 }); if (ride === 2) ride = 0; }
  else Object.assign(me, { x: MUS_DOOR[0], z: MUS_DOOR[1] + 4, y: MUS_DOOR[2] + 0.4, yaw: 0, vy: 0, speed: 0 });
  MUS_LOOK.cool = 1.2;
}
const musTex = new Map();   // the paintings' pictures (loaded when you come near)
let musSign = null, musQuad = null;
function musTexFor(src, make, size = 1024) {
  let e = musTex.get(src); if (e) { e.used = performance.now(); return e.ready ? e.tex : null; }
  e = { tex: gl.createTexture(), ready: false, used: performance.now() }; musTex.set(src, e);
  const done = (img0) => {
    if (e.gone) return;
    // (squeezed into a square (1024, or 512 for the small ones) so the GPU can make smaller copies of it: no shimmering stripes from far away)
    const img = document.createElement("canvas"); img.width = img.height = size; img.getContext("2d").drawImage(img0, 0, 0, size, size);
    gl.bindTexture(gl.TEXTURE_2D, e.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindTexture(gl.TEXTURE_2D, atlasTex); e.ready = true; };
  if (make) done(make()); else { const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => done(img); img.src = src; }
  return null;
}
const MUS_LOOK = { near: -1, label: null, open: false, cool: 0, door: null };
// THE VIDEO SCREEN in the bottom room: walk up to it, F (or tap) = pick one of PINKMANE's videos; it plays on the big screen, with sound
const GTV = { tex: null, vid: null, near: false, open: false, label: null, title: "", want: false };
function gtvIdle() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 576; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 1024, 576); g.addColorStop(0, "#1a0626"); g.addColorStop(1, "#3a0a40"); x.fillStyle = g; x.fillRect(0, 0, 1024, 576);
  x.textAlign = "center"; x.fillStyle = "#ff46c8"; x.font = "bold 70px " + PW_FONT; x.fillText("VIDEO SCREEN", 512, 260);
  x.fillStyle = "#9ff8ff"; x.font = "34px " + PW_FONT; x.fillText(VIDEOS.length ? "WALK UP · PRESS F · PICK A VIDEO" : "NO VIDEOS YET", 512, 340);
  return c;
}
function gtvNow(sg) {   // the chill room's screen while a winner's song plays there
  const c = gtvIdle(), x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 1024, 576); g.addColorStop(0, "#26061c"); g.addColorStop(1, "#0a1a3a"); x.fillStyle = g; x.fillRect(0, 0, 1024, 576);
  x.textAlign = "center"; x.fillStyle = "#ffd84a"; x.font = "bold 40px " + PW_FONT; x.fillText("🏆 NOW PLAYING", 512, 200);
  x.fillStyle = "#ff46c8"; x.font = "bold 84px " + PW_FONT; x.fillText(String(sg.name).toUpperCase(), 512, 310);
  if (sg.title) { x.fillStyle = "#9ff8ff"; x.font = "34px " + PW_FONT; x.fillText(String(sg.title).toUpperCase().slice(0, 40), 512, 380); }
  return c;
}
function gtvPlaySrc(url, title) {   // (PINKMANE: a video from the computer, on the chill room's screen)
  if (!GTV.vid) { const el = document.createElement("video"); el.playsInline = true; el.loop = true; el.crossOrigin = "anonymous"; GTV.vid = volMedia(el, 1); }
  GTV.vid.src = url; GTV.title = title; GTV.want = true; GTV.vid.play().catch(() => {});
}
function gtvPlay(i) {
  const v = VIDEOS[i];
  if (!GTV.vid) { const el = document.createElement("video"); el.playsInline = true; el.loop = true; el.crossOrigin = "anonymous"; GTV.vid = volMedia(el, 1); }
  document.querySelectorAll("#gtvList button").forEach((b) => b.classList.toggle("on", +b.dataset.i === i));
  if (!v) { GTV.vid.pause(); GTV.vid.removeAttribute("src"); GTV.vid.load(); GTV.title = ""; GTV.want = false; return; }
  GTV.vid.src = SITE + v.file; GTV.title = v.title || v.file; GTV.want = true; GTV.vid.play().catch(() => {});
}
function gtvOpen(open) {
  if (open === GTV.open) return;
  GTV.open = open; $("gtvBox").classList.toggle("hidden", !open);
  for (const k in keys) keys[k] = false;
  if (!open) return;
  if (document.pointerLockElement) document.exitPointerLock();
  me.speed = 0;
  const L = $("gtvList");
  if (!L.dataset.made) {
    L.dataset.made = "1";
    L.innerHTML = VIDEOS.length ? VIDEOS.map((v, i) => `<button data-i="${i}">▶ ${String(v.title || v.file).replace(/[<>"]/g, "")}</button>`).join("") : "<span>(NO VIDEOS YET)</span>";
    L.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-i]"); if (b) { gtvPlay(+b.dataset.i); gtvOpen(false); } });
    $("gtvStop").addEventListener("click", () => gtvPlay(-1));
    $("gtvClose").addEventListener("click", () => gtvOpen(false));
    $("gtvBox").addEventListener("click", (e) => { if (e.target.id === "gtvBox") gtvOpen(false); });
    $("gtvBox").addEventListener("pointerdown", (e) => e.stopPropagation());
  }
}
// ---------------------------------------------------------------- 8-BALL POOL (the chill room's pool table): F at the table opens it
// Top-down. Aim with the mouse (or finger), HOLD to charge, LET GO to shoot. VS CPU, or 2 PLAYERS on one screen.
// Rules (8-ball, kept simple): the first ball you pot (not the 8) makes that your group (solids 1-7 or stripes 9-15).
// Pot one of yours and you go again. Pot the cue ball (scratch), or hit nothing, and it's a foul: the other one gets the cue ball
// back on the spot. Pot the 8 after all yours are down = you win; pot it any earlier (or scratch on it) = you lose.
const POOL = { open: false, near: false, label: null, cv: null, g: null, mode: 0, raf: 0 };
const PT = { W: 1000, H: 500, R: 11, PR: 24 };   // table size (inside the cushions), ball radius, pocket radius
const P_COL = ["#fff", "#f5c518", "#1f5fd6", "#e0262b", "#6b2bb8", "#f07a12", "#1f9a4a", "#8a1a24", "#111"];
function poolNew(mode) {
  const b = [], R = PT.R, fx = PT.W * 0.72, fy = PT.H / 2;
  b.push({ n: 0, x: PT.W * 0.25, y: fy, vx: 0, vy: 0, in: false });
  // the rack: 8 in the middle of the third row, one solid and one stripe in the back corners, the rest mixed
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 13, 5, 14, 6, 15, 7];
  let k = 0;
  for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) {
    b.push({ n: order[k++], x: fx + row * R * 1.75, y: fy + (i - row / 2) * R * 2.02, vx: 0, vy: 0, in: false });
  }
  POOL.g = { b, mode, turn: 0, group: [0, 0] /* 0 open, 1 solids, 2 stripes */, aim: 0, charge: -1, moving: false, shot: null, msg: "", over: -1, cpuT: 0, mx: 0, my: 0 };
  poolSay();
}
const poolGroupOf = (n) => n === 0 || n === 8 ? 0 : n < 8 ? 1 : 2;
const poolName = (p) => POOL.g.mode === 1 ? (p === 0 ? "PLAYER 1" : "PLAYER 2") : (p === 0 ? "YOU" : "CPU");
function poolLeft(p) { const G = POOL.g, gr = G.group[p]; return gr ? G.b.filter((x) => !x.in && poolGroupOf(x.n) === gr).length : 7; }
function poolSay(extra) {
  const G = POOL.g; if (!G) return;
  const gr = (p) => G.group[p] === 1 ? "SOLIDS" : G.group[p] === 2 ? "STRIPES" : "OPEN TABLE";
  const who = (p) => poolName(p) === "YOU" ? "YOUR" : poolName(p) + "'S";
  G.msg = G.over >= 0 ? `🏆 ${poolName(G.over)} WIN${poolName(G.over) === "YOU" ? "" : "S"}! · PRESS NEW GAME` : `${extra ? extra + " · " : ""}${who(G.turn)} TURN · ${gr(G.turn)}${G.group[G.turn] && poolLeft(G.turn) === 0 ? " · GO FOR THE 8" : ""}`;
  const el = $("poolMsg"); if (el) el.textContent = G.msg;
}
function poolShoot(ang, pow) {
  const G = POOL.g, c = G.b[0];
  c.vx = Math.cos(ang) * pow; c.vy = Math.sin(ang) * pow;
  G.moving = true; G.shot = { first: -1, potted: [], scratch: false };
}
function poolStep() {   // one small physics step (called many times a frame)
  const G = POOL.g, B = G.b, R = PT.R, D = R * 2;
  for (const b of B) { if (b.in) continue; b.x += b.vx; b.y += b.vy; }
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const a = B[i], b = B[j]; if (a.in || b.in) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
    if (d2 >= D * D || d2 === 0) continue;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = (D - d) / 2;
    a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
    const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv <= 0) continue;
    a.vx -= rv * nx; a.vy -= rv * ny; b.vx += rv * nx; b.vy += rv * ny;
    if (G.shot && G.shot.first < 0 && (a.n === 0 || b.n === 0)) G.shot.first = a.n === 0 ? b.n : a.n;
  }
  const pockets = poolPockets();
  for (const b of B) {
    if (b.in) continue;
    for (const [px, py] of pockets) if ((b.x - px) ** 2 + (b.y - py) ** 2 < PT.PR * PT.PR) { b.in = true; b.vx = b.vy = 0; if (b.n === 0) G.shot.scratch = true; else G.shot.potted.push(b.n); break; }
    if (b.in) continue;
    if (b.x < R) { b.x = R; b.vx = -b.vx * 0.78; } if (b.x > PT.W - R) { b.x = PT.W - R; b.vx = -b.vx * 0.78; }
    if (b.y < R) { b.y = R; b.vy = -b.vy * 0.78; } if (b.y > PT.H - R) { b.y = PT.H - R; b.vy = -b.vy * 0.78; }
  }
}
const poolPockets = () => [[0, 0], [PT.W / 2, -4], [PT.W, 0], [0, PT.H], [PT.W / 2, PT.H + 4], [PT.W, PT.H]];
function poolSettle() {   // everything stopped: apply the rules
  const G = POOL.g, S = G.shot, p = G.turn, o = 1 - p; G.shot = null;
  const mine = (n) => G.group[p] ? poolGroupOf(n) === G.group[p] : n !== 8;
  if (S.potted.includes(8)) {   // the 8 went down
    const cleared = G.group[p] && poolLeft(p) === 0;
    G.over = cleared && !S.scratch ? p : o; poolSay(); return;
  }
  if (!G.group[p]) { const f = S.potted.find((n) => n !== 8); if (f) { G.group[p] = poolGroupOf(f); G.group[o] = 3 - G.group[p]; } }   // first pot sets the groups
  const foul = S.scratch || S.first < 0;
  if (S.scratch) { const c = G.b[0]; c.in = false; c.vx = c.vy = 0; c.x = PT.W * 0.25; c.y = PT.H / 2; poolFreeSpot(c); }
  const again = !foul && S.potted.some(mine);
  if (!again) G.turn = o;
  poolSay(foul ? (S.scratch ? "SCRATCH · FOUL" : "MISSED EVERYTHING · FOUL") : again ? "NICE" : "");
}
function poolFreeSpot(c) { for (let t = 0; t < 40; t++) { if (!POOL.g.b.some((b) => b !== c && !b.in && Math.hypot(b.x - c.x, b.y - c.y) < PT.R * 2.1)) return; c.x -= PT.R * 1.2; if (c.x < PT.R) { c.x = PT.W * 0.25; c.y += PT.R * 2.2; } } }
function poolCpu() {   // the CPU: tries every target ball into every pocket, takes the easiest cut, with a bit of human wobble
  const G = POOL.g, c = G.b[0], R = PT.R;
  const targets = G.b.filter((b) => !b.in && b.n !== 0 && (G.group[1] ? (poolLeft(1) === 0 ? b.n === 8 : poolGroupOf(b.n) === G.group[1]) : b.n !== 8));
  let best = null;
  const clear = (x0, y0, x1, y1, skip) => G.b.every((b) => { if (b.in || b === skip || b.n === 0) return true; const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), t = Math.max(0, Math.min(1, ((b.x - x0) * dx + (b.y - y0) * dy) / (L * L))); return Math.hypot(x0 + dx * t - b.x, y0 + dy * t - b.y) > R * 2.05; });
  for (const t of targets) for (const [px, py] of poolPockets()) {
    const dx = px - t.x, dy = py - t.y, L = Math.hypot(dx, dy), gx = t.x - (dx / L) * R * 2, gy = t.y - (dy / L) * R * 2;
    const ax = gx - c.x, ay = gy - c.y, aL = Math.hypot(ax, ay), cut = Math.acos(Math.max(-1, Math.min(1, (ax * dx + ay * dy) / (aL * L))));
    if (cut > 1.25 || !clear(c.x, c.y, gx, gy, t) || !clear(t.x, t.y, px, py, t)) continue;
    const score = cut * 2 + (aL + L) / 400;
    if (!best || score < best.s) best = { s: score, ang: Math.atan2(ay, ax), pow: Math.min(8.5, 2.4 + (aL + L) / 150) };
  }
  if (!best) { const t = targets[0] || G.b.find((b) => !b.in && b.n !== 0); best = { ang: Math.atan2(t.y - c.y, t.x - c.x), pow: 5.5 }; }
  poolShoot(best.ang + (Math.random() - 0.5) * 0.045, best.pow);
}
function poolDraw() {
  const cv = POOL.cv, g = cv.getContext("2d"), G = POOL.g, M = 46, s = cv.width / (PT.W + M * 2);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(s, 0, 0, s, M * s, M * s);
  g.fillStyle = "#3a1c12"; g.fillRect(-M, -M, PT.W + M * 2, PT.H + M * 2);           // the wooden rails
  g.fillStyle = "#6b2a63"; g.fillRect(-M * 0.45, -M * 0.45, PT.W + M * 0.9, PT.H + M * 0.9);   // the cushions
  g.fillStyle = "#2c0f3a"; g.fillRect(0, 0, PT.W, PT.H);                               // purple felt
  g.strokeStyle = "rgba(255,70,200,0.18)"; g.lineWidth = 2; g.beginPath(); g.moveTo(PT.W * 0.25, 0); g.lineTo(PT.W * 0.25, PT.H); g.stroke();
  for (const [px, py] of poolPockets()) { g.fillStyle = "#000"; g.beginPath(); g.arc(px, py, PT.PR, 0, 7); g.fill(); }
  for (const [x, y] of [[PT.W * 0.25, -M * 0.72], [PT.W * 0.5, -M * 0.72], [PT.W * 0.75, -M * 0.72], [PT.W * 0.25, PT.H + M * 0.72], [PT.W * 0.5, PT.H + M * 0.72], [PT.W * 0.75, PT.H + M * 0.72]]) { g.fillStyle = "#ff46c8"; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }   // diamonds
  const c = G.b[0];
  if (!G.moving && G.over < 0 && !c.in && (G.mode === 1 || G.turn === 0)) {   // aim line + ghost ball
    const ang = G.aim, dx = Math.cos(ang), dy = Math.sin(ang);
    let hitT = 2000;
    for (const b of G.b) { if (b.in || b === c) continue; const ox = b.x - c.x, oy = b.y - c.y, t = ox * dx + oy * dy, d2 = ox * ox + oy * oy - t * t, r2 = (PT.R * 2) ** 2; if (t > 0 && d2 < r2) hitT = Math.min(hitT, t - Math.sqrt(r2 - d2)); }
    g.setLineDash([8, 8]); g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 2; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x + dx * hitT, c.y + dy * hitT); g.stroke(); g.setLineDash([]);
    if (hitT < 2000) { g.strokeStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.arc(c.x + dx * hitT, c.y + dy * hitT, PT.R, 0, 7); g.stroke(); }
    const pull = G.charge >= 0 ? 12 + G.charge * 70 : 12;   // the cue stick
    g.strokeStyle = "#e8c28a"; g.lineWidth = 7; g.beginPath(); g.moveTo(c.x - dx * (PT.R + pull), c.y - dy * (PT.R + pull)); g.lineTo(c.x - dx * (PT.R + pull + 330), c.y - dy * (PT.R + pull + 330)); g.stroke();
    g.strokeStyle = "#ff46c8"; g.lineWidth = 7; g.beginPath(); g.moveTo(c.x - dx * (PT.R + pull), c.y - dy * (PT.R + pull)); g.lineTo(c.x - dx * (PT.R + pull + 14), c.y - dy * (PT.R + pull + 14)); g.stroke();
  }
  for (const b of G.b) {
    if (b.in) continue;
    const col = P_COL[b.n > 8 ? b.n - 8 : b.n];
    g.fillStyle = b.n > 8 ? "#fff" : col; g.beginPath(); g.arc(b.x, b.y, PT.R, 0, 7); g.fill();
    if (b.n > 8) { g.save(); g.beginPath(); g.arc(b.x, b.y, PT.R, 0, 7); g.clip(); g.fillStyle = col; g.fillRect(b.x - PT.R, b.y - PT.R * 0.55, PT.R * 2, PT.R * 1.1); g.restore(); }
    if (b.n) { g.fillStyle = "#fff"; g.beginPath(); g.arc(b.x, b.y, PT.R * 0.48, 0, 7); g.fill(); g.fillStyle = "#000"; g.font = "bold 10px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(b.n, b.x, b.y + 0.5); }
    g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.arc(b.x - PT.R * 0.35, b.y - PT.R * 0.35, PT.R * 0.25, 0, 7); g.fill();
  }
  // potted balls tray + power bar
  g.setTransform(1, 0, 0, 1, 0, 0);
  const pb = $("poolPow"); if (pb) pb.style.width = (G.charge >= 0 ? G.charge * 100 : 0) + "%";
}
function poolFrame() {
  if (!POOL.open) return;
  const G = POOL.g;
  if (G.charge >= 0) G.charge = Math.min(1, G.charge + 0.012);
  if (G.moving) {
    for (let k = 0; k < 16; k++) { poolStep(); for (const b of G.b) { const v = Math.hypot(b.vx, b.vy); if (v < 0.02) { b.vx = b.vy = 0; continue; } const k2 = Math.max(0, v * 0.999 - 0.001) / v; b.vx *= k2; b.vy *= k2; } }   // (16 small steps a frame: fast balls never jump through each other)
    if (G.b.every((b) => b.in || (!b.vx && !b.vy))) { G.moving = false; poolSettle(); G.cpuT = performance.now(); }
  } else if (G.over < 0 && G.mode === 0 && G.turn === 1 && performance.now() - G.cpuT > 900) poolCpu();
  poolDraw();
  POOL.raf = requestAnimationFrame(poolFrame);
}
function poolOpen(open) {
  if (open === POOL.open) return;
  POOL.open = open; $("poolBox").classList.toggle("hidden", !open);
  for (const k in keys) keys[k] = false;
  if (!open) { cancelAnimationFrame(POOL.raf); return; }
  if (document.pointerLockElement) document.exitPointerLock();
  me.speed = 0;
  if (!POOL.cv) {
    POOL.cv = $("poolCv");
    const box = $("poolBox"), cv = POOL.cv;
    const pos = (e) => { const r = cv.getBoundingClientRect(), M = 46, s = r.width / (PT.W + M * 2); return [(e.clientX - r.left) / s - M, (e.clientY - r.top) / s - M]; };
    const myTurn = () => POOL.g && !POOL.g.moving && POOL.g.over < 0 && (POOL.g.mode === 1 || POOL.g.turn === 0);
    cv.addEventListener("pointermove", (e) => { if (!myTurn()) return; const [x, y] = pos(e), c = POOL.g.b[0]; if (POOL.g.charge < 0) POOL.g.aim = Math.atan2(y - c.y, x - c.x); });
    cv.addEventListener("pointerdown", (e) => { if (!myTurn()) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); const [x, y] = pos(e), c = POOL.g.b[0]; POOL.g.aim = Math.atan2(y - c.y, x - c.x); POOL.g.charge = 0; });
    const up = () => { const G = POOL.g; if (!G || G.charge < 0) return; const p = G.charge; G.charge = -1; if (p > 0.03) poolShoot(G.aim, 1.2 + p * 9.3); };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", () => { if (POOL.g) POOL.g.charge = -1; });
    box.addEventListener("pointerdown", (e) => e.stopPropagation());
    box.querySelector("#poolCpu").onclick = () => { poolNew(0); };
    box.querySelector("#poolTwo").onclick = () => { poolNew(1); };
    box.querySelector("#poolClose").onclick = () => poolOpen(false);
  }
  if (!POOL.g) poolNew(0);
  poolSay(); POOL.raf = requestAnimationFrame(poolFrame);
}
function poolStepNear() {   // (in the chill room) walk up to the table: "8-BALL POOL · PRESS F"
  if (!POOL.label) {
    const el = document.createElement("div"); el.className = "arlabel"; el.style.display = "none";
    el.addEventListener("click", () => poolOpen(true)); el.addEventListener("pointerdown", (e) => e.stopPropagation());
    $("labels").appendChild(el); POOL.label = el;
  }
  const fl = musFloorY(MUS_N - 1), inHall = inMuseum(me.x, me.z) && me.y < MUS_FL + MUS_WALL && musLevel(me.y) === MUS_N - 1;
  POOL.near = inHall && Math.abs(me.x - POOL_AT.x) < 3.4 && Math.abs(me.z - POOL_AT.z) < 2.8 && !POOL.open && !crOpen && !ARC.open && !GTV.open;
  const s = POOL.near ? project([POOL_AT.x, fl + 1.9, POOL_AT.z]) : null;
  POOL.label.style.display = s ? "block" : "none";
  if (s) { POOL.label.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, -100%)`; POOL.label.textContent = $("pad").parentNode.classList.contains("touch") ? "🎱 TAP TO PLAY POOL" : "🎱 8-BALL POOL · PRESS F"; }
}

function gtvStep(inside) {
  if (!GTV.label) {
    const el = document.createElement("div"); el.className = "arlabel"; el.style.display = "none";
    el.addEventListener("click", () => gtvOpen(true)); el.addEventListener("pointerdown", (e) => e.stopPropagation());
    $("labels").appendChild(el); GTV.label = el;
  }
  const onFloor = inside && musLevel(me.y) === MUS_N - 1, fl = musFloorY(MUS_N - 1);
  if (GTV.vid && GTV.want) { if (!onFloor && !GTV.vid.paused) GTV.vid.pause(); else if (onFloor && GTV.vid.paused) GTV.vid.play().catch(() => {}); }   // (leave the room: it pauses; come back: it goes on)
  GTV.near = onFloor && Math.abs(me.x - GTV_AT.x) < GTV_AT.w / 2 + 1 && me.z > GTV_AT.z - 7 && !GTV.open && !crOpen && !ARC.open;
  const s = GTV.near ? project([GTV_AT.x, fl + GTV_AT.dy - GTV_AT.h / 2 - 0.9, GTV_AT.z - 0.6]) : null;
  GTV.label.style.display = s ? "block" : "none";
  if (s) { GTV.label.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, 0)`; GTV.label.textContent = ($("pad").parentNode.classList.contains("touch") ? "📺 TAP TO PICK A VIDEO" : "📺 VIDEO SCREEN · PRESS F") + (GTV.title ? " · NOW: " + GTV.title.toUpperCase().slice(0, 30) : ""); }
}
// the side screens show exactly what the top screen shows (the live pink tunnel, a loop video, or the scoreboard)
// ...unless PINKMANE gives one of them its own loop (menu: LOOP → LEFT / RIGHT SCREEN): then it plays that
// (speed: each picture goes through a small 512x256 canvas first (the GPU shrinks it), and is refreshed 15 times a second.
//  Uploading a full-size video frame twice every frame is what made the world stutter with big loops.)
const SKYV = { vid: null, url: "", shared: "", k: 0 };   // the video sky
function skyLoop(url) {
  if (SKYV.url) { URL.revokeObjectURL(SKYV.url); if (SKYV.vid) { SKYV.vid.pause(); SKYV.vid.removeAttribute("src"); SKYV.vid.load(); } }
  SKYV.vid = null; SKYV.url = url || ""; SKYV.shared = "";
  if (!url) return;
  const v = document.createElement("video"); v.src = url; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.play().catch(() => {}); SKYV.vid = v;
}
const SIDE = [{ vid: null, url: "", shared: "" }, { vid: null, url: "", shared: "" }];   // 0 = the left one (as you face the stage), 1 = the right one
const VCACHE = new Map();   // site loop file -> one muted looping <video> (both side screens share it if they show the same loop)
function loopVid(file) {
  let v = VCACHE.get(file);
  if (!v) { v = document.createElement("video"); v.src = file; v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.autoplay = true; v.play().catch(() => {}); VCACHE.set(file, v); }
  return v;
}
function sideLoop(i, url) {
  const S = SIDE[i];
  if (S.url === "cam") { S.url = ""; S.vid = null; const w = S === SIDE[0] ? "left" : "right"; if (CAM.on[w]) { CAM.on[w] = false; if (!CAM.on.top && !CAM.on.left && !CAM.on.right) camStop(); } }
  else if (S.url) { URL.revokeObjectURL(S.url); if (S.vid) { S.vid.pause(); S.vid.removeAttribute("src"); S.vid.load(); } }
  S.vid = null; S.url = url || ""; S.shared = "";
  if (!url) return;
  const v = document.createElement("video"); v.src = url; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.play().catch(() => {}); S.vid = v;
}
const texNew = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val); return t; };
const PICS = new Map();   // source element -> { tex, cv, t }
function picTex(src, now, big) {
  let P = PICS.get(src);
  if (!P) { const cv = document.createElement("canvas"); cv.width = big ? 1024 : 512; cv.height = big ? 512 : 256; P = { tex: texNew(), cv, g: cv.getContext("2d"), t: 0 }; PICS.set(src, P); if (PICS.size > 12) PICS.delete(PICS.keys().next().value); }
  if (now - P.t > 66) {
    P.t = now;
    try { P.g.drawImage(src, 0, 0, P.cv.width, P.cv.height); gl.bindTexture(gl.TEXTURE_2D, P.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, P.cv); } catch {}
  }
  return P.tex;
}
let sideFar = true;
function sideScreens(quads) {
  const far = Math.hypot(camPos[0] - 140, camPos[2] - 15) > 150;
  if (far) { if (!sideFar) { sideFar = true; for (const v of VCACHE.values()) if (v !== SKYV.vid) v.pause(); for (const S of SIDE) if (S.vid) S.vid.pause(); } return; }   // (far away: the loops rest)
  sideFar = false;
  const box = $("vscreen"), v = box && box.querySelector("video"), cv = $("vsCanvas");
  const top = v && v.readyState >= 2 ? v : cv, now = performance.now();
  SIDE_SCR_Z.forEach((zc) => {
    const i = zc < 15 ? 0 : 1, S = SIDE[i];   // (facing the stage, the low-z screen is on your left)
    if (!S.url) { const vi = VJ[i ? "visR" : "visL"], want = vi >= 0 && VISUALS[vi] ? String(VISUALS[vi].file) : ""; if (want !== S.shared) { S.shared = want; S.vid = want ? loopVid(want) : null; } }
    if (S.vid && S.vid.paused) S.vid.play().catch(() => {});
    const src = S.vid && S.vid.readyState >= 2 ? S.vid : top;
    if (src) quads.push([picTex(src, now), chain(T(151.6, 22, zc, -Math.PI / 2), M4.sc(11.8, 5.6, 1))]);
  });
  for (const [f, vv] of VCACHE) if (!SIDE.some((S) => S.vid === vv) && SKYV.vid !== vv) { vv.pause(); }   // (loops nobody shows any more stop decoding)
}
function drawMuseum() {
  const d = Math.hypot(camPos[0] - MUS[0], camPos[2] - MUS[1]);
  if (!musM.up) { musM.upload(); musG.upload(); musM.up = true; }
  if (!musDoorM.up) { musDoorM.upload(); musDoorG.upload(); musDoorM.up = true; }
  if (d < 220) { draw(musM, M4.id()); draw(musG, M4.id()); }
  if (Math.hypot(camPos[0] - MUS_DOOR[0], camPos[2] - MUS_DOOR[1]) < 400) { draw(musDoorM, M4.id()); draw(musDoorG, M4.id()); }
  if (!musQuad) { musQuad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, musQuad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0, 0, 1, 0.5, -0.5, 0, 1, 1, 0.5, 0.5, 0, 1, 0, -0.5, -0.5, 0, 0, 1, 0.5, 0.5, 0, 1, 0, -0.5, 0.5, 0, 0, 0]), gl.STATIC_DRAW); }
  const quads = [];
  const inHall = inMuseum(camPos[0], camPos[2], 1) && camPos[1] < MUS_FL + MUS_WALL + 1, lv = musLevel(me.y);
  if (inHall && lv === MUS_N - 1) {   // THE CHILL ROOM, DRAWN BY PINKMANE: his wall drawing on all four walls, his wood on the floor
    const fl = musFloorY(MUS_N - 1), W2 = MUS_W / 2 - 0.25, L2 = MUS_L / 2 - 0.25, H = MUS_WALL, [mx, mz] = MUS;
    const wt = musTexFor(SITE + "/chill/room-wall.webp", null, 2048), ft = musTexFor(SITE + "/chill/room-floor.webp", null, 2048);
    if (wt) {
      for (const k of [-1, 0, 1]) {   // the long walls: the drawing three times side by side
        quads.push([wt, chain(T(mx + k * 24, fl + H / 2, mz - L2 + 0.1, 0), M4.sc(24, H, 1)), 1]);
        quads.push([wt, chain(T(mx + k * 24, fl + H / 2, mz + L2 - 0.1, Math.PI), M4.sc(24, H, 1)), 1]);
      }
      quads.push([wt, chain(T(mx - W2 + 0.1, fl + H / 2, mz, Math.PI / 2), M4.sc(MUS_L, H, 1)), 1]);
      quads.push([wt, chain(T(mx + W2 - 0.1, fl + H / 2, mz, -Math.PI / 2), M4.sc(MUS_L, H, 1)), 1]);
    }
    if (ft) quads.push([ft, chain(T(mx, fl + 0.04, mz, 0, -Math.PI / 2), M4.sc(MUS_W, MUS_L, 1)), 1]);
  }
  if (inHall) for (const g of MUS_HANG) { if (g.lv !== lv) continue; const tx = musTexFor(artSrc(g.p), null, g.h > 2.6 || g.w > 3.4 ? 1024 : 512); if (tx) quads.push([tx, chain(T(g.x + Math.sin(g.yaw) * 0.16, g.y, g.z + Math.cos(g.yaw) * 0.16, g.yaw), M4.sc(g.w, g.h, 1))]); }
  if (inHall && lv === MUS_N - 1) {   // the video screen: the playing video, or its "pick a video" picture
    let tx = null;
    if (GTV.vid && GTV.title && GTV.vid.readyState >= 2) {
      tx = picTex(GTV.vid, performance.now());   // (through the small canvas, 15x a second: light)
    }
    if (!tx && SHOW.ph === "song" && SHOW.song && SHOW.song.v === "chill") { const sg = SHOW.song; tx = musTexFor("gtv:now:" + sg.name + "|" + (sg.title || ""), () => gtvNow(sg), 1024); }
    if (!tx) tx = musTexFor("gtv:idle", gtvIdle, 1024);
    if (tx) quads.push([tx, chain(T(GTV_AT.x, musFloorY(MUS_N - 1) + GTV_AT.dy, GTV_AT.z - 0.14, Math.PI), M4.sc(GTV_AT.w, GTV_AT.h, 1))]);
  }
  drawSpawnArt(quads); sideScreens(quads);
  const now = performance.now();
  for (const [k, e] of musTex) if (now - e.used > 8000) { e.gone = true; gl.deleteTexture(e.tex); musTex.delete(k); }   // (not looked at for a while: free it)
  if (!quads.length) return;
  gl.useProgram(TEX.p);
  gl.uniformMatrix4fv(TEX.u.uP, false, PROJ); gl.uniformMatrix4fv(TEX.u.uV, false, VIEW);
  gl.bindBuffer(gl.ARRAY_BUFFER, musQuad);
  for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
  const tp = TEX.a("aPos"), tu = TEX.a("aUv");
  gl.enableVertexAttribArray(tp); gl.vertexAttribPointer(tp, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(tu); gl.vertexAttribPointer(tu, 2, gl.FLOAT, false, 20, 12);
  gl.enable(gl.POLYGON_OFFSET_FILL);   // (the wallpaper sits a hair in front of the wall, the pictures a hair in front of the wallpaper: no stripes)
  for (const [tx, m, back] of quads) { gl.polygonOffset(back ? -1 : -3, back ? -1 : -3); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(TEX.u.uTex, 0); gl.uniformMatrix4fv(TEX.u.uM, false, m); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  gl.disable(gl.POLYGON_OFFSET_FILL);
  for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
  gl.useProgram(P.p); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
}
// walk up to a painting: its name shows; F (or tap) = see it big
function museumStep() {
  if (!MUS_LOOK.label) {
    const el = document.createElement("div"); el.className = "muslabel"; el.style.display = "none";
    el.addEventListener("click", () => { ARTLIST = MUS_HANG; museumOpen(MUS_LOOK.near); }); el.addEventListener("pointerdown", (e) => e.stopPropagation());
    $("labels").appendChild(el); MUS_LOOK.label = el;
  }
  if (!MUS_LOOK.door) {
    const el = document.createElement("div"); el.className = "arlabel"; el.style.display = "none";
    el.addEventListener("click", () => museumGo(true)); el.addEventListener("pointerdown", (e) => e.stopPropagation());
    $("labels").appendChild(el); MUS_LOOK.door = el;
  }
  MUS_LOOK.cool = Math.max(0, MUS_LOOK.cool - 1 / 60);
  const inside = inMuseum(me.x, me.z, 2) && me.y < MUS_FL + MUS_WALL;
  gtvStep(inside); poolStepNear();
  if (!inside && me.zip < 0 && !MUS_LOOK.cool && Math.hypot(me.x - MUS_DOOR[0], me.z - (MUS_DOOR[1] + 0.9)) < 1.5 && me.y < MUS_DOOR[2] + 3) museumGo(true);    // walk in through the door
  if (inside && !MUS_LOOK.cool && musLevel(me.y) === 0 && me.x < MUS[0] - MUS_W / 2 + 1.4 && Math.abs(me.z - MUS[1]) < 2.2) museumGo(false);   // (the door is only on the entrance floor)                                    // ...and out again
  {
    const dd = Math.hypot(me.x - MUS_DOOR[0], me.z - MUS_DOOR[1]), sd = !inside && dd < 16 ? project([MUS_DOOR[0], MUS_DOOR[2] + 7, MUS_DOOR[1] + 0.6]) : null;
    MUS_LOOK.door.style.display = sd ? "block" : "none";
    if (sd) { MUS_LOOK.door.style.transform = `translate(${sd[0]}px, ${sd[1]}px) translate(-50%, -100%)`; MUS_LOOK.door.textContent = "🖼 ART GALLERY · WALK IN"; }
  }
  let best = -1, bd = 5.5;
  if (!MUS_LOOK.open && inside) MUS_HANG.forEach((g, i) => { const dd = Math.hypot(me.x - g.x, me.z - g.z); if (dd < bd && Math.abs(g.y - 4.4 - me.y) < 5 && (me.x - g.x) * Math.sin(g.yaw) + (me.z - g.z) * Math.cos(g.yaw) > 0) { bd = dd; best = i; } });   // (only paintings on your side of a wall)
  if (GTV.near) best = -1;   // (at the video screen: its label, not a painting's)
  MUS_LOOK.near = best;
  const g = MUS_HANG[best], s = g ? project([g.x + Math.sin(g.yaw) * 0.2, g.y - g.h / 2 - 0.35, g.z + Math.cos(g.yaw) * 0.2]) : null;
  MUS_LOOK.label.style.display = s ? "block" : "none";
  if (s) {
    const txt = `<b>${g.p.t}</b><span>${[g.p.y, g.p.m, g.p.ns ? "" : g.p.w + " × " + g.p.h + " cm"].filter(Boolean).join(" · ")}${g.p.st ? `<br>🎨 ${g.p.st.length} ${g.p.vr ? "VERSIONS OF THIS PICTURE" : "STAGES, FROM SKETCH TO FINISHED"}` : ""}</span><i>${$("pad").parentNode.classList.contains("touch") ? "TAP TO SEE IT BIG" : "F · SEE IT BIG"}</i>`;
    if (MUS_LOOK.label.dataset.h !== txt) { MUS_LOOK.label.innerHTML = txt; MUS_LOOK.label.dataset.h = txt; }
    MUS_LOOK.label.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, 0)`;
  }
}
function museumStage(k) {   // the close look of a painting with stages: show stage k (0 = the first sketch, last = finished)
  const box = $("musView"), g = MUS_HANG[+box.dataset.i]; if (!g || !g.p.st) return;
  k = (k + g.p.st.length) % g.p.st.length; box.dataset.st = k;
  const img = box.querySelector("img"); img.src = SITE + "/museum/big/" + g.p.st[k];
  box.querySelectorAll(".mvStages button").forEach((b) => b.classList.toggle("on", +b.dataset.st === k));
  box.querySelector(".mvCap i").textContent = `${g.p.vr ? "VERSION" : "STAGE"} ${k + 1} / ${g.p.st.length} · CLICK THE LITTLE PICTURES (OR ▲ ▼) TO GO THROUGH THEM · CLICK THE PAINTING TO LOOK CLOSE`;
}
let ARTLIST = MUS_HANG;   // which pictures the close look goes through (the gallery's, or the spawn's drawings)
function museumOpen(i) {
  const g = ARTLIST[i], box = $("musView");
  if (!g) { box.classList.add("hidden"); MUS_LOOK.open = false; if (document.fullscreenElement === box) document.exitFullscreen().catch(() => {}); return; }
  if (document.pointerLockElement) document.exitPointerLock();
  MUS_LOOK.open = true; box.classList.remove("hidden");
  const img = box.querySelector("img");
  img.src = artBig(g.p); img.classList.remove("zoom"); img.style.transformOrigin = "50% 50%";
  if (!document.fullscreenElement && box.requestFullscreen) box.requestFullscreen().catch(() => {});
  box.querySelector("b").textContent = g.p.t;
  const sb = box.querySelector(".mvStages"); sb.innerHTML = "";
  if (g.p.st) {
    g.p.st.forEach((f, k) => { const b = document.createElement("button"); b.dataset.st = k; b.innerHTML = `<img src="${SITE}/museum/${f}" alt=""><span>${k === g.p.st.length - 1 && !g.p.vr ? "FINISHED" : k + 1}</span>`; sb.appendChild(b); });
    sb.classList.remove("hidden");
  } else sb.classList.add("hidden");
  box.querySelector("span").textContent = [g.p.y, g.p.m, g.p.ns ? "" : g.p.w + " × " + g.p.h + " cm"].filter(Boolean).join(" · ");
  box.dataset.i = i;
  box.classList.toggle("art", !!g.p.draw); img.style.transform = "";
  if (g.p.st) museumStage(g.p.st.length - 1); else box.querySelector(".mvCap i").textContent = g.p.draw ? "DRAG IT TO TILT AND SPIN · TAP IT FOR A SPIN" : "CLICK THE PAINTING TO LOOK CLOSE · MOVE TO LOOK AROUND";
}
// ---- DISPLAY BOARDS round the spawn with PINKMANE's drawings: walk up, F (or tap) = see it big
const SPAWN_ART = [], SPAWN_LOOK = { near: -1, label: null }, spawnBoardM = new Mesh(), spawnBoardG = new Mesh();   // (their own shapes: they stay still in LIQUID mode, like the gallery's)
{
  const R0 = 9.5, top = spawnTop();
  [].forEach((p, i) => {   // (no boards at the spawn any more: the drawings hang in the gallery)
    const th = (i - 2) * 0.5, x = SPAWN[0] + Math.sin(th) * R0, z = SPAWN[1] + Math.cos(th) * R0, g = groundH(x, z), yaw = th + Math.PI;
    const h = p.a > 1 ? 2.6 / p.a : 2.5, w = h * p.a, y = Math.max(g, top - 1) + 1.0 + h / 2, nx = Math.sin(yaw), nz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    spawnBoardM.box(T(x - nx * 0.06, y, z - nz * 0.06, yaw), w + 0.3, h + 0.3, 0.14, [0.12, 0.06, 0.16], TILE.none);                                   // the board
    spawnBoardG.box(T(x - nx * 0.02, y - h / 2 - 0.2, z - nz * 0.02, yaw), w + 0.3, 0.07, 0.16, [1, 0.27, 0.78], TILE.none, 2.2);                     // a pink glow along its foot
    for (const sd of [-1, 1]) spawnBoardM.cyl(T(x - nx * 0.15 + rx * sd * (w / 2 - 0.1), g - 0.2, z - nz * 0.15 + rz * sd * (w / 2 - 0.1)), 0.07, 0.07, y - g + 0.1, 6, [0.2, 0.15, 0.24]);   // two posts
    SPAWN_ART.push({ p, x, y, z, yaw, w, h });
  });
}
function drawSpawnArt(quads) {
  if (Math.hypot(camPos[0] - SPAWN[0], camPos[2] - SPAWN[1]) > 70) return;
  if (!spawnBoardM.up) { spawnBoardM.upload(); spawnBoardG.upload(); spawnBoardM.up = true; }
  draw(spawnBoardM, M4.id()); draw(spawnBoardG, M4.id());
  for (const g of SPAWN_ART) { const tx = musTexFor(artSrc(g.p), null, 1024); if (tx) quads.push([tx, chain(T(g.x + Math.sin(g.yaw) * 0.14, g.y, g.z + Math.cos(g.yaw) * 0.14, g.yaw), M4.sc(g.w, g.h, 1))]); }
}
function spawnArtStep() {
  if (!SPAWN_LOOK.label) {
    const el = document.createElement("div"); el.className = "muslabel"; el.style.display = "none";
    el.addEventListener("click", () => { ARTLIST = SPAWN_ART; museumOpen(SPAWN_LOOK.near); }); el.addEventListener("pointerdown", (e) => e.stopPropagation());
    $("labels").appendChild(el); SPAWN_LOOK.label = el;
  }
  let best = -1, bd = 4.5;
  if (!MUS_LOOK.open) SPAWN_ART.forEach((g, i) => { const d = Math.hypot(me.x - g.x, me.z - g.z); if (d < bd && Math.abs(me.y + 1.6 - g.y) < 4 && (me.x - g.x) * Math.sin(g.yaw) + (me.z - g.z) * Math.cos(g.yaw) > 0) { bd = d; best = i; } });
  SPAWN_LOOK.near = best;
  const g = SPAWN_ART[best], s = g ? project([g.x + Math.sin(g.yaw) * 0.2, g.y - g.h / 2 - 0.4, g.z + Math.cos(g.yaw) * 0.2]) : null;
  SPAWN_LOOK.label.style.display = s ? "block" : "none";
  if (s) {
    const txt = `<b>${g.p.t}</b><span>${g.p.m}</span><i>${$("pad").parentNode.classList.contains("touch") ? "TAP TO SEE IT BIG" : "F · SEE IT BIG"}</i>`;
    if (SPAWN_LOOK.label.dataset.h !== txt) { SPAWN_LOOK.label.innerHTML = txt; SPAWN_LOOK.label.dataset.h = txt; }
    SPAWN_LOOK.label.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, 0)`;
  }
}
// ---- THE SPAWN: where everyone arrives. A round stone platform with a glowing pink rune on it, in a ring of
// glowing mushrooms, with a soft beam of light going up (so from anywhere you can see where the start is).
{
  const [x, z] = SPAWN, top = spawnTop();
  world.cyl(T(x, top - 1.4, z), 3.6, 3.3, 1.4, 22, [0.82, 0.78, 0.86], TILE.stone, 0, 2);                // the platform
  world.cyl(T(x, top - 0.02, z), 2.6, 2.6, 0.05, 28, [1, 0.27, 0.78], TILE.none, 2.4);                    // the glowing rune: an outer ring...
  world.cyl(T(x, top - 0.01, z), 2.3, 2.3, 0.05, 28, [0.82, 0.78, 0.86], TILE.stone, 0, 2);
  world.cyl(T(x, top, z), 1.1, 1.1, 0.05, 20, [0.24, 0.9, 0.95], TILE.none, 2.4);                         // ...a cyan middle...
  world.cyl(T(x, top + 0.01, z), 0.85, 0.85, 0.05, 20, [0.82, 0.78, 0.86], TILE.stone, 0, 2);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; world.box(T(x + Math.cos(a) * 1.7, top + 0.01, z + Math.sin(a) * 1.7, -a), 0.7, 0.05, 0.14, [1, 0.85, 0.2], TILE.none, 2.2); }   // ...and 8 golden spokes
  for (let i = 0; i < 10; i++) {                                                                          // the mushroom ring
    const a = (i / 10) * Math.PI * 2 + 0.2, mx = x + Math.cos(a) * 4.6, mz = z + Math.sin(a) * 4.6, h = terrainH(mx, mz), s = 0.75 + (i % 3) * 0.25;
    const col = [[1, 0.27, 0.78], [0.24, 0.9, 0.95], [0.6, 0.35, 1]][i % 3];
    world.cyl(T(mx, h - 0.05, mz), 0.16 * s, 0.12 * s, 0.75 * s, 8, [0.96, 0.93, 0.86]);
    world.sphere(T(mx, h + 0.8 * s, mz), 0.6 * s, 0.34 * s, 0.6 * s, 12, 6, col, TILE.none, 1.4);
  }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; world.sphere(T(x + Math.cos(a) * 3.15, top + 0.25, z + Math.sin(a) * 3.15, a), 0.4, 0.3, 0.35, 7, 5, [0.75, 0.7, 0.8], TILE.stone, 0, 2, 0.2); }   // a few stones on the edge
}
// ---- THE STONE CIRCLE (big lumpy stones) and glowing MUSHROOMS
{
  const [sx, sz] = SPOTS.stones;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, x = sx + Math.cos(a) * 15, z = sz + Math.sin(a) * 15, h = terrainH(x, z);
    world.sphere(T(x, h + 2.5, z, -a), 1.0, 3.0, 0.75, 9, 7, [0.95, 0.92, 0.95], TILE.stone, 0, 2, 0.25);
    solidEgg(x, h + 2.5, z, 0.95, 3.0, 0.95);
    if (i % 2 === 0) { const b = a + Math.PI / 12, x2 = sx + Math.cos(b) * 15, z2 = sz + Math.sin(b) * 15; world.sphere(T((x + x2) / 2, h + 5.7, (z + z2) / 2, -b), 0.7, 0.55, 2.4, 8, 5, [0.9, 0.88, 0.9], TILE.stone, 0, 2, 0.2); solidBox((x + x2) / 2, (z + z2) / 2, 1.3, 4.6, h + 5.15, h + 6.25, b); }
  }
  world.sphere(T(sx, terrainH(sx, sz) + 0.3, sz, 0.3), 2.2, 0.8, 1.2, 10, 6, [0.85, 0.82, 0.86], TILE.stone, 0, 2, 0.15);
  seed = 11;
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, r = 4 + rnd() * 28, x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r, h = terrainH(x, z), s = 0.45 + rnd() * 0.9;
    if (Math.hypot(x - SPAWN[0], z - SPAWN[1]) < 5.5 || inMuseum(x, z, 2)) continue;   // (keep the spawn ring and the museum clear)
    world.cyl(T(x, h - 0.05, z), 0.16 * s, 0.12 * s, 0.6 * s, 8, [0.96, 0.93, 0.86]);
    world.sphere(T(x, h + 0.62 * s, z), 0.55 * s, 0.32 * s, 0.55 * s, 12, 6, [0.95, 0.1, 0.08], TILE.none, 0.35, 1, 0, (i2, j2) => (j2 < 3 && (i2 * 7 + j2 * 3) % 5 === 0 ? [1, 1, 1] : [0.95, 0.1, 0.08]));
  }
}
// ---- PINES and twisted DEAD TREES; little ROCKS everywhere
seed = 23;
for (let i = 0; i < 300; i++) {
  const x = (rnd() - 0.5) * 250, z = (rnd() - 0.5) * 250, h = terrainH(x, z);
  if (h < 0.5 || inMuseum(x, z, 4) || (h > 20 && rangeK(x, z) > 2) || onPortalPath(x, z, 2) || Math.hypot(x, z) < 24 || Math.hypot(x - SPOTS.lava[0], z - SPOTS.lava[1]) < 54 || Math.hypot(x - SPOTS.shrooms[0], z - SPOTS.shrooms[1]) < 38 || Math.hypot(x - BMP_TREE[0], z - BMP_TREE[1]) < 7 || z < -100 || (Math.abs(x - 10) < 8 && z > 70)) continue;
  const s = 0.8 + rnd() * 1.1;
  world.sway = h;
  if (Math.hypot(x - SPOTS.houses[0], z - SPOTS.houses[1]) < 50) {
    const pts = []; let px = x, py = h - 0.3, pz = z;
    for (let k = 0; k < 7; k++) { pts.push([px, py, pz]); px += (rnd() - 0.5) * 0.9; pz += (rnd() - 0.5) * 0.9; py += 1.0 * s; }
    world.tube(pts, 0.35 * s, 7, [0.32, 0.2, 0.3], TILE.bark, 0, 0.06);
    for (let b = 0; b < 3; b++) { const st = pts[3 + b], bp = [st]; let qx = st[0], qy = st[1], qz = st[2], an = rnd() * 6; for (let k = 0; k < 4; k++) { qx += Math.cos(an) * 0.7 * s; qz += Math.sin(an) * 0.7 * s; qy += 0.35 * s; an += 0.4; bp.push([qx, qy, qz]); } world.tube(bp, 0.12 * s, 5, [0.32, 0.2, 0.3], TILE.bark, 0, 0.02); }
  } else {
    world.cyl(T(x, h - 0.2, z), 0.35 * s, 0.22 * s, 2.4 * s, 8, [1, 1, 1], TILE.bark, 0, 1.5);
    for (let k = 0; k < 4; k++) world.cyl(T(x, h + (1.5 + k * 1.35) * s, z, rnd() * 6), (2.6 - k * 0.55) * s, 0, 2.5 * s, 11, [0.85, 1, 0.9], TILE.needles, 0, 2);
  }
  world.sway = undefined;
}
// the spruce forest on the range: dense low down, thinning out towards the tree line
seed = 31;
for (let i = 0; i < 1400; i++) {
  const a = ((42 + rnd() * 70) * Math.PI) / 180, r = 58 + rnd() * 90, x = Math.cos(a) * r, z = Math.sin(a) * r, h = terrainH(x, z);
  if (h < WATER + 1 || h > 26 || rangeK(x, z) < 1.5 || rnd() < h / 30 || Math.abs(x - 10) < 9 || Math.hypot(x - LAKE[0], z - LAKE[1]) < 15 || Math.hypot(x - MT[0], z - MT[1]) < 7 || onPortalPath(x, z, 2)) continue;
  const s = 0.7 + rnd() * 0.9;
  world.sway = h;
  world.cyl(T(x, h - 0.2, z), 0.3 * s, 0.2 * s, 2.2 * s, 6, [1, 1, 1], TILE.bark, 0, 1.5);
  for (let k = 0; k < 4; k++) world.cyl(T(x, h + (1.4 + k * 1.3) * s, z, rnd() * 6), (2.1 - k * 0.45) * s, 0, 2.4 * s, 8, [0.6, 0.85, 0.65], TILE.needles, 0, 2);
  world.sway = undefined;
}
// big grey boulders on the range and round the lake
for (let i = 0; i < 120; i++) {
  const a = ((42 + rnd() * 70) * Math.PI) / 180, r = 45 + rnd() * 100, x = Math.cos(a) * r, z = Math.sin(a) * r, h = terrainH(x, z), s = 0.8 + rnd() * 1.8;
  if (h < WATER - 1 || rangeK(x, z) < 1 && Math.hypot(x - LAKE[0], z - LAKE[1]) > 20 || Math.abs(x - 10) < 8 || Math.hypot(x - MT[0], z - MT[1]) < 6) continue;
  world.sphere(T(x, h - 0.2 * s, z, rnd() * 6), 1.1 * s, 0.7 * s, 0.95 * s, 7, 5, [0.85, 0.85, 0.88], TILE.rock, 0, 1.5, 0.45);
}
seed = 29;
for (let i = 0; i < 160; i++) {
  const x = (rnd() - 0.5) * 240, z = (rnd() - 0.5) * 240, h = terrainH(x, z), s = 0.3 + rnd() * 1.2;
  if (h < WATER + 0.3 || onPortalPath(x, z) || inMuseum(x, z, 3)) continue;
  world.sphere(T(x, h - 0.15 * s, z, rnd() * 6), 0.9 * s, 0.6 * s, 0.8 * s, 7, 5, [0.9, 0.88, 0.92], TILE.rock, 0, 1.5, 0.45);
}
// ---- GRASS: tufts of crossed blades that sway in the wind (on the green parts only)
seed = 37;
for (let i = 0; i < 4200; i++) {
  const x = (rnd() - 0.5) * 230, z = (rnd() - 0.5) * 230, h = terrainH(x, z);
  if (h < WATER + 1.2 || inMuseum(x, z, 1.5) || (h > 23 && rangeK(x, z) > 2) || Math.hypot(x - LAKE[0], z - LAKE[1]) < 14 || Math.hypot(x - SPOTS.lava[0], z - SPOTS.lava[1]) < 56 || Math.hypot(x - SPOTS.shrooms[0], z - SPOTS.shrooms[1]) < 30 || z < -100 || Math.hypot(x - SPOTS.houses[0], z - SPOTS.houses[1]) < 40) continue;
  if (Math.abs(x - 10) < 5 && z > 75) continue;
  const s = 0.6 + rnd() * 0.7, a = rnd() * Math.PI, k = 0.75 + rnd() * 0.4;
  for (const b of [a, a + Math.PI / 2]) {
    const dx = Math.cos(b) * 0.7 * s, dz = Math.sin(b) * 0.7 * s, hh = 0.9 * s;
    const p0 = [x - dx, h - 0.05, z - dz], p1 = [x + dx, h - 0.05, z + dz], p2 = [x + dx, h + hh, z + dz], p3 = [x - dx, h + hh, z - dz];
    const n = [0, 1, 0], c = [k, k * 1.05, k * 0.9];
    // (aPos.y holds the height of the blade's point above its root, for the wind: stored via the local trick below)
    // (the texture's blades grow up from its bottom edge: v 0.99 at the root, 0.01 at the tips)
    grass.v([p0[0], 0, p0[2]], n, c, [0, 0.99], TILE.blades, 0, [p0[1], 0, 0, 0]); grass.v([p1[0], 0, p1[2]], n, c, [0.99, 0.99], TILE.blades, 0, [p1[1], 0, 0, 0]); grass.v([p2[0], hh, p2[2]], n, c, [0.99, 0.01], TILE.blades, 0, [p2[1] - hh, 0, 0, 0]);
    grass.v([p0[0], 0, p0[2]], n, c, [0, 0.99], TILE.blades, 0, [p0[1], 0, 0, 0]); grass.v([p2[0], hh, p2[2]], n, c, [0.99, 0.01], TILE.blades, 0, [p2[1] - hh, 0, 0, 0]); grass.v([p3[0], hh, p3[2]], n, c, [0, 0.01], TILE.blades, 0, [p3[1] - hh, 0, 0, 0]);
  }
}
// ---- THE LAVA FIELD: tombstones, glowing crystals, the scarecrow; THE GIANT STONE FACE in the cliff behind
{
  const [lx, lz] = SPOTS.lava;
  seed = 31;
  for (let i = 0; i < 28; i++) {
    const x = lx + (rnd() - 0.5) * 72, z = lz + (rnd() - 0.5) * 52, h = terrainH(x, z), r = (rnd() - 0.5) * 0.5, tl = (rnd() - 0.5) * 0.35;
    if (Math.hypot(x - MUS_DOOR[0], z - MUS_DOOR[1] - 2) < 6) continue;   // (keep the gallery door clear)
    const m = T(x, h - 0.2, z, r, tl);
    world.box(chain(m, M4.tr(0, 1.0, 0)), 1.2, 2.0, 0.32, [0.9, 0.88, 0.92], TILE.stone, 0, 1.5);
    world.cyl(chain(m, M4.tr(0, 2.0, -0.16), M4.rx(Math.PI / 2)), 0.6, 0.6, 0.32, 10, [0.9, 0.88, 0.92], TILE.stone, 0, 1.5);
  }
  for (let i = 0; i < 10; i++) {
    const x = lx + (rnd() - 0.5) * 62, z = lz + (rnd() - 0.5) * 42, h = terrainH(x, z);
    if (Math.hypot(x - MUS_DOOR[0], z - MUS_DOOR[1] - 2) < 6) { for (let k = 0; k < 3; k++) { rnd(); rnd(); rnd(); rnd(); rnd(); rnd(); } continue; }
    for (let k = 0; k < 3; k++) glass.cyl(T(x + (rnd() - 0.5) * 1.5, h - 0.3, z + (rnd() - 0.5) * 1.5, rnd() * 6, (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.8), 0.45, 0, 2.6 + rnd() * 2, 6, [0.25, 1, 0.9], TILE.none, 1.2);
  }
  // THE PINKMANE TEMPLE HEAD: a giant carved idol of PINKMANE in old silver stone, on a stepped temple base, overgrown with
  // vines and leaves; long pink stone spikes burst out of the top, his googly eyes glow green, and his stone joint smokes
  const fz = -126, fh = terrainH(0, fz) - 2, cy = fh + 16;
  const GOLD = [1.3, 1.34, 1.45], GOLD_D = [0.78, 0.8, 0.9], GOLD_L = [1.7, 1.74, 1.86],   // (silver now)
        SPK = [1.75, 0.62, 1.45], VINE = [0.18, 0.5, 0.16], LEAF = [0.32, 0.9, 0.3];
  world.box(T(0, fh - 2.6, fz + 1), 42, 3.2, 36, GOLD_D, TILE.brick, 0, 3);                         // the stepped temple base
  world.box(T(0, fh + 0.4, fz + 1), 34, 3, 29, GOLD, TILE.brick, 0, 3);
  world.box(T(0, fh + 3.1, fz + 1), 27, 2.6, 23, GOLD_D, TILE.brick, 0, 3);
  for (let k = 0; k < 6; k++) world.box(T(0, fh - 3.6 + k * 1.1, fz + 19.5 - k * 0.9), 10, 1.1, 1.8, GOLD, TILE.brick, 0, 2);   // steps up the front
  solidBox(0, fz + 1, 42, 36, fh - 4.2, fh - 1.0); solidBox(0, fz + 1, 34, 29, fh - 1.1, fh + 1.9); solidBox(0, fz + 1, 27, 23, fh + 1.8, fh + 4.4);   // (solid: you can climb it)
  for (let k = 0; k < 6; k++) solidBox(0, fz + 19.5 - k * 0.9, 10, 1.8, fh - 4.2, fh - 3.05 + k * 1.1);
  world.sphere(T(0, cy, fz), 14, 15, 12, 30, 20, GOLD, TILE.stone, 0, 4, 0.04);                      // the round head
  solidEgg(0, cy, fz, 14, 15, 12); for (const sx of [-1, 1]) solidEgg(sx * 13.8, cy - 1, fz, 2.2, 3.2, 2.4);
  for (const sx of [-1, 1]) world.sphere(T(sx * 13.8, cy - 1, fz), 2.2, 3.2, 2.4, 12, 8, GOLD, TILE.stone, 0, 3, 0.1);   // ears
  // a carved band round the forehead, with glyph blocks
  { const pts = []; for (let i = 0; i <= 60; i++) { const an = (i / 60) * Math.PI * 2; pts.push([Math.cos(an) * 12.1, cy + 7.6, fz + Math.sin(an) * 10.4]); } world.tube(pts, 0.75, 8, GOLD_D, TILE.stone, 0); }
  for (let i = 0; i < 9; i++) { const an = 0.35 + (i / 8) * (Math.PI - 0.7); world.box(T(Math.cos(an) * 12.3, cy + 7.6, fz + Math.sin(an) * 10.7, -an + Math.PI / 2), 1.4, 1.4, 0.6, GOLD_L, TILE.stone, 0.15, 1); }
  // googly eyes (carved rims, bulging stone eyeballs, glowing green pupils looking to the side)
  for (const sx of [-1, 1]) {
    world.sphere(T(sx * 5.4, cy + 2.6, fz + 9.2), 5.0, 5.5, 2.6, 22, 14, GOLD_D, TILE.stone, 0, 3, 0.05);
    world.sphere(T(sx * 5.4, cy + 2.6, fz + 9.9), 4.3, 4.8, 2.7, 22, 14, GOLD_L, TILE.stone, 0, 3, 0.02);
    glass.sphere(T(sx * 5.4 + 1.7, cy + 2.1, fz + 12.4), 1.5, 1.7, 0.6, 14, 10, [0.1, 1, 0.2], TILE.none, 0.9);
  }
  world.sphere(T(1.2, cy - 2.2, fz + 12.1), 2.9, 2.5, 3.2, 18, 12, GOLD, TILE.stone, 0, 2, 0.03);   // the fat nose
  world.sphere(T(0, cy - 8.4, fz + 7.6), 7.8, 3.8, 5.2, 22, 12, GOLD_D, TILE.rock, 0, 2, 0.12);     // the stubbly chin
  world.sphere(T(0.8, cy - 6.3, fz + 11.4), 2.7, 0.55, 0.8, 14, 6, [0.18, 0.07, 0.04]);              // the mouth
  // his stone joint, smoking
  const jA = [2.0, cy - 6.4, fz + 11.8], jB = [10.2, cy - 6.9, fz + 15.6];
  world.tube([jA, jB], 0.62, 12, [1.05, 1.0, 0.92], TILE.stone, 0, 0.78);
  glass.sphere(T(jB[0] + 0.45, jB[1] - 0.03, jB[2] + 0.2), 0.95, 0.95, 0.95, 12, 8, [1, 0.45, 0.1], TILE.none, 3);
  HEAD_EMBER = [jB[0] + 0.6, jB[1] + 0.4, jB[2] + 0.3];
  // the spikes: long tapering pink stone spikes bursting out of the top, sides and back, the tips drooping a little
  seed = 61;
  for (let i = 0; i < 34; i++) {
    const yv = 0.15 + rnd() * 0.85, an = rnd() * Math.PI * 2, rr = Math.sqrt(1 - yv * yv);
    let d = [Math.cos(an) * rr, yv, Math.sin(an) * rr];
    if (d[2] > 0.35 && d[1] < 0.6) d = [d[0], d[1], -d[2] * 0.5];                                      // keep the face clear
    const dl = Math.hypot(...d); d = d.map((v) => v / dl);
    const base = [d[0] * 12.5, cy + d[1] * 13.5, fz + d[2] * 10.5], L = 13 + rnd() * 12, droop = 0.06 + rnd() * 0.1;
    const pts = [];
    for (let k = 0; k <= 5; k++) { const f = k / 5; pts.push([base[0] + d[0] * L * f, base[1] + d[1] * L * f - droop * L * f * f, base[2] + d[2] * L * f]); }
    world.tube(pts, 1.5 + rnd() * 0.9, 9, SPK, TILE.stone, 0.06, 0.05);
  }
  // vines winding over the head, with leaves
  seed = 67;
  for (let v = 0; v < 13; v++) {
    let th = 0.25 + rnd() * 1.1, ph = rnd() * Math.PI * 2;
    const pts = [];
    for (let k = 0; k < 16; k++) {
      th += 0.09 + rnd() * 0.05; ph += (rnd() - 0.5) * 0.35;
      const x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
      pts.push([x * 14.4, cy + y * 15.4, fz + z * 12.4]);
      if (k % 2 && rnd() < 0.8) { const p = pts[pts.length - 1]; world.sphere(T(p[0] + x * 0.5, p[1] + y * 0.5, p[2] + z * 0.5, rnd() * 6, rnd() * 1.5, rnd() * 1.5), 1.2, 0.16, 0.65, 8, 4, LEAF, TILE.none, 0.08); }
    }
    world.tube(pts, 0.42, 6, VINE, TILE.bark);
  }
}
// ---- THE MUSHROOM FOREST: giant mushrooms with glowing gills, little glowing ones all over, spores in the air
{
  const [mx, mz] = SPOTS.shrooms;
  seed = 53;
  const CAPS = [[0.5, 0.1, 0.85], [0.05, 0.55, 0.7], [0.85, 0.12, 0.5], [0.95, 0.4, 0.08], [0.25, 0.2, 0.9]];
  const GILLS = [[0.4, 1, 1], [1, 0.45, 1], [0.75, 1, 0.35], [1, 0.8, 0.3]];
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 6.283, r = i === 0 ? 0 : 5 + rnd() * 25, x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r, h = terrainH(x, z);
    if (h < WATER + 0.6 || (i > 0 && (onPortalPath(x, z, 6) || inMuseum(x, z, 8)))) continue;
    const H = i === 0 ? 22 : 4 + rnd() * 13, R = H * (0.34 + rnd() * 0.14), sr = 0.22 + H * 0.045, cap = CAPS[i % 5], gl2 = GILLS[i % 4];
    const bend = (rnd() - 0.5) * 0.6, bd = rnd() * 6.28, pts = [];
    for (let k = 0; k <= 7; k++) { const f = k / 7, o = Math.sin(f * 1.57) * bend * H * 0.3; pts.push([x + Math.cos(bd) * o, h - 0.4 + f * H, z + Math.sin(bd) * o]); }
    world.sway = h; glass.sway = h;
    world.tube(pts, sr * 1.3, 12, [0.78, 0.72, 0.74], TILE.none, 0, sr * 0.8);
    const tp = pts[7], spots = (ii, jj) => ((ii * 5 + jj * 3) % 7 === 0 && jj > 1 && jj < 7 ? [1, 1, 0.92] : cap);
    world.dome(T(tp[0], tp[1], tp[2]), R, R * 0.5, R, 24, 9, cap, 0.05, spots);
    glass.cyl(T(tp[0], tp[1] - R * 0.16, tp[2]), sr, R * 0.99, R * 0.16, 24, gl2, TILE.none, 1.1, 1, false);   // glowing gills underneath
    world.sway = undefined; glass.sway = undefined;
    for (let k = 0; k < 7; k++) solidBox((pts[k][0] + pts[k + 1][0]) / 2, (pts[k][2] + pts[k + 1][2]) / 2, sr * 2.2, sr * 2.2, pts[k][1] - 0.3, pts[k + 1][1] + 0.1);   // solid: the stem...
    solidEgg(tp[0], tp[1] + R * 0.08, tp[2], R * 0.95, R * 0.45, R * 0.95);                                       // ...and the cap (you can land on it)
    for (let k = 0; k < 7; k++) {                                                                                  // a ring of tiny glowing ones at its foot
      const b = rnd() * 6.28, rr = sr * 1.6 + rnd() * 1.4, qx = x + Math.cos(b) * rr, qz = z + Math.sin(b) * rr, qh = terrainH(qx, qz), sz = 0.15 + rnd() * 0.25;
      glass.cyl(T(qx, qh - 0.05, qz), sz * 0.25, sz * 0.2, sz * 1.2, 6, [0.9, 0.95, 1], TILE.none, 0.4);
      glass.dome(T(qx, qh + sz * 1.15, qz), sz, sz * 0.6, sz, 10, 4, GILLS[(i + k) % 4], 1.6);
    }
  }
  for (let i = 0; i < 170; i++) {   // little glowing mushrooms all over the forest floor
    const a = rnd() * 6.283, r = rnd() * 32, x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r, h = terrainH(x, z), sz = 0.2 + rnd() * 0.45;
    if (h < WATER + 0.5 || onPortalPath(x, z, -4) || inMuseum(x, z, 2)) continue;
    glass.cyl(T(x, h - 0.05, z, 0, (rnd() - 0.5) * 0.4), sz * 0.22, sz * 0.18, sz * 1.3, 6, [0.9, 0.95, 1], TILE.none, 0.4);
    glass.dome(T(x, h + sz * 1.25, z), sz, sz * 0.55, sz, 10, 4, GILLS[i % 4], 1.5);
  }
}
// ---- the big pine BEARMANPIG hides behind
{
  const [tx, tz] = BMP_TREE, h = terrainH(tx, tz);
  world.sway = h;
  world.cyl(T(tx, h - 0.3, tz), 1.05, 0.65, 6.5, 12, [1, 1, 1], TILE.bark, 0, 1.5);
  for (let k = 0; k < 5; k++) world.cyl(T(tx, h + 4.2 + k * 2.1, tz, k), 4.6 - k * 0.8, 0, 3.8, 14, [0.85, 1, 0.9], TILE.needles, 0, 2);
  world.sway = undefined;
}
// ---- THE FLOATING HOUSES (each bobs on its own)
const houses = [];
{
  seed = 41;
  for (let i = 0; i < 9; i++) {
    const m = new Mesh(), w = 4 + rnd() * 3, h = 5 + rnd() * 4, d = 4 + rnd() * 3;
    m.box(M4.id(), w, h, d, [1, 1, 1], TILE.plaster, 0, 3);
    m.sphere(T(0, -h / 2 - 1.0, 0), w * 0.45, 2.4, d * 0.45, 9, 6, [0.8, 0.7, 0.75], TILE.rock, 0, 2, 0.5);   // the rock it was torn out with
    const R = Math.max(w, d) * 0.78;
    m.cyl(T(0, h / 2 - 0.05, 0, Math.PI / 4), R, 0, 3.8, 4, [1, 1, 1], TILE.roof, 0, 2, true);
    m.box(T(w * 0.2, h / 2 + 2.4, d * 0.15), 0.7, 2.4, 0.7, [0.9, 0.8, 0.85], TILE.brick, 0, 1);
    for (let k = 0; k < 4; k++) m.box(T((k % 2 ? 1 : -1) * w * 0.25, k < 2 ? 1 : -1.2, d / 2 + 0.06), 0.9, 1.1, 0.08, [1, 0.6, 0.18], TILE.none, 1.6);
    m.box(T(0, -1.6, -d / 2 - 0.06), 1.2, 2, 0.08, [1, 0.55, 0.12], TILE.none, 1.4);
    const [hx, hz] = SPOTS.houses;
    houses.push({ m: m.upload(), x: hx + (rnd() - 0.5) * 70, z: hz + (rnd() - 0.5) * 70, y: 10 + rnd() * 18, ry: rnd() * 6, tilt: (rnd() - 0.5) * 0.5, ph: rnd() * 6, w, h, d, R, yNow: 0, ryNow: 0 });
  }
}
// ---- THE PIER, with a lantern at its end
{
  const [px, pz] = SPOTS.pier;
  world.box(T(px - 2, 0.8, pz), 64, 0.22, 4.4, [1, 1, 1], TILE.wood, 0, 2.2);
  for (let x = px - 34; x < px + 30; x += 4.8) for (const s of [-1, 1]) world.cyl(T(x, -3, pz + s * 2), 0.2, 0.2, 4.4, 8, [1, 1, 1], TILE.bark, 0, 1.5);
  const ex = px + 27;
  world.cyl(T(ex + 0.7, 0.9, pz + 1.4), 0.04, 0.04, 1.4, 5, [0.2, 0.2, 0.2]);
  glass.sphere(T(ex + 0.7, 2.5, pz + 1.4), 0.28, 0.32, 0.28, 10, 6, [1, 0.6, 0.18], TILE.none, 2.2);
}
// ---- THE STAIRWAY over the sea to THE PORTAL
const PORTAL_Y = stairH(129.9) + 9;
{
  for (let z = 78; z < 130; z += 1.6) {
    const h = stairH(z);
    world.box(T(10, h - 0.4, z + 0.8), 6, 0.8, 1.6, [1, 1, 1], TILE.brick, 0, 1.6);
    if (Math.round(z / 1.6) % 5 === 0) for (const s of [-1, 1]) {
      world.box(T(10 + s * 2.72, h + 0.04, z + 0.8), 0.36, 0.08, 0.36, [0.25, 0.2, 0.3]);                           // (standing ON the stairs, not beside them)
      world.cyl(T(10 + s * 2.72, h + 0.7, z + 0.8), 0.08, 0.06, 1.3, 6, [1, 1, 1], TILE.bark);
      glass.sphere(T(10 + s * 2.72, h + 1.5, z + 0.8), 0.2, 0.34, 0.2, 8, 5, [1, 0.6, 0.15], TILE.none, 2.5);
    }
  }
  const pts = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push([10 + Math.cos(a) * 9, PORTAL_Y + Math.sin(a) * 9, 132]); }
  world.tube(pts, 1.3, 10, [0.6, 0.25, 0.8], TILE.stone, 0.15);
  for (const s of [-1, 1]) world.cyl(T(10 + s * 16, PORTAL_Y - 9, 136), 1.6, 1.3, 20, 10, [0.75, 0.65, 0.9], TILE.stone, 0, 3);
}
const portal = new Mesh();
for (let i = 0; i < 32; i++) {
  const a = (i / 32) * Math.PI * 2, b = ((i + 1) / 32) * Math.PI * 2, r = 8;
  portal.v([0, 0, 0], [0, 0, 1], [1, 1, 1], [0.5, 0.5], TILE.portal, 1.5);
  portal.v([Math.cos(a) * r, Math.sin(a) * r, 0], [0, 0, 1], [1, 1, 1], [0.5 + Math.cos(a) * 0.49, 0.5 + Math.sin(a) * 0.49], TILE.portal, 1.5);
  portal.v([Math.cos(b) * r, Math.sin(b) * r, 0], [0, 0, 1], [1, 1, 1], [0.5 + Math.cos(b) * 0.49, 0.5 + Math.sin(b) * 0.49], TILE.portal, 1.5);
}
portal.upload();
for (const g of GAME_PORTALS) {
  const STEP = 1.6, n = Math.ceil(g.len / STEP), glow = g.col.map((v) => Math.min(1, v * 1.1));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = g.A[0] + g.dx * g.len * t, z = g.A[1] + g.dz * g.len * t, h = roadDeck(g, t);
    world.box(T(x, h - 0.2, z, g.ry), ROAD_W * 2, 0.4, STEP + 0.05, [1, 0.62, 0.86], TILE.brick, 0, 1.4);
    for (const s of [-1, 1]) world.box(T(x + g.dz * s * (ROAD_W - 0.1), h + 0.06, z - g.dx * s * (ROAD_W - 0.1), g.ry), 0.22, 0.14, STEP + 0.05, glow, TILE.none, 1.8);
    if (h < WATER + 2.6 && i % 4 === 0) for (const s of [-1, 1]) world.cyl(T(x + g.dz * s * (ROAD_W - 0.5), h - 6.4, z - g.dx * s * (ROAD_W - 0.5)), 0.28, 0.28, 6.2, 8, [0.95, 0.8, 0.95], TILE.stone, 0, 1.5);
    if (i % 7 === 3) for (const s of [-1, 1]) {   // lamps
      const lx = x + g.dz * s * (ROAD_W - 0.42), lz = z - g.dx * s * (ROAD_W - 0.42);   // (on the bridge itself, just inside the glowing edge)
      world.box(T(lx, h + 0.04, lz, g.ry), 0.34, 0.08, 0.34, [0.25, 0.2, 0.3]);
      world.cyl(T(lx, h + 0.7, lz), 0.07, 0.05, 1.4, 6, [0.25, 0.2, 0.3]);
      glass.sphere(T(lx, h + 1.6, lz), 0.26, 0.3, 0.26, 8, 5, glow, TILE.none, 2.6);
    }
  }
  // the round pad, a glowing rim, and the portal's ring standing at the far side
  world.cyl(T(g.B[0], g.hB - 0.35, g.B[1]), PAD_R, PAD_R, 0.7, 28, [1, 0.62, 0.86], TILE.brick, 0, 2);
  world.cyl(T(g.B[0], g.hB - 4.6, g.B[1]), 2.2, 2.6, 4, 12, [0.95, 0.8, 0.95], TILE.stone, 0, 2);
  const rim = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; rim.push([g.B[0] + Math.cos(a) * (PAD_R - 0.1), g.hB + 0.05, g.B[1] + Math.sin(a) * (PAD_R - 0.1)]); }
  world.tube(rim, 0.14, 6, glow, TILE.none, 1.8);
  const rx = Math.cos(g.ry), rz = -Math.sin(g.ry), cy = g.hB + 4.6, ring = [];
  for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; ring.push([g.P[0] + rx * Math.cos(a) * 4.3, cy + Math.sin(a) * 4.3, g.P[1] + rz * Math.cos(a) * 4.3]); }
  world.tube(ring, 0.5, 10, g.col, TILE.stone, 0.7);
  for (const k of [0, 1, 2, 3, 4, 5]) { const a = (k / 6) * Math.PI * 2 + 0.26; glass.sphere(T(g.P[0] + rx * Math.cos(a) * 4.3, cy + Math.sin(a) * 4.3, g.P[1] + rz * Math.cos(a) * 4.3), 0.42, 0.42, 0.42, 8, 6, glow, TILE.none, 2.6); }
  g.cy = cy;
}
// ---- THE STAGE: floating on the water off the end of the pier. A dance floor for the crowd, the stage with the DJ booth,
// speaker stacks, a light truss and the big screen (the winner's video plays on it).
const SIDE_SCR_Z = [-1.5, 31.5];   // the two side screens next to the top one (their middles)
const STG = { booth: [146.5, 15], perform: [148, 15], top: 2.2, screen: { x: 151.6, y0: 9.2, y1: 17.8, z0: 7.2, z1: 22.8 }, vscreen: { x: 151.6, y0: 19.2, y1: 24.8, z0: 8.7, z1: 21.3 } };
{
  world.box(T(129.6, 0.78, 15), 17.2, 0.24, 24, [0.55, 0.48, 0.6], TILE.wood, 0, 2);                                   // dance floor
  for (const x of [122, 136]) for (const z of [4, 15, 26]) world.cyl(T(x, -3.2, z), 0.32, 0.32, 4, 8, [1, 1, 1], TILE.bark, 0, 1.5);
  const TILES = [[1, 0.3, 0.85], [0.25, 0.9, 1], [1, 0.85, 0.25], [0.6, 0.35, 1]];
  // (the dance floor's glowing tiles are drawn every frame, in the stage colour: see drawStageBits)
  world.box(T(145, 1.1, 15), 14, 2.2, 18, [0.36, 0.3, 0.42], TILE.brick, 0, 2);                                    // the stage
  for (const z of [7, 23]) for (const x of [139, 151]) world.cyl(T(x, -3.2, z), 0.4, 0.4, 3.4, 8, [1, 1, 1], TILE.bark, 0, 1.5);
  glass.box(T(138.04, 2.05, 15), 0.1, 0.14, 18, [1, 0.3, 0.85], TILE.none, 1.6);                                    // glowing front edge
  world.box(T(137.2, 1.25, 15), 1.6, 0.7, 4, [0.36, 0.3, 0.42], TILE.brick, 0, 1);                                   // a step up
  // RAILINGS along the back and both sides of the stage (the front stays open to jump down into the crowd): no more
  // falling off behind the DJ into the sea
  for (const [x, z, w, d] of [[151.75, 15, 0.3, 18], [145.25, 6.15, 13.5, 0.3], [145.25, 23.85, 13.5, 0.3]]) {
    solidBox(x, z, w, d, 2.2, 4.4);
    glass.box(T(x, 3.35, z), w * 0.6, 0.09, d * (d > 1 ? 1 : 0.6), [1, 0.3, 0.85], TILE.none, 1.4);                     // a glowing rail
    world.box(T(x, 2.3, z), w * 0.8, 0.2, d * (d > 1 ? 1 : 0.8), [0.12, 0.12, 0.15]);                                 // and a dark kick-board
    const n = Math.round(Math.max(w, d) / 2.2);
    for (let k = 0; k <= n; k++) { const f = k / n - 0.5; world.cyl(T(x + (w > 1 ? f * w : 0), 2.8, z + (d > 1 ? f * d : 0)), 0.06, 0.06, 1.15, 6, [0.75, 0.75, 0.8]); }
  }
  world.box(T(146.5, 2.75, 15), 1.2, 1.1, 4, [0.12, 0.12, 0.15]);                                                    // DJ booth
  solidBox(146.5, 15, 1.2, 4, 2.2, 3.3);
  glass.box(T(145.88, 2.75, 15), 0.02, 0.9, 3.8, [0.3, 0.9, 1], TILE.none, 0.9);
  for (const z of [6, 24]) world.cyl(T(149.5, 2.2, z), 0.25, 0.25, 24, 8, [0.75, 0.75, 0.8]);                         // truss
  world.box(T(149.5, 26.2, 15), 0.5, 0.5, 18.6, [0.75, 0.75, 0.8]);
  world.box(T(152, 22, 15), 0.4, 6.2, 13.2, [0.06, 0.05, 0.08]);                                                     // top screen frame (visuals)
  for (const zc of SIDE_SCR_Z) { world.box(T(152, 22, zc), 0.4, 6.2, 12.4, [0.06, 0.05, 0.08]); glass.box(T(151.76, 22, zc), 0.05, 5.6, 11.8, [0.35, 0.12, 0.3], TILE.none, 0.35); }   // the two side screens
  for (const zc of SIDE_SCR_Z) world.box(T(149.5, 25.6, zc), 0.3, 0.3, 12.4, [0.75, 0.75, 0.8]);                    // (hung from little trusses)
  glass.box(T(151.76, 22, 15), 0.05, 5.6, 12.6, [0.35, 0.12, 0.3], TILE.none, 0.35);
  world.box(T(152, 13.5, 15), 0.4, 9.8, 16.6, [0.06, 0.05, 0.08]);                                                   // screen frame
  glass.box(T(151.76, 13.5, 15), 0.05, 9.2, 16, [0.12, 0.22, 0.35], TILE.none, 0.35);
  for (const s of [-1, 1]) {                                                                                         // HUGE speaker towers
    world.box(T(143.6, 1.1, 15 + s * 11.4), 3.6, 2.2, 3.8, [0.36, 0.3, 0.42], TILE.brick, 0, 1);                       // (on their own plinth)
    world.box(T(143.6, 8.4, 15 + s * 11.4), 3.2, 12.4, 3.4, [0.07, 0.06, 0.09]);
    solidBox(143.6, 15 + s * 11.4, 3.6, 3.8, 0, 14.65);
    for (const y of [2.4, 14.55]) world.box(T(143.6, y, 15 + s * 11.4), 3.3, 0.18, 3.5, [0.2, 0.18, 0.24]);
    glass.box(T(141.98, 8.4, 15 + s * 11.4 + s * -1.72), 0.05, 12.2, 0.08, [1, 0.27, 0.78], TILE.none, 2);           // glowing trim
  }
}
const SPK_CONE = new Mesh().cyl(M4.rz(Math.PI / 2), 0.7, 0.3, 0.3, 16, [0.62, 0.2, 0.55], TILE.none, 0.35).upload();   // (a soft glow, not blinding)
const DISCO_TILE = new Mesh().box(M4.id(), 3.6, 0.05, 3.6, [1, 1, 1], TILE.none, 1).upload();
const PIX = new Mesh().box(M4.id(), 0.42, 0.42, 0.42, [1, 1, 1], TILE.none, 1).upload();   // one "pixel" of a flame
// the stage colour (PINKMANE picks it in his VJ panel: "what colour does this song feel like"), or RAINBOW
const stageRGB = () => { const v = VJ.stage; if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255); return null; };
const LAMP = new Mesh().sphere(M4.id(), 0.35, 0.35, 0.35, 10, 8, [1, 1, 1], TILE.none, 2.5).upload();
// ---- THE RACE: 10 glowing rings round the island, a loop that finishes back by the stage
const RINGS0 = [[112, 38, 7], [62, 76, 12], [12, 96, 17], [-44, 70, 13], [-84, 24, 21], [-70, -40, 12], [-20, -76, 26], [40, -70, 14], [86, -30, 10], [126, 2, 6]];
const RINGS = RINGS0.map(([x, z, y]) => [x, z, Math.max(y, terrainH(x, z) + 7)]);   // (the rings float over the mountains)
const RING_M = (() => { const pts = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push([Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0]); } return new Mesh().tube(pts, 0.32, 8, [1, 0.3, 0.85], TILE.none, 1.2).upload(); })();
const RING_NEXT = (() => { const pts = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push([Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0]); } return new Mesh().tube(pts, 0.42, 8, [0.3, 1, 1], TILE.none, 2.4).upload(); })();
const BEAM = new Mesh().cyl(M4.id(), 0.22, 0.22, 70, 8, [0.3, 1, 1], TILE.none, 1.4, 1, false).upload();
const ringYaw = (i) => { const a = RINGS[(i + RINGS.length - 1) % RINGS.length], b = RINGS[(i + 1) % RINGS.length]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };

// ---- THE ZIPLINE: from the top of TATRA PEAK down to the dance floor in front of the stage
const ZIP = { a: [MT[0], mtTop() + 4.3, MT[1]], b: [127, 6.2, 8],   // (lands on the south side of the dance floor, away from the arcade)
  near: false, label: null };
ZIP.len = Math.hypot(ZIP.b[0] - ZIP.a[0], ZIP.b[1] - ZIP.a[1], ZIP.b[2] - ZIP.a[2]);
const zipAt = (u) => [ZIP.a[0] + (ZIP.b[0] - ZIP.a[0]) * u, ZIP.a[1] + (ZIP.b[1] - ZIP.a[1]) * u - Math.sin(u * Math.PI) * 4, ZIP.a[2] + (ZIP.b[2] - ZIP.a[2]) * u];   // (the cable sags a little)
{
  const dx = (ZIP.b[0] - ZIP.a[0]), dz = (ZIP.b[2] - ZIP.a[2]), l = Math.hypot(dx, dz), px = dz / l, pz = -dx / l;
  const pts = []; for (let i = 0; i <= 40; i++) pts.push(zipAt(i / 40));
  world.tube(pts, 0.07, 6, [1, 0.3, 0.85], TILE.none, 1.2);
  for (const [e, base] of [[ZIP.a, mtTop()], [ZIP.b, 0.9]]) {   // an A-frame at each end
    for (const sd of [-1, 1]) world.cyl(T(e[0] + px * sd * 1.9, base - 0.3, e[2] + pz * sd * 1.9), 0.16, 0.13, e[1] - base + 0.5, 8, [1, 1, 1], TILE.bark);
    world.tube([[e[0] + px * 2.1, e[1] + 0.1, e[2] + pz * 2.1], [e[0] - px * 2.1, e[1] + 0.1, e[2] - pz * 2.1]], 0.12, 6, [1, 1, 1], TILE.bark);
    glass.sphere(T(e[0], e[1] + 0.55, e[2]), 0.3, 0.3, 0.3, 10, 8, [0.3, 1, 1], TILE.none, 2.6);
  }
  world.cyl(T(MT[0], mtTop() - 1.5, MT[1]), 3.5, 3.0, 1.5, 18, [1, 1, 1], TILE.wood, 0, 2);   // the platform on the summit
  world.cyl(T(MT[0] - px * 2.6, mtTop(), MT[1] - pz * 2.6), 0.07, 0.07, 7, 6, [0.8, 0.8, 0.85]);   // ...with a flag
  glass.box(T(MT[0] - px * 2.6, mtTop() + 6.2, MT[1] - pz * 2.6 + 0.8), 0.05, 1.1, 1.6, [1, 0.27, 0.78], TILE.none, 1.6);
}
// the handle you hang from: a little pulley on the cable, two straps and a bar you hold with both hands up
const ZIP_GRIP = (() => { const m = new Mesh(), H = -0.98;
  m.sphere(T(0, -0.05, 0), 0.16, 0.16, 0.22, 10, 8, [0.25, 0.2, 0.3]);
  for (const s of [-1, 1]) m.tube([[0, -0.1, 0], [s * 0.6, H, 0]], 0.035, 6, [1, 0.3, 0.85], TILE.none, 1.2);
  m.cyl(T(0.675, H, 0, 0, 0, Math.PI / 2), 0.05, 0.05, 1.35, 8, [0.9, 0.9, 0.95]);
  return m.upload(); })();
// ---- THE SEA FLOOR: dive in and it's a glowing alien garden down there
{
  seed = 77;
  const NEON = [[1, 0.27, 0.78], [0.24, 0.95, 1], [0.7, 0.35, 1], [0.4, 1, 0.45], [1, 0.85, 0.2]];
  for (let i = 0; i < 520; i++) {
    const x = (rnd() - 0.5) * 300, z = (rnd() - 0.5) * 300, h = terrainH(x, z), k = rnd(), c = NEON[Math.floor(rnd() * 5)];
    if (h > WATER - 2.2 || onPortalPath(x, z, -2)) continue;
    if (k < 0.3) {   // an anemone: a stalk with a glowing head and wavy arms
      const s = 0.6 + rnd() * 1.2;
      glass.cyl(T(x, h - 0.1, z), 0.22 * s, 0.32 * s, 1.2 * s, 8, [0.25, 0.1, 0.35]);
      glass.sphere(T(x, h + 1.25 * s, z), 0.45 * s, 0.3 * s, 0.45 * s, 10, 6, c, TILE.none, 1.6);
      for (let a = 0; a < 7; a++) { const b = (a / 7) * Math.PI * 2; glass.cyl(T(x + Math.cos(b) * 0.3 * s, h + 1.3 * s, z + Math.sin(b) * 0.3 * s, 0, Math.cos(b) * 0.7, Math.sin(b) * 0.7), 0.05 * s, 0.02 * s, 0.9 * s, 4, c, TILE.none, 2); }
    } else if (k < 0.55) {   // crystal spires
      const n = 2 + Math.floor(rnd() * 4);
      for (let j = 0; j < n; j++) { const s = 0.6 + rnd() * 1.6; glass.cyl(T(x + (rnd() - 0.5) * 1.6, h - 0.2, z + (rnd() - 0.5) * 1.6, 0, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.6), 0.35 * s, 0.02, 2.6 * s, 5, c, TILE.none, 1.4); }
    } else if (k < 0.75) {   // tube coral
      for (let j = 0; j < 5; j++) { const s = 0.5 + rnd() * 1.1, ox = (rnd() - 0.5) * 1.4, oz = (rnd() - 0.5) * 1.4; glass.cyl(T(x + ox, h - 0.1, z + oz), 0.22 * s, 0.3 * s, 1.6 * s, 7, [0.95, 0.5, 0.85]); glass.cyl(T(x + ox, h + 1.5 * s, z + oz), 0.24 * s, 0.24 * s, 0.08, 7, c, TILE.none, 2.2); }
    } else if (k < 0.9) {   // a giant glowing shell
      const s = 0.8 + rnd() * 1.2;
      glass.sphere(T(x, h + 0.2 * s, z, rnd() * 6), 1.2 * s, 0.45 * s, 1.0 * s, 10, 6, [0.95, 0.75, 0.95], TILE.none, 0.3);
      glass.sphere(T(x, h + 0.55 * s, z), 0.3 * s, 0.3 * s, 0.3 * s, 10, 8, [1, 1, 1], TILE.none, 2.4);
    } else {   // a field of little glowing dots
      for (let j = 0; j < 9; j++) glass.sphere(T(x + (rnd() - 0.5) * 5, h + 0.1, z + (rnd() - 0.5) * 5), 0.14, 0.14, 0.14, 6, 4, c, TILE.none, 2.6);
    }
  }
}
world.upload(); water.upload(); grass.upload(); glass.upload(); ground.upload();

// ---------------------------------------------------------------- PINKMANE (from the drawing), in parts so he can move
const YEL = [1, 0.78, 0.0], PNK = [0.84, 0.22, 0.82], BLK = [0.06, 0.06, 0.07], WHT = [1, 1, 1];
// ---------------------------------------------------------------- CHARACTERS (the character creator)
// A look = every choice in the creator. It's saved as one short code ("1-ffc700-0-0-..."), which is also what other
// players get sent online, so everyone's character can be built from it.
const LOOK_OPTS = {
  head: ["ROUND", "TALL", "WIDE"],
  eyes: ["GOOGLY", "SLEEPY", "ANGRY", "ALIEN", "STONED", "TRIPPY", "CIRCLES", "HAPPY SHUT"],
  mouth: ["LINE", "SMIRK", "SMILE", "FROWN", "OPEN", "GRIN", "TONGUE"],
  hair: ["HEDGEHOG", "MOHAWK", "LONG SPIKES", "CURLY", "BEANIE", "BALD"],
  print: ["SKULL", "PLAIN", "HEART", "STAR"],
  pants: ["BAGGY", "SHORTS"],
  acc: ["NONE", "SHADES", "GOGGLES", "CHAIN", "HALO", "HORNS", "WINGS", "🎧 HEADPHONES"],   // (HEADPHONES: for connecting SoundCloud)
  pet: ["BOBO", "GHOST", "CAT", "NO PET"],
};
const LOOK_FIELDS = ["skin", "head", "eyes", "pupil", "hair", "hairCol", "shirt", "print", "pantsCol", "pants", "shoes", "acc", "pet", "mouth"];   // (new choices go on the end, so older saved looks still work)
const COLOR_FIELDS = new Set(["skin", "pupil", "hairCol", "shirt", "pantsCol", "shoes"]);
const DEFAULT_LOOK = { skin: "ffc700", head: 0, eyes: 0, pupil: "0f0f12", hair: 0, hairCol: "db3dd1", shirt: "0f0f12", print: 0, pantsCol: "7c7c80", pants: 0, shoes: "0f0f12", acc: 0, pet: 0, mouth: 0 };
// what a locked option costs, in orbs (the pink orbs floating round the island)
const PRICES = { "head:1": 5, "head:2": 5, "eyes:2": 8, "eyes:3": 12, "hair:1": 6, "hair:2": 12, "hair:3": 8, "hair:4": 10, "print:2": 5, "print:3": 5, "pants:1": 5, "acc:1": 6, "acc:2": 10, "acc:3": 8, "acc:4": 15, "acc:5": 15, "acc:6": 25, "acc:7": 999, "pet:1": 15, "pet:2": 10 };
const SWATCH = ["ffc700", "ffe08a", "f2c29b", "c68a5e", "7a4a2a", "3b2416", "ff46c8", "db3dd1", "9a4cff", "3a5fa8", "3ce8f0", "3cdc5a", "b4f03c", "ff8a3c", "ff2a2a", "f2eefc", "a0a0a8", "4a4a52", "0f0f12", "d4a83c"];
// PINKMANE's own look (the pink hedgehog hair, in any pink or purple) is his: on anyone else the hair turns cyan.
// (It's checked when anyone's character is drawn, so nobody can show up as him.)
function isPinkish(hex) {   // any pink / magenta / purple that isn't nearly grey, black or white
  const r = parseInt(hex.slice(0, 2), 16) / 255, g = parseInt(hex.slice(2, 4), 16) / 255, b = parseInt(hex.slice(4, 6), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!(d > 0.18) || mx < 0.3) return false;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
  return h >= 255 && h <= 350;
}
const isPinkmaneLook = (L) => !!L && L.hair === 0 && typeof L.hairCol === "string" && isPinkish(L.hairCol);
const guardLook = (L, boss) => (!boss && isPinkmaneLook(L) ? { ...L, hairCol: "3ce8f0" } : L);
function lookCode(L) { return "1-" + LOOK_FIELDS.map((f) => L[f] ?? 0).join("-"); }
function parseLook(code) {
  if (typeof code !== "string" || code.length > 120) return null;
  const p = code.split("-");
  if (p[0] !== "1" || p.length < 14 || p.length > LOOK_FIELDS.length + 1) return null;
  while (p.length < LOOK_FIELDS.length + 1) p.push("0");   // (a look saved before mouths existed)
  const L = {};
  for (let i = 0; i < LOOK_FIELDS.length; i++) {
    const f = LOOK_FIELDS[i], v = p[i + 1];
    if (COLOR_FIELDS.has(f)) { if (!/^[0-9a-f]{6}$/.test(v)) return null; L[f] = v; }
    else { const n = Number(v); if (!Number.isInteger(n) || n < 0 || n >= LOOK_OPTS[f].length) return null; L[f] = n; }
  }
  return L;
}
const hx = (h) => [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
const DARK = [0.05, 0.05, 0.06];

// a cone/spike along direction d starting at bp (in the head's own space)
function spikeMat(bp, o) {
  let x = [o[1], -o[0], 0]; if (Math.hypot(...x) < 0.1) x = [1, 0, 0]; const xl = Math.hypot(...x); x = x.map((v) => v / xl);
  const z = [x[1] * o[2] - x[2] * o[1], x[2] * o[0] - x[0] * o[2], x[0] * o[1] - x[1] * o[0]];
  return [x[0], x[1], x[2], 0, o[0], o[1], o[2], 0, z[0], z[1], z[2], 0, bp[0], bp[1], bp[2], 1];
}
const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((a) => a / l); };

function buildHead(L) {
  const sh = [[1, 1, 1], [0.88, 1.2, 0.9], [1.2, 0.88, 1.08]][L.head];
  const S = M4.sc(sh[0], sh[1], sh[2]), at = (x, y, z, ry = 0, rx = 0, rz = 0) => chain(S, T(x, y, z, ry, rx, rz));
  const SK = hx(L.skin), HC = hx(L.hairCol), PU = hx(L.pupil), SKD = SK.map((v) => v * 0.82), WH = [1, 1, 1];
  const h = new Mesh();
  const scalp = L.hair === 0 || L.hair === 2 || L.hair === 3;
  const isFace = (x, y, z) => y < -0.12 || (z > 0.02 && y < 0.74) || (Math.abs(x) > 0.85 && y < 0.15 && z > -0.2);
  h.sphere(S, 0.34, 0.36, 0.33, 34, 24, SK, TILE.none, 0, 1, 0, scalp ? (i, j) => {
    const th = ((j + 0.5) / 24) * Math.PI, ph = ((i + 0.5) / 34) * Math.PI * 2;
    return isFace(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)) ? SK : HC;
  } : null);
  for (const s of [-1, 1]) h.sphere(at(s * 0.34, 0.0, -0.02), 0.06, 0.09, 0.05, 10, 8, SK);   // ears
  h.sphere(at(0.06, -0.02, 0.34), 0.1, 0.08, 0.12, 14, 10, SK);                                 // nose
  // ---- mouth: thin drawn lines that follow the face (or an open mouth, a grin, a tongue)
  {
    const MO = L.mouth | 0, INK = [0.07, 0.04, 0.05], cx = 0.04, my = -0.135;
    const zAt = (x) => 0.313 - x * x * 1.1;   // (the face curves away to the sides)
    const line = (fy, w = 0.085, r = 0.0075) => { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 5 - 1, x = u * w; pts.push([(cx + x) * sh[0], (my + fy(u)) * sh[1], zAt(x) * sh[2]]); } h.tube(pts, r, 5, INK); };
    if (MO === 0) line((u) => Math.sin(u * 2.4) * 0.004);                         // a flat, unbothered line
    else if (MO === 1) line((u) => (u > 0 ? u * u * 0.03 : 0) - 0.004);             // smirk: one corner up
    else if (MO === 2) line((u) => u * u * 0.032 - 0.016, 0.1);                     // smile
    else if (MO === 3) line((u) => -u * u * 0.028 + 0.01, 0.09);                    // frown
    else if (MO === 4) { h.sphere(at(cx, my - 0.005, 0.296), 0.05, 0.042, 0.022, 12, 8, INK); h.sphere(at(cx, my - 0.022, 0.304), 0.03, 0.016, 0.014, 8, 5, [0.85, 0.3, 0.4]); }   // open (a bit of tongue inside)
    else if (MO === 5) { h.sphere(at(cx, my, 0.288), 0.1, 0.036, 0.028, 14, 6, INK); h.sphere(at(cx, my, 0.298), 0.088, 0.024, 0.022, 14, 6, [0.97, 0.97, 0.92]); line(() => 0, 0.08, 0.004); }   // grin: a row of teeth
    else { line((u) => u * u * 0.02 - 0.008, 0.09); h.sphere(at(cx + 0.012, my - 0.04, 0.3), 0.034, 0.045, 0.018, 10, 8, [0.95, 0.36, 0.5]); }   // tongue out
  }
  // ---- eyes
  for (const s of [-1, 1]) {
    if (L.eyes === 3) {   // alien: big black glossy eyes with a little glint in your colour
      h.sphere(at(s * 0.14, 0.1, 0.25, 0, 0, -s * 0.45), 0.12, 0.17, 0.085, 16, 12, [0.03, 0.03, 0.05]);
      h.sphere(at(s * 0.14 + 0.03, 0.15, 0.33), 0.025, 0.03, 0.012, 8, 6, PU.map((v) => Math.max(v, 0.6)), TILE.none, 0.8);
      continue;
    }
    const ex = s * 0.13 + 0.03;
    // a round patch on the front of the eyeball (k = how big, e = how far it sticks out): pupils and rings are made of these
    const cap = (k, e, col, em = 0, dx = 0, dy = 0) => h.sphere(at(ex + dx, 0.12 + dy, 0.25 + (1 + e - k) * 0.1), 0.13 * k, 0.15 * k, 0.1 * k, 14, 10, col, TILE.none, em);
    if (L.eyes === 4) {   // stoned: pink, heavy lids from above and below, pupils drifting
      h.sphere(at(ex, 0.12, 0.25), 0.13, 0.15, 0.1, 16, 12, [1, 0.8, 0.82]);
      cap(0.5, 0.06, PU, 0, 0.012, -0.03); cap(0.14, 0.14, WH, 0.5, 0.03, -0.02);
      h.dome(at(ex, 0.115, 0.255, 0, -0.5), 0.14, 0.162, 0.112, 16, 6, SKD);                  // upper lid, hanging low
      h.sphere(at(ex, -0.005, 0.285), 0.125, 0.075, 0.07, 14, 8, SKD);                         // lower lid, pushed up
      continue;
    }
    if (L.eyes === 5) {   // trippy: huge pupils inside a glowing ring
      h.sphere(at(ex, 0.12, 0.25), 0.13, 0.15, 0.1, 16, 12, WH);
      cap(0.9, 0.05, PU.map((v) => Math.max(v, 0.25) + 0.3), 0.7); cap(0.72, 0.1, [0.02, 0.02, 0.03]); cap(0.15, 0.2, WH, 0.8, 0.035, 0.04);
      continue;
    }
    if (L.eyes === 6) {   // circles: hypno rings
      h.sphere(at(ex, 0.12, 0.25), 0.13, 0.15, 0.1, 16, 12, WH);
      [[0.9, 0.05, 0], [0.78, 0.1, 1], [0.64, 0.15, 0], [0.5, 0.2, 1], [0.36, 0.25, 0], [0.2, 0.3, 1]].forEach(([k, e, w]) => cap(k, e, w ? WH : PU));
      continue;
    }
    if (L.eyes === 7) {   // happy shut: closed lids with a curved lash line
      h.sphere(at(ex, 0.12, 0.25), 0.13, 0.15, 0.1, 16, 12, SKD);
      const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 4 - 1, x = u * 0.095; pts.push([(ex + x) * sh[0], (0.1 + (1 - u * u) * 0.035) * sh[1], (0.25 + 0.103 * Math.sqrt(Math.max(0, 1 - (x / 0.13) ** 2 - 0.02))) * sh[2]]); }
      h.tube(pts, 0.008, 5, [0.07, 0.04, 0.05]);
      continue;
    }
    h.sphere(at(ex, 0.12, 0.25), 0.13, 0.15, 0.1, 16, 12, WH);
    h.sphere(at(s * 0.13 + 0.07, 0.1, 0.34), 0.05, 0.06, 0.03, 10, 8, PU);
    if (L.eyes === 1) h.dome(at(s * 0.13 + 0.03, 0.115, 0.255, 0, -0.2), 0.138, 0.16, 0.11, 16, 6, SK);   // sleepy lids
    if (L.eyes === 2) h.box(at(s * 0.13 + 0.03, 0.29, 0.3, 0, 0, s * 0.42), 0.17, 0.035, 0.05, DARK);    // angry brows
  }
  // ---- hair
  if (L.hair === 0) {   // hedgehog: spikes all over (not over the face)
    seed = 77;
    for (let i = 0; i < 140; i++) {
      const y = 1 - (i + 0.5) / 140 * 2, r = Math.sqrt(1 - y * y), an = i * 2.39996;
      const d = [Math.cos(an) * r, y, Math.sin(an) * r];
      if (d[1] < -0.12 || (d[2] > 0.02 && d[1] < 0.74) || (Math.abs(d[0]) > 0.85 && d[1] < 0.15 && d[2] > -0.2)) continue;
      const o = nrm([d[0], d[1] + 0.3, d[2] - 0.12]);
      const L2 = 0.32 + 0.38 * Math.max(0, o[1]) + 0.12 * Math.max(0, -d[2]) + rnd() * 0.12;
      h.cyl(chain(S, spikeMat([d[0] * 0.29, d[1] * 0.31, d[2] * 0.28], o)), 0.05, 0.0, L2, 7, HC, TILE.none, 0.05);
    }
  } else if (L.hair === 1) {   // mohawk: one fan of tall spikes from the forehead over to the back
    for (let k = 0; k < 9; k++) {
      const a = -0.55 + (k / 8) * 2.1, d = [0, Math.cos(a), Math.sin(-a) * 0.9 + 0.05];
      const o = nrm([0, d[1] + 0.2, d[2] * 1.2]);
      h.cyl(chain(S, spikeMat([0, d[1] * 0.33, d[2] * 0.31], o), M4.sc(1, 1, 0.45)), 0.09, 0.0, 0.32 + Math.sin((k / 8) * Math.PI) * 0.28, 8, HC, TILE.none, 0.05);
    }
  } else if (L.hair === 2) {   // long spikes: long clumps bursting out, the tips drooping
    seed = 79;
    for (let i = 0; i < 18; i++) {
      const yv = 0.25 + rnd() * 0.75, an = rnd() * Math.PI * 2, rr = Math.sqrt(1 - yv * yv);
      let d = [Math.cos(an) * rr, yv, Math.sin(an) * rr];
      if (d[2] > 0.3 && d[1] < 0.75) d = [d[0], d[1], -d[2] * 0.4];
      d = nrm(d);
      const base = [d[0] * 0.3, d[1] * 0.32, d[2] * 0.29], Ls = 0.55 + rnd() * 0.35, pts = [];
      for (let k = 0; k <= 5; k++) { const f = k / 5; pts.push([base[0] + d[0] * Ls * f, base[1] + d[1] * Ls * f - 0.12 * Ls * f * f, base[2] + d[2] * Ls * f]); }
      h.tube(pts.map((p) => apply(S, ...p)), 0.06, 8, HC, TILE.none, 0.04, 0.006);
    }
  } else if (L.hair === 3) {   // curly: lots of little curls over the scalp
    for (let i = 0; i < 90; i++) {
      const y = 1 - (i + 0.5) / 90 * 2, r = Math.sqrt(1 - y * y), an = i * 2.39996, d = [Math.cos(an) * r, y, Math.sin(an) * r];
      if (d[1] < -0.05 || (d[2] > 0.1 && d[1] < 0.72)) continue;
      h.sphere(at(d[0] * 0.35, d[1] * 0.37, d[2] * 0.34), 0.075, 0.075, 0.075, 8, 6, HC, TILE.none, 0, 1, 0.35);
    }
  } else if (L.hair === 4) {   // beanie with a pompom
    h.cyl(at(0, 0.2, 0), 0.352, 0.352, 0.09, 26, HC.map((v) => v * 0.78));
    h.dome(at(0, 0.27, 0), 0.35, 0.23, 0.34, 26, 10, HC);
    h.sphere(at(0, 0.52, 0), 0.085, 0.085, 0.085, 10, 8, HC.map((v) => Math.min(1, v * 1.25 + 0.1)), TILE.none, 0, 1, 0.4);
  }
  // ---- things on the head
  if (L.acc === 1) {   // shades
    for (const s of [-1, 1]) h.box(at(s * 0.13 + 0.03, 0.13, 0.36), 0.2, 0.11, 0.03, DARK);
    h.box(at(0.03, 0.15, 0.37), 0.08, 0.02, 0.02, DARK);
  } else if (L.acc === 2) {   // goggles up on the forehead
    const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(apply(S, Math.cos(a) * 0.255, 0.27, Math.sin(a) * 0.24)); }
    h.tube(pts, 0.025, 6, DARK);
    for (const s of [-1, 1]) { h.cyl(at(s * 0.1, 0.29, 0.22, 0, Math.PI / 2), 0.075, 0.075, 0.07, 14, [0.12, 0.12, 0.14]); h.sphere(at(s * 0.1, 0.29, 0.295), 0.06, 0.06, 0.015, 12, 6, [0.3, 0.9, 1], TILE.none, 0.6); }
  } else if (L.acc === 8) {   // SWIM GOGGLES over the eyes (put on by themselves when you swim)
    const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(apply(S, Math.cos(a) * 0.3, 0.14, Math.sin(a) * 0.29)); }
    h.tube(pts, 0.03, 6, [1, 0.27, 0.78]);
    for (const s of [-1, 1]) { h.cyl(at(s * 0.13 + 0.03, 0.14, 0.33, 0, Math.PI / 2), 0.11, 0.11, 0.08, 14, [1, 0.27, 0.78]); h.sphere(at(s * 0.13 + 0.03, 0.14, 0.375), 0.095, 0.095, 0.02, 12, 6, [0.4, 0.95, 1], TILE.none, 1.2); }
    h.box(at(0.03, 0.15, 0.36), 0.08, 0.03, 0.03, [1, 0.27, 0.78]);
  } else if (L.acc === 4) {   // halo (floating above whatever hair you have)
    const HY = [1.12, 1.02, 1.18, 0.6, 0.7, 0.6][L.hair];
    const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(apply(S, Math.cos(a) * 0.22, HY, Math.sin(a) * 0.22)); }
    h.tube(pts, 0.03, 6, [1, 0.85, 0.3], TILE.none, 1.5);
  } else if (L.acc === 7) {   // headphones (unlocked by connecting SoundCloud)
    const OR = [1, 0.36, 0.05], HY = [0.5, 0.56, 0.5, 0.44, 0.44, 0.4][L.hair];
    const band = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; band.push(apply(S, Math.cos(a) * 0.385, 0.06 + Math.sin(a) * HY, -0.02)); }
    h.tube(band, 0.035, 6, [0.12, 0.12, 0.14]);
    for (const sd of [-1, 1]) { h.cyl(at(sd * 0.37, 0.04, -0.02, 0, 0, Math.PI / 2), 0.13, 0.13, 0.1, 16, OR, TILE.none, 0.25); h.cyl(at(sd * 0.43, 0.04, -0.02, 0, 0, Math.PI / 2), 0.09, 0.09, 0.03, 14, [0.12, 0.12, 0.14]); }
  } else if (L.acc === 5) {   // horns
    for (const s of [-1, 1]) h.tube([[s * 0.17, 0.26, 0.05], [s * 0.25, 0.4, 0.03], [s * 0.27, 0.53, -0.04]].map((p) => apply(S, ...p)), 0.055, 8, [0.85, 0.1, 0.12], TILE.none, 0.1, 0.006);
  }
  return h.upload();
}

function buildBody(L) {
  const SH = hx(L.shirt), b = new Mesh();
  b.cyl(M4.id(), 0.17, 0.24, 0.62, 20, SH);
  b.sphere(T(0, 0.62, 0), 0.24, 0.1, 0.2, 16, 6, SH.map((v) => v * 0.85));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.cyl(chain(T(Math.cos(a) * 0.12, 0.66, Math.sin(a) * 0.12), M4.rz(Math.cos(a) * -0.8), M4.rx(Math.sin(a) * 0.8)), 0.02, 0, 0.12, 5, [0.6, 0.6, 0.65]); }
  const Z = 0.212;   // the front of the shirt at chest height
  if (L.print === 0) {   // skull
    b.sphere(T(0, 0.42, Z - 0.005), 0.07, 0.065, 0.022, 14, 8, [0.95, 0.94, 0.9]);
    b.box(T(0, 0.36, Z - 0.004), 0.06, 0.035, 0.02, [0.95, 0.94, 0.9]);
    for (const s of [-1, 1]) b.sphere(T(s * 0.025, 0.425, Z + 0.016), 0.018, 0.018, 0.008, 8, 6, [0.8, 0.08, 0.12]);
  } else if (L.print === 2) {   // heart
    for (const s of [-1, 1]) b.sphere(T(s * 0.026, 0.43, Z), 0.035, 0.035, 0.015, 10, 6, [0.95, 0.15, 0.3]);
    b.box(T(0, 0.405, Z, 0, 0, Math.PI / 4), 0.052, 0.052, 0.02, [0.95, 0.15, 0.3]);
  } else if (L.print === 3) {   // star
    const c = [0, 0.41, Z + 0.012], pt = (k, r) => [Math.sin((k / 10) * Math.PI * 2) * r, 0.41 + Math.cos((k / 10) * Math.PI * 2) * r, Z + 0.012];
    for (let k = 0; k < 10; k++) b.tri(c, pt(k, k % 2 ? 0.035 : 0.085), pt(k + 1, (k + 1) % 2 ? 0.035 : 0.085), [1, 0.85, 0.2], TILE.none, 0.3);
  }
  if (L.acc === 3) {   // a gold chain
    const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, front = Math.max(0, Math.sin(a)); pts.push([Math.cos(a) * 0.14, 0.62 - front * 0.13, Math.sin(a) * 0.13 + front * 0.06]); }
    b.tube(pts, 0.016, 6, [1, 0.8, 0.3], TILE.none, 0.25);
    b.sphere(T(0, 0.47, Z + 0.02), 0.035, 0.035, 0.02, 10, 6, [1, 0.8, 0.3], TILE.none, 0.3);
  }
  if (L.acc === 6) for (const s of [-1, 1]) b.sphere(chain(T(s * 0.24, 0.52, -0.2), M4.ry(s * 0.5), M4.rz(s * -0.45)), 0.34, 0.17, 0.03, 18, 8, [1, 0.78, 0.96], TILE.none, 0.35);   // wings
  return b.upload();
}

function buildLeg(L) {
  const P = hx(L.pantsCol), SHO = hx(L.shoes), SK = hx(L.skin), l = new Mesh(), PT = P.map((v) => v * 1.9);
  if (L.pants === 0) {   // baggy, flared
    l.cyl(T(0, -0.85, 0), 0.24, 0.15, 0.5, 28, PT, TILE.pants, 0, 0.6, false);
    l.cyl(T(0, -0.35, 0), 0.15, 0.13, 0.38, 28, PT, TILE.pants, 0, 0.6, false);
    l.sphere(T(0, 0.02, 0), 0.13, 0.08, 0.13, 20, 10, PT, TILE.pants, 0, 0.6);
    l.sphere(T(0, -0.85, 0), 0.24, 0.035, 0.24, 28, 6, P.map((v) => v * 0.6));
  } else {   // shorts and bare legs
    l.cyl(T(0, -0.4, 0), 0.17, 0.14, 0.42, 26, PT, TILE.pants, 0, 0.6, false);
    l.sphere(T(0, 0.02, 0), 0.13, 0.08, 0.13, 20, 10, PT, TILE.pants, 0, 0.6);
    l.sphere(T(0, -0.4, 0), 0.17, 0.03, 0.17, 24, 6, P.map((v) => v * 0.6));
    l.cyl(T(0, -0.86, 0), 0.055, 0.06, 0.48, 14, SK);
  }
  l.sphere(T(0, -0.92, 0.07), 0.17, 0.11, 0.26, 24, 14, SHO);
  return l.upload();
}

function freeMesh(m) { if (m && m.buf) gl.deleteBuffer(m.buf); }
function buildAvatar(L, old) {
  if (old) { freeMesh(old.head); freeMesh(old.body); freeMesh(old.leg); if (old.swimHead) freeMesh(old.swimHead); }
  return { look: L, code: lookCode(L), head: buildHead(L), body: buildBody(L), leg: buildLeg(L), skin: hx(L.skin), sleeve: hx(L.shirt) };
}

const PM = {};
{
  // the noodle arms: wavy black tubes with yellow hands
  // (the arms are rebuilt every frame so they can wiggle: see wiggleArm below)
  const j = new Mesh();    // the joint in his mouth
  j.cyl(T(0, 0, 0, 0, 0, -Math.PI / 2), 0.016, 0.022, 0.24, 8, [0.97, 0.95, 0.9]);
  j.sphere(T(0.25, 0, 0), 0.026, 0.026, 0.026, 8, 5, [1, 0.45, 0.08], TILE.none, 3);
  PM.joint = j.upload();
  PM.ember = new Mesh().sphere(M4.id(), 0.026, 0.026, 0.026, 10, 8, [1, 0.45, 0.1], TILE.none, 1.6).upload();
  const pt = new Mesh();   // the potion
  pt.sphere(M4.id(), 0.11, 0.11, 0.11, 14, 10, [0.6, 0.3, 1], TILE.none, 1.2);
  pt.cyl(T(0, 0.09, 0), 0.035, 0.035, 0.08, 8, [0.8, 0.7, 1], TILE.none, 0.5);
  pt.cyl(T(0, 0.17, 0), 0.04, 0.04, 0.035, 8, [0.5, 0.32, 0.15]);
  PM.potion = pt.upload();
}
// your character: loaded from this device (or PINKMANE's own look the first time)
let myLook = (() => { try { return parseLook(localStorage.getItem("pw-look")) || { ...DEFAULT_LOOK }; } catch { return { ...DEFAULT_LOOK }; } })();
const firstTime = (() => { try { return !localStorage.getItem("pw-look"); } catch { return false; } })();
let AV = buildAvatar(myLook);
// ---- THE WIGGLY NOODLE ARMS: the shape bends in a wave that runs down the arm, all the time
const ARM_L = [[0, 0, 0], [-0.16, -0.1, 0.02], [-0.24, -0.26, 0.04], [-0.22, -0.44, 0.05], [-0.18, -0.6, 0.03], [-0.28, -0.74, 0.01], [-0.42, -0.82, 0.02], [-0.52, -0.9, 0.0]];
const ARM_R = [[0, 0, 0], [0.18, -0.1, 0.08], [0.32, -0.18, 0.18], [0.37, -0.04, 0.3], [0.28, 0.1, 0.36], [0.2, 0.26, 0.4], [0.13, 0.4, 0.42], [0.08, 0.45, 0.42]];   // holding the potion up
const ARM_HOLD = [[0, 0, 0], [0.14, -0.1, 0.05], [0.22, -0.22, 0.1], [0.24, -0.34, 0.16], [0.2, -0.42, 0.22], [0.16, -0.47, 0.27], [0.12, -0.5, 0.3], [0.1, -0.5, 0.34]];   // joint held down in front
const ARM_HIT = [[0, 0, 0], [0.16, -0.1, 0.08], [0.28, -0.16, 0.2], [0.3, -0.02, 0.32], [0.2, 0.12, 0.4], [0.08, 0.22, 0.44], [-0.01, 0.28, 0.44], [-0.05, 0.31, 0.41]];   // joint up at his mouth
const lerpPts = (A, B, k) => A.map((p, i) => [p[0] + (B[i][0] - p[0]) * k, p[1] + (B[i][1] - p[1]) * k, p[2] + (B[i][2] - p[2]) * k]);
const ARM_SMOKE = [[0, 0, 0], [0.16, -0.1, 0.08], [0.28, -0.16, 0.2], [0.3, -0.02, 0.32], [0.2, 0.12, 0.4], [0.08, 0.22, 0.46], [-0.02, 0.28, 0.49], [-0.07, 0.32, 0.48]];   // fingers on the joint
const ARM_FREE = ARM_L.map(([x, y, z]) => [-x, y, z]);
const ARM_UP_L = [[0, 0, 0], [-0.14, 0.08, 0.02], [-0.24, 0.2, 0.04], [-0.3, 0.34, 0.05], [-0.32, 0.48, 0.04], [-0.34, 0.62, 0.03], [-0.36, 0.74, 0.02], [-0.37, 0.84, 0.02]];   // arm up (dancing, waving)
const ARM_UP_R = ARM_UP_L.map(([x, y, z]) => [-x, y, z]);
const armL = { buf: gl.createBuffer(), n: 0 }, armR = { buf: gl.createBuffer(), n: 0 };
function wiggleArm(out, base, t, ph, pinned, amp, hold = false, av = AV) {
  if (out.skip && out.n) return out;   // (other players' arms: rebuilt a few times a second, not every frame)
  const SLV = av.sleeve, SKN = av.skin;
  const m = new Mesh(), N = base.length - 1;
  const pts = base.map((p, i) => {
    const k = i / N, w = pinned ? Math.sin(Math.PI * k) : k;   // a pinned arm keeps its hand still (at his mouth)
    return [p[0] + Math.sin(t * 4.2 - i * 1.15 + ph) * amp * w, p[1] + Math.sin(t * 3.1 - i * 0.8 + ph) * amp * 0.5 * w, p[2] + Math.cos(t * 3.6 - i * 1.0 + ph) * amp * 0.8 * w];
  });
  m.tube(pts, 0.055, 8, SLV);
  // the hand: a smooth round palm and four fingers and a thumb (they keep still; holding the joint, two pinch it and the rest curl in)
  const e = pts[N], pv = pts[N - 1];
  let dir = [e[0] - pv[0], e[1] - pv[1], e[2] - pv[2]]; const dl = Math.hypot(...dir) || 1; dir = dir.map((v) => v / dl);
  let sd = [dir[1] * 0 - dir[2] * 1, dir[2] * 0 - dir[0] * 0, dir[0] * 1 - dir[1] * 0]; let sl = Math.hypot(...sd); if (sl < 0.2) { sd = [1, 0, 0]; sl = 1; } sd = sd.map((v) => v / sl);
  const up = [dir[1] * sd[2] - dir[2] * sd[1], dir[2] * sd[0] - dir[0] * sd[2], dir[0] * sd[1] - dir[1] * sd[0]];
  const hc = [e[0] + dir[0] * 0.03, e[1] + dir[1] * 0.03, e[2] + dir[2] * 0.03];
  // the palm: a flat, slightly rounded hand shape (wide across, thin front to back), with a small wrist
  const palmM = [sd[0], sd[1], sd[2], 0, dir[0], dir[1], dir[2], 0, up[0], up[1], up[2], 0, hc[0], hc[1], hc[2], 1];
  m.sphere(palmM, 0.048, 0.056, 0.024, 20, 14, SKN);
  m.tube([[e[0] - dir[0] * 0.02, e[1] - dir[1] * 0.02, e[2] - dir[2] * 0.02], [hc[0] - dir[0] * 0.03, hc[1] - dir[1] * 0.03, hc[2] - dir[2] * 0.03]], 0.03, 10, SKN);
  // fingers bend in real joints (3 segments each, curling towards the palm). Order across the hand: index next to the thumb,
  // then middle, ring, pinky. Holding the joint: index and middle stay almost straight with the joint pinched between them,
  // ring and pinky curl into the palm, the thumb rests along the side.
  const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
  const knuckle = [];
  // three fingers and a thumb (index, middle, ring + thumb)
  for (let f = 0; f < 4; f++) {
    const thumb = f === 3, off = thumb ? 0.05 : 0.03 - f * 0.03, L = thumb ? 0.05 : [0.066, 0.072, 0.062][f];
    let p0 = add(add(hc, dir, thumb ? -0.01 : 0.03), sd, off);   // (the finger starts inside the palm, so there's no gap)
    if (thumb) p0 = add(p0, up, -0.006);
    m.sphere(T(p0[0], p0[1], p0[2]), 0.021, 0.021, 0.021, 12, 9, SKN);   // a round knuckle that blends the finger into the hand
    const bend = thumb ? 0.3 : hold ? [0.16, 0.16, 0.95][f] : [0.15, 0.12, 0.18][f];   // radians per joint
    const fp = [p0];
    let ang = 0, pt = p0;
    const fwd = thumb ? [dir[0] * 0.55 + sd[0] * 0.83, dir[1] * 0.55 + sd[1] * 0.83, dir[2] * 0.55 + sd[2] * 0.83] : dir;
    for (let k = 1; k <= 3; k++) {
      ang += bend;
      const v = [fwd[0] * Math.cos(ang) - up[0] * Math.sin(ang), fwd[1] * Math.cos(ang) - up[1] * Math.sin(ang), fwd[2] * Math.cos(ang) - up[2] * Math.sin(ang)];
      pt = add(pt, v, (L + 0.018) / 3);
      fp.push(pt);
    }
    if (!thumb) knuckle.push(fp[2]);
    m.tube(fp, thumb ? 0.017 : 0.016, 8, SKN, TILE.none, 0, 0.013);
    m.sphere(T(pt[0], pt[1], pt[2]), 0.013, 0.013, 0.013, 8, 6, SKN);
  }
  // the joint: pinched between the index and middle fingers (by their middle knuckle), sticking out past the fingertips and a
  // little away from the palm, so it never goes into the hand
  const mid = [(knuckle[0][0] + knuckle[1][0]) / 2, (knuckle[0][1] + knuckle[1][1]) / 2, (knuckle[0][2] + knuckle[1][2]) / 2];
  const jl = Math.hypot(dir[0] * 0.85 + up[0] * 0.5, dir[1] * 0.85 + up[1] * 0.5, dir[2] * 0.85 + up[2] * 0.5);
  const jd = [(dir[0] * 0.85 + up[0] * 0.5) / jl, (dir[1] * 0.85 + up[1] * 0.5) / jl, (dir[2] * 0.85 + up[2] * 0.5) / jl];
  out.jB = add(add(mid, up, 0.012), jd, -0.03);
  out.jD = jd;
  out.n = m.d.length / STRIDE;
  gl.bindBuffer(gl.ARRAY_BUFFER, out.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.d), gl.DYNAMIC_DRAW);
  return out;
}
// a matrix that puts the joint (it lies along +x) at B pointing along D
function jointAt(B, D, k = 0.85) {
  const l = Math.hypot(...D) || 1, x = D.map((v) => v / l), up = Math.abs(x[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let z = [x[1] * up[2] - x[2] * up[1], x[2] * up[0] - x[0] * up[2], x[0] * up[1] - x[1] * up[0]]; const zl = Math.hypot(...z); z = z.map((v) => v / zl);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return [x[0] * k, x[1] * k, x[2] * k, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * k, z[1] * k, z[2] * k, 0, B[0], B[1], B[2], 1];
}
// THE HIT: stand still and after a moment he lifts the joint to his mouth, holds it (the tip glows), lowers it and blows out a cloud
let hitK = 0, hitPh = 0, exhaleNow = false;
const mineRef = {};   // (your own character's drawing info, kept between frames)
// THE POTION: hold it (E), CLICK (or 🧪 on a phone) to drink it. A gulp, a rumble... and a FLAMING FART launches you into the air.
const DRINK = { t: -1 };   // t = seconds since you started drinking (-1 = not drinking)
function drinkPotion() {
  if (item !== 1 || DRINK.t >= 0 || me.swim || me.zip >= 0 || crOpen) return;
  DRINK.t = 0; emote = 0;
}
function fartAt(x, y, z, yaw, k) {   // the flames and smoke (k = how big; also used for other players' farts)
  const bx = x - Math.sin(yaw) * 0.45, bz = z - Math.cos(yaw) * 0.45;
  for (let i = 0; i < 26 * k; i++) {
    const hot = Math.random();
    puffs.push({ p: [bx + (Math.random() - 0.5) * 0.4, y + 0.6 + Math.random() * 0.3, bz + (Math.random() - 0.5) * 0.4], v: [(Math.random() - 0.5) * 2.2, -1.5 - Math.random() * 2.5, (Math.random() - 0.5) * 2.2], life: 0.7 + Math.random() * 0.6, s: 0.25 + Math.random() * 0.3, g: 1.4, a: 0.9, col: hot < 0.3 ? [1, 0.95, 0.5] : hot < 0.7 ? [1, 0.5, 0.1] : [1, 0.2, 0.45] });
  }
  for (let i = 0; i < 12 * k; i++) puffs.push({ p: [bx, y + 0.5, bz], v: [(Math.random() - 0.5) * 1.6, -0.4 + Math.random() * 0.8, (Math.random() - 0.5) * 1.6], life: 2.2, s: 0.4, g: 0.6, a: 0.35, col: [0.55, 0.75, 0.3] });   // (and a little green cloud)
}
function fartSound() {
  try {
    ensureAudio(); const a = actx, n = a.createBufferSource(), len = a.sampleRate * 1.1, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) { const tt = i / a.sampleRate; d[i] = (Math.random() * 2 - 1) * 0.5 + Math.sign(Math.sin(tt * 2 * Math.PI * (95 - tt * 40 + Math.sin(tt * 60) * 12))) * 0.6; }
    n.buffer = buf; const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(900, a.currentTime); f.frequency.exponentialRampToValueAtTime(180, a.currentTime + 1);
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(0.45, a.currentTime + 0.04); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 1.05);
    n.connect(f); f.connect(g); g.connect(MASTER || a.destination); n.start();
  } catch {}
}
function drinkStep(dt) {
  if (DRINK.t < 0) return;
  DRINK.t += dt;
  if (DRINK.t >= 1.0 && DRINK.t - dt < 1.0) {   // the gulp is done: FART
    me.vy = 13; me.y += 0.1; fartSound(); fartAt(me.x, me.y, me.z, me.yaw, 1.6); toast("💨🔥");
    if (online) online.wire.send("fart", {});
  }
  if (DRINK.t > 1.0 && DRINK.t < 2.0 && Math.random() < dt * 30) fartAt(me.x, me.y, me.z, me.yaw, 0.25);   // (a flame trail on the way up)
  if (DRINK.t > 2.2) DRINK.t = -1;
}
function hitStep(dt) {
  exhaleNow = false;
  if (item !== 0 || me.idle < 1.0) { hitK = Math.max(0, hitK - dt * 3); hitPh = 0; return; }
  const prev = hitPh;
  hitPh = (me.idle - 1.0) % 6.0;
  const ease = (x) => x * x * (3 - 2 * x);
  hitK = hitPh < 0.7 ? ease(hitPh / 0.7) : hitPh < 2.1 ? 1 : hitPh < 2.8 ? 1 - ease((hitPh - 2.1) / 0.7) : 0;
  if (prev < 2.8 && hitPh >= 2.8) exhaleNow = true;
}

// ---- THE MAGIC CARPET: purple with a pink and gold pattern, gold tassels, ripples as it flies
const carpet = { buf: gl.createBuffer(), n: 0 };
function carpetCol(i, j, NI, NJ) {
  const e = Math.min(i, j, NI - 1 - i, NJ - 1 - j);
  if (e === 0) return [1, 0.72, 0.18];
  if (e === 1) return [0.9, 0.22, 0.8];
  const ci = Math.abs(i - (NI - 1) / 2), cj = Math.abs(j - (NJ - 1) / 2);
  if (ci + cj * 0.6 < 1.3) return [0.2, 0.9, 0.85];
  if (Math.round(ci + cj * 0.6) % 3 === 0) return [1, 0.72, 0.18];
  return (i + j) % 2 ? [0.36, 0.08, 0.55] : [0.3, 0.06, 0.48];
}
function buildCarpet(t, speed) {
  if (carpet.t === t && carpet.n) return carpet;   // (one carpet shape per frame, shared by everyone flying)
  carpet.t = t;
  const m = new Mesh(), NI = 12, NJ = 18, W = 1.6, L = 2.5, sp = Math.min(1, Math.abs(speed) / 10);
  const P = (i, j) => [-W / 2 + (i / NI) * W, 0.1 + Math.sin(t * 5 - j * 0.55) * 0.05 * (0.4 + sp) + Math.sin(t * 2.3 + i * 0.8) * 0.02 + (j / NJ - 0.5) * 0.0, -L / 2 + (j / NJ) * L];
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
    const c = carpetCol(i, j, NI, NJ), a = P(i, j), b = P(i + 1, j), cc = P(i + 1, j + 1), d = P(i, j + 1);
    m.tri(a, cc, b, c, TILE.none, 0.12); m.tri(a, d, cc, c, TILE.none, 0.12);
  }
  for (const j of [0, NJ]) for (let i = 0; i <= NI; i += 2) {
    const p = P(i, j), dir = j ? 1 : -1, sw = Math.sin(t * 6 + i) * 0.05;
    m.tube([p, [p[0] + sw, p[1] - 0.08, p[2] + dir * 0.12], [p[0] + sw * 2, p[1] - 0.2, p[2] + dir * (0.16 + sp * 0.1)]], 0.018, 4, [1, 0.72, 0.18], TILE.none, 0.2);
  }
  carpet.n = m.d.length / STRIDE;
  gl.bindBuffer(gl.ARRAY_BUFFER, carpet.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.d), gl.DYNAMIC_DRAW);
  return carpet;
}

// the HORSE (smooth, brown, a PINK mane and tail)
const HB = [0.6, 0.38, 0.22], HD = [0.3, 0.18, 0.1], HZ = {};
{
  const b = new Mesh();
  b.sphere(T(0, 1.6, 0), 0.5, 0.55, 1.25, 18, 12, [1, 1, 1], TILE.horse, 0, 1);
  b.cyl(chain(T(0, 1.85, 0.95), M4.rx(0.7)), 0.34, 0.2, 1.3, 12, [1, 1, 1], TILE.horse, 0, 1);      // neck
  b.sphere(T(0, 2.85, 1.9), 0.22, 0.24, 0.5, 14, 10, [1, 1, 1], TILE.horse, 0, 1);                  // head
  b.sphere(T(0, 2.75, 2.3), 0.17, 0.17, 0.2, 10, 8, [0.45, 0.28, 0.17]);                            // muzzle
  for (const s of [-1, 1]) { b.cyl(T(s * 0.1, 3.0, 1.62, 0, -0.2, s * 0.2), 0.06, 0, 0.28, 6, HD); b.sphere(T(s * 0.2, 2.92, 2.05), 0.04, 0.04, 0.04, 6, 4, BLK); }
  for (let i = 0; i < 9; i++) b.tube([[0, 2.25 + i * 0.09, 0.95 + i * 0.11], [0.12 + (i % 2) * 0.06, 2.3 + i * 0.09, 0.9 + i * 0.11], [0.2, 2.05 + i * 0.09, 0.88 + i * 0.11]], 0.05, 5, PNK, TILE.none, 0, 0.01);
  b.tube([[0, 1.75, -1.2], [0, 1.6, -1.55], [0.05, 1.1, -1.7], [0, 0.75, -1.6]], 0.09, 6, PNK, TILE.none, 0, 0.03);
  b.sphere(T(0, 2.13, 0.1), 0.52, 0.12, 0.6, 14, 6, [0.15, 0.08, 0.18]);                            // saddle
  HZ.body = b.upload();
  const lg = new Mesh();
  lg.cyl(T(0, -1.3, 0), 0.08, 0.14, 1.3, 9, [1, 1, 1], TILE.horse, 0, 1);
  lg.cyl(T(0, -1.38, 0), 0.11, 0.1, 0.1, 9, HD);
  HZ.leg = lg.upload();
}
// ---- THE CREW
// BOBO: small curly cream-white poodle, big floppy ears, brown nose, dark eyes, pink collar (no tuft on top)
const BO = {};
{
  const W = [0.97, 0.93, 0.85], G = [0.84, 0.8, 0.74], b = new Mesh();
  b.sphere(T(0, 0.58, 0), 0.25, 0.24, 0.38, 14, 10, W, TILE.none, 0, 1, 0.35);           // curly body
  b.sphere(T(0, 0.92, 0.36), 0.19, 0.19, 0.18, 14, 10, W, TILE.none, 0, 1, 0.25);        // head
  b.sphere(T(0, 0.86, 0.54), 0.09, 0.08, 0.12, 10, 8, W);                                // snout
  b.sphere(T(0, 0.88, 0.66), 0.04, 0.035, 0.035, 8, 6, [0.44, 0.28, 0.24]);              // brown nose
  for (const s of [-1, 1]) {
    b.sphere(T(s * 0.08, 0.97, 0.51), 0.03, 0.035, 0.02, 8, 6, BLK);                     // eyes
    b.sphere(T(s * 0.19, 0.84, 0.32, 0, 0, s * 0.2), 0.08, 0.17, 0.11, 10, 8, G, TILE.none, 0, 1, 0.25);   // big floppy ears
  }
  b.cyl(chain(T(0, 0.74, 0.28), M4.rx(-0.5)), 0.15, 0.15, 0.06, 14, [0.98, 0.32, 0.72], TILE.none, 0.2);   // pink collar
  b.sphere(T(0, 0.72, -0.36), 0.09, 0.09, 0.09, 10, 8, W, TILE.none, 0, 1, 0.35);        // pompom tail
  BO.body = b.upload();
  const l = new Mesh(); l.cyl(T(0, -0.13, 0), 0.06, 0.07, 0.13, 8, W); l.sphere(T(0, -0.13, 0.02), 0.07, 0.05, 0.085, 8, 6, W); BO.leg = l.upload();
}
// TOMBFELL the backwood wizard: purple robe with a glitch stripe, pitch black face, glowing green eyes, tall bent wizard
// hat with a pink and cyan glitch band and yellow stars, a staff with a glowing white orb
const TB = {};
{
  const ROBE = [0.36, 0.16, 0.5], ROBE_D = [0.22, 0.1, 0.32], FACE = [0.03, 0.03, 0.04], GP = [0.95, 0.3, 0.75], CY = [0.2, 0.9, 1], HAT = [0.28, 0.12, 0.4], m = new Mesh();
  m.cyl(M4.id(), 0.55, 0.28, 1.5, 18, ROBE);
  m.box(chain(T(0, 0.75, 0.415), M4.rx(-0.18)), 0.13, 1.52, 0.04, GP, TILE.none, 0.5);
  m.sphere(T(0, 1.48, 0), 0.36, 0.17, 0.29, 14, 6, ROBE_D);
  m.tube([[0.3, 1.45, 0], [0.42, 1.2, 0.05], [0.42, 0.95, 0.12]], 0.1, 8, ROBE, TILE.none, 0, 0.12);    // right sleeve, hanging
  m.sphere(T(0.42, 0.88, 0.14), 0.07, 0.07, 0.07, 8, 6, FACE);
  m.tube([[-0.3, 1.45, 0], [-0.45, 1.3, 0.12], [-0.47, 1.12, 0.26]], 0.1, 8, ROBE, TILE.none, 0, 0.12); // left sleeve, holding the staff
  m.sphere(T(-0.47, 1.1, 0.28), 0.07, 0.07, 0.07, 8, 6, FACE);
  m.sphere(T(0, 1.8, 0.02), 0.24, 0.26, 0.23, 16, 10, FACE);                                         // the black face
  for (const s of [-1, 1]) m.sphere(T(s * 0.09, 1.84, 0.21), 0.055, 0.035, 0.02, 8, 6, [0.3, 1, 0.35], TILE.none, 3);   // glowing green eyes
  m.cyl(T(0, 1.97, 0), 0.6, 0.55, 0.05, 22, HAT);                                                   // brim
  m.cyl(T(0, 2.02, 0), 0.3, 0.29, 0.15, 16, GP, TILE.none, 0.6);                                    // glitch band
  for (let k = 0; k < 6; k++) { const a = k * 1.05; m.box(T(Math.cos(a) * 0.29, 2.06 + (k % 2) * 0.05, Math.sin(a) * 0.29, -a), 0.06, 0.06, 0.1, CY, TILE.none, 1); }
  m.cyl(T(0, 2.17, 0), 0.29, 0.15, 0.65, 14, HAT);
  m.cyl(chain(T(0, 2.8, -0.02), M4.rx(-0.5)), 0.15, 0, 0.6, 12, HAT);                                // the tip, bent back
  for (const [x, y, z] of [[0.17, 2.4, 0.15], [-0.15, 2.55, 0.1], [0.05, 2.75, 0.08]]) m.sphere(T(x, y, z), 0.045, 0.045, 0.045, 6, 4, [1, 0.9, 0.2], TILE.none, 2);   // stars
  m.cyl(T(-0.48, 0, 0.3), 0.045, 0.035, 2.6, 8, [1, 1, 1], TILE.bark);                              // staff
  m.sphere(T(-0.48, 2.75, 0.3), 0.17, 0.17, 0.17, 14, 10, [1, 0.9, 0.97], TILE.none, 2.2);           // the orb
  TB.m = m.upload();
}
// BEARMANPIG: half bear, half pig, half man. Dirty tank top, jeans, furry arms, bear head with round ears, pink pig snout, red eyes
const BM = {};
{
  const CREAM = [0.86, 0.82, 0.68], JEANS = [0.25, 0.35, 0.62], FUR = [0.42, 0.28, 0.18], FUR_D = [0.3, 0.2, 0.12], SNOUT = [0.96, 0.6, 0.66], m = new Mesh();
  for (const s of [-1, 1]) { m.cyl(T(s * 0.18, 0.05, 0), 0.17, 0.15, 0.95, 10, JEANS); m.sphere(T(s * 0.18, 0.06, 0.07), 0.15, 0.09, 0.22, 10, 6, [0.2, 0.14, 0.1]); }
  m.cyl(T(0, 0.9, 0), 0.38, 0.4, 0.75, 16, CREAM);                                                   // tank top
  m.sphere(T(0, 1.05, 0.2), 0.34, 0.3, 0.25, 14, 8, CREAM);                                         // belly
  m.sphere(T(0.12, 1.12, 0.43), 0.07, 0.05, 0.02, 8, 4, [0.55, 0.45, 0.3]);                          // a dirty spot
  for (const s of [-1, 1]) {
    m.sphere(T(s * 0.4, 1.6, 0), 0.17, 0.16, 0.16, 10, 8, FUR, TILE.none, 0, 1, 0.3);               // furry shoulders
    m.tube([[s * 0.44, 1.55, 0], [s * 0.55, 1.25, 0.06], [s * 0.53, 0.98, 0.12]], 0.12, 8, FUR, TILE.none, 0, 0.1);
    m.sphere(T(s * 0.53, 0.92, 0.13), 0.1, 0.1, 0.1, 8, 6, FUR_D);                                 // paws
  }
  m.sphere(T(0, 1.98, 0), 0.32, 0.31, 0.3, 16, 10, FUR, TILE.none, 0, 1, 0.12);                      // bear head
  for (const s of [-1, 1]) {
    m.sphere(T(s * 0.24, 2.24, -0.02), 0.1, 0.1, 0.08, 10, 6, FUR);                                // round ears
    m.sphere(T(s * 0.24, 2.24, 0.04), 0.055, 0.055, 0.03, 8, 4, SNOUT);
    m.sphere(T(s * 0.11, 2.06, 0.27), 0.045, 0.04, 0.02, 8, 6, [1, 0.1, 0.06], TILE.none, 2.5);    // red eyes
    m.sphere(T(s * 0.045, 1.92, 0.4), 0.025, 0.035, 0.015, 6, 4, [0.3, 0.1, 0.12]);                 // nostrils
  }
  m.cyl(chain(T(0, 1.92, 0.24), M4.rx(Math.PI / 2)), 0.13, 0.11, 0.15, 14, SNOUT);                   // pig snout
  m.sphere(T(0, 2.27, -0.05), 0.09, 0.07, 0.1, 8, 6, FUR_D, TILE.none, 0, 1, 0.4);                   // tuft of fur
  BM.m = m.upload();
}
// ---- PETS (picked in the creator): a poodle, a ghost or a black cat follows you round
const GHOST = (() => {
  const m = new Mesh(), W = [0.95, 0.95, 1];
  m.sphere(T(0, 0.95, 0), 0.3, 0.32, 0.3, 18, 12, W, TILE.none, 0.35);
  m.cyl(T(0, 0.62, 0), 0.27, 0.3, 0.34, 18, W, TILE.none, 0.35, 1, false);
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; m.sphere(T(Math.cos(a) * 0.22, 0.6, Math.sin(a) * 0.22), 0.085, 0.1, 0.085, 8, 6, W, TILE.none, 0.35); }
  for (const s of [-1, 1]) m.sphere(T(s * 0.1, 1.0, 0.265), 0.05, 0.08, 0.03, 8, 6, [0.05, 0.05, 0.1]);
  m.sphere(T(0, 0.86, 0.28), 0.05, 0.04, 0.02, 8, 6, [0.1, 0.05, 0.1]);
  return m.upload();
})();
const CAT = (() => {
  const B = [0.07, 0.06, 0.09], b = new Mesh();
  b.sphere(T(0, 0.3, 0), 0.15, 0.14, 0.28, 14, 10, B);
  b.sphere(T(0, 0.46, 0.28), 0.13, 0.12, 0.12, 14, 10, B);
  for (const s of [-1, 1]) {
    b.cyl(T(s * 0.07, 0.54, 0.27, 0, 0, -s * 0.25), 0.045, 0, 0.1, 6, B);
    b.sphere(T(s * 0.05, 0.48, 0.385), 0.025, 0.03, 0.012, 8, 6, [0.5, 1, 0.3], TILE.none, 1.2);
  }
  b.sphere(T(0, 0.44, 0.4), 0.02, 0.015, 0.012, 6, 4, [0.95, 0.5, 0.7]);
  b.tube([[0, 0.32, -0.26], [0, 0.45, -0.38], [0, 0.65, -0.4], [0.04, 0.75, -0.32]], 0.03, 6, B, TILE.none, 0, 0.015);
  const leg = new Mesh(); leg.cyl(T(0, -0.2, 0), 0.035, 0.04, 0.2, 8, B);
  return { body: b.upload(), leg: leg.upload() };
})();
function stepPet(pet, type, own, t, dt) {
  // own = { x, y, z, yaw, ride, lean }: who the pet belongs to
  if (type === 3) return;
  const fx = Math.sin(own.yaw), fz = Math.cos(own.yaw);
  const tx = own.x + fz * 1.4 - fx * 1.1, tz = own.z - fx * 1.4 - fz * 1.1, dx = tx - pet.x, dz = tz - pet.z, dist = Math.hypot(dx, dz);
  if (dist > 45 || own.ride === 3) { pet.x = tx; pet.z = tz; }
  const want = dist > 0.35 ? Math.min(22, dist * 3.2) : 0;
  pet.sp += (want - pet.sp) * Math.min(1, dt * 6);
  if (dist > 0.05 && own.ride !== 3) { const st = Math.min(dist, pet.sp * dt); pet.x += (dx / dist) * st; pet.z += (dz / dist) * st; }
  pet.yaw = angLerp(pet.yaw, pet.sp > 0.8 ? Math.atan2(dx, dz) : own.yaw, Math.min(1, dt * 8));
  pet.walk += pet.sp * dt * 2.6;
  const run = Math.min(1, pet.sp / 3);
  const onCarpet = own.ride === 3;
  const carpetAt = () => chain(T(own.x, own.y, own.z, own.yaw), M4.rz(own.lean * 1.5), M4.tr(0.35, -0.22, -0.85), M4.ry(Math.sin(t * 0.7) * 0.5));
  if (type === 1) {   // ghost: floats and bobs (on the carpet too, just above it)
    const gy = onCarpet ? own.y + 0.2 : groundH(pet.x, pet.z) + 0.35;
    const m = onCarpet ? chain(carpetAt(), M4.tr(0, 0.6 + Math.sin(t * 2) * 0.08, 0)) : T(pet.x, gy + Math.sin(t * 2) * 0.15, pet.z, pet.yaw, 0, Math.sin(t * 1.3) * 0.08);
    draw(GHOST, m);
    return;
  }
  let bm;
  if (onCarpet) bm = chain(carpetAt(), M4.tr(0, type === 2 ? 0.35 : 0, 0));
  else { pet.y = groundH(pet.x, pet.z); bm = type === 2 ? T(pet.x, pet.y + Math.abs(Math.sin(pet.walk)) * 0.06 * run, pet.z, pet.yaw) : chain(T(pet.x, pet.y + Math.abs(Math.sin(pet.walk)) * 0.1 * run, pet.z, pet.yaw, -0.05 * run), M4.tr(0, -0.28, 0)); }
  if (type === 2) {   // cat
    draw(CAT.body, bm);
    for (const [sx, sz, ph] of [[-0.08, 0.18, 0], [0.08, 0.18, Math.PI], [-0.08, -0.18, Math.PI], [0.08, -0.18, 0]])
      draw(CAT.leg, chain(bm, M4.tr(sx, 0.22, sz), M4.rx(onCarpet ? (sz > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.sin(pet.walk + ph) * 0.6 * run)));
    return;
  }
  draw(BO.body, bm);   // poodle
  for (const [sx, sz, ph] of [[-0.12, 0.22, 0], [0.12, 0.22, Math.PI], [-0.12, -0.22, Math.PI], [0.12, -0.22, 0]])
    draw(BO.leg, chain(bm, M4.tr(sx, onCarpet ? 0.4 : 0.42, sz), M4.rx(onCarpet ? (sz > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.sin(pet.walk + ph) * 0.6 * run)));
}

const bobo = { x: 3, z: 20, y: 0, yaw: 0, walk: 0, sp: 0 }, tomb = { yaw: 0 }, bmp = { peek: 0, yaw: 0 };
// REWARD ORBS: the first time you go online you get an orb that circles you, and everyone online sees it.
//   1 = PINK ORB (everyone who joins), 2 = DAY ONE ORB (gold: you came in the first stream week, until 7 December 2026)
const SHADOW = (() => { const m = new Mesh(); m.cyl(T(0, 0, 0), 1, 1, 0.01, 20, [0.04, 0.0, 0.07], TILE.none, 0, 1, true); return m.upload(); })();
const ORB_END_DAY_ONE = Date.UTC(2026, 11, 7);
const ORBS = [null, [1, 0.35, 0.85], [1, 0.8, 0.25]].map((c) => { if (!c) return null; const m = new Mesh(); m.sphere(T(0, 0, 0), 0.13, 0.13, 0.13, 12, 8, c, TILE.none, 2.2); const k = new Mesh(); k.sphere(T(0, 0, 0), 0.045, 0.045, 0.045, 6, 4, [1, 1, 1], TILE.none, 2.5); return { big: m.upload(), spark: k.upload() }; });
let myOrb = 0;
try { myOrb = +(localStorage.getItem("pw-orb") || 0); if (![0, 1, 2].includes(myOrb)) myOrb = 0; } catch {}
function earnOrb() {
  if (myOrb) return;
  myOrb = Date.now() < ORB_END_DAY_ONE ? 2 : 1;
  try { localStorage.setItem("pw-orb", String(myOrb)); } catch {}
  accSave();
  setTimeout(() => toast(myOrb === 2 ? "🎁 NEW: THE DAY ONE ORB · ONLY FOR THE FIRST WEEK" : "🎁 NEW: YOUR PINK ORB · THANKS FOR COMING"), 900);
}
function drawOrb(type, x, y, z, t, ph) {
  const o = ORBS[type]; if (!o) return;
  const a = t * 1.4 + ph, bob = Math.sin(t * 2.3 + ph) * 0.12;
  const ox = x + Math.cos(a) * 0.85, oz = z + Math.sin(a) * 0.85, oy = y + 1.9 + bob;
  draw(o.big, chain(T(ox, oy, oz), M4.sc(1 + Math.sin(t * 5 + ph) * 0.08, 1 + Math.sin(t * 5 + ph) * 0.08, 1 + Math.sin(t * 5 + ph) * 0.08)), { flat: true });
  for (let i = 0; i < 3; i++) { const b = t * 3 + i * 2.094; draw(o.spark, T(ox + Math.cos(b) * 0.25, oy + Math.sin(b * 1.3) * 0.12, oz + Math.sin(b) * 0.25), { flat: true }); }
}
const TOMB_AT = [-5, -3];
function angLerp(a, b, k) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; }
function hsv(h) { const f = (n) => { const k = (n + h * 6) % 6; return 1 - Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)]; }

const skate = new Mesh();
skate.box(T(0, 0.14, 0), 0.5, 0.05, 1.5, [0.84, 0.22, 0.82]);
for (const z of [-0.78, 0.78]) skate.sphere(T(0, 0.15, z), 0.25, 0.04, 0.12, 10, 4, [0.84, 0.22, 0.82]);
for (const f of [-0.52, 0.52]) for (const s of [-0.2, 0.2]) skate.cyl(T(s, 0.06, f, 0, 0, Math.PI / 2), 0.06, 0.06, 0.07, 10, WHT);
skate.upload();
// first person: your yellow noodle hand
const FP_ARM = [[0.1, -0.35, 0.3], [0.03, -0.25, 0.17], [0.02, -0.18, 0.06], [0.05, -0.1, -0.04], [0.02, -0.03, -0.1], [0, 0, -0.12]];
const fpArm = { buf: gl.createBuffer(), n: 0 };
const fpHand = new Mesh();
fpHand.tube([[0.1, -0.35, 0.3], [0.02, -0.2, 0.1], [0.06, -0.1, -0.05], [0, 0, -0.12]], 0.05, 8, BLK);
fpHand.sphere(T(0, 0.01, -0.14), 0.06, 0.06, 0.05, 10, 8, YEL);
fpHand.upload(); fpHand.k = 0;

// ---------------------------------------------------------------- THE DJ DECK (inspired by a wavetable synth's screen)
const PW_FONT = (getComputedStyle($("c")).getPropertyValue("--pw-font") || "monospace").trim() || "monospace";
const deckC = document.createElement("canvas"); deckC.width = 512; deckC.height = 256;
const dx2 = deckC.getContext("2d");
const deckTex = gl.createTexture();
const deckBox = new Mesh();
deckBox.box(T(0, -0.06, 0), 1.5, 0.1, 0.5, [0.14, 0.15, 0.17]);
for (const s of [-1, 1]) { deckBox.cyl(T(s * 0.57, 0, 0), 0.16, 0.16, 0.025, 20, [0.22, 0.22, 0.25]); deckBox.cyl(T(s * 0.57, 0.025, 0), 0.05, 0.05, 0.012, 12, [0.84, 0.22, 0.82], TILE.none, 0.8); }
deckBox.upload();
const deckQuad = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, deckQuad);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.37, 0.001, 0.185, 0, 1, 0.37, 0.001, 0.185, 1, 1, 0.37, 0.001, -0.185, 1, 0, -0.37, 0.001, 0.185, 0, 1, 0.37, 0.001, -0.185, 1, 0, -0.37, 0.001, -0.185, 0, 0]), gl.STATIC_DRAW);
let wtPos = 0;
// the deck screen's controls (in its 512 x 256 picture): 4 sliders and a FLASH button
const DK_X0 = 342, DK_X1 = 496, DK_FY0 = 168, DK_FY1 = 189;
const DK_BTNS = [
  ...[["flames", "🔥", "FLAMES", "#ff7a1a"], ["confetti", "🎉", "CONFETTI", "#ffd84a"], ["fog", "💨", "FOG", "#b8c0d8"], ["leaves", "🍃", "LEAVES", "#5ee06a"], ["bubbles", "🫧", "BUBBLES", "#7fe8ff"]].map(([fx, ico, name, col], i) => ({ fx, ico, name, col, x: 12 + i * 53, y: 30, w: 49, h: 38 })),
  ...[["", "✕", "NO WEATHER", "#8a94a4"], ["rain", "🌧", "PINK RAIN", "#ff46c8"], ["snow", "❄", "SNOW", "#e8f4ff"], ["storm", "⛈", "STORM", "#9a6bff"]].map(([wx, ico, name, col], i) => ({ wx, ico, name, col, x: 12 + i * 66, y: 74, w: 62, h: 34 })),
  { shout: true, ico: "📣", name: "SHOUT-OUT · A MESSAGE FOR EVERYONE", col: "#3ce8f0", x: 12, y: 114, w: 260, h: 38 },
  { vid: true, ico: "", name: "FX ON VIDEOS", col: "#ff46c8", x: 290, y: 194, w: 101, h: 20 },
  { b8: true, ico: "", name: "808 FX", col: "#ffd84a", x: 395, y: 194, w: 101, h: 20 },   // (the 808s / bass bend the world: on or off)   // (TRIP / COLOUR / MELT also bend the video screens: on or off)
];
const DK_SL = [{ k: "trip", name: "TRIP", y: 44, col: "#ff46c8" }, { k: "hue", name: "COLOUR", y: 68, col: "#ffd84a" }, { k: "warp", name: "MELT", y: 92, col: "#3ce8f0" }, { k: "lights", name: "LIGHTS", y: 116, col: "#9a6bff" }, { k: "qk", name: "QUAKE", y: 142, col: "#e05cc8" }];
let DECK_M = null, deckDrag = null, dkFlashT = 0, deckEat = false;   // (DECK_M: where your own deck's screen is, this frame)
function deckPx(cx, cy) {   // a point on the screen -> where it is on your deck's screen picture (or null: not on it)
  if (!DECK_M) return null;
  const at = (u, v) => { const p = projectAny(apply(DECK_M, -0.37 + 0.74 * u, 0.001, -0.185 + 0.37 * v)); return p ? (p[0] - cx) ** 2 + (p[1] - cy) ** 2 : 1e12; };
  let bu = 0, bv = 0, bd = 1e12;
  for (let i = 0; i <= 32; i++) for (let j = 0; j <= 16; j++) { const d = at(i / 32, j / 16); if (d < bd) { bd = d; bu = i / 32; bv = j / 16; } }
  for (const st of [1 / 128, 1 / 512]) for (let it = 0; it < 4; it++) { let nu = bu, nv = bv; for (const [du, dv] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const d = at(bu + du, bv + dv); if (d < bd) { bd = d; nu = bu + du; nv = bv + dv; } } bu = nu; bv = nv; }
  if (bd > 400) return null;
  return [bu * 512, bv * 256];
}
function deckSet(px) { if (!deckDrag) return; const v = Math.max(0, Math.min(1, (px - DK_X0) / (DK_X1 - DK_X0))); vjSend({ [deckDrag]: Math.round(v * 100) / 100 }); }
C.addEventListener("pointerdown", (e) => {
  if (!(deckOn && canDeck())) return;
  const q = deckPx(e.clientX, e.clientY); if (!q) return;
  const [px, py] = q;
  for (const bt of DK_BTNS) if (px >= bt.x && px <= bt.x + bt.w && py >= bt.y && py <= bt.y + bt.h) {
    bt.hitT = performance.now(); deckEat = true; e.preventDefault(); e.stopPropagation();
    if (bt.fx) vjSend({ fx: bt.fx, by: online ? online.name : "PINKMANE" });
    else if (bt.wx !== undefined) vjSend({ wx: bt.wx });
    else if (bt.shout) shoutAsk();
    else if (bt.vid) vjSend({ vid: !VJ.vid });
    else if (bt.b8) vjSend({ b8: !VJ.b8 });
    return;
  }
  if (px >= DK_X0 - 56 && px <= DK_X1 + 6 && py >= DK_FY0 - 4 && py <= DK_FY1 + 4) { vjSend({ fx: "quake", by: online ? online.name : "PINKMANE" }); dkFlashT = performance.now(); deckEat = true; e.preventDefault(); e.stopPropagation(); return; }
  for (const sl of DK_SL) if (Math.abs(py - sl.y) < 11 && px >= DK_X0 - 56 && px <= DK_X1 + 12) { deckDrag = sl.k; deckSet(px); deckEat = true; try { C.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); e.stopPropagation(); return; }
}, true);
C.addEventListener("pointermove", (e) => { if (!deckDrag) return; const q = deckPx(e.clientX, e.clientY); if (q) deckSet(q[0]); });
const deckLetGo = () => { deckDrag = null; };
C.addEventListener("pointerup", deckLetGo); C.addEventListener("pointercancel", deckLetGo);
function drawDeck(t, spec, wave) {
  const x = dx2;
  x.fillStyle = "#1b1e24"; x.fillRect(0, 0, 512, 256);
  x.fillStyle = "#2a2e36"; x.fillRect(0, 0, 512, 22);
  x.fillStyle = "#9aa4b4"; x.font = "bold 12px " + PW_FONT; x.fillText("PINKMANE  ·  WT OSC A", 10, 15);
  x.fillStyle = "#e05cc8"; x.fillText(songName ? songName.slice(0, 30).toUpperCase() : "NO SONG LOADED", 250, 15);
  wtPos = (wtPos + 0.01 + (spec ? spec[2] / 4000 : 0)) % 1;
  // THE PADS (left): effects, weather, a shout-out. Tap them on the deck (PINKMANE and his mods)
  const nowP = performance.now();
  for (const bt of DK_BTNS) {
    const lit = nowP - (bt.hitT || 0) < 300, on = (bt.wx !== undefined && WX === bt.wx) || (bt.vid && VJ.vid) || (bt.b8 && VJ.b8);
    if (bt.vid || bt.b8) { x.fillStyle = lit ? "#ffffff" : on ? bt.col : "#2a2e36"; x.fillRect(bt.x, bt.y, bt.w, bt.h); x.strokeStyle = bt.col; x.lineWidth = 2; x.strokeRect(bt.x + 1, bt.y + 1, bt.w - 2, bt.h - 2); x.textAlign = "center"; x.fillStyle = lit || on ? "#12041c" : "#e8ecf4"; x.font = "bold 10px " + PW_FONT; x.font = "bold 8px " + PW_FONT; x.fillText(bt.vid ? "🎬 ON VIDEOS · " + (VJ.vid ? "ON" : "OFF") : "💥 808 FX · " + (VJ.b8 ? "ON" : "OFF"), bt.x + bt.w / 2, bt.y + 14); x.textAlign = "left"; continue; }
    x.fillStyle = lit ? "#ffffff" : on ? bt.col : "#2a2e36"; x.fillRect(bt.x, bt.y, bt.w, bt.h);
    x.strokeStyle = bt.col; x.lineWidth = 2; x.strokeRect(bt.x + 1, bt.y + 1, bt.w - 2, bt.h - 2);
    x.textAlign = "center"; x.fillStyle = lit || on ? "#12041c" : "#e8ecf4";
    x.font = "15px " + PW_FONT; x.fillText(bt.ico, bt.x + bt.w / 2, bt.y + (bt.h > 30 ? 18 : 17));
    x.font = "bold 7px " + PW_FONT; if (bt.h > 30 || bt.wx !== undefined || bt.fx) x.fillText(bt.name, bt.x + bt.w / 2, bt.y + bt.h - 4);
    x.textAlign = "left";
  }
  x.strokeStyle = "#4cc8ff"; x.lineWidth = 2; x.beginPath();   // a small live wave under the pads
  for (let i = 0; i <= 64; i++) { const p = i / 64; let v = Math.sin(p * Math.PI * 6 + t * 3) * 0.6; if (wave) v = (wave[Math.floor(p * (wave.length - 1))] - 128) / 70; const px = 12 + p * 260, py = 182 + v * 18; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.stroke();
  // THE VJ SLIDERS, right on the deck: PINKMANE and his mods grab and slide them here (everyone sees them move)
  for (const sl of DK_SL) {
    const v = VJ[sl.k] ?? 0, hot = deckDrag === sl.k;
    x.fillStyle = "#8a94a4"; x.font = "bold 10px " + PW_FONT; x.fillText(sl.name, DK_X0 - 52, sl.y + 4);
    x.fillStyle = "#3a404c"; x.fillRect(DK_X0, sl.y - 3, DK_X1 - DK_X0, 6);
    x.fillStyle = sl.col; x.fillRect(DK_X0, sl.y - 3, (DK_X1 - DK_X0) * v, 6);
    x.fillStyle = hot ? "#ffffff" : "#e8ecf4"; x.beginPath(); x.arc(DK_X0 + (DK_X1 - DK_X0) * v, sl.y, hot ? 9 : 7, 0, Math.PI * 2); x.fill();
  }
  x.fillStyle = performance.now() - dkFlashT < 250 ? "#ffffff" : "#e05cc8"; x.fillRect(DK_X0 - 52, DK_FY0, DK_X1 - DK_X0 + 52, DK_FY1 - DK_FY0);
  x.fillStyle = "#12041c"; x.font = "bold 12px " + PW_FONT; x.fillText("💥 BASSQUAKE", DK_X0 + 22, DK_FY0 + 16);
  for (let i = 0; i < 64; i++) { const v = spec ? spec[i * 3] / 255 : 0.2 + 0.2 * Math.sin(t * 3 + i * 0.3); x.fillStyle = i % 2 ? "#4cc8ff" : "#e05cc8"; x.fillRect(8 + i * 7.8, 252 - v * 32, 5, v * 32); }
  gl.bindTexture(gl.TEXTURE_2D, deckTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, deckC);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

// ---------------------------------------------------------------- render targets (the scene, and the glow at a quarter size)
function target(w, h, depth) {
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (depth) { const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
  return { fb, tex, w, h, rb: depth ? gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME) : null };
}
function freeTarget(x) { if (!x) return; gl.deleteFramebuffer(x.fb); gl.deleteTexture(x.tex); if (x.rb) gl.deleteRenderbuffer(x.rb); }
let RW, RH, scene, bloomA, bloomB;
function makeTargets() {
  freeTarget(scene); freeTarget(bloomA); freeTarget(bloomB);
  [RW, RH] = qi === -1 ? AUTO_Q[AQ.i] : QUALITY[qi]; if (portrait) [RW, RH] = [Math.round(RH * 0.9), Math.round(RW * 0.9)];
  C.width = portrait ? SET.outH : SET.outW; C.height = portrait ? SET.outW : SET.outH;
  scene = target(RW, RH, true);
  bloomA = target(Math.round(RW / 4), Math.round(RH / 4), false); bloomB = target(Math.round(RW / 4), Math.round(RH / 4), false);
}
makeTargets();

// ---------------------------------------------------------------- MUSIC (your song drives the visuals) and RECORDING
let actx = null, analyser = null, audioEl = null, songName = "", recDest = null;
const spec = new Uint8Array(256), wave = new Uint8Array(256);
function ensureAudio() {
  if (actx) return;
  actx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = actx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.75;
  recDest = actx.createMediaStreamDestination();
  MASTER = actx.createGain(); MASTER.gain.value = VOL.v; MASTER.connect(actx.destination);
  analyser.connect(MASTER); analyser.connect(recDest);
}
// THE VOLUME SLIDER (top left, under the logo): every sound in the world goes through it, and it's remembered on this device
let MASTER = null;
const VOL = { v: (() => { try { const x = parseFloat(localStorage.getItem("pw-vol")); return isNaN(x) ? 0.8 : Math.min(1, Math.max(0, x)); } catch { return 0.8; } })(), media: new Set(), sc: null, yt: null };
function volMedia(el, base) { el._vb = base; el.volume = base * VOL.v; VOL.media.add(el); return el; }
function applyVol() {
  for (const el of VOL.media) { try { el.volume = el._vb * VOL.v; } catch {} }
  if (MASTER) MASTER.gain.value = VOL.v;
  try { VOL.sc && VOL.sc.setVolume(VOL.v * 100); } catch {}
  try { VOL.yt && VOL.yt.setVolume(VOL.v * 100); } catch {}
  $("volIcon").textContent = VOL.v === 0 ? "🔇" : VOL.v < 0.4 ? "🔈" : "🔊";
  try { localStorage.setItem("pw-vol", String(VOL.v)); } catch {}
  dispatchEvent(new CustomEvent("pw-volume", { detail: VOL.v }));
}
{
  const r = $("vol"), ic = $("volIcon"); let before = 0.8;
  r.value = String(Math.round(VOL.v * 100));
  r.addEventListener("input", () => { VOL.v = +r.value / 100; applyVol(); });
  r.addEventListener("change", () => r.blur());   // (so the arrow keys walk again)
  ic.addEventListener("click", (e) => { e.preventDefault(); if (VOL.v > 0) { before = VOL.v; VOL.v = 0; } else VOL.v = before || 0.8; r.value = String(Math.round(VOL.v * 100)); applyVol(); });
  for (const ev of ["pointerdown", "mousedown", "touchstart", "click"]) $("volBox").addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  setTimeout(() => { document.querySelector("#logo img").src = SITE + "/brand/pinkmane-logo.webp"; applyVol(); }, 0);
}
const stageSong = () => { const L = SONGS.filter((x) => !x.beat); const P = L.length ? L : SONGS; return P[Math.floor(Math.random() * P.length)]; };   // (the stage plays songs, not the beats)
// BACKGROUND MUSIC: PINKMANE's own songs and beats play for everyone in the world, one after another in a mixed-up order.
// (It's the only music players hear, apart from the stage show. N or the MUSIC tile turns it off for you.)
const BG = { el: null, order: [], i: 0, on: true, started: false, routed: false };
try { BG.on = localStorage.getItem("pw-bg") !== "0"; } catch {}
function bgNext() {
  if (!SONGS.length) return;
  if (radioLive() && RADIO.on) return;   // (PINKMANE's radio is on: his next song comes by itself)
  if (!BG.order.length) { BG.order = SONGS.map((_, i) => i).sort(() => Math.random() - 0.5); BG.i = 0; }
  const s = SONGS[BG.order[BG.i++ % BG.order.length]];
  if (BG.dead) return;
  if (!BG.el) {
    // only ever ONE background player on the page: if an earlier visit to the world left one running, it's stopped first
    try { if (window.__pwBgStop) window.__pwBgStop(); } catch {}
    BG.el = volMedia(new Audio(), 0.55); BG.el.addEventListener("ended", bgNext); BG.el.addEventListener("error", () => { clearTimeout(BG.errT); BG.errT = setTimeout(bgNext, 3000); });
    window.__pwBgStop = bgStop;
  }
  BG.el.src = s.file; BG.title = s.title; BG.sc = s.sc || "";
  // (the background music is only sound: it doesn't shake the picture or change its colours. Only PINKMANE's own file and the VJ do that.)
  BG.el.play().then(() => { toast(`♪ ${s.title} · PINKMANE`); radioTell(true); }).catch(() => {});
}
// ---- PINKMANE'S RADIO: when PINKMANE is online, everybody hears HIS background music: the same song at the same spot,
// in the world and in the games (app/api/radio/route.ts keeps the note for the games). His ♪ MUSIC box (play / stop / skip)
// is the remote for all of it. With no PINKMANE around, everyone's world plays its own shuffle like before.
const RADIO = { file: "", title: "", sc: "", on: false, at: 0, got: 0 };   // at = when that song started (this device's clock), got = when we last heard from PINKMANE
let radioPosted = "", radioSent = 0;
function radioTell(changed) {
  if (!amHost || !online || !BG.el || !BG.el.src) return;
  const st = { file: new URL(BG.el.src, location.href).pathname, title: BG.title || "", sc: BG.sc || "", pos: Math.round(BG.el.currentTime * 10) / 10, on: BG.on };
  radioSent = performance.now();
  online.wire.send("radio", st, { latest: true });
  const key = st.file + "|" + st.on;
  if (changed || key !== radioPosted) {   // (the games only need to know when the song or play / stop changes)
    radioPosted = key;
    fetch("/api/radio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ owner: $("netOwner").value.trim() }, st)) }).catch(() => {});
  }
}
function onRadio(d) {
  if (!d || typeof d.file !== "string" || !/^\/music\/[^"<>]{1,140}$/.test(d.file)) return;
  RADIO.file = d.file; RADIO.title = String(d.title || "").replace(/[<>]/g, "").slice(0, 80); RADIO.sc = typeof d.sc === "string" && d.sc.startsWith("https://soundcloud.com/") ? d.sc.slice(0, 160) : "";
  RADIO.on = d.on !== false; RADIO.at = Date.now() - (Number(d.pos) || 0) * 1000; RADIO.got = performance.now();
}
const radioIv = setInterval(() => { if (BG.dead) { clearInterval(radioIv); return; } if (amHost && online) radioTell(false); }, 6000);   // (a timer, not the frame loop: it keeps going when PINKMANE's tab is in the background)
const radioLive = () => !amHost && !!online && RADIO.got > 0 && performance.now() - RADIO.got < 20000;
function radioFollow() {   // (not PINKMANE) play what PINKMANE plays
  if (!BG.el) { BG.el = volMedia(new Audio(), 0.55); BG.el.addEventListener("ended", () => { if (!radioLive()) bgNext(); }); try { if (window.__pwBgStop) window.__pwBgStop(); } catch {} window.__pwBgStop = bgStop; }
  const url = new URL(RADIO.file, location.href).href, want = (Date.now() - RADIO.at) / 1000;
  if (BG.el.src !== url) {
    BG.el.src = url; BG.title = RADIO.title; BG.sc = RADIO.sc;
    BG.el.onloadedmetadata = () => { const w = (Date.now() - RADIO.at) / 1000; if (w > 0 && w < BG.el.duration - 1) BG.el.currentTime = w; };
    toast(`♪ ${RADIO.title} · PINKMANE`);
  } else if (BG.el.readyState >= 1 && isFinite(BG.el.duration) && want < BG.el.duration - 1 && Math.abs(BG.el.currentTime - want) > 2.5 && performance.now() - (RADIO.jump || 0) > 6000) { RADIO.jump = performance.now(); BG.el.currentTime = Math.max(0, want); }
}
try {   // PINKMANE's own game tab (a score attack or a ghost race in another tab) has two small buttons that work THIS tab's music
  const rbc = new BroadcastChannel("pinkmane-radio");
  rbc.onmessage = (e) => {
    if (!amHost || !e.data) return;
    if (e.data.cmd === "skip") { BG.started = true; if (!BG.on) BG.on = true; bgNext(); }
    if (e.data.cmd === "toggle") { bgToggle(); if (BG.el) { if (BG.on) BG.el.play().catch(() => {}); else BG.el.pause(); } radioTell(true); }
  };
  addEventListener("pagehide", () => rbc.close());
} catch {}
function bgStop() {   // leaving the world: the music stops for good
  BG.dead = true; clearTimeout(BG.errT);
  if (BG.el) { try { BG.el.pause(); BG.el.removeAttribute("src"); BG.el.load(); } catch {} }
  if (window.__pwBgStop === bgStop) window.__pwBgStop = null;
}
function bgStep() {   // quiet while the stage plays a song, while PINKMANE plays his own file, or when you turned it off
  if (!BG.started) return;
  if (BG.dead) return;
  const follow = radioLive();
  if (follow && RADIO.on && BG.on) radioFollow();
  const want = BG.on && (!follow || RADIO.on) && !document.hidden && !(media && media.kind !== "none") && !(audioEl && !audioEl.paused) && SHOW.ph !== "song" && !(SHOW.ph === "req" && SHOW.mix);   // (also quiet while the tab is in the background)
  if (want && BG.el && BG.el.paused && BG.el.src) { if (actx) actx.resume(); BG.el.play().catch(() => {}); }
  if (!want && BG.el && !BG.el.paused) BG.el.pause();
}
const bgKick = () => { if (BG.started || !SONGS.length) return; BG.started = true; if (BG.on) bgNext(); };   // (browsers only allow sound after your first click or key)
on(window, "pagehide", bgStop);
on(window, "visibilitychange", () => { if (document.hidden && BG.el && !BG.el.paused && !amHost) BG.el.pause(); });   // (PINKMANE's tab keeps playing in the background: it's the radio)   // (phones: the frame loop stops in the background, so pause here)
on(window, "pointerdown", bgKick);
on(window, "keydown", bgKick);
function bgSkip() { if (!isBoss() || !SONGS.length) return; if (!BG.on) { bgToggle(); return; } BG.started = true; bgNext(); }   // PINKMANE only: next track
function bgToggle() { BG.on = !BG.on; try { localStorage.setItem("pw-bg", BG.on ? "1" : "0"); } catch {} if (BG.on && BG.el && !BG.el.src) bgNext(); if (BG.on && !BG.el) { BG.started = true; bgNext(); } status(BG.on ? "music on" : "music off"); radioTell(true); }
$("bMusic").onclick = () => { if (isBoss()) $("file").click(); };
$("file").onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  ensureAudio(); if (audioEl) audioEl.pause();
  audioEl = new Audio(URL.createObjectURL(f)); audioEl.loop = true;
  { const src = actx.createMediaElementSource(audioEl); src.connect(analyser); if (B808.file) try { B808.file.disconnect(); } catch {} B808.file = listen808(src); }
  songName = f.name.replace(/\.[^.]+$/, ""); audioEl.play(); actx.resume(); status(`♪ ${songName}`);
};
$("bPlay").onclick = () => { if (!audioEl) return; audioEl.paused ? (audioEl.play(), actx.resume()) : audioEl.pause(); };
function status(s) { $("status").textContent = s; }
let rec = null, chunks = [];
function toggleRec() {
  if (rec) { rec.stop(); return; }
  const stream = C.captureStream(30);
  if (recDest) for (const tr of recDest.stream.getAudioTracks()) stream.addTrack(tr);
  const type = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t)) || "";
  rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 14000000 }); chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: rec.mimeType }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `pinkmane-world-${Date.now()}.${rec.mimeType.includes("mp4") ? "mp4" : "webm"}`; a.click();
    rec = null; $("rec").style.display = "none"; $("bRec").classList.remove("on"); status("saved the video to your downloads");
  };
  rec.start(500); $("rec").style.display = "block"; $("bRec").classList.add("on"); status("recording... press R again to stop");
}
$("bRec").onclick = () => { if (isBoss()) toggleRec(); };

// ---------------------------------------------------------------- moving around
const me = { x: 0, z: 22, y: 0, vy: 0, fly: 2, yaw: 0, look: 0, pitch: -0.08, walk: 0, speed: 0, lean: 0, swim: false, dive: 0, flip: 0, zip: -1, zipV: 0 };   // zip: how far down the zipline you are (0..1), -1 = not on it   // swim: in deep water · dive: how far under · flip: a kickflip going on (0..1)
me.y = groundH(me.x, me.z);
try { if (new URLSearchParams(location.search).has("local")) window.__pw = { me, terrainH, zipAt: (u) => zipAt(u) }; } catch {}   // (local test mode only: lets a test script move you)
const keys = {};
// if the page loses the keyboard (you tapped / clicked into a video player, switched app...), the "key up" never arrives,
// so you'd keep walking by yourself. Let go of everything, and take the keyboard back from the player.
function letGoAll() { for (const k in keys) keys[k] = false; if (typeof joy !== "undefined") { joy.x = joy.y = 0; joy.id = null; const kn = $("knob"); if (kn) kn.style.transform = ""; } }
on(window, "blur", () => { letGoAll(); setTimeout(() => { const a = document.activeElement; if (a && a.tagName === "IFRAME" && a.closest && a.closest("#screen")) { try { a.blur(); } catch {} try { window.focus(); } catch {} } }, 400); });
on(window, "visibilitychange", () => { if (document.hidden) letGoAll(); });
let locked = false, lastSpot = SPOTS.stones;
// ---- PLAYER SETTINGS (the Esc menu), saved in this browser
const PSET = Object.assign({ sens: 1, inv: false, fov: 1, calm: false }, (() => { try { return JSON.parse(localStorage.getItem("pw-set") || "{}"); } catch { return {}; } })());
const setSave = () => { try { localStorage.setItem("pw-set", JSON.stringify(PSET)); } catch {} };
on(window, "keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  // THE MOUSE BACK: Alt or ` (the key under Esc) frees the arrow, so you can click the menu / panel without Esc
  // (Esc would also throw you out of full screen). Click the world to grab the mouse again.
  if (e.code === "AltLeft" || e.code === "AltRight" || e.code === "Backquote") { e.preventDefault(); if (document.pointerLockElement) document.exitPointerLock(); return; }
  if (e.code === "Escape" && document.pointerLockElement) document.exitPointerLock();
  if (ARC.open && e.code !== "Escape") return;   // (playing the arcade: the world's keys rest)
  if (GTV.open) { if (e.code === "Escape" || e.code === "KeyF") gtvOpen(false); return; }   // (picking a video)
  if (POOL.open) { if (e.code === "Escape") poolOpen(false); return; }   // (playing pool)
  if (FULLV && e.code === "Escape") { fullVideo(false); return; }   // (watching the video full screen)
  if (MUS_LOOK.open) { const i = +$("musView").dataset.i; if (e.code === "Escape" || e.code === "KeyF") museumOpen(-1); else if (e.code === "ArrowUp" || e.code === "KeyW") museumStage(+($("musView").dataset.st || 0) + 1); else if (e.code === "ArrowDown" || e.code === "KeyS") museumStage(+($("musView").dataset.st || 0) - 1); else if (e.code === "ArrowRight" || e.code === "KeyD") museumOpen((i + 1) % ARTLIST.length); else if (e.code === "ArrowLeft" || e.code === "KeyA") museumOpen((i + ARTLIST.length - 1) % ARTLIST.length); return; }
  keys[e.code] = true;
  const wantRide = { Digit1: 0, Digit2: 1, Digit4: 3 }[e.code];   // (3 was the horse: it's gone)
  if (wantRide !== undefined) { if (canRide(wantRide)) ride = wantRide; else toast("🛹 THE SKATE IS PINKMANE'S · YOU'VE GOT THE CARPET (4)"); }
  if (e.code === "KeyE") item = (item + 1) % 3;
  if (e.code === "KeyQ") { if (canDeck()) { deckOn = !deckOn; netT = 99; } else toast("🎧 THE DJ DECK IS FOR PINKMANE AND HIS MODS"); }
  if (e.code === "KeyV") cam = (cam + 1) % 3;
  if (e.code === "KeyO") openCreator(!crOpen);
  if (e.code === "Digit7") emote = emote === 1 ? 0 : 1; if (e.code === "Digit8") { waveT = waveT > 0 ? 0 : 5; if (emote === 2) emote = 0; } if (e.code === "Digit9") emote = emote === 3 ? 0 : 3; if (e.code === "Digit0") emote = 0;
  if ((e.code === "KeyK" || e.code === "KeyP" || e.code === "KeyT" || e.code === "KeyR" || e.code === "KeyM") && !isBoss()) return;   // (PINKMANE's: cinematic camera, phone format, teleport, recording)
  if (e.code === "KeyK") { cine = (cine + 1) % 5; cineT0 = performance.now() / 1000; cineInit = false; status(["camera: normal", "cinematic: orbit around him", "cinematic: slow push-in to his face", "cinematic: drone shot", "cinematic: low side tracking"][cine]); }
  if (e.code === "KeyM") { tripOn = !tripOn; status(tripOn ? "TRIP MODE ON" : "trip mode off"); }
  if (e.code === "KeyP") { portrait = !portrait; makeTargets(); }
  if (e.code === "KeyJ") { fxSpeedNext(); return; }
  if (e.code === "KeyL") { REQ_HIDE = !REQ_HIDE; return; }
  if (e.code === "KeyU") { netPanel(); return; }   // (hide / show the panel on the right: your online + host / mod controls)   // (hide / show the request queue)
  if (e.code === "KeyG") { qi = qi === QUALITY.length - 1 ? -1 : qi + 1; makeTargets(); status(qi === -1 ? "quality: AUTO (picks itself)" : "quality: " + ["normal", "softer, more retro", "sharp"][qi]); }
  if (e.code === "Enter" && online && !crOpen) { e.preventDefault(); if (document.pointerLockElement) document.exitPointerLock(); $("chat").classList.remove("shut"); $("chatIn").focus(); return; }
  if (e.code === "KeyF" && GTV.near) { gtvOpen(true); return; }
  if (e.code === "KeyF" && POOL.near) { poolOpen(true); return; }
  if (e.code === "KeyF" && ARC.near) { arcadeOpen(true); return; }
  if (e.code === "KeyF" && ZIP.near) { zipGo(); return; }
  if (e.code === "KeyF" && MUS_LOOK.near >= 0) { ARTLIST = MUS_HANG; museumOpen(MUS_LOOK.near); return; }
  if (e.code === "KeyF" && SPAWN_LOOK.near >= 0) { ARTLIST = SPAWN_ART; museumOpen(SPAWN_LOOK.near); return; }
  if (e.code === "Space" && me.zip >= 0 && me.zip > 0.03) { me.zip = -1; me.vy = 0; toast("YOU LET GO!"); return; }   // (let go of the zipline whenever you like)
  if (e.code === "Escape" && ARC.open) { arcadeOpen(false); return; }
  if (e.code === "Escape") { escMenu(); return; }
  if (ARC.open) return;
  if (e.code === "KeyH") toggleMenu();
  if (e.code === "KeyN") bgToggle();
  if (e.code === "KeyB") bgSkip();
  if (e.code === "KeyR") toggleRec();
  if (e.code === "KeyT") { const l = Object.values(SPOTS), s = l[(l.indexOf(lastSpot) + 1) % l.length]; lastSpot = s; me.x = s[0] + 6; me.z = s[1] + 16; me.yaw = Math.atan2(s[0] - me.x, s[1] - me.z); me.y = groundH(me.x, me.z); }
  const onGround = me.y <= floorAt(me.x, me.z) + 0.01;
  const onThing = me.y <= (solidStand(me.x, me.z, me.y, 1.9, 0.05) ?? -999) + 0.05;
  if (e.code === "Space" && ride !== 3 && !me.swim && (onGround || onThing)) me.vy = ride === 1 ? 6.5 : 5.5;
  else if (e.code === "Space" && ride === 1 && !me.swim && !onGround && !(me.flip > 0)) kickflip();   // SKATE: jump, then SPACE again in the air = KICKFLIP
  if (e.code === "KeyX" && ride === 1 && !me.swim && !(me.flip > 0)) { if (onGround) me.vy = 6.5; kickflip(); }   // (or X: jump + kickflip in one)
  if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
});
on(window, "keyup", (e) => (keys[e.code] = false));
C.addEventListener("click", () => { if (deckEat) { deckEat = false; return; } if (deckOn && canDeck()) return; if (locked && item === 1) { drinkPotion(); return; } if (!crOpen) C.requestPointerLock?.(); ensureAudio(); actx.resume(); $("hint").classList.add("hidden"); });
on(document, "pointerlockchange", () => (locked = document.pointerLockElement === C));
const PMAX = 1.45;   // you can look almost straight up at the sky
let dragging = false;
C.addEventListener("mousedown", () => (dragging = true));
on(window, "mouseup", () => (dragging = false));
let crDrag = 0;
on(window, "mousemove", (e) => { if (crOpen && dragging) { crDrag -= e.movementX * 0.01; return; } if (!locked && !dragging) return; me.yaw -= e.movementX * 0.0022 * PSET.sens; me.pitch = Math.max(-1.1, Math.min(PMAX, me.pitch - e.movementY * 0.0022 * PSET.sens * (PSET.inv ? -1 : 1))); });
C.addEventListener("wheel", (e) => { if (keys.KeyZ || FX.lock) { FX.amt = Math.max(1.5, Math.min(8, FX.amt * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); e.preventDefault(); return; } me.pitch = Math.max(-1.1, Math.min(PMAX, me.pitch - e.deltaY * 0.0015)); e.preventDefault(); }, { passive: false });
let touchX = null, touchY = null;
C.addEventListener("touchstart", (e) => { const t = e.targetTouches[0]; touchX = t.clientX; touchY = t.clientY; ensureAudio(); actx.resume(); $("hint").classList.add("hidden"); });
C.addEventListener("touchmove", (e) => { const t = e.targetTouches[0]; if (!t) return; if (crOpen) { crDrag -= (t.clientX - touchX) * 0.012; } else { me.yaw -= (t.clientX - touchX) * 0.006 * PSET.sens; me.pitch = Math.max(-1.1, Math.min(PMAX, me.pitch - (t.clientY - touchY) * 0.005 * PSET.sens * (PSET.inv ? -1 : 1))); } touchX = t.clientX; touchY = t.clientY; e.preventDefault(); }, { passive: false });

// ---------------------------------------------------------------- THE MENU (H): tiles you click, or their keys
function zipGo() { if (me.zip >= 0) return; ride = 0; emote = 0; me.zip = 0; me.zipV = 6; toast("🚡 ZIPLINE TO THE STAGE · SPACE = LET GO"); }
function zipStep() {   // the sign at the top of the mountain
  if (!ZIP.label) {
    const el = document.createElement("div"); el.className = "arlabel"; el.style.display = "none";
    el.addEventListener("click", zipGo); el.addEventListener("pointerdown", (e) => e.stopPropagation());
    $("labels").appendChild(el); ZIP.label = el;
  }
  const near = me.zip < 0 && Math.hypot(me.x - ZIP.a[0], me.z - ZIP.a[2]) < 3.6 && me.y > mtTop() - 1.5 && !crOpen && !ARC.open, s = near ? project([ZIP.a[0], ZIP.a[1] + 1.4, ZIP.a[2]]) : null;
  ZIP.near = near; ZIP.label.style.display = s ? "block" : "none";
  if (s) { ZIP.label.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, -100%)`; ZIP.label.textContent = $("pad").parentNode.classList.contains("touch") ? "🚡 TAP TO RIDE THE ZIPLINE" : "🚡 ZIPLINE TO THE STAGE · PRESS F"; }
}
function kickflip() { me.flip = 0.001; toast("🛹 KICKFLIP!"); }
function toggleMenu(open) {
  const ui = $("ui");
  const show = open === undefined ? ui.classList.contains("hidden") : open;
  ui.classList.toggle("hidden", !show);
  if (!show) { const b = $("bMenu"); b.classList.remove("nudge"); void b.offsetWidth; b.classList.add("nudge"); }   // (shows where it went)
  if (show && document.pointerLockElement) document.exitPointerLock();   // (the mouse comes back so you can click the tiles)
  try { localStorage.setItem("pw-menu", show ? "1" : "0"); } catch {}
}
$("ui").classList.add("hidden");   // the menu always starts CLOSED when you arrive (H or the MENU button opens it)
for (const tb of document.querySelectorAll("#ui .mtabs button")) tb.addEventListener("click", () => { $("ui").dataset.tab = tb.dataset.tab; menuT = 9; });
$("hRide").addEventListener("click", () => { const c = ride === 3 ? "Digit1" : "Digit4"; pressKey(c, true); pressKey(c, false); });
$("bMenu").addEventListener("click", () => toggleMenu());
$("mClose").addEventListener("click", () => toggleMenu(false));
for (const b of document.querySelectorAll("#ui .mgrid button, #hot button")) {
  b.addEventListener("mousedown", (e) => e.preventDefault());   // (keeps the keyboard on the world: SPACE won't press the tile again)
  if (b.dataset.k) b.addEventListener("click", () => { pressKey(b.dataset.k, true); pressKey(b.dataset.k, false); });
}
let menuT = 0;
function menuStep(dt) {   // lights up what's on (hotbar and menu), and shows PINKMANE's / the mods' tab to them only
  menuT += dt; if (menuT < 0.2) return; menuT = 0;
  const on = { r0: ride === 0, r1: ride === 1, r2: ride === 2, r3: ride === 3, cr: crOpen, e1: emote === 1, e2: waveT > 0, e3: emote === 3, trip: tripOn, bg: BG.on, deck: deckOn, cine: cine > 0, port: portrait };
  for (const b of $("hot").querySelectorAll("[data-on]")) b.classList.toggle("on", !!on[b.dataset.on]);
  { const hr = $("hRide"), fly = ride === 3; hr.querySelector("span").textContent = fly ? "WALK" : "CARPET"; hr.querySelector("i").textContent = fly ? "🚶" : "🧞"; hr.querySelector("kbd").textContent = fly ? "1" : "4"; hr.classList.remove("on"); }
  const ui = $("ui"); if (ui.classList.contains("hidden")) return;
  const boss = isBoss(), mod = canDeck();
  ui.classList.toggle("isBoss", boss); ui.classList.toggle("isMod", mod);
  if (!boss && !mod && ui.dataset.tab !== "a") ui.dataset.tab = "a";
  $("mTabB").textContent = boss ? "★ PINKMANE" : "★ MOD";
  for (const tb of ui.querySelectorAll(".mtabs button")) tb.classList.toggle("on", tb.dataset.tab === ui.dataset.tab);
  for (const b of ui.querySelectorAll("[data-on]")) b.classList.toggle("on", !!on[b.dataset.on]);
  $("mQual").textContent = qi === -1 ? "QUALITY: AUTO" : "QUALITY: " + ["NORMAL", "RETRO", "SHARP"][qi];
  $("mCam").textContent = "CAMERA";
}

// ---------------------------------------------------------------- THE GAME PORTALS: names over them, and walking in
// RIDES: everyone can walk (1) and fly the magic carpet (4). The skate (2) and the horse (3) are PINKMANE's.
// DJ DECK (Q): PINKMANE and the mods he picks (in his host panel). Others see your deck too.
// (In the double-click file you're on your own, so everything's yours there.)
const MODS = new Set();   // the players (their online id) PINKMANE made mods, as he tells everyone
const isBoss = () => !NETAPI || amHost;
const canRide = (r) => true;   // everyone gets the skate and the horse too (later this could be for subs: change it here and at "pl.ride =")
const canDeck = () => isBoss() || (online && MODS.has(myId()));
let portalGo = null;
const SITE = location.protocol === "file:" ? "https://pinkmane.site" : "";   // (the double-click file borrows the pictures from the site)
{
  const box = $("labels");
  for (const g of GAME_PORTALS) {
    const el = document.createElement("div"); el.className = "gplabel"; el.style.display = "none";
    el.innerHTML = `<div class="gpv"><img alt="${g.name} preview" data-src="${SITE}/previews/${g.pv}.webp"></div><div class="gpn"><img alt="" src="${SITE}/icons/${g.icon}.webp" onerror="this.remove()"><span>${g.name}</span><b>WALK IN ▶</b></div>`;
    g.pvImg = el.querySelector(".gpv img");
    el.style.borderColor = `rgb(${g.col.map((v) => Math.round(v * 255)).join(",")})`;
    box.appendChild(el); g.label = el;
  }
}
function portalLabels() {
  for (const g of GAME_PORTALS) {
    const d = Math.hypot(g.P[0] - me.x, g.P[1] - me.z);
    const s = d < 120 ? project([g.P[0], g.cy + 5.2, g.P[1]]) : null;
    if (!s) { g.label.style.display = "none"; continue; }
    g.label.style.display = "flex";
    // close up: the moving preview (loaded only when you're near, so far-away portals cost nothing)
    const near = d < 70;
    if (near !== !!g.pvOn) { g.pvOn = near; g.label.classList.toggle("near", near); if (near) g.pvImg.src = g.pvImg.dataset.src; else g.pvImg.removeAttribute("src"); }
    g.label.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, -100%) scale(${Math.max(0.5, Math.min(1.15, 34 / d))})`;
  }
}
function portalStep() {
  if (portalGo || crOpen) return;
  for (const g of GAME_PORTALS) {
    const dx = me.x - g.P[0], dz = me.z - g.P[1];
    const across = Math.abs(dx * g.dz - dz * g.dx), deep = dx * g.dx + dz * g.dz;   // (inside the ring's circle, within a step of its face)
    if (across < 3.4 && Math.abs(deep) < 1.4 && me.y < g.cy + 2 && me.y > g.hB - 1) {
      portalGo = g;
      VJ.flash = 1; BURST.trip = 1; BURST.hueGo += 0.5; toast(`✨ TELEPORTING TO ${g.name}`);
      try { localStorage.setItem("pw-back", String(GAME_PORTALS.indexOf(g))); sessionStorage.setItem("pw-from-world", "1"); } catch {}
      const url = (location.protocol === "file:" ? "https://pinkmane.site" : "") + g.url;
      setTimeout(() => { location.href = url; }, 1100);
      return;
    }
  }
}
// came back through "◀ PINKMANE WORLD": you stand on the pad of the portal you left through, facing the island
try {
  const b = localStorage.getItem("pw-back"); localStorage.removeItem("pw-back");
  const g = b !== null ? GAME_PORTALS[+b] : null;
  if (g) { me.x = g.B[0] - g.dx * 2; me.z = g.B[1] - g.dz * 2; me.yaw = g.ry; me.y = groundH(me.x, me.z); bobo.x = me.x + 1; bobo.z = me.z; }
} catch {}
on(window, "pageshow", (e) => { if (e.persisted) { portalGo = null; BG.dead = false; if (BG.on && BG.started) bgNext(); } });   // (back button from the game: walk again)

// ---------------------------------------------------------------- THE ARCADE MACHINE (on the corner of the dance floor)
// Walk up to it and press F (or tap its sign): the games open on top of the world, in the site's own PSP player, so you
// never leave. You stay online, and the song on the stage keeps playing while you play.
const ARC = { x: 123.2, z: 25.4, mesh: null, glow: null, open: false, label: null };
function arcadeBuild() {
  const m = new Mesh(), gm = new Mesh(), PUR = [0.32, 0.1, 0.5], DK = [0.07, 0.03, 0.12];
  m.box(T(0, 1.15, 0), 1.3, 2.3, 1.5, PUR, TILE.none, 0, 1);                       // the cabinet (two screens, back to back)
  m.box(T(0, 2.45, 0), 1.4, 0.3, 1.6, DK);
  m.box(T(0, 0.08, 0), 1.5, 0.16, 1.7, DK);
  for (const s of [-1, 1]) {
    m.box(T(0, 1.05, s * 0.9, 0, s * 0.35), 1.2, 0.12, 0.5, DK);                 // control panel
    m.cyl(T(-0.3, 1.16, s * 0.92), 0.03, 0.03, 0.22, 6, [0.8, 0.8, 0.85]); gm.sphere(T(-0.3, 1.3, s * 0.92), 0.08, 0.08, 0.08, 8, 6, [1, 0.2, 0.2], TILE.none, 1.2);
    for (const [bx, c] of [[0.1, [1, 0.85, 0.2]], [0.3, [0.24, 0.9, 0.95]], [0.5, [0.3, 0.95, 0.4]]]) gm.cyl(T(bx - 0.1, 1.13, s * 0.94), 0.06, 0.06, 0.05, 8, c, TILE.none, 1.6);
    gm.box(T(0, 1.75, s * 0.76), 1.0, 0.8, 0.04, [0.24, 0.9, 0.95], TILE.none, 2.2);   // the screen
    gm.box(T(0, 2.45, s * 0.81), 1.2, 0.2, 0.03, [1, 0.27, 0.78], TILE.none, 2.6);     // the lit sign on top
    gm.box(T(-0.25, 1.85, s * 0.785), 0.22, 0.22, 0.03, [1, 0.27, 0.78], TILE.none, 2.4); gm.box(T(0.2, 1.6, s * 0.785), 0.3, 0.14, 0.03, [1, 0.85, 0.2], TILE.none, 2.4);   // little shapes on the screen
  }
  for (const s of [-1, 1]) gm.box(T(s * 0.66, 1.15, 0), 0.03, 2.0, 0.12, [1, 0.27, 0.78], TILE.none, 2);   // side stripes
  ARC.mesh = m.upload(); ARC.glow = gm.upload(); ARC.y = groundH(ARC.x, ARC.z);
  const el = document.createElement("div"); el.className = "arlabel"; el.style.display = "none"; el.textContent = "🕹 ARCADE · PRESS F";
  el.addEventListener("click", () => arcadeOpen(true)); el.addEventListener("pointerdown", (e) => e.stopPropagation());
  $("labels").appendChild(el); ARC.label = el;
  // the game picker
  $("arPick").innerHTML = GAME_PORTALS.map((g, i) => `<button data-g="${i}"><img alt="" loading="lazy" src="${SITE}/previews/${g.pv}.webp"><span>${g.name}</span></button>`).join("");
  $("arPick").addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-g]"); if (b) arcadePlay(GAME_PORTALS[+b.dataset.g]); });
  $("arClose").addEventListener("click", () => arcadeOpen(false));
  $("arcade").addEventListener("click", (e) => { if (e.target.id === "arcade") arcadeOpen(false); });   // (a click on the world around the cabinet)
  $("arBack").addEventListener("click", () => arcadePlay(null));
  // the game inside says "I left the game" (its menu, or GAME MENU in pause): back to the cabinet's own game list
  addEventListener("message", (e) => { const f = $("arFrame"); if (ARC.open && e.source === f.contentWindow && e.data && e.data.pwArcade === "back") arcadePlay(null); });
}
function arcadePlay(g) {
  const f = $("arFrame");
  $("arPick").classList.toggle("hidden", !!g); f.classList.toggle("hidden", !g); $("arBack").classList.toggle("hidden", !g);
  $("arNow").textContent = g ? g.name + " · THE SHOW KEEPS PLAYING" : "PICK A GAME · THE SHOW KEEPS PLAYING";
  if (g) { f.src = SITE + g.url + (g.url.includes("?") ? "&" : "?") + "arcade=1"; setTimeout(() => { try { f.focus(); } catch {} }, 300); } else f.removeAttribute("src");
}
function arcadeOpen(open) {
  if (open === ARC.open) return;
  ARC.open = open; $("arcade").classList.toggle("hidden", !open);
  for (const k in keys) keys[k] = false;
  if (open) { if (document.pointerLockElement) document.exitPointerLock(); arcadePlay(null); me.speed = 0; }
  else { $("arFrame").removeAttribute("src"); }
}
function drawArcade(t) {
  if (!ARC.mesh) arcadeBuild();
  // two machines: by the dance floor, and in the gallery's bottom room
  const spots = [{ x: ARC.x, y: ARC.y, z: ARC.z, ry: 0.5 }, { x: ARC_HALL.x, y: musFloorY(MUS_N - 1), z: ARC_HALL.z, ry: ARC_HALL.ry, hall: true }];
  let near = false, at = null;
  for (const a of spots) {
    const d = Math.hypot(a.x - me.x, a.z - me.z), inHall = inMuseum(me.x, me.z) && me.y < MUS_FL + MUS_WALL;
    if (a.hall ? inHall && musLevel(me.y) === MUS_N - 1 : d < 170) { const M = T(a.x, a.y, a.z, a.ry); draw(ARC.mesh, M); draw(ARC.glow, M, { flat: true }); }
    if (d < 4.2 && Math.abs(me.y - a.y) < 3 && !ARC.open && !crOpen) { near = true; at = a; }
  }
  const s = near ? project([at.x, at.y + 3.2, at.z]) : null;
  ARC.near = near;
  ARC.label.style.display = s ? "block" : "none";
  if (s) { ARC.label.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, -100%)`; ARC.label.textContent = $("pad").parentNode.classList.contains("touch") ? "🕹 TAP TO PLAY THE ARCADE" : "🕹 ARCADE · PRESS F"; }
}

// ---------------------------------------------------------------- PHONE CONTROLS
// Left thumb: the stick (push it all the way = faster). Right thumb: drag the picture to look around, and the buttons.
// They show up by themselves on a touch screen (a phone or tablet, or the first time you touch a touch-screen laptop).
const joy = { x: 0, y: 0, id: null };
const pressKey = (code, down) => dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code }));
function goTouch() {
  const box = $("pad").parentNode;
  if (box.classList.contains("touch")) return;
  box.classList.add("touch");
  $("hint").textContent = "tap to start · left stick walks · drag to look";
  if (!$("net").classList.contains("hidden")) $("net").classList.add("shut");
  $("chat").classList.add("shut");
}
if (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches) goTouch();
on(window, "touchstart", goTouch, { passive: true });
// a touch-screen laptop: the moment you use the mouse again, the phone controls go away and the menu comes back
function goMouse(e) {
  if (e.pointerType !== "mouse") return;
  const box = $("pad").parentNode;
  if (!box.classList.contains("touch")) return;
  box.classList.remove("touch"); $("net").classList.remove("shut"); $("chat").classList.remove("shut"); joy.x = joy.y = 0;
  $("hint").textContent = "click the picture to start";
}
on(window, "pointermove", goMouse);
on(window, "pointerdown", goMouse);
{
  const st = $("stick"), kn = $("knob");
  const moveJoy = (e) => {
    const r = st.getBoundingClientRect(), R = r.width / 2;
    let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R;
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    joy.x = Math.abs(dx) < 0.12 ? 0 : dx; joy.y = Math.abs(dy) < 0.12 ? 0 : dy;
    kn.style.transform = `translate(${dx * R * 0.62}px, ${dy * R * 0.62}px)`;
  };
  const endJoy = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; kn.style.transform = ""; };
  st.addEventListener("pointerdown", (e) => { joy.id = e.pointerId; try { st.setPointerCapture(e.pointerId); } catch {} moveJoy(e); ensureAudio(); actx.resume(); $("hint").classList.add("hidden"); e.preventDefault(); });
  st.addEventListener("pointermove", (e) => { if (e.pointerId === joy.id) moveJoy(e); });
  st.addEventListener("pointerup", endJoy); st.addEventListener("pointercancel", endJoy); st.addEventListener("lostpointercapture", endJoy);
  // buttons you hold (jump / carpet up, carpet down, camera)
  for (const b of document.querySelectorAll("#btns button[data-key]")) {
    const code = b.dataset.key; let held = false;
    const up = () => { if (!held) return; held = false; b.classList.remove("down"); pressKey(code, false); };
    b.addEventListener("pointerdown", (e) => { held = true; b.classList.add("down"); try { b.setPointerCapture(e.pointerId); } catch {} pressKey(code, true); e.preventDefault(); });
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
  }
  const tap = (id, fn) => $(id).addEventListener("click", (e) => { fn(); e.preventDefault(); });
  tap("pDrink", () => drinkPotion());
  tap("pRide", () => { const c = ["Digit2", "Digit4", "Digit1", "Digit1"][ride]; pressKey(c, true); pressKey(c, false); });   // walk → skate → carpet → walk
  tap("pDance", () => { const c = ["Digit7", "Digit8", "Digit9", "Digit0"][emote] || "Digit0"; pressKey(c, true); pressKey(c, false); });
  tap("pHelp", () => { const u = $("ui"); u.classList.remove("hidden"); u.classList.toggle("open"); menuT = 9; });
  tap("pChar", () => openCreator(!crOpen));
  tap("pNet", () => $("net").classList.toggle("shut"));
}
let padRide = -1;
function padStep() {   // the ride button says what you're on, and the carpet (and swimming) get an UP / DOWN pair
  $("pDrink").classList.toggle("hidden", item !== 1);
  const key = ride + (me.swim ? 10 : 0);
  if (key === padRide) return; padRide = key;
  $("pRide").textContent = ["WALK", "SKATE", "HORSE", "CARPET"][ride];
  $("pJump").textContent = ride === 3 || me.swim ? "▲ UP" : "JUMP";
  $("pDown").classList.toggle("hidden", ride !== 3 && !me.swim);
}

// ---------------------------------------------------------------- THE CHARACTER CREATOR (O)
// Pick a part on the left of the panel, then an option or a colour. Your character turns on the spot while you build
// it (drag to spin), and it's saved on this device.
const CR_TABS = [
  { id: "BODY", rows: [["HEAD SHAPE", "head"], ["SKIN", "#skin"]] },
  { id: "FACE", rows: [["EYES", "eyes"], ["MOUTH", "mouth"], ["PUPILS", "#pupil"]] },
  { id: "HAIR", rows: [["STYLE", "hair"], ["COLOUR", "#hairCol"]] },
  { id: "TOP", rows: [["PRINT", "print"], ["SHIRT", "#shirt"]] },
  { id: "BOTTOM", rows: [["PANTS", "pants"], ["PANTS COLOUR", "#pantsCol"], ["SHOES", "#shoes"]] },
  { id: "EXTRAS", rows: [["ACCESSORY", "acc"]] },
  { id: "PET", rows: [["YOUR PET", "pet"]] },
];
let crOpen = false, crTab = "BODY", crAng = 0;
function saveLook(fromAccount) { try { localStorage.setItem("pw-look", lookCode(myLook)); } catch {} if (!fromAccount && typeof accSave === "function") accSave(); }
function setLook(field, value) {
  if (field === "acc" && value === 7 && !(ACC && ACC.user && ACC.user.sc)) { toast(ACC && ACC.enabled ? "🎧 CONNECT SOUNDCLOUD ON THE START SCREEN TO UNLOCK THE HEADPHONES" : "🎧 THE HEADPHONES COME WITH SOUNDCLOUD LOGIN (SOON)"); return; }
  myLook = { ...myLook, [field]: value };
  AV = buildAvatar(myLook, AV);
  saveLook();
  renderCreator();
}
function renderCreator() {
  const tabs = $("crTabs"), body = $("crBody");
  tabs.innerHTML = CR_TABS.map((t) => `<button data-tab="${t.id}" class="${t.id === crTab ? "on" : ""}">${t.id}</button>`).join("");
  const tab = CR_TABS.find((t) => t.id === crTab);
  body.innerHTML = tab.rows.map(([label, f]) => {
    if (f[0] === "#") {
      const k = f.slice(1);
      return `<div class="crl">${label}</div><div class="crs">${SWATCH.map((c) => `<button data-col="${k}:${c}" style="background:#${c}" class="${myLook[k] === c ? "on" : ""}"></button>`).join("")}<input type="color" data-pick="${k}" value="#${myLook[k]}" title="ANY COLOUR"></div>`;
    }
    return `<div class="crl">${label}</div><div class="cro">${LOOK_OPTS[f].map((name, i) => `<button data-opt="${f}:${i}" class="${myLook[f] === i ? "on" : ""}">${name}</button>`).join("")}</div>`;
  }).join("");
}
function openCreator(on) {
  crOpen = on;
  $("cr").classList.toggle("hidden", !on);
  if (on) { crAng = 0; renderCreator(); if (document.pointerLockElement) document.exitPointerLock(); }
}
$("cr").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.tab) { crTab = b.dataset.tab; renderCreator(); }
  else if (b.dataset.opt) { const [f, i] = b.dataset.opt.split(":"); setLook(f, Number(i)); }
  else if (b.dataset.col) { const [f, c] = b.dataset.col.split(":"); setLook(f, c); }
  else if (b.id === "crDone") openCreator(false);
  else if (b.id === "crReset") { myLook = { ...DEFAULT_LOOK }; AV = buildAvatar(myLook, AV); saveLook(); renderCreator(); }
  else if (b.id === "crRandom") {
    const L = {};
    for (const f of LOOK_FIELDS) L[f] = COLOR_FIELDS.has(f) ? SWATCH[Math.floor(Math.random() * SWATCH.length)] : Math.floor(Math.random() * LOOK_OPTS[f].length);
    if (L.acc === 7) L.acc = 0;
    myLook = L; AV = buildAvatar(myLook, AV); saveLook(); renderCreator();
  }
});
$("cr").addEventListener("input", (e) => { const k = e.target.dataset.pick; if (k) setLook(k, e.target.value.slice(1).toLowerCase()); });
$("bChar").onclick = () => openCreator(!crOpen);
function randomLook() {   // a random look out of the free options (nothing you'd have to unlock)
  const L = {};
  for (const f of LOOK_FIELDS) {
    if (COLOR_FIELDS.has(f)) { L[f] = SWATCH[Math.floor(Math.random() * SWATCH.length)]; continue; }
    const free = LOOK_OPTS[f].map((_, i) => i).filter((i) => !PRICES[f + ":" + i]);
    L[f] = free[Math.floor(Math.random() * free.length)];
  }
  if (isPinkmaneLook(L)) L.hairCol = "3ce8f0";
  myLook = L; AV = buildAvatar(myLook, AV); saveLook(); renderCreator();
}

if (firstTime) setTimeout(() => openCreator(true), 300);

const NETAPI = opts.net || null;   // only on pinkmane.site
// ---------------------------------------------------------------- ONLINE: other players in your world (on pinkmane.site)
// The site hands the world a little helper (NETAPI). Going online sends where you are, what you ride, your moves and your
// look ~5 times a second while you move (much less while you stand still), and draws everyone else from theirs.
const players = new Map();
let online = null, netT = 0, netCountT = 0;
let mySong = "";   // my song link for the stage (SoundCloud / YouTube / Spotify), set in the online box
let spawnStage = false;   // came back from a Pink Kart race: you land on the dance floor in front of the stage (or in the chill room, if you won and picked it)
try { const sp = localStorage.getItem("pw-spawn"); spawnStage = sp === "stage" || sp === "chill" ? sp : false; localStorage.removeItem("pw-spawn"); } catch {}
const WORLD_MAX = 15;      // people in one world (PINKMANE always gets in)
const MAX_PLAYERS = 20;
let joining = false, wasBusy = false;
const r2 = (v) => Math.round(v * 100) / 100;
const playerName = (from) => { const i = from.indexOf("~"); return (i >= 0 ? from.slice(i + 1) : "?").slice(0, 12); };
function onPacket(p) {
  if (p.n === "bye") { dropPlayer(p.from); return; }
  if (p.n === "rc") { rcHostPacket(p); return; }
  if (p.n === "rcs") { rcShow(p); return; }
  if (RC && p.n !== "show" && p.n !== "vj" && p.n !== "mods") return;   // (the remote shows no world: it needs no players)
  if (p.n === "show" || p.n === "fin") { onShowPacket(p); return; }
  if (p.n === "venue") { onVenue(p); return; }
  if (p.n === "req") { onReq(p); return; }
  if (p.n === "vj") {
    if (isHostName(p.from) && p.d) verCheck(p.d);
    if (isHostName(p.from) && p.d) applyVj(typeof p.d.shout === "string" ? { shout: p.d.shout, by: "PINKMANE" } : p.d);
    else if (MODS.has(p.from) && p.d) {   // (a mod at the deck: the 4 sliders, FLASH, the effect pads, the weather and shout-outs. Nothing else)
      const who = playerName(p.from), now = performance.now();
      if (typeof p.d.shout === "string") { if (now - (SHOUT.seen.get(p.from) || -1e9) > 18000) { SHOUT.seen.set(p.from, now); applyVj({ shout: p.d.shout, by: who }); } return; }
      if (typeof p.d.fx === "string" && ["flames", "confetti", "fog", "leaves", "bubbles", "flash", "quake"].includes(p.d.fx)) { applyVj({ fx: p.d.fx, by: who }); return; }
      applyVj({ trip: p.d.trip, hue: p.d.hue, warp: p.d.warp, lights: p.d.lights, qk: p.d.qk, flash: p.d.flash, vid: typeof p.d.vid === "boolean" ? p.d.vid : undefined, b8: typeof p.d.b8 === "boolean" ? p.d.b8 : undefined, wx: typeof p.d.wx === "string" ? p.d.wx : undefined });
    }
    return;
  }
  if (p.n === "mods") { if (isHostName(p.from) && p.d && Array.isArray(p.d.ids)) { MODS.clear(); for (const id of p.d.ids.slice(0, 50)) if (typeof id === "string") MODS.add(id.slice(0, 60)); if (!amHost) { CHAT.muted = new Set(Array.isArray(p.d.muted) ? p.d.muted.slice(0, 50).map(String) : []); CHAT.on = p.d.chat !== false;
      if (online && online.name !== "PINKMANE" && Array.isArray(p.d.ban) && p.d.ban.map(String).includes(online.name)) { netLeave(); $("netMsg").textContent = "🚪 PINKMANE REMOVED YOU FROM THE WORLD"; toast("🚪 PINKMANE REMOVED YOU FROM THE WORLD"); }
    } } return; }
  if (p.n === "c") { chatIn(p); return; }
  if (p.n === "fart") { const pl = players.get(p.from); if (pl && performance.now() - (pl.fartAt || 0) > 1500) { pl.fartAt = performance.now(); fartAt(pl.x, pl.y, pl.z, pl.yaw, 1.4); } return; }
  if (p.n === "radio") { if (isHostName(p.from)) onRadio(p.d); return; }
  if (p.n === "kart") { if (isHostName(p.from) && p.d && kartFromNet) kartFromNet(p.d); return; }
  if (p.n !== "s") return;
  const d = p.d;
  if (!d || ![d.x, d.y, d.z, d.a].every((v) => typeof v === "number" && isFinite(v))) return;
  let pl = players.get(p.from);
  if (!pl) {
    if (players.size >= MAX_PLAYERS) return;
    pl = { name: playerName(p.from), x: d.x, y: d.y, z: d.z, yaw: d.a, walk: 0, moving: 0, speed: 0, ride: 0, item: 2, hitK: 0, thitK: 0, lean: 0, emote: 0,
      armL: { buf: gl.createBuffer(), n: 0 }, armR: { buf: gl.createBuffer(), n: 0 }, pet: { x: d.x, z: d.z, y: 0, yaw: 0, walk: 0, sp: 0 }, code: "", av: null, look: null, label: null, slot: players.size };
    players.set(p.from, pl);
  }
  const cl = (v, a) => Math.max(-a, Math.min(a, v));
  pl.tx = cl(d.x, 400); pl.ty = cl(d.y, 200); pl.tz = cl(d.z, 400); pl.ta = d.a;
  if (d.f === 1 && !(pl.flip > 0) && performance.now() - (pl.flipAt || 0) > 700) { pl.flip = 0.001; pl.flipAt = performance.now(); }   // (they kickflipped)
  pl.speed = typeof d.s === "number" ? cl(d.s, 60) : 0;
  pl.ride = [0, 1, 3].includes(d.r) ? d.r : 0;
  pl.deck = d.q === 1 && (isHostName(p.from) || MODS.has(p.from));
  pl.item = [0, 1, 2].includes(d.i) ? d.i : 2;
  pl.emote = [0, 1, 2, 3].includes(d.e % 10) ? d.e % 10 : 0; pl.wave = d.e >= 10;
  pl.thitK = typeof d.h === "number" ? cl(d.h, 1) : 0;
  pl.lean = typeof d.w === "number" ? cl(d.w, 0.5) : 0;
  pl.orb = [1, 2].includes(d.o) ? d.o : 0;
  pl.last = performance.now();
  if (typeof d.k === "string") pl.link = (NETAPI && NETAPI.cleanLink ? NETAPI.cleanLink(d.k) : d.k.slice(0, 300)) || "";
  if (typeof d.l === "string" && d.l !== pl.code) { const L0 = parseLook(d.l), L = L0 && guardLook(L0, isHostName(p.from)); if (L) { pl.code = d.l; pl.look = L; pl.av = buildAvatar(L, pl.av); } }
}
function dropPlayer(id) {
  const pl = players.get(id);
  if (!pl) return;
  if (pl.av) { freeMesh(pl.av.head); freeMesh(pl.av.body); freeMesh(pl.av.leg); }
  gl.deleteBuffer(pl.armL.buf); gl.deleteBuffer(pl.armR.buf);
  if (pl.label) pl.label.remove();
  players.delete(id);
}
let frameNo = 0;
function drawPlayers(t, dt, pulse) {
  const now = performance.now(); frameNo++;
  for (const [id, pl] of players) {
    if (now - pl.last > 15000) { dropPlayer(id); continue; }   // gone quiet: they left
    if (!pl.av) continue;
    const k = Math.min(1, dt * 8);
    if (Math.hypot(pl.tx - pl.x, pl.tz - pl.z) > 30) { pl.x = pl.tx; pl.y = pl.ty; pl.z = pl.tz; }   // they teleported
    if (now - pl.last < 900) { pl.tx += Math.sin(pl.ta) * pl.speed * dt; pl.tz += Math.cos(pl.ta) * pl.speed * dt; }   // (they keep gliding the way they were going between updates)
    pl.x += (pl.tx - pl.x) * k; pl.y += (pl.ty - pl.y) * k; pl.z += (pl.tz - pl.z) * k; pl.yaw = angLerp(pl.yaw, pl.ta, k);
    pl.walk += Math.abs(pl.speed) * dt;
    if (pl.flip > 0) { pl.flip += dt / 0.5; if (pl.flip >= 1) pl.flip = 0; }
    if (pl.fartAt && performance.now() - pl.fartAt < 1000 && Math.random() < dt * 30) fartAt(pl.x, pl.y, pl.z, pl.yaw, 0.25);
    pl.moving = Math.min(1, Math.abs(pl.speed) / 4);
    pl.hitK += (pl.thitK - pl.hitK) * Math.min(1, dt * 10);
    pl.exhale = false;
    if (pl.thitK > 0.5) pl.wasHit = true; else if (pl.wasHit && pl.thitK < 0.05) { pl.wasHit = false; pl.exhale = true; }
    const dist = Math.hypot(pl.x - me.x, pl.z - me.z);
    pl.far = dist > 160;
    if (pl.far) continue;
    { const every = dist < 20 ? 2 : dist < 55 ? 4 : 10; pl.armL.skip = pl.armR.skip = (frameNo + pl.slot) % every !== 0; }
    drawAvatar(pl, t, dt, pulse);
    stepPet(pl.pet, pl.look.pet, { x: pl.x, y: pl.y, z: pl.z, yaw: pl.yaw, ride: pl.ride, lean: pl.lean }, t, dt);
    if (pl.orb) drawOrb(pl.orb, pl.x, pl.y, pl.z, t, pl.x * 0.37);
  }
}
// names over everyone's heads (little labels on top of the picture)
function project(p) {
  const v = M4.mul(PROJ, M4.mul(VIEW, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, p[0], p[1], p[2], 1])).slice(12, 16);
  if (v[3] <= 0.1) return null;
  const nx = v[0] / v[3], ny = v[1] / v[3];
  if (Math.abs(nx) > 1.2 || Math.abs(ny) > 1.2) return null;
  const r = C.getBoundingClientRect(), asp = C.width / C.height;
  let w = r.width, h = r.height;
  if (w / h > asp) w = h * asp; else h = w / asp;
  return [r.left + (r.width - w) / 2 + (nx * 0.5 + 0.5) * w, r.top + (r.height - h) / 2 + (0.5 - ny * 0.5) * h];
}
function updateLabels() {
  portalLabels();   // (the game portals' names; when offline they're updated on their own)
  const box = $("labels");
  for (const pl of players.values()) {
    if (!pl.label) { pl.label = document.createElement("div"); pl.label.className = "plabel"; pl.label.textContent = pl.name; box.appendChild(pl.label); }
    const s = !pl.far && pl.headPos && Math.hypot(pl.x - me.x, pl.z - me.z) < 70 ? project(pl.headPos) : null;
    if (!s) { pl.label.style.display = "none"; continue; }
    pl.label.style.display = "block";
    pl.label.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, -100%)`;
  }
}
// ---- ACCOUNTS (on the site): LOG IN WITH DISCORD keeps your character, nickname and orb on your account, so they're
// the same on every device. It's optional: guests keep everything on their own device like before.
var ACC = { enabled: false, discord: false, soundcloud: false, user: null, t: 0 };   // ("var": other parts may ask about it before this line has run)
function accSave() {   // (a moment after the last change, so a burst of clicks in the creator is one save)
  if (!ACC || !ACC.user) return;
  clearTimeout(ACC.t);
  ACC.t = setTimeout(() => {
    let nick = ""; try { nick = localStorage.getItem("pw-name") || ""; } catch {}
    fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: { look: lookCode(myLook), nick: nick === "PINKMANE" && !ACC.user.owner ? "" : nick, orb: myOrb } }) }).catch(() => {});
  }, 1500);
}
function accShow() {
  const box = $("wAcc"); box.classList.toggle("hidden", !ACC.enabled);
  $("wLogin").classList.toggle("hidden", !!ACC.user || !ACC.discord); $("wLoginSc").classList.toggle("hidden", !!ACC.user || !ACC.soundcloud);
  $("wAccNote").classList.toggle("hidden", !!ACC.user); $("wAccIn").classList.toggle("hidden", !ACC.user);
  if (ACC.user) $("wAccName").textContent = "✔ LOGGED IN: " + ACC.user.name;
  $("wScConnect").classList.toggle("hidden", !ACC.user || !!ACC.user.sc || !ACC.soundcloud);
  $("wScIn").classList.toggle("hidden", !ACC.user || !ACC.user.sc); if (ACC.user && ACC.user.sc) $("wScName").textContent = ACC.user.sc;
}
// Logging in / connecting happens in a NEW TAB (the world keeps running here). When it's done, that tab (/connected)
// tells this one, and the account is loaded again.
function accLoad() {
  fetch("/api/account", { cache: "no-store" }).then((r) => r.json()).then((j) => {
    const was = ACC.user ? ACC.user.name + "|" + (ACC.user.sc || "") : "";
    if (!j.user) ACC.loaded = true;
    ACC.enabled = !!j.enabled; ACC.discord = j.discord === undefined ? !!j.enabled : !!j.discord; ACC.soundcloud = !!j.soundcloud; ACC.user = j.user || null; accShow();
    if (!ACC.user) return;
    const d = j.data;
    if (d && (d.look || d.nick || d.orb)) {   // what's on your account comes onto this device
      const L = typeof d.look === "string" ? parseLook(d.look) : null;
      if (L) { myLook = L; saveLook(true); if (crOpen) renderCreator(); }
      if (d.orb === 1 || d.orb === 2) { myOrb = Math.max(myOrb, d.orb); try { localStorage.setItem("pw-orb", String(myOrb)); } catch {} }
      if (typeof d.nick === "string" && d.nick && !online) { try { localStorage.setItem("pw-name", d.nick); } catch {} if (!$("wName").value) $("wName").value = d.nick; if (!$("netName").value) $("netName").value = d.nick; }
    } else accSave();   // a new account: it gets what this device has
    const now = ACC.user.name + "|" + (ACC.user.sc || "");
    if (ACC.loaded && now !== was) toast(ACC.user.sc && !was.split("|")[1] && was ? "🎧 SOUNDCLOUD CONNECTED · HEADPHONES UNLOCKED (YOUR LOOK > EXTRAS)" : "✔ LOGGED IN · YOUR CHARACTER IS SAVED TO YOUR ACCOUNT");
    ACC.loaded = true;
    try { const u = new URL(location.href); if (u.searchParams.get("login")) { if (u.searchParams.get("login") === "ok") toast("✔ LOGGED IN · YOUR CHARACTER IS SAVED TO YOUR ACCOUNT"); u.searchParams.delete("login"); history.replaceState(null, "", u.pathname + (u.search || "")); } } catch {}
  }).catch(() => {});
}
if (NETAPI && location.protocol !== "file:") {
  accLoad();
  try { const bc = new BroadcastChannel("pinkmane-account"); bc.onmessage = () => accLoad(); on(window, "pagehide", () => bc.close()); } catch {}
  $("wScOff").onclick = () => { fetch("/api/account/soundcloud", { method: "DELETE" }).then(() => { if (ACC.user) ACC.user.sc = null; if (myLook.acc === 7) setLook("acc", 0); accShow(); }).catch(() => {}); };
  try { const lg = new URLSearchParams(location.search).get("login"); if (lg === "sc-connected") setTimeout(() => toast("🎧 SOUNDCLOUD CONNECTED · HEADPHONES UNLOCKED (YOUR LOOK > EXTRA)"), 0); } catch {}
  $("wLogout").onclick = () => { fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act: "logout" }) }).then(() => { ACC.user = null; accShow(); }).catch(() => {}); };
  $("wDelete").onclick = () => {
    if ($("wDelete").dataset.sure !== "1") { $("wDelete").dataset.sure = "1"; $("wDelete").textContent = "SURE? PRESS AGAIN TO DELETE"; setTimeout(() => { $("wDelete").dataset.sure = ""; $("wDelete").textContent = "DELETE MY ACCOUNT"; }, 5000); return; }
    fetch("/api/account", { method: "DELETE" }).then((r) => { if (r.ok) { ACC.user = null; accShow(); $("wMsg").textContent = "ACCOUNT DELETED"; } else $("wMsg").textContent = "COULDN'T DELETE RIGHT NOW, TRY AGAIN"; }).catch(() => {});
  };
}
// ---- CHAT: short messages between everyone online in this world. ENTER opens it.
// Safe for a stream: plain text only, no links, one message every 2 seconds, and PINKMANE can mute a person (click their
// name in the chat) or switch the whole chat off (CHAT: ON/OFF in his panel).
const CHAT = { on: true, muted: new Set(), lastSent: 0, seen: new Map(), dirty: false };
const chatClean = (t) => String(t ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/(https?:\/\/|www\.)\S+|\S+\.(com|net|org|gg|io|ru|xyz|site|tv|me|co)\b\S*/gi, "[link]").replace(/\s+/g, " ").trim().slice(0, 80);
function chatLine(from, name, text, sys) {
  const log = $("chatLog"), row = document.createElement("div");
  if (sys) { const i = document.createElement("i"); i.textContent = text; row.appendChild(i); }
  else {
    const b = document.createElement("b"); b.textContent = (isHostName(from) ? "★ " : "") + name; b.className = isHostName(from) ? "host" : MODS.has(from) ? "mod" : ""; b.dataset.from = from; b.dataset.name = name;
    row.appendChild(b); row.appendChild(document.createTextNode(": " + text));
  }
  log.appendChild(row); while (log.children.length > 30) log.firstChild.remove();
  setTimeout(() => row.classList.add("old"), 14000);
  if ($("chat").classList.contains("shut")) $("chatBtn").classList.add("new");
}
function chatIn(p) {
  if (!online || !CHAT.on || !p.d || typeof p.d.t !== "string" || p.from === online.clientId) return;
  if (CHAT.muted.has(p.from) && !isHostName(p.from)) return;
  const now = performance.now(); if (now - (CHAT.seen.get(p.from) || -1e9) < 1200) return; CHAT.seen.set(p.from, now);   // (nobody can flood it)
  const text = chatClean(p.d.t); if (!text) return;
  chatLine(p.from, playerNameOf(p.from), text);
}
const playerNameOf = (from) => String(from).split("~")[1] || "?";
// /r <link> in the chat: a song request (one in line per person). The link goes only to PINKMANE, never into the chat
function reqSend(raw) {
  const box = $("chatIn"); box.value = "";
  if (!online) return;
  if (!SHOW.req) { chatLine("", "", "REQUESTS ARE CLOSED RIGHT NOW", true); return; }
  const link = NETAPI && NETAPI.cleanLink ? NETAPI.cleanLink(raw) : raw.trim();
  if (!link || !mediaKind(link)) {   // no link: "/r artist - song" -> look it up on YouTube and request the first video
    const q = raw.trim().slice(0, 100);
    if (q.length < 2 || /^https?:|www\./i.test(q)) { chatLine("", "", "/r + A LINK, OR /r ARTIST - SONG", true); return; }
    if (performance.now() - (reqSend.t || 0) < 5000) { chatLine("", "", "🔎 ONE SEARCH EVERY 5 SECONDS", true); return; }
    reqSend.t = performance.now(); chatLine("", "", "🔎 LOOKING FOR " + q.toUpperCase().replace(/[<>]/g, "") + " ON YOUTUBE…", true);
    fetch("/api/yt-search?q=" + encodeURIComponent(q)).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j || !/^[\w-]{11}$/.test(j.id || "")) { chatLine("", "", "🔎 NOTHING FOUND · TRY ANOTHER NAME, OR PASTE A LINK", true); return; }
      chatLine("", "", "🔎 FOUND: " + String(j.title || "").toUpperCase().replace(/[<>]/g, "").slice(0, 60), true);
      reqGo("https://www.youtube.com/watch?v=" + j.id);
    }).catch(() => chatLine("", "", "🔎 THE SEARCH DIDN'T WORK · PASTE A LINK INSTEAD", true));
    return;
  }
  reqGo(link);
}
// PINKMANE'S AUTOPLAY MIX: paste a YouTube mix / playlist link in the panel. A hidden, silent player reads which videos
// are in it; whenever requests are open and nobody is in line, the next one plays for everyone. A request always goes
// first: it starts as soon as the current video ends.
const MIX = { ids: [], i: 0, pl: null };
function mixLook() { const e = $("hMixInfo"); if (!e) return; e.style.display = MIX.ids.length ? "" : "none"; e.textContent = MIX.ids.length ? `📻 AUTOPLAY ON · ${MIX.ids.length} VIDEOS · NEXT: #${(MIX.i % MIX.ids.length) + 1}` : ""; const b = $("hMixGo"); if (b) b.textContent = MIX.ids.length ? "📻 OFF" : "📻 SET"; }
function mixSet(raw) {
  if (MIX.pl) { try { MIX.pl.destroy(); } catch {} MIX.pl = null; }
  MIX.ids = []; MIX.i = 0; mixLook();
  const list = (/[?&]list=([\w-]+)/.exec(raw || "") || [])[1], vid = (/[?&]v=([\w-]{11})/.exec(raw || "") || /youtu\.be\/([\w-]{11})/.exec(raw || "") || [])[1];
  if (!raw) { try { localStorage.removeItem("pw-mix"); } catch {} toast("📻 AUTOPLAY OFF"); return; }
  if (!list) { toast("📻 THAT LINK HAS NO PLAYLIST IN IT (IT NEEDS list=... IN IT)"); return; }
  try { localStorage.setItem("pw-mix", raw); } catch {}
  toast("📻 READING YOUR MIX…");
  const host = document.createElement("div"); host.style.cssText = "position:absolute;left:-9999px;top:0;width:200px;height:120px"; const el = document.createElement("div"); host.appendChild(el); document.body.appendChild(host);
  let tries = 0, done = false;
  const read = () => {
    if (done || !MIX.pl) return;
    let ids = []; try { ids = MIX.pl.getPlaylist() || []; } catch {}
    if (ids.length) { done = true; MIX.ids = ids.filter((x) => /^[\w-]{11}$/.test(x)).slice(0, 200); try { MIX.pl.destroy(); } catch {} MIX.pl = null; host.remove(); mixLook(); toast(`📻 AUTOPLAY ON · ${MIX.ids.length} VIDEOS${SHOW.req ? "" : " · TURN REQUESTS ON TO START"}`); return; }
    if (++tries > 20) { done = true; try { MIX.pl.destroy(); } catch {} MIX.pl = null; host.remove(); toast("📻 COULDN'T READ THAT MIX · TRY A NORMAL PLAYLIST LINK (YOUTUBE HIDES SOME AUTO-MIXES)"); return; }
    setTimeout(read, 500);
  };
  loadScript("https://www.youtube.com/iframe_api").then(() => new Promise((ok) => { const w = () => (window.YT && window.YT.Player ? ok() : setTimeout(w, 100)); w(); })).then(() => {
    MIX.pl = new window.YT.Player(el, { width: 200, height: 120, playerVars: { mute: 1 }, events: { onReady: (e) => { try { e.target.mute(); e.target.cuePlaylist({ listType: "playlist", list, index: 0 }); } catch {} setTimeout(read, 800); }, onError: () => {} } });
  }).catch(() => toast("📻 YOUTUBE DIDN'T LOAD"));
}
function reqGo(link) {
  if (!online || !SHOW.req) return;
  if (amHost) { reqAdd(myId(), "PINKMANE", link); return; }
  online.wire.send("req", { l: link }); chatLine("", "", "🎵 REQUEST SENT · WATCH THE QUEUE (L)", true);
}
function reqAdd(id, name, link) {   // (the host) one per person in line; a new one replaces their old one
  const i = REQ.findIndex((r) => r.id === id || r.name.toUpperCase() === name.toUpperCase());
  if (i >= 0) REQ[i].link = link; else { if (REQ.length >= 30) return; REQ.push({ id, name, link }); }
  if (SHOW.ph === "off") SHOW.ph = "req";
  sendShow();
}
function onReq(p) {
  if (!amHost || !SHOW.req || !p.d || typeof p.d.l !== "string" || CHAT.muted.has(p.from)) return;
  const link = NETAPI && NETAPI.cleanLink ? NETAPI.cleanLink(p.d.l) : null; if (!link) return;
  reqAdd(p.from, playerName(p.from), link);
}
function reqTable() {   // the little queue table (everyone): what's playing, who's next. L hides it
  const el = $("reqList"), want = online && SHOW.req && !REQ_HIDE;
  el.classList.toggle("hidden", !want); if (!want) return;
  const rq = amHost ? REQ.map((r) => ({ name: r.name })) : SHOW.rq;
  const now = SHOW.ph === "song" && SHOW.song ? SHOW.song.name : "";
  const html = `<b>🎵 REQUESTS</b>${now ? `<br><i>▶ NOW: ${now}</i>` : ""}${rq.length ? rq.slice(0, 10).map((r, i) => `<br>${i + 1}. ${r.name}`).join("") + (rq.length > 10 ? `<br>+${rq.length - 10} MORE` : "") : "<br>NOBODY IN LINE YET"}<small>/r + YOUR LINK IN CHAT · L = HIDE</small>`;
  if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
}
function chatSend() {
  { const raw = $("chatIn").value.trim(); if (/^\/r(\s|$)/i.test(raw)) { reqSend(raw.slice(2).trim()); return; } }   // (a song request)
  const box = $("chatIn"), text = chatClean(box.value);
  if (!online || !text) { box.value = ""; return; }
  if (!CHAT.on && !amHost) { chatLine("", "", "PINKMANE TURNED THE CHAT OFF", true); box.value = ""; return; }
  if (CHAT.muted.has(online.clientId)) { chatLine("", "", "YOU'RE MUTED", true); box.value = ""; return; }
  const now = performance.now(); if (now - CHAT.lastSent < 2000) { chatLine("", "", "SLOW DOWN A SECOND", true); return; }
  CHAT.lastSent = now; box.value = "";
  online.wire.send("c", { t: text }); chatLine(online.clientId, online.name, text);
}
$("chatIn").onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") { if ($("chatIn").value.trim()) chatSend(); else $("chatIn").blur(); } if (e.key === "Escape") $("chatIn").blur(); };
$("chatIn").onkeyup = (e) => e.stopPropagation();
$("chatGo").onclick = chatSend;
// quick emoji: with nothing typed it's sent right away; while typing it's added to your message
$("chatEmo").addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("button"); if (!b) return;
  const box = $("chatIn");
  if (!box.value.trim()) { box.value = b.textContent; chatSend(); }
  else { box.value = (box.value + " " + b.textContent).slice(0, 80); box.focus(); }
});
$("chatEmo").addEventListener("pointerdown", (e) => e.stopPropagation());
$("chatBtn").onclick = () => { $("chat").classList.toggle("shut"); $("chatBtn").classList.remove("new"); if (!$("chat").classList.contains("shut")) $("chatIn").focus(); };
$("chatLog").addEventListener("click", (e) => {   // PINKMANE: click a name to mute / unmute that person for everyone
  const b = e.target; if (!amHost || !b || b.tagName !== "B" || !b.dataset.from || isHostName(b.dataset.from)) return;
  const id = b.dataset.from; if (CHAT.muted.has(id)) CHAT.muted.delete(id); else CHAT.muted.add(id);
  CHAT.dirty = true; chatLine("", "", (CHAT.muted.has(id) ? "MUTED " : "UNMUTED ") + b.dataset.name, true);
});
$("hChat").onclick = () => { if (!amHost) return; CHAT.on = !CHAT.on; CHAT.dirty = true; $("hChat").textContent = CHAT.on ? "CHAT: ON" : "CHAT: OFF"; chatLine("", "", CHAT.on ? "CHAT IS ON" : "CHAT IS OFF FOR EVERYONE", true); };
function chatStep() {   // the chat shows only while you're online
  const show = !!online && !joining; $("chat").classList.toggle("hidden", !show); $("chatBtn").classList.toggle("hidden", !show);
  $("chat").classList.toggle("canMute", amHost);
  $("chatIn").placeholder = CHAT.on || amHost ? "ENTER = CHAT" : "CHAT IS OFF";
}
// PINKMANE's mods: he taps a name in his host panel. His device remembers mod names for next time; while they're online
// their (unfakeable) online id is what counts, and he tells everyone every few seconds.
let MOD_NAMES = new Set(), modsT = 0, modsKey = "";
try { MOD_NAMES = new Set(JSON.parse(localStorage.getItem("pw-mods") || "[]")); } catch {}
function modsStep(dt) {
  if (!amHost) return;
  MODS.clear();
  for (const [id, pl] of players) if (MOD_NAMES.has(pl.name)) MODS.add(id);
  const key = [...MODS].sort().join(","), names = [...players.values()].map((p) => p.name).sort().join(",") + "|" + [...BAN].join(",");
  modsT += dt;
  if (key !== modsKey || modsT > 5 || CHAT.dirty) { CHAT.dirty = false; modsT = 0; online.wire.send("mods", { ids: [...MODS], muted: [...CHAT.muted], chat: CHAT.on, ban: [...BAN] }, { latest: true }); }
  if (key + names !== $("hMods").dataset.k) {   // redraw the list
    $("hMods").dataset.k = key + names;
    const list = [...players.values()].map((p) => p.name).filter((n, i, a) => n !== "PINKMANE" && a.indexOf(n) === i);
    $("hMods").innerHTML = (list.length ? list.map((n) => `<span style="display:inline-flex"><button data-mod="${n}" class="${MOD_NAMES.has(n) ? "mod" : ""}">${MOD_NAMES.has(n) ? "★ " : ""}${n}</button><button data-kick="${n}" title="kick ${n} out of the world" style="background:#7a1030;color:#fff">✕</button></span>`).join("") : "<i>NOBODY ELSE ONLINE YET</i>")
      + [...BAN].map((n) => `<button data-unban="${n}" title="let ${n} come back" style="opacity:0.7">↩ ${n} (KICKED)</button>`).join("");
  }
  modsKey = key;
}
// KICK: PINKMANE's ✕ next to a name (tap twice). The name goes on a list that everyone's page gets every few seconds:
// that player's page leaves by itself, and can't come back in until PINKMANE taps "↩ NAME (KICKED)".
const BAN = new Set((() => { try { return JSON.parse(sessionStorage.getItem("pw-ban") || "[]"); } catch { return []; } })());
const banSave = () => { try { sessionStorage.setItem("pw-ban", JSON.stringify([...BAN])); } catch {} $("hMods").dataset.k = ""; CHAT.dirty = true; };
$("hMods").addEventListener("click", (e) => {
  if (!amHost) return;
  const kb = e.target && e.target.dataset && e.target.dataset.kick, ub = e.target && e.target.dataset && e.target.dataset.unban;
  if (ub) { BAN.delete(ub); banSave(); toast("↩ " + ub + " CAN COME BACK"); return; }
  if (kb) {
    if (e.target.dataset.sure !== "1") { e.target.dataset.sure = "1"; e.target.textContent = "KICK?"; setTimeout(() => { if (e.target.isConnected) { e.target.dataset.sure = ""; e.target.textContent = "✕"; } }, 3000); return; }
    BAN.add(kb); MOD_NAMES.delete(kb); banSave(); toast("🚪 " + kb + " WAS KICKED"); return;
  }
  const n = e.target && e.target.dataset && e.target.dataset.mod; if (!n) return;
  if (MOD_NAMES.has(n)) MOD_NAMES.delete(n); else MOD_NAMES.add(n);
  try { localStorage.setItem("pw-mods", JSON.stringify([...MOD_NAMES])); } catch {}
  $("hMods").dataset.k = "";
});
function netStep(dt) {
  if (!online) return;
  modsStep(dt);
  netT += dt; netCountT += dt;
  if (joining) return;
  // ~2 updates a second while you move (everyone glides smoothly in between), one every 3 s while you stand still
  const busy = Math.abs(me.speed) > 0.3 || Math.abs(me.vy) > 0.01 || hitK > 0.01 || (ride === 3 && (keys.Space || keys.KeyC));
  if (netT >= (busy ? 0.6 : 3) || (wasBusy && !busy && netT > 0.15)) {
    netT = 0; wasBusy = busy;
    online.wire.send("s", { x: r2(me.x), y: r2(me.y), z: r2(me.z), a: r2(me.yaw), s: r2(me.speed), r: ride, i: item, e: emote + (waveT > 0 ? 10 : 0), h: r2(hitK), w: r2(me.lean), f: me.flip > 0 ? 1 : 0, l: AV.code, k: mySong, o: myOrb, q: deckOn ? 1 : 0 }, { latest: true });
  }
  if (netCountT > 1) { netCountT = 0; $("netWho").textContent = `● ${online.room === "PUBLIC" ? "PUBLIC WORLD" : "ROOM " + online.room} · ${players.size + 1} HERE`; }
}
function netLeave() {
  if (!online) return;
  try { online.wire.send("bye", {}); } catch {}
  const w = online.wire; setTimeout(() => w.close(), 300);
  online = null; amHost = false; SHOW.ph = "off"; enterPhase(); showHostPanel();
  for (const id of [...players.keys()]) dropPlayer(id);
  $("netForm").classList.remove("hidden");
  $("netLive").classList.add("hidden");
}
async function netGo() {
  const msg = $("netMsg"), name = $("netName").value.trim().toUpperCase();
  const room = $("netRoom").value.trim().toUpperCase(), owner = $("netOwner").value.trim();
  if (!name) { msg.textContent = "TYPE A NAME"; return; }
  msg.textContent = "CONNECTING...";
  try {
    const c = await NETAPI.connect({ name, room, owner });
    try { localStorage.setItem("pw-name", name); } catch {}
    accSave();
    if (RC) {   // the remote: must be PINKMANE (the site checked the owner code); it only ever sends "rc" (and "bye")
      if (c.name !== "PINKMANE") { try { c.wire.close(); } catch {} msg.textContent = "THE REMOTE IS ONLY FOR PINKMANE · TYPE YOUR OWNER CODE"; return; }
      const send0 = c.wire.send.bind(c.wire); c.wire.send = (n, d, o) => { if (n === "rc" || n === "bye") send0(n, d, o); };
      online = c; amHost = false; c.wire.onPacket = onPacket; c.wire.onStatus = (live) => (msg.textContent = live ? "" : "RECONNECTING...");
      showHostPanel(); msg.textContent = ""; rcSend([]);
      $("netForm").classList.add("hidden"); $("netLive").classList.remove("hidden");
      return;
    }
    online = c;
    amHost = c.name === "PINKMANE";
    earnOrb();
    if (amHost) { try { localStorage.setItem("pw-show-room", c.room); } catch {} }
    showHostPanel();
    c.wire.onPacket = onPacket;
    c.wire.onStatus = (live) => (msg.textContent = live ? "" : "RECONNECTING...");
    netT = 99; netCountT = 99;
    if (!amHost) {   // is there room? listen for a moment and count who's here
      joining = true; msg.textContent = "FINDING YOU A SPOT...";
      await new Promise((ok) => setTimeout(ok, 3400));
      joining = false;
      if (!online) return;
      if (players.size >= WORLD_MAX) { netLeave(); msg.textContent = `THE WORLD IS FULL (${WORLD_MAX}/${WORLD_MAX}) · SORRY! TRY AGAIN IN A BIT`; return; }
      try { sessionStorage.setItem("pw-in", "1"); } catch {}
      if (spawnStage === "chill") { spawnStage = false; placeChillSeat(); toast("🛋 IN THE CHILL ROOM · YOUR SONG PLAYS HERE"); }
      else if (spawnStage) { spawnStage = false; placeCrowd(); toast("🎤 BACK AT THE STAGE"); }
    }
    msg.textContent = "";
    $("netForm").classList.add("hidden");
    $("netLive").classList.remove("hidden");
  } catch (e) { msg.textContent = (e && e.message) || "COULDN'T CONNECT"; }
}
if (NETAPI) {
  $("net").classList.remove("hidden");
  // the welcome screen: pick a nickname (+ your song) and you're in. PINKMANE also needs his owner code: that's typed in the ONLINE box.
  {
    const W = $("welcome"), wn = $("wName"), wm = $("wMsg");
    try { wn.value = localStorage.getItem("pw-name") || ""; } catch {}
    let back = false;
    // (pw-return: you pressed BACK TO PINKMANE WORLD in a game, also when that game was in another tab)
    try { back = (sessionStorage.getItem("pw-in") === "1" || localStorage.getItem("pw-return") === "1") && !!wn.value && wn.value !== "PINKMANE"; localStorage.removeItem("pw-return"); } catch {}
    if (back) {   // you were in a moment ago (a game portal, a refresh): straight back in under the same nickname
      $("netName").value = wn.value;
      setTimeout(() => {   // (once the whole world has started up)
        toast(`WELCOME BACK, ${wn.value}`);
        netGo().then(() => { if (!online) { W.classList.remove("hidden"); wm.textContent = $("netMsg").textContent || "COULDN'T CONNECT · TRY AGAIN"; } });
      }, 0);
    } else W.classList.remove("hidden");
    setTimeout(() => { if (!crOpen && !back) wn.focus(); }, 400);
    const go = async () => {
      const name = wn.value.trim().toUpperCase();
      if (!name) { wm.textContent = "TYPE A NICKNAME FIRST"; wn.focus(); return; }
      $("netName").value = name; $("netName").dispatchEvent(new Event("input", { bubbles: true }));
      if (name === "PINKMANE" && !(ACC && ACC.user && ACC.user.owner)) {   // (logged in with PINKMANE's Discord: no code needed) PINKMANE: the owner code goes in the ONLINE box, then GO ONLINE (that unlocks the skate, horse, DJ deck, trip, host panel...)
        W.classList.add("hidden"); $("net").classList.remove("shut"); $("netOwner").focus();
        $("netMsg").textContent = "PINKMANE: TYPE YOUR OWNER CODE HERE, THEN GO ONLINE. THAT UNLOCKS ALL YOUR CONTROLS."; return;
      }
      wm.textContent = "ENTERING..."; $("wGo").disabled = true;
      await netGo();
      $("wGo").disabled = false;
      if (online) W.classList.add("hidden"); else wm.textContent = $("netMsg").textContent || "COULDN'T CONNECT · TRY AGAIN";
    };
    $("wGo").onclick = go;
    for (const el of [wn]) el.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") go(); };
    $("wSolo").onclick = () => W.classList.add("hidden");
  }
  if (firstTime) randomLook();   // (new here: you start with your own random look, not PINKMANE's)
  $("pNet").classList.remove("hidden");
  if ($("pad").parentNode.classList.contains("touch")) $("net").classList.add("shut");   // (on phones it opens with the 🌐 button)
  try { $("netName").value = localStorage.getItem("pw-name") || ""; } catch {}
  const nm = $("netName");
  const ownerBox = () => $("netOwner").classList.toggle("hidden", !nm.value.toUpperCase().replace(/[^A-Z]/g, "").includes("PINKMANE"));
  nm.addEventListener("input", ownerBox); ownerBox();
  $("netGo").onclick = netGo;
  $("netLeave").onclick = () => { try { sessionStorage.removeItem("pw-in"); } catch {} netLeave(); };
  const songBox = $("netSong"), setSong = () => { const c = songBox.value.trim() ? (NETAPI.cleanLink ? NETAPI.cleanLink(songBox.value) : songBox.value.trim()) : ""; mySong = c || ""; $("netSongMsg").textContent = songBox.value.trim() && !c ? "THAT ISN'T A SOUNDCLOUD, YOUTUBE OR SPOTIFY LINK" : mySong ? "✓ YOUR SONG IS IN" : ""; try { localStorage.setItem("pw-song", songBox.value.trim()); } catch {} };
  try { songBox.value = localStorage.getItem("pw-song") || ""; } catch {}
  let fixT = 0;
  const fixShort = () => {   // a short SoundCloud link (the app's share button, also for PRIVATE songs): the site opens it and gives back the full link
    clearTimeout(fixT);
    fixT = setTimeout(() => {
      const v = songBox.value.trim(); if (!/on\.soundcloud\.com\//i.test(v)) return;
      $("netSongMsg").textContent = "⏳ OPENING YOUR SOUNDCLOUD LINK...";
      fetch("/api/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ link: v }) }).then((r) => r.json()).then((j) => {
        if (songBox.value.trim() !== v) return;
        if (j && typeof j.link === "string") { songBox.value = j.link; setSong(); } else $("netSongMsg").textContent = "COULDN'T OPEN THAT SOUNDCLOUD LINK · TRY THE FULL LINK";
      }).catch(() => {});
    }, 500);
  };
  songBox.addEventListener("input", () => { setSong(); fixShort(); }); setSong(); fixShort();
  on(window, "pagehide", netLeave);
}

// ---------------------------------------------------------------- THE SHOW (online, run by PINKMANE)
// The host (whoever is online as PINKMANE, which needs the owner code) runs it. Round and round:
//   RACE COUNTDOWN (10 s) -> RACE (carpets through the 10 rings, up to 100 s) -> RESULTS (7 s)
//   -> the TOP 2's songs play in order on the stage (everyone is put on the dance floor, the winner on stage) -> next race.
// The host's screen decides everything and tells everyone else ("show"); racers report their finish ("fin").
// Everyone's clock is matched to the host's, so the songs play at the same spot for everyone.
// ---- VJ: PINKMANE plays with everyone's picture live (the host's sliders, or TouchDesigner sending "vj" messages)
//   trip 0..1 (everyone trips), hue 0..1 (shift all colours), warp 0..1 (the picture melts), lights 0..1 (spotlights
//   brighter and faster), flash (a pink-white flash), beat 0..1 (the music's level from TouchDesigner: everything pulses to it)
const VJ = { skyV: -1, visL: -1, visR: -1, qk: 0.3, b8: true, sky: "", trip: 0, hue: 0, warp: 0, lights: 0.5, flash: 0, beat: 0, beatT: 0, on: false, vid: true, stage: "#7df9ff" };   // stage = the stage colour ("#rrggbb", or "rainbow")
const VJS = { trip: 0, hue: 0, warp: 0, lights: 0.5 };   // smoothed, so changes glide
let lightT = 0;
// chat / winner effects: short bursts on top of the VJ that fade by themselves
const BURST = { trip: 0, warp: 0, hue: 0, hueGo: 0 };
let toastT = 0;
function toast(txt) { const el = $("toast"); el.textContent = txt; el.classList.add("on"); toastT = performance.now(); }
function burst(fx, by) {
  const who = typeof by === "string" ? by.replace(/[^A-Za-z0-9_]/g, "").slice(0, 25) : "";
  if (fx === "trip") { BURST.trip = 1; VJ.flash = Math.max(VJ.flash, 0.5); }
  else if (fx === "melt") BURST.warp = 1;
  else if (fx === "color") BURST.hueGo += 0.33;
  else if (fx === "flash") VJ.flash = 1;
  else if (fx === "quake") { QUAKE_T = performance.now(); const q = $("quake"); q.classList.remove("on"); q.style.setProperty("--qk", VJ.qk.toFixed(2)); void q.offsetWidth; if (VJ.qk > 0.02) q.classList.add("on"); if (who) toast(`💥 ${who} DROPPED A BASSQUAKE`); return; }
  else if (["flames", "confetti", "fog", "leaves", "bubbles"].includes(fx)) { FXQ.push({ k: fx, until: performance.now() + (fx === "fog" ? 7000 : 4500) }); if (who) toast({ flames: `🔥 ${who} SET THE STAGE ON FIRE`, confetti: `🎉 ${who} DROPPED CONFETTI`, fog: `💨 ${who} TURNED ON THE FOG`, leaves: `🍃 ${who} MADE IT RAIN LEAVES`, bubbles: `🫧 ${who} BLEW BUBBLES` }[fx]); return; }
  else if (fx === "win") { VJ.flash = Math.max(VJ.flash, 0.35); BURST.trip = Math.max(BURST.trip, 0.6); BURST.hueGo += 0.2; }   // (a soft glow, not a hard flash)
  else return;
  if (who) toast({ trip: `🍄 ${who} TRIPPED THE WORLD`, melt: `🫠 ${who} MELTED EVERYTHING`, color: `🌈 ${who} FLIPPED THE COLOURS`, flash: `⚡ ${who} FLASHED`, win: "" }[fx] || "");
}
function burstStep(dt) {
  BURST.trip = Math.max(0, BURST.trip - dt / 8); BURST.warp = Math.max(0, BURST.warp - dt / 6);
  // a colour swirl (teleport, a win, the COLOUR button) spins the colours round, then they come BACK to normal by themselves
  // (before, the swirl just stopped wherever it ended: after a teleport the world stayed with its colours flipped)
  if (BURST.hueGo > 0.0005) { const g = Math.min(BURST.hueGo, dt * 0.25); BURST.hue = (BURST.hue + g) % 1; BURST.hueGo -= g; BURST.hold = 1.5; }
  else if ((BURST.hold = Math.max(0, (BURST.hold || 0) - dt)) <= 0 && BURST.hue > 0) { BURST.hue += dt * 0.3; if (BURST.hue >= 1) BURST.hue = 0; }   // (on round to 1 = back to the real colours)
  if (toastT && performance.now() - toastT > 3500) { $("toast").classList.remove("on"); toastT = 0; }
}
// DJ DECK EFFECTS, WEATHER, SHOUT-OUTS: sent by PINKMANE or a mod from the deck's pads, seen by everyone
const FXQ = [];   // effects running now: { k, until }
let QUAKE_T = -1e9;   // BASSQUAKE: the screen shakes and its corners thump (2.5 s)
const quakeK = () => { const a = (performance.now() - QUAKE_T) / 2500; return a < 0 || a > 1 ? 0 : (1 - a) * (0.55 + 0.45 * Math.abs(Math.sin(a * Math.PI * 9))); };
let WX = "", wxT = 0, wxBolt = 0;   // the weather ("" / rain / snow / storm)
function padFxStep(dt) {   // (the deck's effect pads + weather; was called fxStep too, which stopped the visuals' own clock)
  const now = performance.now(), R = (a) => (Math.random() - 0.5) * a, cx = camPos[0], cy = camPos[1], cz = camPos[2];
  const indoors = inMuseum(cx, cz, 1) && cy < MUS_FL + MUS_WALL + 1;
  for (let i = FXQ.length - 1; i >= 0; i--) {
    const f = FXQ[i]; if (now > f.until) { FXQ.splice(i, 1); continue; }
    const n = Math.random() < dt * 60 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      if (f.k === "flames") {   // from the front of the stage if you're near it, otherwise in a ring round you
        const near = Math.hypot(cx - 140, cz - 15) < 70, x = near ? 137 + R(1) : cx + Math.cos(Math.random() * 6.28) * 9, z = near ? 15 + R(16) : cz + Math.sin(Math.random() * 6.28) * 9, y = near ? 2.3 : groundH(x, z);
        const h = Math.random(); puffs.push({ p: [x, y, z], v: [R(0.6), 4 + Math.random() * 4, R(0.6)], life: 0.7 + Math.random() * 0.5, s: 0.35, g: 0.9, a: 0.95, col: h < 0.3 ? [1.6, 1.4, 0.5] : h < 0.7 ? [1.6, 0.6, 0.1] : [1.5, 0.25, 0.5] });
      } else if (f.k === "confetti") {
        const C = [[1.4, 0.3, 1.2], [0.3, 1.3, 1.4], [1.4, 1.2, 0.3], [0.5, 1.4, 0.5], [1.4, 0.5, 0.3]];
        puffs.push({ p: [cx + R(26), cy + 7 + Math.random() * 4, cz + R(26)], v: [R(1.2), -2.2 - Math.random(), R(1.2)], life: 4.5, s: 0.18, g: 0, a: 1, col: C[Math.floor(Math.random() * 5)] });
      } else if (f.k === "fog") {
        const x = cx + R(30), z = cz + R(30), y = indoors ? musFloorY(musLevel(cy - 1.5)) : groundH(x, z);
        if (Math.random() < 0.5) puffs.push({ p: [x, y + 0.3, z], v: [R(0.4), 0.15, R(0.4)], life: 6, s: 1.4, g: 0.5, a: 0.28, col: [0.85, 0.82, 0.95] });
      } else if (f.k === "leaves") {
        puffs.push({ p: [cx + R(24), cy + 7 + Math.random() * 4, cz + R(24)], v: [R(1.6), -1.6 - Math.random() * 0.8, R(1.6)], life: 5, s: 0.24, g: 0, a: 1, col: Math.random() < 0.7 ? [0.35, 1.2, 0.3] : [0.2, 0.8, 0.2] });
      } else if (f.k === "bubbles") {
        puffs.push({ p: [cx + R(16), cy - 1.4, cz + R(16)], v: [R(0.6), 0.9 + Math.random() * 0.8, R(0.6)], life: 5, s: 0.18 + Math.random() * 0.2, g: 0.04, a: 0.45, col: [0.7, 1.2, 1.4] });
      }
    }
  }
  if (WX && !indoors) {   // the weather, round wherever you are (not inside the gallery)
    const rate = WX === "snow" ? 70 : 120;
    for (let k = 0; k < rate * dt; k++) {
      if (WX === "snow") puffs.push({ p: [cx + R(40), cy + 9 + Math.random() * 6, cz + R(40)], v: [R(0.8), -1.3 - Math.random() * 0.6, R(0.8)], life: 9, s: 0.13, g: 0, a: 0.95, col: [1.2, 1.2, 1.3] });
      else puffs.push({ p: [cx + R(36), cy + 10 + Math.random() * 6, cz + R(36)], v: [0.4, -18 - Math.random() * 6, 0.2], life: 0.9, s: 0.075, g: 0, a: 0.85, col: WX === "storm" ? [0.75, 0.8, 1.2] : [1.4, 0.45, 1.1] });
    }
    if (WX === "storm" && now > wxBolt) { wxBolt = now + 3500 + Math.random() * 6000; VJ.flash = Math.max(VJ.flash, 0.55); setTimeout(() => (VJ.flash = Math.max(VJ.flash, 0.35)), 140); }   // lightning
  }
  if (amHost && online && WX && now - wxT > 12000) { wxT = now; online.wire.send("vj", { wx: WX }); }   // (people who come in later get the weather too)
}
// SHOUT-OUTS: a short message that flies across everyone's screen. Max 40 letters, links taken out, one per 20 seconds each
const SHOUT = { seen: new Map(), mine: 0 };
function shoutShow(text, who) {
  const el = document.createElement("div"); el.className = "shoutFly"; el.textContent = `📣 ${who}: ${text}`;
  el.style.top = (14 + Math.random() * 30) + "%";
  $("shoutLayer").appendChild(el); setTimeout(() => el.remove(), 8200);
}
function shoutAsk() {
  const b = $("shoutBox"); b.classList.remove("hidden");
  const inp = b.querySelector("input"); inp.value = ""; setTimeout(() => inp.focus(), 30);
}
function shoutSend() {
  const b = $("shoutBox"), inp = b.querySelector("input");
  const text = chatClean(inp.value).toUpperCase().slice(0, 40); b.classList.add("hidden");
  if (!text || !(deckOn && canDeck())) return;
  if (performance.now() - SHOUT.mine < 20000) { toast("📣 ONE SHOUT-OUT EVERY 20 SECONDS"); return; }
  SHOUT.mine = performance.now();
  vjSend({ shout: text });
}
function applyVj(d) {
  if (d && typeof d.shout === "string") { const t = chatClean(d.shout).toUpperCase().slice(0, 40); if (t) shoutShow(t, String(d.by || (online ? online.name : "PINKMANE")).replace(/[^A-Z0-9 _.\-]/gi, "").slice(0, 12)); return; }
  if (d && typeof d.wx === "string" && ["", "rain", "snow", "storm"].includes(d.wx)) WX = d.wx;
  if (d && typeof d.fx === "string") { burst(d.fx, d.by); return; }
  const n = (v) => (typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(1, v)) : null);
  { const v = n(d.qk); if (v !== null) VJ.qk = v; }
  for (const k of ["trip", "hue", "warp", "lights"]) { const v = n(d[k]); if (v !== null) { VJ[k] = v; for (const pre of ["vj", "dk"]) { const el = $(pre + { trip: "Trip", hue: "Hue", warp: "Warp", lights: "Lights" }[k]); if (el && document.activeElement !== el) el.value = v; } } }
  if (d.flash) VJ.flash = 1;
  if (typeof d.vid === "boolean") VJ.vid = d.vid;
  if (typeof d.b8 === "boolean") VJ.b8 = d.b8;
  if (d.h8) on808(false);
  const b = n(d.beat); if (b !== null) { VJ.beat = b; VJ.beatT = performance.now(); }
  if (typeof d.vis === "number") setVis(d.vis);
  for (const k of ["visL", "visR", "skyV"]) if (typeof d[k] === "number" && Number.isInteger(d[k])) VJ[k] = d[k] >= 0 && d[k] < VISUALS.length ? d[k] : -1;
  if (typeof d.stage === "string" && /^(#[0-9a-f]{6}|rainbow)$/i.test(d.stage)) { VJ.stage = d.stage.toLowerCase(); const el = $("vjStage"); if (el && VJ.stage[0] === "#") el.value = VJ.stage; }
  if (typeof d.sky === "string" && /^(#[0-9a-f]{6}|rainbow|)$/i.test(d.sky)) { VJ.sky = d.sky.toLowerCase(); const el = $("vjSky"); if (el && VJ.sky[0] === "#") el.value = VJ.sky; }
  VJ.on = true;
}
// the sky colour this frame: [r, g, b, how much] (nothing = the sky's own colours)
function skyTint(t) {
  const v = VJ.sky; if (!v) return [0, 0, 0, 0];
  if (v === "rainbow") return [...hsv((t * 0.04) % 1), 0.85];
  return [...[1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255), 0.85];
}
// ---- THE 808 / BASS DETECTOR: the same recipe as PINKMANE's FL Studio plugin (BonkTest, the "808" role)
// 1) keep only the lows (under 150 Hz) and watch for them suddenly getting 2x louder (a note after silence), or
// 2) a fresh punch (150-800 Hz) 2.5x louder than a moment ago while the bass keeps going (a new 808 note).
// After a hit it ignores everything for 0.12 s. Each hit gives one soft "B808" kick that fades in about 0.3 s:
// the picture melts a little, the players bounce, the disco floor ripples, the flames jump. No flashing.
const B808 = { k: 0, node: null, stream: null, sent: 0 };
function on808(mine) {
  if (!VJ.b8) return;
  if (!PSET.calm) B808.k = 1;
  if (mine && amHost && online) online.wire.send("vj", { h8: 1 });   // (PINKMANE's tab hears it and tells everyone)
}
function make808(sr) {
  const tp = Math.PI * 2, D = { lp: 0, fast: 0, slow: 0, plp: 0, pf: 0, ps: 0, hs: [0, 0, 0, 0], since: 1e9 };
  const lpC = 1 - Math.exp(-tp * 150 / sr), fastR = Math.exp(-1 / (0.03 * sr)), slowC = 1 - Math.exp(-1 / (0.05 * sr));
  const w = tp * 150 / sr, al = Math.sin(w) / (2 * 0.7071), co = Math.cos(w), a0 = 1 + al;
  const b0 = (1 + co) * 0.5 / a0, b1 = -(1 + co) / a0, b2 = (1 + co) * 0.5 / a0, a1 = -2 * co / a0, a2 = (1 - al) / a0;
  const plpC = 1 - Math.exp(-tp * 800 / sr), pR = Math.exp(-1 / (0.02 * sr)), psC = 1 - Math.exp(-1 / (0.08 * sr)), hold = 0.12 * sr;
  return (L, R) => {
    let hit = false;
    for (let i = 0; i < L.length; i++) {
      const m = R ? 0.5 * (L[i] + R[i]) : L[i];
      D.lp += lpC * (m - D.lp); D.fast = Math.max(Math.abs(D.lp), D.fast * fastR); D.slow += slowC * (D.fast - D.slow);
      const h = D.hs, h1 = b0 * m + h[0]; h[0] = b1 * m - a1 * h1 + h[1]; h[1] = b2 * m - a2 * h1;
      const h2 = b0 * h1 + h[2]; h[2] = b1 * h1 - a1 * h2 + h[3]; h[3] = b2 * h1 - a2 * h2;
      D.plp += plpC * (h2 - D.plp); D.pf = Math.max(Math.abs(D.plp), D.pf * pR); D.ps += psC * (D.pf - D.ps);
      if (D.since <= hold) D.since++;
      if (D.fast > 0.05 && (D.fast > D.slow * 2 || (D.pf > D.fast * 0.04 && D.pf > D.ps * 2.5)) && D.since > hold) { D.since = 0; hit = true; }
    }
    return hit;
  };
}
// feeds a sound into the detector (it is only listened to, never played out again)
function listen808(srcNode) {
  ensureAudio();
  const sp = actx.createScriptProcessor(1024, 2, 1), det = make808(actx.sampleRate), mute = actx.createGain(); mute.gain.value = 0;
  sp.onaudioprocess = (e) => { const ib = e.inputBuffer; if (det(ib.getChannelData(0), ib.numberOfChannels > 1 ? ib.getChannelData(1) : null)) on808(true); };
  srcNode.connect(sp); sp.connect(mute); mute.connect(actx.destination);
  return sp;
}
// PINKMANE's button: the browser can't listen INSIDE a YouTube / SoundCloud player, so his tab shares its own sound with
// itself (Chrome asks: pick "this tab" and tick "share tab audio"). His tab finds the 808s and sends them to everyone.
async function b8Listen() {
  if (B808.stream) { B808.stream.getTracks().forEach((t) => t.stop()); B808.stream = null; try { B808.node && B808.node.disconnect(); } catch {} B808.node = null; b8Look(); return; }
  try {
    ensureAudio(); actx.resume();
    const srcSel = $("b8Src"), dev = srcSel ? srcSel.value : "tab";
    if (dev !== "tab") {   // an audio input (Windows "Stereo Mix", VB-Cable, your interface's loopback...): no screen sharing, nothing shows on stream
      const st = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev === "pick" ? undefined : { exact: dev }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (dev === "pick") { st.getTracks().forEach((t) => t.stop()); await b8Devices(); toast("🎚 PICK YOUR INPUT IN THE LIST, THEN PRESS THE BUTTON AGAIN"); return; }
      B808.stream = st; B808.node = listen808(actx.createMediaStreamSource(st));
      st.getAudioTracks()[0].onended = () => { B808.stream = null; B808.node = null; b8Look(); };
      try { localStorage.setItem("pw-b8src", dev); } catch {}
      toast("🎧 LISTENING · THE 808s BEND EVERYONE'S SCREEN"); b8Look(); return;
    }
    const st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, preferCurrentTab: true, selfBrowserSurface: "include", systemAudio: "include" });
    st.getVideoTracks().forEach((t) => t.stop());
    if (!st.getAudioTracks().length) { toast("🎧 NO SOUND SHARED · TICK \"SHARE TAB AUDIO\" AND TRY AGAIN"); return; }
    B808.stream = st; B808.node = listen808(actx.createMediaStreamSource(st));
    st.getAudioTracks()[0].onended = () => { B808.stream = null; B808.node = null; b8Look(); };
    toast("🎧 LISTENING · THE 808s BEND EVERYONE'S SCREEN"); b8Look();
  } catch { toast("🎧 THE MUSIC WASN'T SHARED"); }
}
// fills the list with this computer's audio inputs (names only show after the browser has asked once)
async function b8Devices() {
  const sel = $("b8Src"); if (!sel || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput" && d.deviceId && d.deviceId !== "default" && d.deviceId !== "communications");
  if (!list.length || !list[0].label) return;
  let keep = sel.value; try { keep = localStorage.getItem("pw-b8src") || keep; } catch {}
  sel.innerHTML = `<option value="tab">📺 SHARE THIS TAB'S SOUND</option>` + list.map((d) => `<option value="${d.deviceId.replace(/"/g, "")}">🎚 ${d.label.replace(/[<>&]/g, "").slice(0, 48)}</option>`).join("");
  const mix = list.find((d) => /stereo mix|what u hear|cable output|loopback|blackhole|voicemeeter/i.test(d.label));
  sel.value = [...sel.options].some((o) => o.value === keep) ? keep : mix ? mix.deviceId : "tab";
}
try { if (localStorage.getItem("pw-b8src")) setTimeout(() => b8Devices().catch(() => {}), 3000); } catch {}
function b8Look() { const b = $("b8Listen"); if (b) { b.textContent = B808.stream ? "🎧 808 FX: LISTENING · STOP" : "🎧 808 FX: HEAR THE MUSIC"; b.classList.toggle("on", !!B808.stream); } }
function vjStep(dt) {
  burstStep(dt); padFxStep(dt); B808.k = Math.max(0, B808.k - dt * 3.2);
  for (const k of ["trip", "hue", "warp", "lights"]) VJS[k] += (VJ[k] - VJS[k]) * Math.min(1, dt * 4);
  VJ.flash = Math.max(0, VJ.flash - dt * 2.2);
  lightT += dt * (0.4 + VJS.lights * 2.6);
  vidFx();
}
// THE VJ ON THE VIDEOS: COLOUR turns their colours round, TRIP makes them glow and breathe, MELT bends and wobbles them, FLASH lights them up
let vidFxKey = "";
function vidFx() {
  const sc = $("screen"); if (!sc) return;
  const hue = (VJS.hue + BURST.hue) % 1, tr = Math.min(1, trip), wp = Math.min(1, VJS.warp + BURST.warp + B808.k * 0.5), fl = VJ.flash;
  if (!VJ.vid || (hue < 0.004 && tr < 0.02 && wp < 0.02 && fl < 0.02)) { if (vidFxKey !== "none") { vidFxKey = "none"; sc.style.setProperty("--vf", "none"); sc.style.setProperty("--vt", "none"); } return; }
  const t = performance.now() / 1000, f2 = (v) => v.toFixed(3);
  const vf = `hue-rotate(${(hue * 360).toFixed(1)}deg) saturate(${f2(1 + tr * 1.4 + wp * 0.3)}) contrast(${f2(1 + tr * 0.18)}) brightness(${f2(1 + fl * 0.7 + tr * 0.06 * Math.sin(t * 5))})` + (wp > 0.05 ? ` blur(${f2(wp * 0.9)}px)` : "");
  const sx = Math.sin(t * 1.7) * 7 * wp + Math.sin(t * 4.3) * 1.2 * tr, sy = Math.cos(t * 1.3) * 4 * wp;
  const vt = `perspective(700px) rotateX(${f2(Math.sin(t * 1.1) * 9 * wp)}deg) rotateY(${f2(Math.cos(t * 0.9) * 11 * wp)}deg) skew(${f2(sx)}deg, ${f2(sy)}deg) scale(${f2(1 + wp * 0.22 + tr * (0.03 + 0.025 * Math.sin(t * 2.6)))}, ${f2(1 + wp * (0.22 + 0.06 * Math.sin(t * 2.2)) + tr * 0.03)})`;
  const key = vf + vt; if (key === vidFxKey) return; vidFxKey = key;
  sc.style.setProperty("--vf", vf); sc.style.setProperty("--vt", vt);
}
const REQ = [];   // (the host's) the request queue: { id, name, link }. Everyone else sees just the names (SHOW.rq)
let REQ_HIDE = false;   // L hides / shows the queue table
const SHOW = { req: false, rq: [], ph: "off", t0: 0, song: null, q: [], res: [], cap: false, kart: "", ludo: "", race: null, vid: true, atk: null, pull: "" };   // pull = the wheel picked PINK KART: everyone is taken into the lobby
const RACE_GAMES = { jungle: "PINK JUNGLE", jet: "PINK JETPACK" };   // the games with a GHOST RACE (same track for everyone, the others as ghosts)
// SCORE ATTACK: one of these games, everyone at the same time, best score in the time wins (app/api/attack/route.ts keeps the scores).
// To add a game: its Top 10 id (and the same id in ALLOWED in that file), its name, and time: true when its score is a time.
const ATTACK_GAMES = [
  { id: "ninja", name: "WEED NINJA", col: "#39b54a" },
  { id: "hell", name: "PINK HELL", col: "#d6281e" },
  { id: "jungle", name: "PINK JUNGLE", col: "#1f9d6a" },
  { id: "kong", name: "KONG BONG", col: "#b0641a" },
  { id: "hex", name: "PINK HEXAGON", col: "#d63cc8", time: true },
  { id: "jet", name: "PINK JETPACK", col: "#2a7fd6" },
];
const ATK_SPIN = 6000, ATK_GRACE = 6000;   // the wheel turns this long; after the clock, this long to finish the run you're in
// what the wheel can land on: the score attack games, and PINK KART (a real race: PINKMANE's stream lobby opens, everyone is taken into it)
const WHEEL_GAMES = [...ATTACK_GAMES, { id: "kart", name: "PINK KART", col: "#ff46c8" }];
const atkGame = (id) => WHEEL_GAMES.find((g) => g.id === id);
const atkPts = (g, n) => (g && g.time ? (n / 100).toFixed(2) + " s" : String(Math.floor(n)));
const mmss = (ms) => { const x = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0"); };   // ph "ok" = a winner's song waits for PINKMANE's APPROVE
let showOff = 0;                       // how far my clock is from the host's (ms)
const showNow = () => Date.now() + showOff;
// PAUSE (PINKMANE's ⏸ button): pz = how many seconds into the song it was paused (0 = playing), pt = the time spent paused so far.
// Both only count for the song they were set on (pt0 = that song's start time).
const showPaused = () => SHOW.ph === "song" && SHOW.pt0 === SHOW.t0 && SHOW.pz > 0;
const songEl = () => { const mine = SHOW.pt0 === SHOW.t0; return mine && SHOW.pz > 0 ? SHOW.pz : Math.max(0, (showNow() - SHOW.t0 - (mine ? SHOW.pt || 0 : 0)) / 1000); };
// THE REMOTE (pinkmane.site/games/pink-world/controlsipad): PINKMANE's control panel alone, on his iPad. It logs in as PINKMANE
// (owner code), draws no world, and has no character. Every tap on it is sent to his real tab, which does it; the real
// tab sends back how the panel looks, so the iPad always shows the true state.
const RC = typeof location !== "undefined" && /controlsipad/i.test(location.pathname + location.search);
const RCH = { seen: -1e9, sentT: 0, last: "", helloT: 0, dirty: new Set(), thr: {} };
let amHost = false, showSentT = 0, songEnded = false, fins = new Map(), ringIdx = 0, raceDone = false, raceMs = 0, lastPh = "off", lastSongKey = "";
const myId = () => (online ? online.clientId : "");
const isHostName = (from) => playerName(from) === "PINKMANE";

// ---- the media on the big screen (YouTube, SoundCloud, Spotify, or one of PINKMANE's own mp3s)
const scripts = {};
function loadScript(src) { if (!scripts[src]) scripts[src] = new Promise((ok, bad) => { const s = document.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); return scripts[src]; }
let media = null;   // { kind, stop() }
// SOUNDCLOUD: what to give its player. Public songs: the normal link. PRIVATE songs (…/s-XXXX) and short share links
// (on.soundcloud.com): the player only plays them from SoundCloud's embed address (the track's number + the secret
// code), so ask SoundCloud's embed lookup for it, right here in the browser (the site's /api/link as a backup).
// Also takes a pasted player address or SoundCloud "Embed" code (PINKMANE's PLAY THIS LINK box).
function scPlayerSrc(link) {
  const W = "https://w.soundcloud.com/player/?visual=true";
  const fromPlayer = (src) => { try { const u = new URL(src.replace(/&amp;/g, "&")); const inner = u.searchParams.get("url"); if (!inner) return null; const sec = u.searchParams.get("secret_token") || (new URL(inner).searchParams.get("secret_token")); const iu = new URL(inner); iu.search = ""; return `${W}&url=${encodeURIComponent(iu.toString())}${sec ? "&secret_token=" + sec : ""}`; } catch { return null; } };
  if (/w\.soundcloud\.com\/player/i.test(link)) { const m = /https:\/\/w\.soundcloud\.com\/player\/\?[^"'\s<>]+/i.exec(link); const p = m && fromPlayer(m[0]); if (p) return Promise.resolve(p); }
  try {
    const u = new URL(link);
    if (u.hostname === "api.soundcloud.com") { const sec = u.searchParams.get("secret_token"); u.search = ""; return Promise.resolve(`${W}&url=${encodeURIComponent(u.toString())}${sec ? "&secret_token=" + sec : ""}`); }
    if (/(^|\.)soundcloud\.com$/.test(u.hostname) && u.hostname !== "on.soundcloud.com") { u.hostname = "soundcloud.com"; for (const q of ["si", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref", "p", "c"]) u.searchParams.delete(q); u.hash = ""; link = u.toString(); }
  } catch {}
  const plain = `${W}&url=${encodeURIComponent(link)}`;
  if (!/on\.soundcloud\.com\//i.test(link) && !/\/s-[A-Za-z0-9]+\/?(\?|$)/.test(link)) return Promise.resolve(plain);   // (a public song: as it is)
  const viaSite = () => fetch(SITE + "/api/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ link }) }).then((r) => r.json());
  const lookup = (full) => fetch("https://soundcloud.com/oembed?format=json&url=" + encodeURIComponent(full)).then((r) => r.json()).then((j) => { const m = /src="([^"]+)"/.exec((j && j.html) || ""); const p = m && fromPlayer(m[1]); if (!p) throw 0; return p; });
  const full = /on\.soundcloud\.com\//i.test(link) ? viaSite().then((j) => (j && j.link) || link).catch(() => link) : Promise.resolve(link);
  return full.then((fl) => lookup(fl).catch(() => viaSite().then((j) => (j && j.player ? fromPlayer(`${W}&url=${encodeURIComponent(j.player)}`) || plain : plain)).catch(() => plain)));
}
function mediaKind(link) {
  if (typeof link === "string" && (link.startsWith("/music/") || link.startsWith("https://pinkmane.site/music/"))) return { kind: "mp3" };
  if (typeof link === "string" && link.startsWith("blob:")) return { kind: "mp4" };   // a video dragged onto the world (only on this screen)
  if (typeof link === "string" && (link.startsWith("/videos/") || link.startsWith("https://pinkmane.site/videos/")) && /\.(mp4|webm|mov)$/i.test(link)) return { kind: "mp4" };   // PINKMANE's own video clips   // PINKMANE's own songs (checked first: they aren't full web addresses)
  try {
    const u = new URL(link), h = u.hostname.replace(/^www\.|^m\.|^music\./, "");
    if (h === "youtube.com" || h === "youtu.be") {
      const id = h === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v") || (u.pathname.match(/\/(shorts|embed|live)\/([^/?]+)/) || [])[2];
      return id && /^[\w-]{6,20}$/.test(id) ? { kind: "yt", id } : null;
    }
    if (h === "soundcloud.com" || h === "on.soundcloud.com" || h === "api.soundcloud.com" || h === "w.soundcloud.com") return { kind: "sc" };
    if (h === "open.spotify.com") { const m = u.pathname.match(/\/(?:intl-[a-z]+\/)?(track|episode)\/([A-Za-z0-9]+)/); return m ? { kind: "sp", type: m[1], id: m[2] } : null; }
  } catch {}
  return null;
}
function stopMedia() { if (media) { try { media.stop(); } catch {} media = null; } $("screen").innerHTML = ""; $("screen").classList.add("hidden"); }
function startMedia(song, offsetSec) {
  stopMedia();
  const k = mediaKind(song.link);
  const box = $("screen");
  box.classList.remove("hidden");
  const end = () => { if (song.link.startsWith("blob:")) { stopMedia(); return; } if (amHost) songEnded = true; };   // (a dragged-in video just ends; it isn't part of the show)
  if (!k) { box.innerHTML = `<div class="scrmsg">CAN'T PLAY THIS LINK<br>${song.link.replace(/</g, "")}</div>`; media = { kind: "none", stop() {} }; if (amHost) setTimeout(end, 8000); return; }
  const off = Math.max(0, offsetSec);
  if (k.kind === "mp3") {
    const a = volMedia(new Audio(song.link), 1); a.currentTime = off; a.play().catch(() => {}); a.onended = end; a.onplaying = () => { if (media) media.started = true; };
    box.innerHTML = `<div class="scrmsg">♪ ${song.title || "PINKMANE"}<br><span>PINKMANE</span></div>`;
    media = { kind: "mp3", t0: performance.now(), kick() { a.play().catch(() => {}); }, pause() { a.pause(); }, resume(o) { try { a.currentTime = o; } catch {} a.play().catch(() => {}); }, stop() { a.pause(); } };
    return;
  }
  if (k.kind === "mp4") {
    const v = document.createElement("video");
    volMedia(v, 1); v.src = song.link; v.playsInline = true; v.autoplay = true; v.preload = "auto";
    v.onloadedmetadata = () => { if (off > 0 && off < v.duration) v.currentTime = off; };
    v.onended = end; v.onerror = () => { box.innerHTML = `<div class="scrmsg">CAN'T PLAY THIS VIDEO</div>`; if (amHost) setTimeout(end, 4000); };
    box.appendChild(v);
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); toast("🔇 CLICK ANYWHERE FOR THE VIDEO'S SOUND"); const un = () => { v.muted = false; root.removeEventListener("pointerdown", un); }; root.addEventListener("pointerdown", un); });
    v.addEventListener("playing", () => { if (media && !v.muted) media.started = true; });
    media = { kind: "mp4", t0: performance.now(), kick() { v.muted = false; v.play().catch(() => {}); media.started = true; }, pause() { v.pause(); }, resume(o) { try { v.currentTime = o; } catch {} v.play().catch(() => {}); }, stop() { v.pause(); v.removeAttribute("src"); v.load(); } };
    return;
  }
  const holder = document.createElement("div"); holder.className = "scrin"; box.appendChild(holder);
  let dead = false;
  if (k.kind === "yt") {
    const el = document.createElement("div"); holder.appendChild(el);
    let player = null;
    loadScript("https://www.youtube.com/iframe_api").then(() => new Promise((ok) => { const w = () => (window.YT && window.YT.Player ? ok() : setTimeout(w, 100)); w(); })).then(() => {
      if (dead) return;
      player = new window.YT.Player(el, { videoId: k.id, width: "100%", height: "100%", playerVars: { autoplay: 1, start: Math.floor(off), playsinline: 1, rel: 0, modestbranding: 1, controls: isBoss() ? 1 : 0, disablekb: isBoss() ? 0 : 1 },
        events: { onReady: (e) => { VOL.yt = e.target; try { e.target.setVolume(VOL.v * 100); } catch {} e.target.seekTo(off, true); if (showPaused()) e.target.pauseVideo(); else e.target.playVideo(); }, onStateChange: (e) => { if (e.data === 1 && !dead && media && media.kind === "yt") { let mu = false; try { mu = e.target.isMuted(); } catch {} media.started = !mu; } if (e.data === 0) end(); else if (e.data === 2 && !isBoss() && !dead && SHOW.ph === "song" && !showPaused() && media && media.started) { try { e.target.seekTo(songEl(), true); e.target.playVideo(); } catch {} } } } });
    }).catch(() => {});
    media = { kind: "yt", t0: performance.now(), kick() { try { player.unMute(); player.setVolume(VOL.v * 100); player.playVideo(); } catch {} }, pause() { try { player.pauseVideo(); } catch {} }, resume(o) { try { player.seekTo(o, true); player.playVideo(); } catch {} }, stop() { dead = true; try { player && player.destroy(); } catch {} } };
  } else if (k.kind === "sc") {
    const f = document.createElement("iframe");
    if (onPhone()) f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");   // (phones: the player can play, but it can never open SoundCloud or take the page away)
    f.allow = "autoplay";
    holder.appendChild(f);
    scPlayerSrc(song.link).then((src) => { if (!dead) f.src = src + "&auto_play=true&hide_related=true&show_comments=false&show_teaser=false"; })
    .then(() => loadScript("https://w.soundcloud.com/player/api.js")).then(() => {
      if (dead || !window.SC) return;
      const w = window.SC.Widget(f);
      w.bind(window.SC.Widget.Events.READY, () => { VOL.sc = w; w.setVolume(VOL.v * 100); w.seekTo(off * 1000); if (!showPaused()) w.play(); });
      w.bind(window.SC.Widget.Events.FINISH, end);
      w.bind(window.SC.Widget.Events.PLAY, () => { if (!dead && media && media.kind === "sc") media.started = true; });
      scW = w;
    }).catch(() => {});
    let scW = null;
    media = { kind: "sc", t0: performance.now(), kick() { try { scW && (scW.setVolume(VOL.v * 100), scW.play()); } catch {} }, pause() { try { scW && scW.pause(); } catch {} }, resume(o) { try { scW && (scW.seekTo(o * 1000), scW.play()); } catch {} }, stop() { dead = true; f.src = "about:blank"; } };
  } else if (k.kind === "sp") {
    const el = document.createElement("div"); holder.appendChild(el);
    let ctrl = null;
    const make = (api) => api.createController(el, { uri: `spotify:${k.type}:${k.id}`, width: "100%", height: "100%" }, (c) => {
      ctrl = c; if (dead) { c.destroy(); return; }
      c.addListener("ready", () => { c.seek(off); c.play(); });
      c.addListener("playback_update", (e) => { const d = e.data || {}; if (!d.isPaused && media && media.kind === "sp") media.started = true; if (d.duration > 0 && d.position >= d.duration - 800 && !d.isPaused) end(); });
    });
    if (window.__spApi) make(window.__spApi);
    else { window.onSpotifyIframeApiReady = (api) => { window.__spApi = api; if (!dead) make(api); }; loadScript("https://open.spotify.com/embed/iframe-api/v1").catch(() => {}); }
    media = { kind: "sp", t0: performance.now(), kick() { try { ctrl && ctrl.play(); } catch {} }, pause() { try { ctrl && ctrl.pause(); } catch {} }, resume(o) { try { ctrl && (ctrl.seek(o), ctrl.resume()); } catch {} }, stop() { dead = true; try { ctrl && ctrl.destroy(); } catch {} } };
  }
}
// keep the screen glued over the stage's big screen (it's a real player window on top of the picture)
// THE CHILL ROOM's TV, as a flat rectangle: a winner's song picked for the chill room plays its player there instead of on the stage
const CHILL_SCR = (() => {
  const z = GTV_AT.z - 0.15, fl = musFloorY(MUS_N - 1), y0 = fl + GTV_AT.dy - GTV_AT.h / 2, y1 = fl + GTV_AT.dy + GTV_AT.h / 2, xa = GTV_AT.x + GTV_AT.w / 2, xb = GTV_AT.x - GTV_AT.w / 2;
  return { pts: [[xa, y1, z], [xb, y1, z], [xb, y0, z], [xa, y0, z]], behind: () => camPos[2] > z - 0.3, vis: () => inMuseum(camPos[0], camPos[2], 1) && camPos[1] < MUS_FL + MUS_WALL + 1 && musLevel(camPos[1] - 1.5) === MUS_N - 1 };
})();
// FULL SCREEN (your own view only): the playing song / video fills the screen. The button again, or Esc, goes back
let FULLV = false;
function fullVideo(on) { FULLV = !!on && !!media; $("screen").classList.toggle("fullv", FULLV); $("fsBtn").classList.toggle("on", FULLV); $("fsBtn").textContent = FULLV ? "✕ BACK TO THE WORLD" : "⛶ FULL SCREEN"; if (FULLV && document.pointerLockElement) document.exitPointerLock(); }
// (in the chill room: whatever's playing shows on its TV)
let DOCK_MINI = false, dockTxt = "";
// the panel on the right (online, PINKMANE's show controls, the mods' stuff): U or its button hides it, the little pill brings it back
let NET_GONE = false;
function escMenu(open) {
  const m = $("escMenu"), on = open === undefined ? m.classList.contains("hidden") : open;
  m.classList.toggle("hidden", !on);
  if (on) { if (document.pointerLockElement) document.exitPointerLock(); for (const k in keys) keys[k] = false; escLook(); }
}
function escLook() {
  $("escVer").textContent = "· WORLD v" + PW_VER;
  $("sVol").value = Math.round(VOL.v * 100); $("sSens").value = Math.round(PSET.sens * 100); $("sFov").value = Math.round(PSET.fov * 100);
  const tg = (id, on, a, b) => { $(id).textContent = on ? a : b; $(id).classList.toggle("on", !!on); };
  tg("sBg", BG.on, "ON", "OFF"); tg("sInv", PSET.inv, "ON", "OFF"); tg("sCalm", PSET.calm, "ON", "OFF"); tg("sFull", !!fsEl(), "ON", "OFF");
  $("sQual").textContent = qi === -1 ? "AUTO" : ["NORMAL", "SOFTER", "SHARP"][qi];
}
function netPanel(on) { NET_GONE = on === undefined ? !NET_GONE : !on; $("net").classList.toggle("gone", NET_GONE); if (!NET_GONE && document.pointerLockElement) document.exitPointerLock(); }
function placeScreen() {
  if (media && media.pause) { const pzd = showPaused(); if (!!media.pzd !== pzd) { media.pzd = pzd; if (pzd) media.pause(); else media.resume(songEl()); } }   // (PINKMANE paused / resumed it)
  { const need = !!(media && media.kick && !showPaused() && !media.started && performance.now() - (media.t0 || 0) > 2000 && VOL.v > 0.01); $("tapSound").classList.toggle("hidden", !need); }
  $("netPill").classList.toggle("hidden", !NET_GONE || $("net").classList.contains("hidden"));
  reqTable();
  const scOn = !!media && !$("screen").classList.contains("hidden"), dock = scOn && onPhone() && !FULLV;
  $("fsBtn").classList.toggle("hidden", !FS_OK || onPhone()); $("pFull").classList.toggle("hidden", !FS_OK);
  $("screen").classList.toggle("dock", dock); $("screen").classList.toggle("mini", dock && DOCK_MINI);
  $("dockBar").classList.toggle("hidden", !dock); $("dockBar").classList.toggle("mini", DOCK_MINI);
  if (dock) {
    const tapMe = !media.started;
    const txt = tapMe ? "🔊 TAP HERE (OR THE VIDEO) FOR SOUND" : "📺 " + (SHOW.song && SHOW.song.name ? SHOW.song.name.toUpperCase() + (SHOW.song.title ? " · " + SHOW.song.title : "") : GTV.title ? GTV.title.toUpperCase() : "NOW PLAYING");
    if (txt !== dockTxt) { dockTxt = txt; $("dockMsg").textContent = txt; $("dockMsg").classList.toggle("go", tapMe); }
    $("dockMin").textContent = DOCK_MINI ? "📺 SHOW THE VIDEO" : "–";
    const sc = $("screen"); sc.dataset.on = ""; sc.style.pointerEvents = media.kind === "yt" ? "auto" : "none";
    SCR_UNDER = true; $("scrWrap").classList.add("under"); placeBox($("sboard"), STG.screen, 640, 353); placeBox($("vscreen"), STG.vscreen, 640, 286); noHoles(); return;
  }
  if (FULLV && !media) fullVideo(false);
  SCR_UNDER = !FULLV; $("scrWrap").classList.toggle("under", SCR_UNDER);
  if (FULLV) { const sc = $("screen"), w = $("scrWrap"); w.style.webkitMaskImage = w.style.maskImage = "none"; holeKey = ""; sc.dataset.on = ""; sc.style.pointerEvents = isBoss() || (media && media.kind === "yt") ? "auto" : "none"; placeBox($("sboard"), STG.screen, 640, 353); placeBox($("vscreen"), STG.vscreen, 640, 286); return; } const chillNow = CHILL_SCR.vis(); placeBox($("sboard"), STG.screen, 640, 353); placeBox($("screen"), chillNow ? CHILL_SCR : STG.screen, 640, 353); placeBox($("vscreen"), STG.vscreen, 640, 286); noHoles(); }
function noHoles() { if (holeKey !== "none") { holeKey = "none"; const w = $("scrWrap"); w.style.webkitMaskImage = w.style.maskImage = "none"; } }
const onPhone = () => $("pad").parentNode.classList.contains("touch") || (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches);
function projectAny(p) {   // like project(), but also for points off the edge of the picture (null only when it's behind you)
  const v = M4.mul(PROJ, M4.mul(VIEW, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, p[0], p[1], p[2], 1])).slice(12, 16);
  if (v[3] <= 0.3) return null;
  const nx = v[0] / v[3], ny = v[1] / v[3], r = C.getBoundingClientRect(), asp = C.width / C.height;
  let w = r.width, h = r.height;
  if (w / h > asp) w = h * asp; else h = w / asp;
  return [r.left + (r.width - w) / 2 + (nx * 0.5 + 0.5) * w, r.top + (r.height - h) / 2 + (0.5 - ny * 0.5) * h];
}
// The player window is pinned to the four corners of the 3D screen, in real perspective, every frame: it never slides,
// never changes size by itself and never leaves its frame.
// can you actually see this stage screen from the camera? (the screens are drawn over the picture, so they'd show
// through hills and walls otherwise): look along the line from the camera to the screen for ground in the way
function screenBlocked(S) {
  if (inMuseum(camPos[0], camPos[2], 1) && camPos[1] < MUS_FL + MUS_WALL + 1) return true;   // in the gallery
  const tx = S.x, ty = (S.y0 + S.y1) / 2, tz = (S.z0 + S.z1) / 2;
  for (const [ex, ez] of [[0, 0], [0, -0.42], [0, 0.42]]) {   // the middle and both sides: hidden only if all three are hidden
    let open = true;
    const zx = tz + (S.z1 - S.z0) * ez;
    for (let i = 1; i < 28; i++) {
      const f = i / 28, x = camPos[0] + (tx - camPos[0]) * f, y = camPos[1] + (ty - camPos[1]) * f, z = camPos[2] + (zx - camPos[2]) * f;
      if (terrainH(x, z) > y + 0.3) { open = false; break; }
    }
    if (open) return false;
  }
  return true;
}
function placeBox(box, S, SW, SH) {
  box.dataset.on = ""; box._S = S;
  if (box.classList.contains("hidden")) return;
  const P = S.pts || [[S.x, S.y1, S.z0], [S.x, S.y1, S.z1], [S.x, S.y0, S.z1], [S.x, S.y0, S.z0]];   // (top-left, top-right, bottom-right, bottom-left)
  const tl = projectAny(P[0]), tr = projectAny(P[1]), br = projectAny(P[2]), bl = projectAny(P[3]);
  const hide = () => { box.style.opacity = "0"; box.style.pointerEvents = "none"; };
  if (!tl || !tr || !br || !bl || (S.behind ? S.behind() : camPos[0] > S.x - 0.3)) return hide();   // (behind you, or you're behind the screen)
  if (S.pts ? !S.vis() : screenBlocked(S)) return hide();   // (a hill, the ground or the gallery walls are in the way: you can't see it)
  const xs = [tl[0], tr[0], br[0], bl[0]], ys = [tl[1], tr[1], br[1], bl[1]];
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), r = C.getBoundingClientRect();
  if (x1 - x0 < 40 || x1 < r.left || x0 > r.right || y1 < r.top || y0 > r.bottom || x1 - x0 > 9000) return hide();
  // the 4-corner (perspective) mapping of a SW x SH box
  const dx1 = tr[0] - br[0], dx2 = bl[0] - br[0], sx = tl[0] - tr[0] + br[0] - bl[0], dy1 = tr[1] - br[1], dy2 = bl[1] - br[1], sy = tl[1] - tr[1] + br[1] - bl[1];
  const den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1e-6) return hide();
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  const a = tr[0] - tl[0] + g * tr[0], b = bl[0] - tl[0] + h * bl[0], d = tr[1] - tl[1] + g * tr[1], e = bl[1] - tl[1] + h * bl[1];
  // (on a phone the player never takes your taps: a tap on a SoundCloud player there opens SoundCloud instead of moving you)
  // who can touch the player: PINKMANE (not on a phone with SoundCloud: a tap there opens the SoundCloud app). On a phone or
  // iPad anyone may tap a YouTube video to START it (Safari won't play it with sound before a tap); a pause snaps back in step.
  const yt = media && media.kind === "yt";
  box.style.opacity = "1"; if (box.id === "screen") box.style.pointerEvents = (isBoss() && (!onPhone() || yt)) || (onPhone() && yt) ? "auto" : "none";
  box.style.left = "0"; box.style.top = "0"; box.style.width = SW + "px"; box.style.height = SH + "px"; box.style.transformOrigin = "0 0";
  if (onPhone()) box.style.transform = `translate(${x0}px, ${y0}px) scale(${(x1 - x0) / SW}, ${(y1 - y0) / SH})`;   // (flat: no tilt on phones / iPads)
  else box.style.transform = `matrix3d(${a / SW},${d / SW},0,${g / SW},${b / SH},${e / SH},0,${h / SH},0,0,1,0,${tl[0]},${tl[1]},0,1)`;
  box.dataset.on = "1"; box.dataset.r = [x0, y0, x1, y1].join(",");
}
// Characters standing between you and the screens are cut out of the player window, so they're IN FRONT of the video
// (the window is a real web player on top of the picture: without this it would cover their heads).
let myBody = null, holeKey = "";
const camPos = [0, 0, 0];   // where the camera is (set every frame)
let underK = 0;   // 0 = above the sea, 1 = the camera is under the water
function screenHoles() {
  const wrap = $("scrWrap"), boxes = [$("sboard"), $("screen"), $("vscreen")].filter((b) => b.dataset.on === "1" && !(b.id === "screen" && CHILL_SCR.vis()));
  let key = "";
  if (boxes.length) {
    const rects = boxes.map((b) => b.dataset.r.split(",").map(Number)), list = [];
    const add = (x, y, z, head) => {
      if (!head || x > STG.screen.x - 0.2) return;
      const f = projectAny([x, y, z]), hd = projectAny([head[0], head[1] + 0.45, head[2]]);
      if (!f || !hd) return;
      const cx = (f[0] + hd[0]) / 2, cy = (f[1] + hd[1]) / 2, ry = Math.abs(f[1] - hd[1]) / 2 * 1.06 + 4, rx = Math.max(ry * 0.5, Math.abs(f[0] - hd[0]) / 2 + ry * 0.4);
      if (ry < 6 || !rects.some((q) => cx + rx > q[0] && cx - rx < q[2] && cy + ry > q[1] && cy - ry < q[3])) return;
      list.push([Math.hypot(x - camPos[0], z - camPos[2]), cx, cy, rx, ry]);
    };
    if (myBody) add(myBody.x, myBody.y, myBody.z, myBody.headPos);
    for (const pl of players.values()) if (!pl.far && pl.headPos) add(pl.x, pl.y, pl.z, pl.headPos);
    list.sort((p, q) => p[0] - q[0]);
    key = list.slice(0, 8).map((o) => `radial-gradient(ellipse ${o[3].toFixed(0)}px ${o[4].toFixed(0)}px at ${o[1].toFixed(0)}px ${o[2].toFixed(0)}px, transparent 0 88%, #000 100%)`).join(", ");
  }
  if (key === holeKey) return;
  holeKey = key;
  wrap.style.webkitMaskImage = wrap.style.maskImage = key || "none";
  wrap.style.webkitMaskComposite = "source-in"; wrap.style.maskComposite = "intersect";
}

// ---- THE TOP SCREEN: visuals. -1 = drawn live (pink tunnel that moves with the music and the VJ), 0.. = one of VISUALS (looping mp4)
let VIS = -1, visShown = -2, visPulse = 0, visLocal = "";   // visLocal: a loop dragged onto the world (only on this screen)
// ---- PINKMANE'S CAMERA on a stage screen (DroidCam, a webcam, OBS virtual camera...). Only on his own screen = on his stream.
const CAM = { stream: null, dev: "", vid: null, on: { top: false, left: false, right: false } };
async function camOn(where, dev) {
  try {
    if (!CAM.stream || CAM.dev !== dev) {
      camStop();
      CAM.stream = dev === "window" ? await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false })   // (a window instead of a camera, e.g. an OBS projector window showing DroidCam)
        : await navigator.mediaDevices.getUserMedia({ video: { deviceId: dev ? { exact: dev } : undefined, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      CAM.dev = dev; try { if (dev !== "window") localStorage.setItem("pw-cam", dev); } catch {}
      const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.autoplay = true; v.srcObject = CAM.stream; v.play().catch(() => {}); CAM.vid = v;
      CAM.stream.getVideoTracks()[0].onended = () => { camStop(); toast("📷 THE CAMERA DISCONNECTED"); };
    }
    if (where === "top") { if (visLocal) { URL.revokeObjectURL(visLocal); visLocal = ""; } }
    else { const S = SIDE[where === "left" ? 0 : 1]; sideLoop(where === "left" ? 0 : 1, null); S.url = "cam"; S.vid = CAM.vid; }
    CAM.on[where] = true; visShown = -3;
    toast(`📷 CAMERA ON THE ${where.toUpperCase()} SCREEN (ONLY YOU + YOUR STREAM SEE IT)`);
  } catch (er) { const n = (er && er.name) || ""; toast(n === "NotReadableError" || n === "AbortError" ? "📷 THAT CAMERA IS BUSY · CLOSE IT IN OBS / DISCORD / ZOOM / THE DROIDCAM PREVIEW, THEN TRY AGAIN" : n === "OverconstrainedError" || n === "NotFoundError" ? "📷 THAT CAMERA ISN'T THERE ANY MORE · IS DROIDCAM STILL CONNECTED?" : n === "NotAllowedError" ? "📷 NO CAMERA ALLOWED · CLICK THE CAMERA ICON IN THE ADDRESS BAR AND ALLOW IT" : "📷 COULDN'T OPEN THAT CAMERA (" + n + ")"); }
}
function camOff(where) {
  if (!CAM.on[where]) return; CAM.on[where] = false; visShown = -3;
  if (where !== "top") { const S = SIDE[where === "left" ? 0 : 1]; if (S.url === "cam") { S.url = ""; S.vid = null; S.shared = ""; } }
  if (!CAM.on.top && !CAM.on.left && !CAM.on.right) camStop();
}
function camStop() {
  if (CAM.stream) CAM.stream.getTracks().forEach((t) => t.stop());
  CAM.stream = null; CAM.dev = ""; CAM.vid = null;
  for (const k of ["top", "left", "right"]) CAM.on[k] = false;
  for (const S of SIDE) if (S.url === "cam") { S.url = ""; S.vid = null; S.shared = ""; }
  visShown = -3;
}
function setVis(i) { VIS = Number.isInteger(i) && i >= 0 && i < VISUALS.length ? i : -1; if (amHost || !online) { if (visLocal) URL.revokeObjectURL(visLocal); visLocal = ""; } }

// ---- DRAG AND DROP (PINKMANE only): drag an mp4 from your computer onto the world, drop it on BIG SCREEN or TOP SCREEN.
// It plays straight away from your computer, so only YOUR screen shows it (perfect for the stream: your viewers see your screen).
// For everyone in the world to see it too, put the file in public/videos or public/visuals and push.
{
  let dragN = 0;
  const box = $("drop"), isVid = (e) => e.dataTransfer && [...(e.dataTransfer.items || [])].some((it) => it.kind === "file" && /^video\//.test(it.type));
  const zone = (e) => (e.clientX < root.getBoundingClientRect().left + root.clientWidth / 2 ? "dropBig" : "dropTop");
  on(root, "dragenter", (e) => { if (!isBoss() || !isVid(e)) return; e.preventDefault(); dragN++; box.classList.remove("hidden"); });
  on(root, "dragover", (e) => { if (!isBoss() || !isVid(e)) return; e.preventDefault(); const z = zone(e); $("dropBig").classList.toggle("on", z === "dropBig"); $("dropTop").classList.toggle("on", z === "dropTop"); });
  on(root, "dragleave", () => { if (--dragN <= 0) { dragN = 0; box.classList.add("hidden"); } });
  on(root, "drop", (e) => {
    dragN = 0; box.classList.add("hidden");
    if (!isBoss()) return;
    const f = [...(e.dataTransfer?.files || [])].find((x) => /^video\//.test(x.type));
    if (!f) return;
    e.preventDefault();
    playLocal(f, zone(e) === "dropTop" ? "top" : "big");
  });
  // the menu tiles (★ PINKMANE tab): click = pick a file from a folder, or drop a file straight on the tile
  let pickFor = "big";
  $("bVidBig").onclick = () => { if (!isBoss()) return; pickFor = "big"; $("vidFile").click(); };
  $("bVidTop").onclick = () => { if (!isBoss()) return; loopPick("top"); };
  $("bVidChill").onclick = () => { if (!isBoss()) return; pickFor = "chill"; $("vidFile").click(); };
  $("bVidLeft").onclick = () => { if (!isBoss()) return; loopPick("left"); };
  $("bVidSky").onclick = () => { if (!isBoss()) return; loopPick("sky"); };
  $("bVidRight").onclick = () => { if (!isBoss()) return; loopPick("right"); };
  // THE LOOP CHOOSER: loops from the site (public/visuals) play for EVERYONE; a file from your computer only for you
  function loopPick(where) {
    const box = $("loopPick"), list = $("lpList"), cur = where === "top" ? VIS : VJ[where === "sky" ? "skyV" : where === "left" ? "visL" : "visR"];
    $("lpTitle").textContent = { top: "✨ LOOP → TOP SCREEN", left: "◧ LOOP → LEFT SCREEN", right: "◨ LOOP → RIGHT SCREEN", sky: "🌌 VIDEO → THE WHOLE SKY" }[where];
    const opts = [[-1, where === "top" ? "✨ LIVE PINK TUNNEL (MOVES WITH THE MUSIC)" : where === "sky" ? "☁ THE NORMAL SKY" : "↔ SAME AS THE TOP SCREEN"]].concat(VISUALS.map((v, i) => [i, "🎞 " + String(v.title || v.file).toUpperCase()]));
    list.innerHTML = `<i>EVERYONE SEES THESE:</i>` + opts.map(([i, t]) => `<button data-i="${i}" class="${i === cur ? "on" : ""}">${t.replace(/</g, "")}</button>`).join("") + (VISUALS.length ? "" : `<i>(NO LOOPS ON THE SITE YET · PUT MP4 LOOPS IN pinkmane-site\\public\\visuals AND PUSH: THEY SHOW UP HERE FOR EVERYONE)</i>`);
    for (const b of list.querySelectorAll("button")) b.onclick = () => {
      const i = Number(b.dataset.i);
      if (where === "top") { camOff("top"); if (visLocal) { URL.revokeObjectURL(visLocal); visLocal = ""; } vjSend({ vis: i }); }
      else if (where === "sky") { skyLoop(null); vjSend({ skyV: i }); }
      else { sideLoop(where === "left" ? 0 : 1, null); vjSend({ [where === "left" ? "visL" : "visR"]: i }); }
      box.classList.add("hidden"); toast(i < 0 ? "✨ BACK TO THE DEFAULT" : "🎞 EVERYONE NOW SEES IT");
    };
    $("lpPc").onclick = () => { box.classList.add("hidden"); pickFor = where; $("vidFile").click(); };
    $("lpCam").style.display = where === "sky" ? "none" : "";
    $("lpCam").onclick = async () => {   // 1) ask for a camera once (so the names show), 2) list them, 3) pick one
      try {
        // (asking once makes the camera NAMES show up. If the default camera is busy or broken that ask fails, but the
        //  list still works: so carry on either way, and only stop if there really are no cameras)
        let why = "";
        try { const tmp = await navigator.mediaDevices.getUserMedia({ video: true }); tmp.getTracks().forEach((t) => t.stop()); } catch (er) { why = (er && er.name) || ""; }
        if (why === "NotAllowedError" || why === "SecurityError") throw new Error("denied");
        const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
        const winBtn = `<i>OR, IF A CAMERA WON'T OPEN:</i><button data-c="window">🪟 A WINDOW ON MY PC (E.G. AN OBS PROJECTOR WINDOW)</button>`;
        if (!cams.length) { list.innerHTML = `<i>NO CAMERA FOUND.</i>` + winBtn; for (const b of list.querySelectorAll("button")) b.onclick = () => { box.classList.add("hidden"); camOn(where, b.dataset.c); }; return; }
        let last = ""; try { last = localStorage.getItem("pw-cam") || ""; } catch {}
        list.innerHTML = `<i>PICK YOUR CAMERA (DROIDCAM: KEEP THE APP OPEN ON YOUR PHONE + PC):</i>` + cams.map((d, k) => `<button data-c="${d.deviceId.replace(/"/g, "")}" class="${d.deviceId === last || (!last && /droid/i.test(d.label)) ? "on" : ""}">📷 ${(d.label || "CAMERA " + (k + 1)).replace(/[<>&]/g, "").toUpperCase().slice(0, 50)}</button>`).join("") + winBtn;
        for (const b of list.querySelectorAll("button")) b.onclick = () => { box.classList.add("hidden"); camOn(where, b.dataset.c); };
      } catch (er) { toast(er && er.message === "denied" ? "📷 NO CAMERA ALLOWED · CLICK THE CAMERA ICON IN THE ADDRESS BAR AND ALLOW IT" : "📷 COULDN'T LIST THE CAMERAS · TRY AGAIN"); }
    };
    $("lpNo").onclick = () => box.classList.add("hidden");
    box.classList.remove("hidden"); if (document.pointerLockElement) document.exitPointerLock();
  }
  $("vidFile").onchange = () => { const f = $("vidFile").files[0]; $("vidFile").value = ""; if (f) playLocal(f, pickFor); };
  $("bVidStop").onclick = () => { if (!isBoss()) return; camStop(); gtvPlay(-1); if (visLocal) { URL.revokeObjectURL(visLocal); visLocal = ""; } sideLoop(0, null); sideLoop(1, null); skyLoop(null); if (VJ.skyV >= 0) vjSend({ skyV: -1 }); if (media && media.kind === "mp4" && !(SHOW.ph === "song" && SHOW.song && !String(SHOW.song.link).startsWith("blob:"))) stopMedia(); toast("⏹ VIDEOS STOPPED"); };
  for (const [id, where] of [["bVidBig", "big"], ["bVidTop", "top"], ["bVidChill", "chill"], ["bVidLeft", "left"], ["bVidRight", "right"], ["bVidSky", "sky"]]) {
    const t = $(id);
    t.ondragover = (e) => { if (!isBoss()) return; e.preventDefault(); e.stopPropagation(); t.classList.add("over"); };
    t.ondragleave = () => t.classList.remove("over");
    t.ondrop = (e) => { t.classList.remove("over"); if (!isBoss()) return; e.preventDefault(); e.stopPropagation(); dragN = 0; box.classList.add("hidden"); const f = [...(e.dataTransfer?.files || [])].find((x) => /^video\//.test(x.type)); if (f) playLocal(f, where); };
  }
}
function playLocal(f, where) {   // a video from your computer: plays straight away, only on your screen
  if (!/^video\//.test(f.type)) { toast("THAT'S NOT A VIDEO FILE"); return; }
  const url = URL.createObjectURL(f), title = f.name.replace(/\.[^.]+$/, "").toUpperCase().slice(0, 40);
  if (where === "sky") { skyLoop(url); toast(`🌌 SKY: ${title} (ONLY ON YOUR SCREEN)`); return; }
  if (where === "left" || where === "right") { sideLoop(where === "left" ? 0 : 1, url); toast(`${where === "left" ? "◧ LEFT" : "◨ RIGHT"} SCREEN: ${title} (ONLY ON YOUR SCREEN)`); return; }
  if (where === "chill") { gtvPlaySrc(url, title); toast(`🛋 CHILL ROOM SCREEN: ${title} (ONLY ON YOUR SCREEN)`); return; }
  if (where === "top") { camOff("top"); if (visLocal) URL.revokeObjectURL(visLocal); visLocal = url; toast(`✨ TOP SCREEN: ${title} (ONLY ON YOUR SCREEN)`); }
  else { startMedia({ link: url, title }, 0); toast(`🎬 BIG SCREEN: ${title} (ONLY ON YOUR SCREEN)`); }
}
function drawBoard(cv, brd) {   // the scoreboard, on a stage screen
  const g = cv.getContext("2d"), W = cv.width, H = cv.height, k = W / 256, top = H * 0.17;
  g.fillStyle = "#12041c"; g.fillRect(0, 0, W, H);
  g.textAlign = "center"; g.fillStyle = "#ffd84a"; g.font = `bold ${15 * k}px monospace`; g.fillText(brd.title, W / 2, top);
  g.fillStyle = "#ff46c8"; g.fillRect(20 * k, top + 7 * k, W - 40 * k, 2 * k);
  if (!brd.rows.length) { g.fillStyle = "#9fe8ff"; g.font = `bold ${12 * k}px monospace`; g.fillText(brd.empty, W / 2, H * 0.6); }
  const gap = (H - top - 24 * k) / Math.max(2, brd.rows.length);
  brd.rows.forEach((r, i) => {
    const y = top + 14 * k + gap * (i + 0.62);
    g.font = `bold ${(i === 0 ? 20 : 16) * k}px monospace`; g.fillStyle = i === 0 ? "#ffd84a" : i === 1 ? "#e8e8ff" : "#ff9ae0";
    g.textAlign = "left"; g.fillText(`${i + 1}. ${r.name}`, 22 * k, y); g.textAlign = "right"; g.fillText(r.pts, W - 22 * k, y);
  });
}
function scoreLines() {
  if (!online) return null;
  const now = showNow(), A = SHOW.atk;
  if (SHOW.ph === "atk" && A && now >= A.t0) { const g = atkGame(A.game); return { title: "🎯 " + (g ? g.name : "SCORE ATTACK"), empty: "ONE LIFE EACH · WHO'S #1?", rows: (A.top || []).slice(0, 3).map((t) => ({ name: t.name, pts: g ? String(atkPts(g, t.score)) : String(t.score) })) }; }
  if ((SHOW.ph === "res" || SHOW.ph === "ok") && SHOW.res.length) return { title: "🏆 THE WINNERS", empty: "", rows: SHOW.res.slice(0, 2).map((r) => ({ name: r.name, pts: r.pts || (r.ms ? (r.ms / 1000).toFixed(2) + "s" : "") })) };
  return null;
}
function visStep(t) {
  const box = $("vscreen");
  // only when you're anywhere near the stage (it costs nothing the rest of the time)
  const near = Math.hypot(me.x - 140, me.z - 15) < 170;
  box.classList.toggle("hidden", !near);
  if (!near) { $("sboard").classList.add("hidden"); if (visShown >= 0) { box.innerHTML = '<canvas id="vsCanvas" width="256" height="120"></canvas>'; visShown = -2; } return; }
  const brd = scoreLines();   // SCORE ATTACK / the winners: the top screen is the scoreboard
  const want = brd ? -1 : CAM.on.top && CAM.stream ? "CAM" : visLocal ? "L" + visLocal : VIS;
  // ...and the big screen too, whenever nothing is playing on it
  const sb = $("sboard"), sbOn = !!brd && near && $("screen").classList.contains("hidden");
  sb.classList.toggle("hidden", !sbOn); if (sbOn) drawBoard(sb, brd);
  if (want !== visShown) {
    visShown = want;
    if (want === "CAM") { box.innerHTML = ""; const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.autoplay = true; v.srcObject = CAM.stream; v.style.objectFit = "cover"; box.appendChild(v); }
    else if (visLocal) box.innerHTML = `<video src="${visLocal}" autoplay muted loop playsinline></video>`;
    else if (VIS >= 0) box.innerHTML = `<video src="${String(VISUALS[VIS].file).replace(/["<>]/g, "")}" autoplay muted loop playsinline></video>`;
    else box.innerHTML = '<canvas id="vsCanvas" width="256" height="120"></canvas>';
    const v = box.querySelector("video"); if (v) v.play().catch(() => {});
  }
  if (!brd && (VIS >= 0 || visLocal || want === "CAM")) return;
  const cv = $("vsCanvas"); if (!cv) return;   // (drawn even when the top screen is out of view: the side screens show it too)
  if (brd) { drawBoard(cv, brd); return; }
  const g = cv.getContext("2d"), W = cv.width, H = cv.height, hue = (300 + VJS.hue * 360 + BURST.hue * 360) % 360;
  g.fillStyle = `rgba(10, 2, 18, ${0.35 - VJS.trip * 0.2})`; g.fillRect(0, 0, W, H);   // (a little trail)
  const beat = visPulse, warp = VJS.warp + BURST.warp;
  g.save(); g.translate(W / 2, H / 2);
  for (let i = 0; i < 14; i++) {   // a tunnel of rings rushing at you
    const z = ((i / 14 + t * (0.18 + VJS.lights * 0.5)) % 1), r = 4 + z * z * 190 * (1 + beat * 0.25);
    const sides = 6 + Math.round(VJS.trip * 4);
    g.beginPath();
    for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2 + t * 0.4 * (i % 2 ? 1 : -1) + Math.sin(t + i) * warp; const rr = r * (1 + Math.sin(a * 3 + t * 2) * 0.08 * (1 + warp * 3)); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.62); }
    g.strokeStyle = `hsla(${(hue + i * 22) % 360}, 100%, ${55 + beat * 25}%, ${z})`; g.lineWidth = 1 + z * 4; g.stroke();
  }
  g.restore();
  if (VJ.flash > 0.05) { g.fillStyle = `rgba(255,255,255,${VJ.flash * 0.6})`; g.fillRect(0, 0, W, H); }
  g.fillStyle = "#fff"; g.font = "bold 11px monospace"; g.globalAlpha = 0.55 + beat * 0.4; g.textAlign = "center"; g.fillText("P I N K M A N E", W / 2, H / 2 + 4); g.globalAlpha = 1;
}

// ---- where everyone goes
const hashId = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
function placeMe(x, z, yaw, flyH) {
  me.x = x; me.z = z; me.yaw = yaw; me.speed = 0; me.vy = 0; emote = 0;
  if (flyH) { ride = 3; me.fly = flyH; me.y = groundH(x, z) + 0.9 + flyH; } else { ride = 0; me.y = groundH(x, z); }
}
// THE CHILL ROOM (the gallery's bottom room): a winner can have their song played there instead of on the stage
function placeAt(x, y, z, yaw, sit) { me.x = x; me.y = y; me.z = z; me.yaw = yaw; me.speed = 0; me.vy = 0; ride = 0; emote = sit ? 3 : 0; MUS_LOOK.cool = 1.2; }
function placeChillSeat() { const [x, z] = CHILL_SEATS[hashId(myId()) % CHILL_SEATS.length]; placeAt(x, musFloorY(MUS_N - 1) + 0.05, z, 0, true); }   // sitting on a cushion, facing the screen
function placeChillStar() { placeAt(GTV_AT.x, musFloorY(MUS_N - 1) + 0.05, GTV_AT.z - 3, Math.PI, false); emote = 1; }   // the winner: in front of the screen, facing everyone
// YOU WON: two big buttons, CHILL ROOM or STAGE. The choice goes to PINKMANE's screen (the host), which puts it on your song.
const WIN = { asked: "" };
function winAsk(it) {
  const box = $("winPick"), [bc, bs] = box.querySelectorAll("button");
  bc.querySelector("img").src = SITE + "/previews/world-chill.webp"; bs.querySelector("img").src = SITE + "/previews/world-stage.webp";
  if (!box.dataset.made) {
    box.dataset.made = "1";
    box.addEventListener("pointerdown", (e) => e.stopPropagation());
    box.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("[data-v]"); if (!b) return;
      const v = b.dataset.v === "chill" ? "chill" : "stage";
      if (online) online.wire.send("venue", { v });
      box.classList.add("hidden"); toast(v === "chill" ? "🛋 YOUR SONG PLAYS IN THE CHILL ROOM" : "🎤 YOUR SONG PLAYS ON THE STAGE");
    });
  }
  if (document.pointerLockElement) document.exitPointerLock();
  box.classList.remove("hidden");
}
function onVenue(p) {   // (on the host's screen) a winner picked where their song plays
  if (!amHost || !p.d) return;
  const name = playerName(p.from).toUpperCase(), v = p.d.v === "chill" ? "chill" : "stage";
  let hit = false; for (const t of SHOW.q) if (t.name.toUpperCase() === name) { t.v = v; hit = true; }
  if (hit) sendShow();
}
function placeCrowd() {   // a spot on the dance floor, facing the stage
  const i = hashId(myId()) % 40;
  placeMe(133.5 - Math.floor(i / 8) * 2.2, 15 + ((i % 8) - 3.5) * 2.4, Math.PI / 2, 0);
}
function placeGrid() {    // a spot on the start line, facing the first ring
  const i = hashId(myId()) % 24, a = Math.atan2(RINGS[0][0] - 126, RINGS[0][1] - 15);
  placeMe(127 - (i % 6) * 2.6, 13 + Math.floor(i / 6) * 2.6, a, 4);
}

// ---- what happens when the show moves on (on every screen, the host's too)
function enterPhase() {
  if (RC) return;   // (the iPad remote only shows the panel: it never plays the songs or videos itself)
  const ph = SHOW.ph, songKey = SHOW.song ? SHOW.song.id + SHOW.song.link + SHOW.t0 : "";
  const changed = ph !== lastPh || (ph === "song" && songKey !== lastSongKey);
  if (!changed) return;
  lastPh = ph; lastSongKey = songKey;
  if (ph === "res" && SHOW.res.length) { burst("win"); toast(`🏆 ${SHOW.res[0].name} WON`); }
  if (ph === "atk") toast(amHost ? "🎯 SCORE ATTACK · PRESS PLAY WHEN THE WHEEL STOPS" : "🎯 SCORE ATTACK · YOU GO IN WHEN THE WHEEL STOPS");
  if ((ph === "res" || ph === "ok") && SHOW.q.length && online && !amHost) {   // the next one up waits on the stage (or in the chill room), everyone else in front of it
    const chill = SHOW.q[0].v === "chill";
    if (SHOW.q[0].name.toUpperCase() === online.name.toUpperCase()) { if (chill) placeChillStar(); else { placeMe(STG.perform[0], STG.perform[1], -Math.PI / 2, 0); toast("🎤 YOU'RE UP NEXT · YOU'RE ON STAGE"); } }
    else if (ph === "ok" && !chill && Math.hypot(me.x - 130, me.z - 15) > 40) placeCrowd();
  }
  if ((ph === "res" || ph === "ok") && online && !amHost) {   // you're one of the winners: where do you want your song played?
    const it = SHOW.q.find((t) => t.name.toUpperCase() === online.name.toUpperCase()), key = it ? it.id + "|" + SHOW.q.map((t) => t.id).join(",") : "";
    let pre = null; try { pre = JSON.parse(localStorage.getItem("pw-venue") || "null"); } catch {}
    if (it && !it.v && pre && Date.now() - pre.at < 15 * 60000) { WIN.asked = key; try { localStorage.removeItem("pw-venue"); } catch {} online.wire.send("venue", { v: pre.v === "chill" ? "chill" : "stage" }); }   // (you already picked, on Pink Kart's results)
    else if (it && !it.v && WIN.asked !== key) { WIN.asked = key; winAsk(it); }
  }
  if (ph === "song" && SHOW.song && SHOW.song.name !== "PINKMANE") { burst("win"); toast(`🎤 ${SHOW.song.name} ON STAGE`); }
  if (ph === "song" && SHOW.song) {
    startMedia(SHOW.song, songEl());
    const mine = SHOW.song.id === myId() || (online && SHOW.song.name.toUpperCase() === online.name.toUpperCase());
    const chill = SHOW.song.v === "chill";
    const auto = String(SHOW.song.id).startsWith("mix:");   // (autoplay from the mix: nobody gets moved, it's just the next song)
    // PINKMANE himself is never moved when he plays something (he keeps his camera view for the stream); winners and requesters still go on stage
    if (amHost || auto) {}
    else if (mine) { if (chill) placeChillStar(); else { placeMe(STG.perform[0], STG.perform[1], -Math.PI / 2, 0); emote = 1; } }
    else if (!amHost) { if (chill) { placeChillSeat(); toast(`🛋 ${SHOW.song.name}'S SONG · IN THE CHILL ROOM`); } else if (Math.hypot(me.x - 130, me.z - 15) > 40) placeCrowd(); }   // (already at the stage: you stay where you stand)
    $("winPick").classList.add("hidden");
  } else stopMedia();
  if (ph === "count") { ringIdx = 0; raceDone = false; raceMs = 0; if (!amHost) placeGrid(); }
  if (ph === "off") $("showBar").classList.add("hidden");
}
const racing = () => online && !amHost && (SHOW.ph === "count" || SHOW.ph === "race") && !raceDone;
function raceStep() {
  if (!racing()) return;
  ride = 3;
  if (SHOW.ph === "count") { me.speed = 0; return; }   // wait for GO
  const r = RINGS[ringIdx];
  if (Math.hypot(me.x - r[0], me.z - r[1], me.y + 1 - r[2]) < 6.5) {
    ringIdx++;
    if (ringIdx >= RINGS.length) { raceDone = true; raceMs = showNow() - SHOW.t0; online.wire.send("fin", { ms: Math.round(raceMs) }); }
  }
}
function drawRace(t) {
  if (SHOW.ph !== "count" && SHOW.ph !== "race") return;
  for (let i = 0; i < RINGS.length; i++) {
    const [x, z, y] = RINGS[i], m = T(x, y, z, ringYaw(i), 0, t * 0.5);
    if (racing() && i === ringIdx) { draw(RING_NEXT, m, { vis: true }); draw(BEAM, T(x, y + 4.5, z), { vis: true }); }
    else draw(RING_M, m, { vis: true });
  }
}
function drawStageBits(t, pulse) {
  const k = 1 + pulse * 0.35, base = stageRGB(), rainbow = !base;
  const colAt = (h) => (rainbow ? hsv(h % 1) : base);
  // the speaker cones: 4 big ones up each tower (they stay still now: the thumping was too much)
  for (const s of [-1, 1]) for (const y of [4.2, 7.0, 9.8, 12.6]) draw(SPK_CONE, chain(T(141.98, y, 15 + s * 11.4), M4.sc(1, 1.8, 1.8)), { vis: true });
  // THE DISCO FLOOR: every tile in the stage colour, in waves and flashes on the beat
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    const w = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.3 + j * 0.9), hit = ((i * 7 + j * 3 + Math.floor(t * 4)) % 5 === 0 ? pulse : 0);
    const c = colAt(t * 0.08 + (i + j) * 0.09), rip = B808.k * Math.max(0, 1 - Math.abs(Math.hypot(i - 1.5, j - 2.5) - (1 - B808.k) * 4) / 1.3), b = 0.25 + 0.75 * Math.max(w * w, hit * 1.4) * (1 - rip * 0.3) + rip * 0.35;
    draw(DISCO_TILE, T(123 + i * 4, 0.92, 5 + j * 4), { flat: true, tint: [c[0] * b * 0.8, c[1] * b * 0.8, c[2] * b * 0.8, 0.35 + b * 0.45] });
  }
  // PIXEL FLAMES along the front of the stage: stacks of glowing cubes that flicker up with the music
  for (let f = 0; f < 12; f++) {
    const z = 6.9 + f * 1.47, hgt = 2 + Math.floor((0.5 + 0.5 * Math.sin(t * 5.3 + f * 2.7) * Math.sin(t * 3.1 + f)) * 3 + B808.k * 2.5);
    for (let y = 0; y < hgt; y++) {
      const c = colAt(t * 0.1 + f * 0.05 + y * 0.04), fade = 1 - y / (hgt + 1), wob = Math.round(Math.sin(t * 9 + f + y) * 0.6) * 0.42;
      const hot = y === 0 ? 1 : 0;   // (the bottom of each flame is nearly white)
      draw(PIX, T(138.3, 2.45 + y * 0.42, z + wob * (y > 0 ? 1 : 0)), { flat: true, tint: [Math.min(1, c[0] * (0.35 + 0.65 * fade) + hot * 0.4), Math.min(1, c[1] * (0.35 + 0.65 * fade) + hot * 0.4), Math.min(1, c[2] * (0.35 + 0.65 * fade) + hot * 0.4), 0.45 + fade * 0.5] });
    }
  }
  for (let i = 0; i < 6; i++) draw(LAMP, T(149.5 + Math.sin(t * 1.5 + i) * 0.3, 25.5, 7 + i * 3.2), { vis: true });
}

// ---- the host's side: runs the show and tells everyone
let vjBeatSent = 0;
function hostStep() {
  if (SHOW.ph === "res" || SHOW.ph === "ok" || SHOW.ph === "song" || SHOW.ph === "off") SHOW.pull = "";   // (the kart race is over: nobody else gets pulled into it)
  if (amHost && online && performance.now() - vjBeatSent > 4000) { vjBeatSent = performance.now(); online.wire.send("vj", { ver: PW_VER, trip: VJ.trip, hue: VJ.hue, warp: VJ.warp, lights: VJ.lights, vis: VIS, stage: VJ.stage, vid: VJ.vid, sky: VJ.sky, b8: VJ.b8, qk: VJ.qk, visL: VJ.visL, visR: VJ.visR, skyV: VJ.skyV }); }   // (so people who just arrived get it too)
  if (!amHost || SHOW.ph === "off") return;
  const now = showNow(), el = SHOW.ph === "song" ? songEl() : (now - SHOW.t0) / 1000;
  let moved = false;
  const go = (ph) => { SHOW.ph = ph; SHOW.t0 = now; moved = true; };
  const nextReq = () => { const r = REQ.shift(); SHOW.song = { id: "req:" + r.id, name: r.name, link: r.link, title: "REQUEST", v: HOST_V }; go("song"); };
  const nextMix = () => { const id = MIX.ids[MIX.i++ % MIX.ids.length]; mixLook(); SHOW.song = { id: "mix:" + id + ":" + MIX.i, name: "PINKMANE", link: "https://www.youtube.com/watch?v=" + id, title: "MIX", v: HOST_V }; go("song"); };
  if (SHOW.ph === "song") {
    if (showPaused() && !songEnded) {}   // (paused: it waits)
    else if (songEnded || (SHOW.cap && el > 90) || el > 480) {
      songEnded = false;
      SHOW.song = null;
      if (SHOW.q.length) go("ok");
      else if (SHOW.req && REQ.length) nextReq();   // REQUESTS: the next one in line plays by itself
      else if (SHOW.req && MIX.ids.length) nextMix();   // nobody in line: straight on to the next video of the mix (no gap, no stage music in between)
      else go(SHOW.req ? "req" : "kart");
    }
  }
  else if (SHOW.ph === "req") { if (REQ.length) nextReq(); else if (MIX.ids.length) nextMix(); } else if (SHOW.ph === "res") {
    if (el > 7) {
      if (SHOW.q.length) go("ok");
      else if (SONGS.length) { const s = stageSong(); SHOW.song = { id: myId(), name: "PINKMANE", link: s.file, title: s.title }; go("song"); }
      else go("kart");
    }
  }
  else if (SHOW.ph === "atk" && SHOW.atk) atkHostStep(now);
  if (moved || now - showSentT > 3000) sendShow();
}
// the host asks the site for the standings every 4 s, and for the final scores when time is up (then: results, and the winners' songs)
let atkAsked = 0, atkBusy = false;
function atkHostStep(now) {
  if (SHOW.atk.game === "kart") {   // the wheel landed on PINK KART: the join banner comes up, and everyone is pulled into the lobby
    if (now >= SHOW.atk.t0) { SHOW.pull = SHOW.atk.id; SHOW.atk = null; SHOW.ph = "kart"; SHOW.t0 = now; sendShow(); }
    return;
  }
  const A = SHOW.atk, done = now > A.end + ATK_GRACE + 1500;   // (A.end = the latest the round can go; it's pulled forward when everybody is finished)
  if (atkBusy || (!done && now - atkAsked < 4000)) return;
  atkAsked = now; atkBusy = true;
  fetch("/api/attack", { cache: "no-store" }).then((r) => r.json()).then((j) => {
    atkBusy = false;
    if (SHOW.ph !== "atk" || !SHOW.atk || SHOW.atk.id !== A.id) return;
    const top = j.round && j.round.id === A.id && Array.isArray(j.top) ? j.top : [], g = atkGame(A.game);
    A.top = top.slice(0, 3).map((t) => ({ name: String(t.name).slice(0, 12), score: Number(t.score) || 0 }));
    A.playing = Number(j.playing) || 0; A.fin = Number(j.done) || 0;
    // ONE LIFE: nobody is playing any more (and people had 40 seconds to get in) -> the round is over
    if (!done && A.fin >= 1 && A.playing === 0 && showNow() > A.t0 + 40000) atkEnd();
    if (!done) return;
    const two = top.slice(0, 2);
    SHOW.res = two.map((t) => ({ name: String(t.name).slice(0, 12), ms: 0, pts: atkPts(g, Number(t.score) || 0) }));
    SHOW.q = two.filter((t) => typeof t.link === "string" && t.link).map((t) => ({ id: "atk:" + t.name, name: String(t.name).slice(0, 12), link: t.link.slice(0, 300) }));
    SHOW.song = null; SHOW.atk = null; SHOW.ph = "res"; SHOW.t0 = showNow(); sendShow();
  }).catch(() => { atkBusy = false; });
}
function atkEnd() {   // the round is over now: tell the site (so the games stop counting), the results come with the next check
  if (!amHost || SHOW.ph !== "atk" || !SHOW.atk) return;
  fetch("/api/attack", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act: "end", owner: $("netOwner").value.trim() }) }).catch(() => {});
  SHOW.atk.end = Math.min(SHOW.atk.end, showNow() - ATK_GRACE); atkAsked = 0; sendShow();
}
function atkStart() {
  if (!amHost) return;
  let id = $("hAtkGame").value; if (id === "spin") id = WHEEL_GAMES[Math.floor(Math.random() * WHEEL_GAMES.length)].id;
  if (id === "kart") {   // PINK KART: your stream lobby opens in a new tab (this tab keeps running the show); the wheel spins, then everyone is taken in
    try { localStorage.setItem("pinkkart-name", "PINKMANE"); const oc = $("netOwner").value.trim(); if (oc) localStorage.setItem("pinkrun-owner", oc); localStorage.removeItem("pw-kart-from"); } catch {}
    window.open("/games/pink-kart?hoststream=1", "_blank");
    const t = showNow();
    SHOW.kart = ""; $("hKart").value = ""; SHOW.pull = "";
    SHOW.atk = { id: "kart" + Math.floor(t), game: "kart", t0: t + ATK_SPIN + 3000, end: t + ATK_SPIN + 3000, top: [] };
    SHOW.q = []; SHOW.song = null; SHOW.res = []; SHOW.ph = "atk"; SHOW.t0 = t; sendShow();
    return;
  }
  $("hAtkGo").disabled = true;
  fetch("/api/attack", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act: "start", game: id, secs: 480, owner: $("netOwner").value.trim() }) })
    .then((r) => r.json().then((j) => [r.ok, j])).then(([ok, j]) => {
      $("hAtkGo").disabled = false;
      if (!ok || !j.round) { toast(j && j.error ? String(j.error).toUpperCase() : "COULDN'T START THE ROUND"); return; }
      const off = j.now - Date.now();   // (the site's clock minus this computer's)
      SHOW.atk = { id: j.round.id, game: id, t0: j.round.start - off, end: j.round.end - off, top: [] };
      SHOW.q = []; SHOW.song = null; SHOW.res = []; SHOW.ph = "atk"; SHOW.t0 = showNow(); atkAsked = 0; sendShow();
    }).catch(() => { $("hAtkGo").disabled = false; toast("SCORE ATTACK NEEDS THE LIVE SITE"); });
}
// THE WHEEL: everyone sees the same spin (it's worked out from the clock), landing on the game the host's click picked
let wheelBuilt = false;
function wheelStep() {
  const box = $("wheelBox"), A = SHOW.ph === "atk" ? SHOW.atk : null, now = showNow();
  if (!A || now > A.t0 + 400) { box.classList.add("hidden"); return; }
  if (!wheelBuilt) {
    wheelBuilt = true;
    const n = WHEEL_GAMES.length, step = 360 / n;
    $("wheel").style.background = "conic-gradient(" + WHEEL_GAMES.map((g, i) => `${g.col} ${i * step}deg ${(i + 1) * step}deg`).join(", ") + ")";
    $("wheel").innerHTML = WHEEL_GAMES.map((g, i) => `<span style="transform: translateY(-50%) rotate(${(i + 0.5) * step - 90}deg)">${g.name}</span>`).join("");
  }
  box.classList.remove("hidden");
  const n = WHEEL_GAMES.length, step = 360 / n, gi = Math.max(0, WHEEL_GAMES.findIndex((g) => g.id === A.game));
  const p = Math.min(1, Math.max(0, (now - SHOW.t0) / ATK_SPIN)), e = 1 - Math.pow(1 - p, 3);
  $("wheel").style.transform = `rotate(${-(gi + 0.5) * step - (1 - e) * 360 * 6}deg)`;   // (the picked slice ends up under the pin at the top)
  const g = atkGame(A.game), txt = p < 1 ? "🎡 WHICH GAME?" : `${A.game === "kart" ? "🏁" : "🎯"} ${g ? g.name : ""} · GO IN ${Math.max(0, Math.ceil((A.t0 - now) / 1000))}`;
  if ($("wheelText").textContent !== txt) { $("wheelText").textContent = txt; if (p >= 1 && !box.dataset.hit) { box.dataset.hit = "1"; burst("win"); } }
  if (p < 1) box.dataset.hit = "";
}
let kartFromNet = null, lastKartAt = 0;
// your Pink Kart tab (a STREAM lobby you host: in this same browser, or anywhere else when you host it as PINKMANE) tells the world its code and each race's top 2
try {
  const kartBc = new BroadcastChannel("pinkmane-show");
  kartBc.onmessage = (e) => onKart(e.data || {});
  function onKart(m) {
    if (!amHost) return;
    if (m.kind === "kart-lobby" && typeof m.code === "string" && m.code.slice(0, 4) !== SHOW.kart) { SHOW.kart = m.code.slice(0, 4); $("hKart").value = SHOW.kart; if (SHOW.ph !== "off") sendShow(); }
    // PINK LUDO works the same way: a lobby you host as PINKMANE tells the world its code, and each game's winners (with their songs)
    if (m.kind === "ludo-lobby" && typeof m.code === "string" && m.code.slice(0, 4) !== SHOW.ludo) { SHOW.ludo = m.code.replace(/[^A-Z]/g, "").slice(0, 4); $("hLudo").value = SHOW.ludo; if (SHOW.ph !== "off") sendShow(); }
    // GHOST RACE lobbies (Pink Jungle, Pink Jetpack) work the same way; their results arrive as "ludo-results" too
    if (m.kind === "race-lobby" && typeof m.code === "string" && RACE_GAMES[m.game]) {
      const code = m.code.replace(/[^A-Z]/g, "").slice(0, 4), was = SHOW.race ? SHOW.race.game + SHOW.race.code : "";
      if ((code ? m.game + code : "") !== was && (code || (SHOW.race && SHOW.race.game === m.game))) { SHOW.race = code ? { game: m.game, code } : null; if (SHOW.ph !== "off") sendShow(); }
    }
    if (m.kind === "ludo-results" && Array.isArray(m.top) && SHOW.ph !== "off" && m.at !== lastKartAt) {
      lastKartAt = m.at;
      const top = m.top.filter((t) => t && typeof t.name === "string").slice(0, 2);
      SHOW.res = top.map((t) => ({ name: t.name.slice(0, 12), ms: 0 }));
      SHOW.q = top.filter((t) => typeof t.link === "string" && t.link).map((t) => ({ id: "ludo:" + t.name, name: t.name.slice(0, 12), link: t.link.slice(0, 300) }));
      SHOW.song = null; SHOW.ph = "res"; SHOW.t0 = showNow(); sendShow();
    }
    if (m.kind === "kart-results" && Array.isArray(m.top) && SHOW.ph !== "off" && m.at !== lastKartAt) {
      lastKartAt = m.at;   // (it can arrive twice: from this browser and over the internet)
      const top = m.top.filter((t) => t && typeof t.name === "string" && typeof t.link === "string").slice(0, 2);
      SHOW.res = top.map((t) => ({ name: t.name.slice(0, 12), ms: typeof t.time === "number" ? t.time : 0 }));
      SHOW.q = top.map((t) => ({ id: "kart:" + t.name, name: t.name.slice(0, 12), link: t.link.slice(0, 300) }));
      SHOW.song = null; SHOW.ph = "res"; SHOW.t0 = showNow(); sendShow();
    }
  }
  kartFromNet = onKart;
  on(window, "pagehide", () => kartBc.close());
  setTimeout(() => kartBc.postMessage({ kind: "ask" }), 800);
  $("hKart").addEventListener("input", (e) => { SHOW.kart = e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4); e.target.value = SHOW.kart; if (amHost && SHOW.ph !== "off") sendShow(); });
  $("hLudo").addEventListener("input", (e) => { SHOW.ludo = e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4); e.target.value = SHOW.ludo; if (amHost && SHOW.ph !== "off") sendShow(); });
} catch {}
// THE VERSION of the world. PINKMANE's packets carry it: anyone whose page is older (a tab left open from before an
// update) is told to refresh, so everybody sees the same stage.
const PW_VER = 315;
let verWarned = false;
function verCheck(d) {
  if (verWarned || !d || typeof d.ver !== "number" || d.ver <= PW_VER) return;
  verWarned = true;
  const b = document.createElement("div"); b.id = "verBar"; b.textContent = "🔄 THE WORLD WAS UPDATED · TAP HERE OR PRESS F5 TO GET THE NEW VERSION";
  b.style.cssText = "position:absolute;left:50%;top:64px;transform:translateX(-50%);z-index:40;cursor:pointer;font:bold 12px var(--pw-font,monospace);color:#12041c;background:#ffd84a;border:2px solid #fff;padding:8px 14px;box-shadow:0 0 18px #ffd84a";
  b.onclick = () => location.reload();
  ($("pad") ? $("pad").parentNode : document.body).appendChild(b);
}
function sendShow() {
  showSentT = showNow();
  if (SHOW.kart) try { localStorage.setItem("pw-show-kart", JSON.stringify({ code: SHOW.kart, at: Date.now() })); } catch {}   // (the host too: his Pink Kart tab knows it's the world's race)
  SHOW.rq = REQ.map((r) => ({ name: r.name }));
  SHOW.mix = MIX.ids.length > 0;
  online.wire.send("show", { ver: PW_VER, pz: SHOW.pz || 0, pt: SHOW.pt || 0, pt0: SHOW.pt0 || 0, mix: SHOW.mix, req: SHOW.req, rq: SHOW.rq, ph: SHOW.ph, t0: SHOW.t0, now: showNow(), song: SHOW.song, q: SHOW.q, res: SHOW.res, cap: SHOW.cap, kart: SHOW.kart, ludo: SHOW.ludo, race: SHOW.race, vid: SHOW.vid, atk: SHOW.atk, pull: SHOW.ph === "kart" ? SHOW.pull : "" }, { latest: true });
  enterPhase();
}
function onShowPacket(p) {
  if (p.n === "fin") { if (amHost && SHOW.ph === "race" && !fins.has(p.from) && p.d && p.d.ms > 15000) fins.set(p.from, p.d.ms); return; }
  if (p.n !== "show" || !isHostName(p.from) || amHost) return;
  const d = p.d; verCheck(d);
  if (!d || typeof d.ph !== "string" || typeof d.t0 !== "number") return;
  if (typeof d.now === "number") { const o = d.now - Date.now(); showOff = Math.abs(o - showOff) > 1500 || !showOff ? o : showOff * 0.8 + o * 0.2; }
  const txt = (v, n) => String(v ?? "").replace(/[^A-Za-z0-9 _.\-()/&',!]/g, "").slice(0, n);   // (plain text only, whatever arrives)
  const clean = (s) => s && typeof s.link === "string" && typeof s.name === "string" ? { id: String(s.id || "").slice(0, 60), name: txt(s.name, 12), link: s.link.replace(/["'<>\s]/g, "").slice(0, 300), title: txt(s.title, 60), v: s.v === "chill" ? "chill" : "" } : null;
  SHOW.ph = ["off", "kart", "res", "ok", "song", "atk", "req"].includes(d.ph) ? d.ph : "off";
  SHOW.pz = Number(d.pz) || 0; SHOW.pt = Number(d.pt) || 0; SHOW.pt0 = Number(d.pt0) || 0;
  SHOW.req = !!d.req; SHOW.mix = !!d.mix; SHOW.rq = Array.isArray(d.rq) ? d.rq.slice(0, 30).map((r) => ({ name: txt(r && r.name, 12) })).filter((r) => r.name) : [];
  const a = d.atk;
  SHOW.atk = a && typeof a.id === "string" && /^[a-z0-9]{4,24}$/.test(a.id) && atkGame(a.game) && typeof a.t0 === "number" && typeof a.end === "number"
    ? { id: a.id, game: a.game, t0: a.t0, end: a.end, top: Array.isArray(a.top) ? a.top.slice(0, 3).map((t) => ({ name: txt(t && t.name, 12), score: t && typeof t.score === "number" ? t.score : 0 })) : [], playing: Number(a.playing) || 0, fin: Number(a.fin) || 0 } : null;
  if (SHOW.ph === "atk" && !SHOW.atk) SHOW.ph = "kart";
  SHOW.pull = typeof d.pull === "string" ? d.pull.replace(/[^a-z0-9]/g, "").slice(0, 24) : "";
  SHOW.vid = d.vid !== false;
  SHOW.kart = typeof d.kart === "string" ? d.kart.replace(/[^A-Z]/g, "").slice(0, 4) : "";
  if (SHOW.kart) try { localStorage.setItem("pw-show-kart", JSON.stringify({ code: SHOW.kart, at: Date.now() })); } catch {}   // (Pink Kart: this lobby is the world's show, so its racers get "back to the world")
  SHOW.ludo = typeof d.ludo === "string" ? d.ludo.replace(/[^A-Z]/g, "").slice(0, 4) : "";
  SHOW.race = d.race && RACE_GAMES[d.race.game] && typeof d.race.code === "string" && /^[A-Z]{4}$/.test(d.race.code) ? { game: d.race.game, code: d.race.code } : null;
  SHOW.t0 = d.t0; SHOW.song = clean(d.song); SHOW.q = Array.isArray(d.q) ? d.q.map(clean).filter(Boolean).slice(0, 3) : []; SHOW.res = Array.isArray(d.res) ? d.res.slice(0, 3).map((r) => ({ name: txt(r && r.name, 12), ms: r && typeof r.ms === "number" ? r.ms : 0, pts: txt(r && r.pts, 10) })) : []; SHOW.cap = !!d.cap;
  enterPhase();
}
// ---- ♥ LIKE: the song playing right now (when it's one of PINKMANE's on SoundCloud), liked on YOUR SoundCloud when you press it.
// Nothing is given for liking: it's just a quick way to like a song you're hearing.
const LIKED = new Set(); try { for (const l of JSON.parse(localStorage.getItem("pw-liked") || "[]")) LIKED.add(l); } catch {}
let likeNow = "";
function likeStep() {
  let link = "", title = "";
  if (SHOW.ph === "song" && SHOW.song && /^https:\/\/(www\.|m\.)?soundcloud\.com\/pinkmanee\/[^/]+/i.test(SHOW.song.link)) { link = SHOW.song.link; title = SHOW.song.title || SHOW.song.name; }
  else if (BG.el && !BG.el.paused && BG.sc) { link = BG.sc; title = BG.title; }
  const key = link + "|" + title;
  if (key === likeNow) return;
  likeNow = key;
  $("likeBox").classList.toggle("hidden", !link);
  if (!link) return;
  $("likeTitle").textContent = "♪ " + title;
  const b = $("likeBtn"); b.dataset.link = link; b.classList.toggle("done", LIKED.has(link)); b.textContent = LIKED.has(link) ? "♥ LIKED" : "♥ LIKE";
}
$("likeBtn").onclick = () => {
  const b = $("likeBtn"), link = b.dataset.link; if (!link || LIKED.has(link)) return;
  if (!(ACC && ACC.user && ACC.user.sc)) {   // not connected: connect SoundCloud (if it's set up), otherwise just open the song
    if (ACC && ACC.soundcloud) { window.open("/api/auth/soundcloud?next=/connected", "_blank", "noopener"); toast("🎧 CONNECT SOUNDCLOUD IN THE NEW TAB, THEN COME BACK HERE"); }
    else window.open(link, "_blank", "noopener");
    return;
  }
  b.textContent = "...";
  fetch("/api/account/soundcloud", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ like: link }) }).then((r) => r.json().then((j) => [r.ok, j])).then(([ok, j]) => {
    if (ok) { LIKED.add(link); try { localStorage.setItem("pw-liked", JSON.stringify([...LIKED].slice(-200))); } catch {} b.textContent = "♥ LIKED"; b.classList.add("done"); toast("♥ LIKED ON YOUR SOUNDCLOUD"); }
    else { b.textContent = "♥ LIKE"; toast(j && j.error ? j.error : "COULDN'T LIKE IT RIGHT NOW"); }
  }).catch(() => { b.textContent = "♥ LIKE"; });
};

// ---- the banner at the top
function showHud() {
  likeStep();
  const bar = $("showBar");
  $("likeBox").classList.toggle("lower", !!online && SHOW.ph !== "off");   // (the show banner is up there: the like box moves under it)
  if (!online || SHOW.ph === "off") { bar.classList.add("hidden"); return; }
  bar.classList.remove("hidden");
  const el = (showNow() - SHOW.t0) / 1000;
  const site = (l) => (/youtu/.test(l) ? "YOUTUBE" : /spotify/.test(l) ? "SPOTIFY" : /soundcloud/.test(l) ? "SOUNDCLOUD" : "");
  let h = "";
  if (SHOW.ph === "song" && SHOW.song) h = `<b>♪ NOW PLAYING</b> ${SHOW.song.name}${site(SHOW.song.link) ? ` <a href="${SHOW.song.link}" target="_blank" rel="noopener noreferrer">${site(SHOW.song.link)} ↗</a>` : ""}${SHOW.q.length ? `<span> · UP NEXT: ${SHOW.q[0].name}</span>` : `<span> · THEN: THE NEXT GAME</span>`}`;
  else if (SHOW.ph === "kart") {   // between songs: the games you can join (whichever lobbies PINKMANE has open)
    const k = SHOW.kart ? `<b>🏁 PINK KART</b> <span>· LOBBY ${SHOW.kart}</span> <a href="/games/pink-kart?join=${SHOW.kart}&w=1" id="joinKart">JOIN THE RACE ▶</a>` : "";
    const l = SHOW.ludo ? `<b>🎲 PINK LUDO</b> <span>· LOBBY ${SHOW.ludo}</span> <a href="/games/pink-ludo?join=${SHOW.ludo}" id="joinLudo">JOIN THE GAME ▶</a>` : "";
    const r = SHOW.race ? `<b>👻 GHOST RACE: ${RACE_GAMES[SHOW.race.game]}</b> <span>· LOBBY ${SHOW.race.code}</span> <a href="/?play=${SHOW.race.game}&race=${SHOW.race.code}" id="joinRace">JOIN THE RACE ▶</a>` : "";
    h = k || l || r ? [k, r, l].filter(Boolean).join(` <span>·</span> `) + ` <span>· WINNERS GET PLAYED ON STAGE</span>` : `<b>🎮 NEXT: A GAME</b> <span>· WAITING FOR PINKMANE'S LOBBY</span>`;
  }
  else if (SHOW.ph === "atk" && SHOW.atk) {
    const A = SHOW.atk, g = atkGame(A.game), now = showNow(), lead = A.top && A.top[0];
    if (now < SHOW.t0 + ATK_SPIN) h = `<b>🎡 NEXT GAME</b> <span>· THE WHEEL PICKS THE GAME...</span>`;
    else if (A.game === "kart") h = `<b>🏁 PINK KART</b> <span>· THE LOBBY OPENS IN ${Math.max(0, Math.ceil((A.t0 - now) / 1000))} · TOP 2 GET PLAYED</span>`;
    else h = `<b>🎯 SCORE ATTACK: ${g.name}</b> <span>· ${now < A.t0 ? "STARTS IN " + Math.ceil((A.t0 - now) / 1000) : now < A.end ? "ONE LIFE EACH" + (A.playing ? " · " + A.playing + " PLAYING" : "") + (A.fin ? " · " + A.fin + " DONE" : "") + (A.end - now < 60000 ? " · " + mmss(A.end - now) + " LEFT" : "") : "ROUND OVER! COUNTING THE SCORES..."}${lead ? ` · #1 ${lead.name} ${atkPts(g, lead.score)}` : ""} · TOP 2 GET PLAYED</span>${now < A.end ? ` <a href="/?play=${A.game}" id="joinAtk"${amHost ? ' target="_blank" rel="noopener"' : ""}>PLAY NOW ▶</a>` : ""}`;
  }
  else if (SHOW.ph === "req") h = `<b>🎵 REQUESTS ARE OPEN</b> <span>· TYPE <b>/r</b> + YOUR SOUNDCLOUD, YOUTUBE OR SPOTIFY LINK IN THE CHAT</span>`;
  else if (SHOW.ph === "res") h = SHOW.res.length ? `<b>RESULTS</b> ${SHOW.res.map((r, i) => `<span>${i + 1}. ${r.name}${r.pts ? ` (${r.pts})` : ""}${r.ms ? ` (${(r.ms > 1000 ? r.ms / 1000 : r.ms).toFixed(1)} s)` : ""}</span>`).join(" ")}` : `<b>NO WINNER THIS TIME</b> <span>· PINKMANE PLAYS ONE</span>`;
  else if (SHOW.ph === "ok") h = SHOW.q.length ? `<b>🎤 UP NEXT: ${SHOW.q[0].name}</b> <span>· ${amHost ? "CHECK THE SONG IN YOUR PANEL: APPROVE OR SKIP" : "PINKMANE IS CHECKING THE SONG"}</span>` : "";
  if (bar.dataset.h !== h) { bar.innerHTML = h; bar.dataset.h = h; }
  $("screen").classList.toggle("novid", !SHOW.vid);
  if (amHost) {   // the host's APPROVE card
    const nx = SHOW.ph === "ok" && SHOW.q.length ? SHOW.q[0] : null, key = nx ? nx.name + nx.link : "";
    if ($("hNext").dataset.k !== key) { $("hNext").dataset.k = key; $("hNext").classList.toggle("hidden", !nx); if (nx) { $("hNextWho").textContent = nx.name; $("hNextLink").href = nx.link; $("net").classList.remove("shut"); } }
  }
}
on(root.ownerDocument || document, "click", (e) => {
  if (!e.target || !e.target.closest || !e.target.closest("#joinKart, #joinLudo, #joinAtk, #joinRace")) return;
  if (e.target.closest("#joinAtk") && SHOW.atk) {   // SCORE ATTACK: the game needs to know the round, your nickname and your song
    if (!amHost && !mySong) { e.preventDefault(); atkWatch = ""; toast("🎵 PASTE YOUR SONG LINK FIRST"); return; }
    if (amHost) { e.preventDefault(); window.open("/?play=" + SHOW.atk.game + "&hosttab=1", "_blank"); }   // (your own game tab: its BACK button just closes it, this tab keeps running the show)
    atkNote();
    return;
  }
  try { if (online) localStorage.setItem("pinkkart-name", online.name); if (mySong) localStorage.setItem("pinkkart-link", mySong); (localStorage.setItem("pw-kart-from", "1"), localStorage.setItem("pw-kart-from-t", String(Date.now()))); } catch {}   // (Pink Kart shows "BACK TO PINKMANE WORLD" after the race)
});
function atkNote() {   // what the game needs to know: the round, your nickname, your song (and that you came from here)
  try { localStorage.setItem("pw-attack", JSON.stringify({ id: SHOW.atk.id, game: SHOW.atk.game, name: online ? online.name : "PLAYER", link: mySong || "", host: !!amHost })); if (!amHost) (localStorage.setItem("pw-kart-from", "1"), localStorage.setItem("pw-kart-from-t", String(Date.now()))); const oc = $("netOwner").value.trim(); if (amHost && oc) localStorage.setItem("pinkrun-owner", oc); sessionStorage.setItem("pw-atk-went", SHOW.atk.id); } catch {}   // (your code, so the round takes the name PINKMANE)
}
// THE CARD: your song link, then you're taken into the game by itself when the wheel stops (PINKMANE gets a PLAY button:
// his world tab has to stay open, so his game opens in a new tab)
let atkWatch = "", atkGoAt = 0;
function kartGo() {   // into PINKMANE's kart lobby, with your nickname and your song
  try { localStorage.setItem("pinkkart-name", online ? online.name : "PLAYER"); if (mySong) localStorage.setItem("pinkkart-link", mySong); localStorage.setItem("pw-kart-from", "1"); localStorage.setItem("pw-kart-from-t", String(Date.now())); sessionStorage.setItem("pw-atk-went", SHOW.pull); } catch {}
  location.href = "/games/pink-kart?join=" + SHOW.kart + "&auto=1";
}
function atkCardStep() {
  const card = $("atkCard"), A = online && SHOW.ph === "atk" ? SHOW.atk : null, now = showNow();
  let went = ""; try { went = sessionStorage.getItem("pw-atk-went") || ""; } catch {}
  // THE WHEEL PICKED PINK KART and the lobby is open: you're taken in (your song link first)
  if (online && !amHost && SHOW.ph === "kart" && SHOW.pull && SHOW.kart && went !== SHOW.pull && atkWatch !== SHOW.pull) {
    card.classList.remove("hidden");
    const inp = $("atkSong"); inp.classList.remove("hidden"); $("atkCardNo").classList.remove("hidden");
    if (document.activeElement !== inp && inp.value !== $("netSong").value) inp.value = $("netSong").value;
    let t = "🏁 PINK KART · YOUR SONG FOR THE STAGE", msg = inp.value.trim() ? "THAT ISN'T A SOUNDCLOUD, YOUTUBE OR SPOTIFY LINK" : "PASTE YOUR SONG LINK TO RACE · THE TOP 2 GET PLAYED";
    if (mySong) {
      if (!atkGoAt) atkGoAt = now + 3000;
      t = `🏁 PINK KART · GOING IN ${Math.max(0, Math.ceil((atkGoAt - now) / 1000))}`; msg = "✓ YOUR SONG IS IN · LOBBY " + SHOW.kart;
      if (now >= atkGoAt) { atkGoAt = 0; kartGo(); return; }
    } else atkGoAt = 0;
    if ($("atkCardT").textContent !== t) $("atkCardT").textContent = t;
    if ($("atkCardMsg").textContent !== msg) $("atkCardMsg").textContent = msg;
    $("atkCardGo").classList.toggle("hidden", !mySong);
    return;
  }
  if (!A || now > A.end || went === A.id || atkWatch === A.id) { card.classList.add("hidden"); atkGoAt = 0; return; }
  card.classList.remove("hidden");
  const g = atkGame(A.game), landed = now >= SHOW.t0 + ATK_SPIN, open = now >= A.t0 - 300, inp = $("atkSong"), name = landed && g ? g.name : "SCORE ATTACK";
  if (document.activeElement !== inp && inp.value !== $("netSong").value) inp.value = $("netSong").value;
  inp.classList.toggle("hidden", !!amHost); $("atkCardNo").classList.toggle("hidden", !!amHost);
  const typed = inp.value.trim();
  let t = "", msg = "", go = false;
  if (A.game === "kart") { t = landed ? "🏁 PINK KART" : "🎡 NEXT GAME"; msg = amHost ? "YOUR KART LOBBY OPENED IN A NEW TAB · PRESS START RACE THERE WHEN EVERYONE IS IN" : mySong ? "✓ YOUR SONG IS IN · YOU GO IN WHEN THE LOBBY OPENS" : "PASTE YOUR SONG LINK TO PLAY · THE TOP 2 GET PLAYED"; atkGoAt = 0; }
  else if (amHost) { t = `🎯 ${name}`; msg = open ? "YOUR GAME OPENS IN A NEW TAB · THIS TAB KEEPS RUNNING THE SHOW" : "EVERYONE GOES IN WHEN THE WHEEL STOPS"; go = open; }
  else if (!mySong) { t = "🎵 YOUR SONG FOR THE STAGE"; msg = typed ? "THAT ISN'T A SOUNDCLOUD, YOUTUBE OR SPOTIFY LINK" : "PASTE YOUR SONG LINK TO PLAY · THE TOP 2 GET PLAYED"; atkGoAt = 0; }
  else if (!open) { t = `🎯 ${name}`; msg = "✓ YOUR SONG IS IN · YOU GO IN WHEN THE WHEEL STOPS"; atkGoAt = 0; }
  else {
    if (!atkGoAt) atkGoAt = Math.max(now + 3000, A.t0);
    const left = Math.ceil((atkGoAt - now) / 1000);
    t = `🎯 ${name} · GOING IN ${Math.max(0, left)}`; msg = "✓ YOUR SONG IS IN · ONE LIFE · MAKE IT COUNT"; go = true;
    if (now >= atkGoAt) { atkNote(); atkGoAt = 0; location.href = "/?play=" + A.game; return; }
  }
  if ($("atkCardT").textContent !== t) $("atkCardT").textContent = t;
  if ($("atkCardMsg").textContent !== msg) $("atkCardMsg").textContent = msg;
  $("atkCardGo").classList.toggle("hidden", !go);
}
on($("atkSong"), "input", () => { const b = $("netSong"); b.value = $("atkSong").value; b.dispatchEvent(new Event("input")); });
on($("atkSong"), "keydown", (e) => e.stopPropagation());
on($("atkSong"), "keyup", (e) => e.stopPropagation());
$("atkCardNo").onclick = () => { if (SHOW.atk) atkWatch = SHOW.atk.id; else if (SHOW.pull) atkWatch = SHOW.pull; toast("👀 WATCHING THIS ROUND · PLAY NOW ON THE BANNER IF YOU CHANGE YOUR MIND"); };
$("atkCardGo").onclick = () => {
  if (!SHOW.atk && SHOW.ph === "kart" && SHOW.pull && SHOW.kart && !amHost) return kartGo();
  if (!SHOW.atk || SHOW.atk.game === "kart") return;
  if (amHost) { window.open("/?play=" + SHOW.atk.game + "&hosttab=1", "_blank"); atkNote(); return; }
  atkNote(); location.href = "/?play=" + SHOW.atk.game;
};
// ---- the host's buttons (only for PINKMANE)
function showHostPanel() { $("showHost").classList.toggle("hidden", !(amHost || (RC && online))); }
const rcRef = (el) => { if (el.id) return { id: el.id }; const a = el.parentElement && el.parentElement.closest("[id]"); if (!a) return null; return { id: a.id, i: [...a.querySelectorAll("button,input,select,a")].indexOf(el) }; };
const rcFind = (r) => { if (!r || typeof r.id !== "string") return null; const a = $(r.id); if (!a || !$("showHost").contains(a)) return null; return typeof r.i === "number" ? a.querySelectorAll("button,input,select,a")[r.i] || null : a; };
// ...on PINKMANE's real tab: do what the iPad asked (only things inside the show panel), and send the panel's look back
function rcHostPacket(p) {
  if (!amHost || RC || !isHostName(p.from) || p.from === myId() || !p.d) return;
  RCH.seen = performance.now();
  for (const o of Array.isArray(p.d.ops) ? p.d.ops.slice(0, 20) : []) {
    const el = rcFind(o.r); if (!el || el.id === "b8Listen" || el.id === "hRaceOpen") continue;
    if (o.t === "click") el.click();
    else if (o.t === "val") el.value = String(o.v ?? "").slice(0, 400);
    else if (o.t === "input" || o.t === "change") { el.value = String(o.v ?? "").slice(0, 400); el.dispatchEvent(new Event(o.t, { bubbles: true })); }
    else if (o.t === "enter") el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true }));
  }
  RCH.sentT = 0;
}
function rcHostStep() {
  if (!amHost || RC || !online) return;
  const now = performance.now(); if (now - RCH.seen > 15000 || now - RCH.sentT < 400) return;
  const snap = {};
  for (const el of $("showHost").querySelectorAll("[id]")) {
    const o = { c: el.className, d: el.style.display }, tag = el.tagName;
    if (tag === "INPUT" || tag === "SELECT") { if (el.type !== "password" && el.type !== "file") o.v = el.value; if (tag === "SELECT") o.h = el.innerHTML; }
    else if (!el.querySelector("[id]")) { o.h = el.innerHTML; if (tag === "A") o.f = el.getAttribute("href") || ""; }
    snap[el.id] = o;
  }
  const js = JSON.stringify(snap);
  if (js === RCH.last && now - RCH.sentT < 4000) return;
  RCH.last = js; RCH.sentT = now;
  if (js.length < 60000) online.wire.send("rcs", { s: js }, { latest: true });
}
// ...on the iPad: show what the real tab says
function rcShow(p) {
  if (!RC || !isHostName(p.from) || !p.d || typeof p.d.s !== "string") return;
  let snap; try { snap = JSON.parse(p.d.s); } catch { return; }
  const now = performance.now();
  for (const id in snap) {
    const el = $(id), o = snap[id]; if (!el || !$("showHost").contains(el)) continue;
    if (el.id === "b8Listen" || el.id === "b8Src" || el.id === "hRaceOpen") { el.style.display = "none"; continue; }
    if (el.className !== o.c) el.className = o.c;
    if (el.style.display !== (o.d || "")) el.style.display = o.d || "";
    const busy = (el.tagName === "INPUT" || el.tagName === "SELECT") && (document.activeElement === el || now - (el._rcT || 0) < 2500 || RCH.dirty.has(el));
    if (typeof o.h === "string" && el.innerHTML !== o.h && !busy) el.innerHTML = o.h;
    if (typeof o.v === "string" && el.value !== o.v && !busy) el.value = o.v;
    if (typeof o.f === "string") { if (/^https:\/\//.test(o.f)) el.href = o.f; else el.removeAttribute("href"); }
  }
}
function rcSend(ops) { if (online) online.wire.send("rc", { ops }); }
function rcFlush() { const ops = []; for (const el of RCH.dirty) { const r = rcRef(el); if (r) ops.push({ t: "val", r, v: el.value }); } RCH.dirty.clear(); return ops; }
if (RC) {
  const sh = $("showHost"), isText = (el) => el.tagName === "INPUT" && !["range", "color", "checkbox"].includes(el.type);
  sh.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("button"); if (!b || !sh.contains(b)) return;
    e.stopPropagation(); e.preventDefault(); const r = rcRef(b); if (!r) return;
    rcSend([...rcFlush(), { t: "click", r }]); b.style.outline = "3px solid #fff"; setTimeout(() => (b.style.outline = ""), 200);
  }, true);
  for (const t of ["input", "change"]) sh.addEventListener(t, (e) => {
    const el = e.target; if (!el || !sh.contains(el)) return; e.stopPropagation(); el._rcT = performance.now();
    if (isText(el)) { RCH.dirty.add(el); if (t === "change") rcSend(rcFlush()); return; }
    const r = rcRef(el); if (!r) return; const k = (r.id || "") + (r.i ?? "");
    if (t === "change" || performance.now() - (RCH.thr[k] || 0) > 90) { RCH.thr[k] = performance.now(); rcSend([{ t, r, v: el.value }]); }
  }, true);
  const KD = "key" + "down";   // (capture phase needed here)
  sh.addEventListener(KD, (e) => { e.stopPropagation(); const el = e.target; if (e.key === "Enter" && el && isText(el)) { const r = rcRef(el); RCH.dirty.add(el); if (r) rcSend([...rcFlush(), { t: "enter", r }]); el.blur(); } }, true);
  // the page is only the panel
  const net = $("net"); for (const el of net.parentNode.children) if (el !== net && el.id !== "toast") el.style.display = "none";
  net.classList.remove("hidden", "shut", "gone"); net.style.cssText = "position:absolute;inset:0;width:auto;max-width:none;max-height:none;overflow-y:auto;font-size:15px;padding:16px;box-sizing:border-box;z-index:99;-webkit-overflow-scrolling:touch";
  const st = document.createElement("style"); st.textContent = "#net button, #net input, #net select { font-size: 15px !important; padding: 10px !important; min-height: 42px; } #net input[type=range] { width: 100%; min-height: 34px; } #net .nsl { font-size: 13px; margin-top: 14px; } #net #hStage, #net #hChill, #net #netHide, #net #songBox { display: none !important; } #net #netRoom { display: none; }";
  document.head.appendChild(st);
  net.querySelector(".nt").firstChild.textContent = "🎛 PINKMANE'S REMOTE ";
  $("netName").value = "PINKMANE";
}
// THE ONE MUSIC BOX (host panel): what's playing right now, and PLAY / STOP / SKIP for it.
//   a song or video on the stage  -> STOP ends it, SKIP ends it (the next winner's song is next)
//   otherwise your background music -> STOP / PLAY switches it, SKIP = the next track
const stagePlaying = () => !!media && (SHOW.ph === "song" || media.kind === "mp4");
function musicBoxStep() {
  if (!amHost) return;
  const stage = stagePlaying(), bg = !!(BG.el && !BG.el.paused);
  const now = stage ? "🎤 ON STAGE: " + (SHOW.ph === "song" && SHOW.song ? (SHOW.song.title || SHOW.song.name) : "VIDEO FROM YOUR PC") : bg ? "♪ " + BG.title : "NOTHING PLAYING";
  if ($("hNow").textContent !== now) $("hNow").textContent = now;
  { const l = SHOW.ph === "song" && SHOW.song ? String(SHOW.song.link || "") : ""; if ($("hLink").textContent !== l) { $("hLink").textContent = l; if (/^https:\/\//.test(l)) $("hLink").href = l; else $("hLink").removeAttribute("href"); } }
  { const pl = showPaused() ? "▶ RESUME" : "⏸ PAUSE"; if ($("hPause").textContent !== pl) { $("hPause").textContent = pl; $("hPause").classList.toggle("on", showPaused()); } }
  const lab = stage || bg ? "⏹ STOP" : "▶ PLAY";
  if ($("hPlay").textContent !== lab) $("hPlay").textContent = lab;
}
function stageStop() { if (SHOW.ph === "song") songEnded = true; else stopMedia(); }
$("hPlay").onclick = () => { if (!amHost) return; if (stagePlaying()) stageStop(); else bgToggle(); };
$("hStart").onclick = () => { if (!amHost) return; SHOW.q = []; SHOW.song = null; SHOW.ph = "kart"; SHOW.t0 = showNow(); sendShow(); };
// PLAY IN: where the songs and videos YOU start play (and where everyone is taken): the stage or the chill room
let HOST_V = "";
$("hVenue").addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-v]"); if (!b) return; HOST_V = b.dataset.v === "chill" ? "chill" : ""; $("hVenue").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); toast(HOST_V ? "🛋 WHAT YOU PLAY NOW GOES TO THE CHILL ROOM" : "🎤 WHAT YOU PLAY NOW GOES TO THE STAGE"); });
$("hRace").onclick = () => { if (!amHost || !SONGS.length) return; const s = stageSong(); SHOW.song = { id: myId(), name: "PINKMANE", link: s.file, title: s.title, v: HOST_V }; SHOW.ph = "song"; SHOW.t0 = showNow(); sendShow(); };
$("hPause").onclick = () => {
  if (!amHost || SHOW.ph !== "song") { toast("⏸ NOTHING ON THE STAGE TO PAUSE"); return; }
  if (showPaused()) { SHOW.pt = showNow() - SHOW.t0 - SHOW.pz * 1000; SHOW.pz = 0; toast("▶ PLAYING AGAIN"); }
  else { SHOW.pz = Math.max(0.01, songEl()); SHOW.pt0 = SHOW.t0; toast("⏸ PAUSED FOR EVERYONE"); }
  sendShow();
};
$("hSkip").onclick = () => { if (!amHost) return; if (stagePlaying()) stageStop(); else bgSkip(); };
$("hOk").onclick = () => { if (!amHost || SHOW.ph !== "ok" || !SHOW.q.length) return; SHOW.song = SHOW.q.shift(); SHOW.ph = "song"; SHOW.t0 = showNow(); sendShow(); };
$("hNo").onclick = () => { if (!amHost || SHOW.ph !== "ok") return; SHOW.q.shift(); if (!SHOW.q.length) { SHOW.ph = "kart"; SHOW.t0 = showNow(); } sendShow(); };
$("hVid").onclick = () => { if (!amHost) return; SHOW.vid = !SHOW.vid; $("hVid").textContent = SHOW.vid ? "VIDEO: ON" : "VIDEO: OFF (SOUND ONLY)"; if (SHOW.ph !== "off") sendShow(); };
{   // the video + visuals pickers (filled from the lists in PinkWorld.tsx)
  const vp = $("hVidPick"), sp = $("hVisPick");
  vp.innerHTML = VIDEOS.length ? VIDEOS.map((v, i) => `<option value="${i}">${String(v.title || v.file).replace(/</g, "")}</option>`).join("") : "<option>(NO VIDEOS YET · PUT MP4s IN public/videos)</option>";
  sp.innerHTML = `<option value="-1">LIVE PINK TUNNEL (MOVES WITH THE MUSIC)</option>` + VISUALS.map((v, i) => `<option value="${i}">${String(v.title || v.file).replace(/</g, "")}</option>`).join("");
  $("hVidPlay").onclick = () => { const v = VIDEOS[Number(vp.value)]; if (!amHost || !v) return; SHOW.song = { id: myId(), name: "PINKMANE", link: v.file, title: v.title || "VIDEO", v: HOST_V }; SHOW.ph = "song"; SHOW.t0 = showNow(); sendShow(); };
  $("hVidPc").onclick = () => $("bVidBig").click();
  sp.onchange = () => { if (!amHost) return; vjSend({ vis: Number(sp.value) }); };
}
$("hAtkGame").innerHTML = `<option value="spin">🎡 SPIN THE WHEEL</option>` + WHEEL_GAMES.map((g) => `<option value="${g.id}">${g.name}</option>`).join("");
$("hAtkGo").onclick = atkStart;
$("hAtkEnd").onclick = atkEnd;
$("hRaceOpen").onclick = () => {   // your own ghost race lobby, in a new tab (this tab keeps running the show)
  if (!amHost) return;
  try { localStorage.setItem("pinkkart-name", "PINKMANE"); const oc = $("netOwner").value.trim(); if (oc) localStorage.setItem("pinkrun-owner", oc); localStorage.removeItem("pw-kart-from"); } catch {}
  window.open("/?play=" + $("hRaceGame").value + "&race=new&hosttab=1", "_blank");
  toast("👻 YOUR LOBBY OPENED IN A NEW TAB · THE JOIN BUTTON SHOWS ON THE BANNER HERE");
};
$("hEnd").onclick = () => {
  if (!amHost) return;
  if (SHOW.atk) fetch("/api/attack", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ act: "stop", owner: $("netOwner").value.trim() }) }).catch(() => {});
  SHOW.ph = "off"; SHOW.song = null; SHOW.q = []; SHOW.atk = null; sendShow();
};
$("hStage").onclick = () => placeCrowd();
// PLAY THIS LINK: the song on now didn't play? Paste its link (or SoundCloud's "Embed" code) and it starts again, for everyone
$("hLinkGo").onclick = () => {
  if (!amHost) return;
  let v = $("hLinkIn").value.trim(); if (!v) return;
  const m = /https:\/\/w\.soundcloud\.com\/player\/\?[^"'\s<>]+/i.exec(v);
  if (m) { try { const u = new URL(m[0].replace(/&amp;/g, "&")), inner = new URL(u.searchParams.get("url")), sec = u.searchParams.get("secret_token") || inner.searchParams.get("secret_token"); inner.search = sec ? "?secret_token=" + sec : ""; v = inner.toString(); } catch {} }   // (an embed code: its track address + secret code)
  else v = (NETAPI && NETAPI.cleanLink ? NETAPI.cleanLink(v) : v) || (/^https:\/\/api\.soundcloud\.com\//.test(v) ? v : "");
  if (!v || !mediaKind(v)) { toast("THAT LINK CAN'T BE PLAYED"); return; }
  const base = SHOW.ph === "song" && SHOW.song ? SHOW.song : { id: myId(), name: "PINKMANE", title: "" };
  SHOW.song = { ...base, link: v.slice(0, 300), v: base.name === "PINKMANE" ? HOST_V : base.v }; SHOW.ph = "song"; SHOW.t0 = showNow(); $("hLinkIn").value = ""; sendShow(); toast("▶ PLAYING THE LINK FOR EVERYONE");
};
$("hChill").onclick = () => placeChillSeat();
// VJ sliders (host only): changes apply here straight away and go out to everyone, at most ~8 times a second
let vjSendT = 0, vjQueued = null;
function vjSend(d) {
  applyVj(d);
  if (!online || !(amHost || (deckOn && canDeck()))) return;   // (PINKMANE, or one of his mods standing at the DJ deck)
  vjQueued = { ...(vjQueued || {}), ...d };
  const now = performance.now();
  if (now - vjSendT > 120) { online.wire.send("vj", vjQueued); vjQueued = null; vjSendT = now; }
  else setTimeout(() => { if (vjQueued && online) { online.wire.send("vj", vjQueued); vjQueued = null; vjSendT = performance.now(); } }, 130);
}
for (const [id, k] of [["vjTrip", "trip"], ["vjHue", "hue"], ["vjWarp", "warp"], ["vjLights", "lights"]]) $(id).addEventListener("input", (e) => vjSend({ [k]: Number(e.target.value) }));
for (const [id, k] of [["dkTrip", "trip"], ["dkHue", "hue"], ["dkWarp", "warp"], ["dkLights", "lights"]]) $(id).addEventListener("input", (e) => { if (deckOn && canDeck()) vjSend({ [k]: Number(e.target.value) }); });
// FULL SCREEN: the whole game fills the screen (no tabs, no address bar). Esc (or the button again) to leave
const FS_OK = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
function toggleFs() {
  try {
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const d = document.documentElement, r = (d.requestFullscreen || d.webkitRequestFullscreen).call(d); if (r && r.then) r.then(() => { try { navigator.keyboard && navigator.keyboard.lock && navigator.keyboard.lock(["Escape"]).catch(() => {}); } catch {} toast("⛶ FULL SCREEN · ALT OR ` = MOUSE BACK · HOLD ESC TO LEAVE"); }).catch(() => toast("FULL SCREEN ISN'T ALLOWED HERE")); }
  } catch { toast("FULL SCREEN ISN'T ALLOWED HERE"); }
}
const fsLook = () => { const on = !!fsEl(); $("fsBtn").textContent = on ? "✕ EXIT FULL SCREEN" : "⛶ FULL SCREEN"; $("fsBtn").classList.toggle("on", on); $("pFull").textContent = on ? "✕" : "⛶"; };
on(document, "fullscreenchange", fsLook); on(document, "webkitfullscreenchange", fsLook);
$("netHide").onclick = () => netPanel(false); $("netPill").onclick = () => netPanel(true);
for (const id of ["netHide", "netPill"]) $(id).addEventListener("pointerdown", (e) => e.stopPropagation());
$("fsBtn").onclick = toggleFs; $("pFull").onclick = toggleFs;
$("escResume").onclick = () => escMenu(false);
$("pPause").onclick = () => escMenu(true); $("pPause").addEventListener("pointerdown", (e) => e.stopPropagation());
$("escMenu").onclick = (e) => { if (e.target.id === "escMenu") escMenu(false); };
$("escMenu").addEventListener("pointerdown", (e) => e.stopPropagation());
$("escMenu").onkeydown = (e) => { if (e.code !== "Escape") e.stopPropagation(); };
document.body.classList.toggle("calm", PSET.calm);
$("sVol").oninput = (e) => { const v = $("vol"); v.value = e.target.value; v.dispatchEvent(new Event("input", { bubbles: true })); };
$("sSens").oninput = (e) => { PSET.sens = e.target.value / 100; setSave(); };
$("sFov").oninput = (e) => { PSET.fov = e.target.value / 100; setSave(); };
$("sBg").onclick = () => { bgToggle(); escLook(); };
$("sInv").onclick = () => { PSET.inv = !PSET.inv; setSave(); escLook(); };
$("sCalm").onclick = () => { PSET.calm = !PSET.calm; setSave(); if (PSET.calm) B808.k = 0; document.body.classList.toggle("calm", PSET.calm); escLook(); };
$("sFull").onclick = () => { toggleFs(); setTimeout(escLook, 400); };
$("sQual").onclick = () => { qi = qi === QUALITY.length - 1 ? -1 : qi + 1; makeTargets(); escLook(); };
$("escKeys").onclick = () => $("escKeyList").classList.toggle("hidden");
$("escReset").onclick = () => { Object.assign(PSET, { sens: 1, inv: false, fov: 1, calm: false }); setSave(); escLook(); toast("↺ SETTINGS RESET"); };
$("escGames").onclick = () => { location.href = "/"; };
$("tapSound").onclick = (e) => { e.stopPropagation(); if (actx) actx.resume(); if (media && media.kick) media.kick(); if (media) media.t0 = performance.now(); };   // (the tap itself is what lets a phone play sound)
$("tapSound").addEventListener("pointerdown", (e) => e.stopPropagation());
$("dockMsg").onclick = () => $("tapSound").click();
$("dockMin").onclick = () => { DOCK_MINI = !DOCK_MINI; };
for (const id of ["dockMin", "dockBar", "pFull"]) $(id).addEventListener("pointerdown", (e) => e.stopPropagation());
// REQUESTS (PINKMANE's panel): open / close them (no games needed: a chill mode), skip to the next one, clear the line
$("hReq").onclick = () => {
  if (!amHost) return;
  SHOW.req = !SHOW.req; $("hReq").classList.toggle("on", SHOW.req); $("hReq").textContent = SHOW.req ? "🎵 REQUESTS: ON" : "🎵 REQUESTS: OFF";
  if (SHOW.req && SHOW.ph === "off") { SHOW.ph = "req"; SHOW.t0 = showNow(); }
  if (!SHOW.req && SHOW.ph === "req") SHOW.ph = "off";
  toast(SHOW.req ? "🎵 REQUESTS OPEN · PEOPLE TYPE /r + A LINK" : "🎵 REQUESTS CLOSED"); sendShow();
};
$("hReqNext").onclick = () => { if (!amHost || !REQ.length) return; const r = REQ.shift(); SHOW.song = { id: "req:" + r.id, name: r.name, link: r.link, title: "REQUEST", v: HOST_V }; SHOW.ph = "song"; SHOW.t0 = showNow(); sendShow(); };
$("hReqClear").onclick = () => { if (!amHost) return; REQ.length = 0; sendShow(); toast("🎵 THE LINE IS CLEARED"); };
$("fsBtn").addEventListener("pointerdown", (e) => e.stopPropagation());
$("shoutGo").onclick = shoutSend; $("shoutNo").onclick = () => $("shoutBox").classList.add("hidden");
$("shoutBox").querySelector("input").onkeydown = (e) => { if (e.key === "Enter") shoutSend(); if (e.key === "Escape") $("shoutBox").classList.add("hidden"); };
$("shoutBox").addEventListener("pointerdown", (e) => e.stopPropagation());
$("dkFlash").onclick = () => { if (deckOn && canDeck()) vjSend({ flash: 1 }); };
$("deckVj").addEventListener("pointerdown", (e) => e.stopPropagation());
$("vjFlash").onclick = () => vjSend({ flash: 1 });
$("b8Listen").onclick = b8Listen;
$("hMixGo").onclick = () => { if (!amHost && NETAPI) return; if (MIX.ids.length) { mixSet(""); return; } mixSet($("hMixIn").value.trim()); };
$("hMixIn").onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") $("hMixGo").click(); };
try { const mx = localStorage.getItem("pw-mix"); if (mx) $("hMixIn").value = mx; } catch {}
$("mZoomB").onclick = () => { FX.lock = !FX.lock; fxLabel(); };
$("mFxB").onclick = () => fxSpeedNext();
fxLabel();
{
  const mv = $("musView"), img = mv.querySelector("img");
  const aim = (e) => { const r = img.getBoundingClientRect(); img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; };
  img.addEventListener("click", (e) => { if (mv.classList.contains("art")) return; aim(e); img.classList.toggle("zoom"); });
  // DRAWINGS: hold and drag to tilt and turn it (like a cover on Spotify), let go and it springs back; a quick tap spins it right round
  let drag = null;
  img.addEventListener("pointerdown", (e) => { if (!mv.classList.contains("art")) return; e.preventDefault(); drag = { x: e.clientX, y: e.clientY, moved: 0 }; img.setPointerCapture(e.pointerId); img.style.transition = "none"; });
  img.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    img.style.transform = `perspective(1100px) rotateY(${dx * 0.45}deg) rotateX(${Math.max(-40, Math.min(40, -dy * 0.3))}deg) scale(0.92)`;
  });
  const let_go = () => {
    if (!drag) return;
    const tap = drag.moved < 6; drag = null;
    if (tap) {   // a spin, then back to rest without a jump
      img.style.transition = "transform 0.9s cubic-bezier(0.2, 0.8, 0.2, 1)"; img.style.transform = "perspective(1100px) rotateY(360deg)";
      setTimeout(() => { img.style.transition = "none"; img.style.transform = ""; }, 920);
    } else { img.style.transition = "transform 0.55s cubic-bezier(0.3, 1.6, 0.5, 1)"; img.style.transform = ""; }   // (springs back, with a little bounce)
  };
  img.addEventListener("pointerup", let_go); img.addEventListener("pointercancel", let_go);
  img.addEventListener("pointermove", (e) => { if (img.classList.contains("zoom")) aim(e); });
  on(document, "fullscreenchange", () => { if (!document.fullscreenElement && MUS_LOOK.open) museumOpen(-1); });
}
$("musView").addEventListener("click", (e) => { const sb = e.target.closest(".mvStages button"); if (sb) { museumStage(+sb.dataset.st); return; } const b = e.target.closest("button"), i = +$("musView").dataset.i; if (!b) { if (e.target.id === "musView") museumOpen(-1); return; } const k = +b.dataset.mv; museumOpen(k === 0 ? -1 : (i + k + ARTLIST.length) % ARTLIST.length); });
// the stage colour: the colour this song feels like (the floor and the flames take it, for everyone)
$("vjStage").addEventListener("input", (e) => { vjSend({ stage: e.target.value }); try { localStorage.setItem("pw-stagecol", e.target.value); } catch {} });
$("vjRainbow").onclick = () => { vjSend({ stage: "rainbow" }); try { localStorage.setItem("pw-stagecol", "rainbow"); } catch {} };
try { const sc = localStorage.getItem("pw-stagecol"); if (sc) applyVj({ stage: sc }); } catch {}
const skySet = (v) => { vjSend({ sky: v }); try { localStorage.setItem("pw-skycol", v); } catch {} };
$("vjSky").addEventListener("input", (e) => skySet(e.target.value)); $("vjSkyRb").onclick = () => skySet("rainbow"); $("vjSkyOff").onclick = () => skySet("");
try { const kc = localStorage.getItem("pw-skycol"); if (kc) applyVj({ sky: kc }); } catch {}
$("vjReset").onclick = () => { for (const [id, v] of [["vjTrip", 0], ["vjHue", 0], ["vjWarp", 0], ["vjLights", 0.5]]) $(id).value = v; vjSend({ trip: 0, hue: 0, warp: 0, lights: 0.5 }); };

// ---------------------------------------------------------------- DRAWING A CHARACTER (you, and everyone else online)
// P = { av (the built look), x, y, z, yaw, walk, moving 0..1, speed, ride, item, hitK, lean, emote, armL, armR, exhale, hidden }
function drawAvatar(P, t, dt, pulse) {
  const ride = P.ride, item = P.item, hitK = P.hitK, AVt = P.av, moving = P.moving;
  const seat = ride === 2 ? 2.15 : ride === 1 ? 0.18 : ride === 3 ? -0.62 : 0;
  const bob = ride === 2 ? Math.abs(Math.sin(P.walk * 1.1)) * 0.14 * moving : ride === 0 ? Math.abs(Math.sin(P.walk * 1.7)) * 0.05 * moving : 0;
  const swimming = P.y < WATER - 0.4 && ride !== 3 && !(inMuseum(P.x, P.z, 1) && P.y < MUS_FL + MUS_WALL);   // (anyone this low is in the sea)
  let base = T(P.x, P.y, P.z, P.yaw);
  if (P.tilt === undefined || P !== mineRef) {   // other players: feel the slope under them too
    if ((ride === 1 || ride === 2) && !(inMuseum(P.x, P.z, 1) && P.y < MUS_FL + MUS_WALL)) { const L = ride === 1 ? 0.6 : 1.05, sy = Math.sin(P.yaw), cy2 = Math.cos(P.yaw), g1 = floorAt(P.x + sy * L, P.z + cy2 * L), g2 = floorAt(P.x - sy * L, P.z - cy2 * L); P.tiltS = (P.tiltS || 0) + ((P.y <= Math.max(g1, g2) + 0.3 ? Math.atan(Math.max(-1.2, Math.min(1.2, (g1 - g2) / (2 * L)))) : 0) - (P.tiltS || 0)) * Math.min(1, dt * 10); }
    else P.tiltS = 0;
  }
  const tl = P === mineRef ? P.tilt || 0 : P.tiltS || 0;
  if (Math.abs(tl) > 0.005) base = chain(base, M4.rx(-tl));   // (front up on an uphill)
  if (swimming) base = chain(base, M4.tr(0, 1.3, 0), M4.rx(1.15 * moving), M4.tr(0, -1.3, 0));   // swimming along: lying forward in the water
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  const sw = ride === 0 ? Math.sin(P.walk * 1.7) * moving : 0;   // (arms only swing with your steps when you walk)
  // riding (skate / carpet / horse): the arms float, slow and smooth, a bit out for balance on the skate
  const AS = P.armL;   // (kept between frames: how "riding" the arms are, and their own slow clock)
  AS.k = (AS.k ?? 0) + ((ride === 0 ? 0 : 1) - (AS.k ?? 0)) * Math.min(1, dt * 3);
  AS.t = (AS.t ?? t) + dt * (1 - AS.k * 0.5);
  const armK = AS.k, tS = AS.t;
  if (ride === 2) {
    draw(HZ.body, chain(base, M4.tr(0, bob * 0.6, 0)));
    for (const [s, f] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) draw(HZ.leg, chain(base, M4.tr(s * 0.28, 1.35 + bob * 0.6, f * 0.8), M4.rx(Math.sin(P.walk * 1.1 + (s * f > 0 ? 0 : Math.PI)) * 0.55 * moving)));
  }
  if (ride === 1) draw(skate, chain(base, M4.rz(P.lean * 2), M4.tr(0, 0.15, 0), M4.rz((P.flip || 0) * 6.2832), M4.tr(0, -0.15, 0)));   // (KICKFLIP: the board spins once under your feet)
  if (ride === 3) draw(buildCarpet(t, P.speed), chain(base, M4.rz(P.lean * 1.5), M4.rx(-P.speed * 0.006)));
  if (P.hidden) return;
  const emo = ride === 0 ? P.emote : 0;   // 1 dance, 2 wave, 3 sit
  const SK = ride === 1 ? -1.35 : 0;   // on the skate the body turns sideways
  const body = chain(base, M4.tr(0, seat + bob * 0.6 + (emo === 1 ? Math.abs(Math.sin(t * 6)) * 0.12 : 0) + (emo === 3 ? -0.62 : 0), ride === 2 ? -0.05 : 0), M4.rz(ride === 3 ? P.lean * 1.5 : 0), M4.ry(SK), M4.rx(ride === 1 ? P.lean * 1.4 : 0), M4.ry(emo === 1 ? Math.sin(t * 3) * 0.35 : 0));
  const legSw = swimming ? Math.sin(t * 9) * 0.35 : ride === 0 ? sw * 0.55 : 0;   // (swimming: little kicks)
  if (ride === 3 || emo === 3) for (const s of [-1, 1]) draw(AVt.leg, chain(body, M4.tr(s * 0.14, 1.0, 0), M4.ry(-s * 0.5), M4.rx(-1.45)));
  else if (ride === 2) for (const s of [-1, 1]) draw(AVt.leg, chain(body, M4.tr(s * 0.42, 1.0, 0.1), M4.rz(s * 0.9), M4.rx(-0.4)));
  else if (ride === 1) for (const s of [-1, 1]) draw(AVt.leg, chain(body, M4.tr(s * 0.24, 1.0, 0), M4.rz(s * 0.16), M4.rx(0.05)));   // feet apart along the board, knees a bit out
  else for (const s of [-1, 1]) draw(AVt.leg, chain(body, M4.tr(s * 0.15, 1.0, 0), M4.rx(legSw * s + (emo === 1 ? Math.sin(t * 6 + s) * 0.25 : 0))));
  const torso = chain(body, M4.tr(0, 1.0, 0), M4.rz(Math.sin(t * 1.3) * 0.03 + (emo === 1 ? Math.sin(t * 6) * 0.12 : 0)));
  draw(AVt.body, torso);
  const wig = (0.07 + 0.05 * moving) * (1 - armK * 0.55) + pulse * 0.08 * (1 - armK * 0.7);
  draw(wiggleArm(P.armL, emo === 1 || P.zip ? ARM_UP_L : ARM_L, tS, 0, false, wig * (emo === 1 ? 2 : 1.3), false, AVt), chain(torso, M4.tr(-0.2, 0.55, 0), M4.rx(-sw * 0.35), M4.rz(-(ride === 1 ? 0.5 : ride === 3 ? 0.15 : 0) * armK)));
  const head = chain(torso, M4.tr(0, 1.02, 0.02), M4.ry(-SK * 0.85), M4.rx(Math.sin(t * 1.1) * 0.04 - hitK * 0.12), M4.ry(Math.sin(t * 0.6) * 0.08 * (1 - hitK)));
  const waving = emo === 2 || !!P.wave;
  const armM = chain(torso, M4.tr(0.2, 0.55, 0), M4.rz((waving ? Math.sin(t * 9) * 0.35 : 0) + (ride === 1 ? 0.3 : 0) * armK));
  const dk = P.drink || 0, armPts = emo === 1 || waving || P.zip ? ARM_UP_R : item === 0 ? lerpPts(ARM_HOLD, ARM_HIT, hitK) : item === 1 ? (dk > 0 ? lerpPts(ARM_R, ARM_HIT, dk) : ARM_R) : ARM_FREE;
  draw(wiggleArm(P.armR, armPts, tS, 2.1, item !== 2, item === 2 ? wig * 1.3 : wig * (1 - hitK * 0.8), item === 0, AVt), armM);
  draw(swimming ? AVt.swimHead || (AVt.swimHead = buildHead({ ...AVt.look, acc: 8 })) : AVt.head, head);
  P.headPos = apply(head, 0, 0.9, 0);   // (for the name over their head)
  if (item === 0) {
    const hB = apply(armM, ...P.armR.jB), hD = applyN(armM, ...P.armR.jD), mouth = apply(head, 0.05, -0.13, 0.31);
    const out = [hB[0] - mouth[0], hB[1] - mouth[1], hB[2] - mouth[2]], ol = Math.hypot(...out) || 1;
    const D = hD.map((v, i) => v + (out[i] / ol - v) * hitK), B = hB.map((v, i) => v + (mouth[i] - v) * hitK);
    const jm = jointAt(B, D);
    draw(PM.joint, jm);
    const tip = apply(jm, 0.26, 0, 0);
    if (hitK > 0.6) draw(PM.ember, T(tip[0], tip[1], tip[2]));
    if (Math.random() < dt * (12 + hitK * 20)) puffs.push({ p: tip, v: [(Math.random() - 0.5) * 0.2, 0.5, (Math.random() - 0.5) * 0.2], life: 2.6, s: 0.05, g: 0.2, a: 0.28, col: [0.76, 0.74, 0.82] });
    if (P.exhale) for (let i = 0; i < 34; i++) puffs.push({ p: [mouth[0], mouth[1], mouth[2]], v: [fx * (0.6 + Math.random()) + (Math.random() - 0.5) * 0.5, 0.25 + Math.random() * 0.35, fz * (0.6 + Math.random()) + (Math.random() - 0.5) * 0.5], life: 3.2, s: 0.07 + Math.random() * 0.05, g: 0.35, a: 0.24, col: [0.7, 0.68, 0.76] });
  }
  if (item === 1) draw(PM.potion, chain(torso, M4.tr(0.28 - (P.drink || 0) * 0.2, 1.12 + (P.drink || 0) * 0.35, 0.42), M4.rz((P.drink || 0) * 2.2)));   // (tipped up to the mouth while drinking)
}
// ---------------------------------------------------------------- drawing
const ATTRS = [["aPos", 3, 0], ["aNrm", 3, 3], ["aCol", 3, 6], ["aUv", 2, 9], ["aTile", 2, 11], ["aEm", 1, 13], ["aW", 4, 14]];
let VIEW, PROJ;
let SHOT = null, CLEAN = false;   // (test pictures only, ?local: a set camera, and no wobble / crawl, so things are drawn plain)
function draw(mesh, model = M4.id(), o = {}) {
  gl.uniform1f(P.u.uSolid, CLEAN || !(o.terrain || o.melt || o.water || o.wob || o.vis) ? 1 : 0);
  gl.uniform1f(P.u.uMelt, o.melt && !CLEAN ? 1 : 0); gl.uniform1f(P.u.uWob, (o.wob || o.melt) && !CLEAN ? 1 : 0);
  gl.uniformMatrix4fv(P.u.uM, false, model); gl.uniformMatrix3fv(P.u.uN, false, norm3(model));
  const tn = o.tint; gl.uniform4f(P.u.uTint, tn ? tn[0] : 0, tn ? tn[1] : 0, tn ? tn[2] : 0, tn ? tn[3] : 0);
  gl.uniform1f(P.u.uWater, o.water ? 1 : 0); gl.uniform1f(P.u.uTerrain, o.terrain ? 1 : 0); gl.uniform1f(P.u.uWind, o.wind ? 1 : 0); gl.uniform1f(P.u.uFlat, o.flat ? 1 : 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
  for (const [n, s, off] of ATTRS) { const a = P.a(n); if (a < 0) continue; gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, STRIDE * 4, off * 4); }
  gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
}
function fullscreen(pr) { gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); const a = pr.a("aPos"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6); }
const puffs = [];
let last = performance.now(), bass = 0;
function frame(now) {
  if (RC) {   // the remote draws nothing: it just says "I'm here" to the real tab every few seconds
    if (online && now - RCH.helloT > 4000) { RCH.helloT = now; rcSend([]); }
    requestAnimationFrame(frame); return;
  }
  autoQuality(now);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (analyser) { analyser.getByteFrequencyData(spec); analyser.getByteTimeDomainData(wave); }
  const showBeat = media && media.kind !== "none" && !(audioEl && !audioEl.paused);   // (the stage's songs come from players we can't listen to: a beat instead)
  const vjBeat = performance.now() - VJ.beatT < 1500;
  const b = vjBeat ? VJ.beat : showBeat ? 0.42 + 0.4 * Math.max(0, Math.sin(t * 12.566)) : analyser ? (spec[1] + spec[2] + spec[3]) / 765 : 0.3 + 0.1 * Math.sin(t * 2);
  bass += (b - bass) * 0.3;
  const pulse = 0;   // (the whole picture used to throb on the beat: glow, shake, flames, floor. PINKMANE hated it, so it's off for good)

  // ---- moving
  padStep();
  if (!canRide(ride)) ride = 0;
  if (!isBoss() && audioEl && !audioEl.paused) audioEl.pause();
  if (!isBoss() && rec) toggleRec();
  if (!isBoss() && tripOn) tripOn = false;
  if (!isBoss() && (cine || portrait)) { cine = 0; cineInit = false; if (portrait) { portrait = false; makeTargets(); } }
  if (deckOn && !canDeck()) deckOn = false;
  if (deckOn && canDeck() && document.pointerLockElement === C) document.exitPointerLock();   // (at the deck the mouse is free, to slide the sliders on it)
  const top = [6, 13, 18, 16][ride] * (me.swim ? 0.6 : 1) * (keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > 0.94 ? 1.7 : 1);
  let fwd = Math.max(-1, Math.min(1, (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y)), side = Math.max(-1, Math.min(1, (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x));
  if (keys.ArrowLeft) me.yaw += 1.8 * dt; if (keys.ArrowRight) me.yaw -= 1.8 * dt;
  if (crOpen || (racing() && SHOW.ph === "count")) { fwd = 0; side = 0; }
  const inGallery = inMuseum(me.x, me.z) && me.y < MUS_FL + MUS_WALL;   // (in the gallery A / D step sideways, the view doesn't turn)
  if (inGallery) { /* keep side: you walk (or skate, or fly) left and right */ }
  else if (ride > 0) { me.yaw -= side * 1.6 * dt; side = 0; }
  else if (fwd !== 0) { me.yaw -= side * 2.2 * dt * Math.sign(fwd); side = 0; }   // walking: A / D steer while you go forward (standing still they step sideways)
  me.speed += (fwd * top - me.speed) * Math.min(1, dt * (ride === 1 ? 1.5 : ride === 2 ? 2.2 : ride === 3 ? 1.2 : 8));
  const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
  for (const h of houses) { h.yNow = h.y + Math.sin(t * 0.7 + h.ph) * 1.5; h.ryNow = h.ry + Math.sin(t * 0.2 + h.ph) * 0.15; }
  const ox = me.x, oz = me.z, bodyH = ride === 2 ? 3.2 : 1.9, step = ride === 3 ? 1.6 : 1.2;
  me.x += (fx * me.speed - fz * side * top) * dt; me.z += (fz * me.speed + fx * side * top) * dt;   // (D steps right on screen, A left)
  const stuckNow = solidStand(ox, oz, me.y, bodyH, step) === null;   // (already inside something, e.g. it moved onto you: never trap you, let you walk out)
  if (me.zip < 0 && !stuckNow && solidStand(me.x, me.z, me.y, bodyH, step) === null) {   // bumped into something: slide along it
    if (solidStand(me.x, oz, me.y, bodyH, step) !== null) me.z = oz;
    else if (solidStand(ox, me.z, me.y, bodyH, step) !== null) me.x = ox;
    else { me.x = ox; me.z = oz; }
    me.speed *= 0.6;
  }
  me.x = Math.max(-HALF + 5, Math.min(HALF - 5, me.x)); me.z = Math.max(-HALF + 5, Math.min(HALF - 5, me.z));
  // SWIMMING: in water deeper than your chest you swim (no more walking on the sea). C / ▼ dives, SPACE / ▲ comes up.
  const hall = inMuseum(me.x, me.z) && me.y < MUS_FL + MUS_WALL;   // in the gallery, under the hill: its floor is the ground
  if (hall && ride === 2) ride = 0;
  const floor = hall ? MUS_BOT() : floorAt(me.x, me.z), deep = WATER - floor;   // (in the gallery: the lowest floor; the floors above are solid slabs)
  me.swim = !hall && ride !== 3 && deep > 1.3;
  if (me.swim && (ride === 1 || ride === 2)) ride = 0;   // (the skate and the horse stay on land)
  if (me.swim && !me.wasSwim) toast("🥽 SWIMMING · C or ▼ = DIVE · SPACE or ▲ = UP");
  me.wasSwim = me.swim;
  // THE GROUND UNDER YOU, felt at your feet / the ends of the board / the horse's hooves (not just the middle), so
  // nothing sinks into a slope; and how steep it is along the way you face (the board and the horse tilt with it)
  const footL = ride === 1 ? 0.6 : ride === 2 ? 1.05 : ride === 3 ? 1.5 : 0.25, footW = ride === 3 ? 1.0 : 0.22;
  const gAt = hall ? () => MUS_BOT() : ride === 3 ? groundH : floorAt;
  const gF = gAt(me.x + fx * footL, me.z + fz * footL), gB = gAt(me.x - fx * footL, me.z - fz * footL);
  const gL = gAt(me.x + fz * footW, me.z - fx * footW), gR = gAt(me.x - fz * footW, me.z + fx * footW);
  const slopeF = (gF - gB) / (2 * footL);   // + = uphill ahead
  if (ride !== 3 && !me.swim && me.zip < 0 && me.y <= Math.max(gF, gB) + 0.4) {
    const up = slopeF * Math.sign(me.speed || 1);
    if (up > 1.7) { me.x = ox; me.z = oz; me.speed *= 0.3; }   // a cliff: you can't walk up a wall
    else if (ride === 1) me.speed = Math.max(-top * 1.6, Math.min(top * 1.6, me.speed - slopeF * 11 * dt));   // SKATE: downhill rolls you faster, uphill slows you
    else if (up > 0.45) me.speed *= 1 - Math.min(0.5, (up - 0.45) * 1.3) * Math.min(1, dt * 6);   // walking / the horse: steep climbs are slower
  }
  me.tilt = (me.tilt || 0) + ((ride === 1 || ride === 2) && !me.swim && me.y <= Math.max(gF, gB) + 0.3 ? Math.atan(Math.max(-1.2, Math.min(1.2, slopeF))) - (me.tilt || 0) : -(me.tilt || 0)) * Math.min(1, dt * 10);
  const onTop = solidStand(me.x, me.z, me.y, bodyH, step);   // standing on (or landing on) the temple, a house, a speaker...
  const feet = me.swim ? floor : Math.max(floor, gF, gB, gL, gR) - (ride === 2 || ride === 1 ? Math.abs(slopeF) * footL * 0.85 : 0);   // (when the board tilts with the slope, its middle sits a little lower)
  const gh = Math.max(ride === 3 && !hall ? Math.max(groundH(me.x, me.z), gF, gB, gL, gR) : Math.max(floor, feet), onTop ?? -999);
  if (onTop !== null && onTop > floor + 0.5) me.swim = false;
  if (me.flip > 0) { me.flip += dt / 0.5; if (me.flip >= 1) me.flip = 0; }
  if (me.swim) {
    me.dive = Math.max(0, Math.min(Math.max(0, deep - 2.4), me.dive + ((keys.KeyC || keys.ControlLeft ? 1 : 0) - (keys.Space ? 1 : 0)) * 4 * dt));
    const want = WATER - 1.65 - me.dive + (me.dive < 0.1 ? Math.sin(t * 2) * 0.06 : 0);
    me.y += (want - me.y) * Math.min(1, dt * 4); me.vy = 0;
  } else if (ride === 3) {   // the carpet floats: SPACE flies up, C comes down; it never touches the ground or the sea
    me.fly = Math.max(0, Math.min(45, me.fly + ((keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0)) * 7 * dt));
    let want = (hall ? gh : Math.max(gh, WATER + 0.3)) + 0.9 + me.fly + Math.sin(t * 1.5) * 0.15;
    if (!hall) {   // (the ground a little ahead too, so the carpet lifts BEFORE a hill instead of sliding into it)
      let ahead = -999; for (const d of [1.5, 3, 5]) ahead = Math.max(ahead, groundH(me.x + fx * d * Math.sign(me.speed || 1), me.z + fz * d * Math.sign(me.speed || 1)));
      want = Math.max(want, ahead + 1.1);
      if (ahead > me.y + 2.5 && Math.abs(me.speed) > 0) { me.x = ox; me.z = oz; me.speed *= 0.4; }   // a wall of rock right ahead: stop, fly up first
    }
    if (hall) want = Math.min(want, musFloorY(musLevel(me.y)) + MUS_WALL - 2.6);   // (in the gallery the carpet stays under the ceiling)
    me.y += (want - me.y) * Math.min(1, dt * 3); me.vy = 0;
    if (!hall) me.y = Math.max(me.y, groundH(me.x, me.z) + 0.7, gh + 0.5);   // (never under the ground, even for a moment)
  } else { me.dive = 0; me.vy -= 14 * dt; me.y += me.vy * dt; if (me.y < gh) { me.y = gh; me.vy = 0; if (me.flip > 0.7) me.flip = 0; } }
  if (me.zip >= 0) {   // ON THE ZIPLINE: you hang under the cable and fly down it, faster and faster
    me.zipV = Math.min(34, me.zipV + 11 * dt); me.zip += (me.zipV * dt) / ZIP.len;
    const q = zipAt(Math.min(1, me.zip));
    me.x = q[0]; me.z = q[2]; me.y = q[1] - 3.4;   // (hanging from a handle under the cable: the cable stays above your head)
    me.vy = 0; me.speed = 0; me.swim = false; me.dive = 0;
    me.yaw = Math.atan2(ZIP.b[0] - ZIP.a[0], ZIP.b[2] - ZIP.a[2]);
    if (me.zip >= 1) { me.zip = -1; toast("🎉 WELCOME TO THE STAGE"); burst("win"); }
  }
  me.walk += Math.abs(me.speed) * dt;
  me.idle = Math.abs(me.speed) < 0.6 && me.y <= gh + 0.05 ? (me.idle || 0) + dt : 0;
  hitStep(dt); drinkStep(dt);
  raceStep();
  portalStep();
  if (Math.abs(me.speed) > 1 || ride !== 0) emote = 0;
  waveT = Math.max(0, waveT - dt);
  me.lean += ((((keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0) - joy.x) * (ride === 1 ? 0.14 : ride === 2 ? 0.05 : ride === 3 ? 0.16 : 0)) - me.lean) * Math.min(1, dt * 3);
  const moving = Math.min(1, Math.abs(me.speed) / 4);

  // ---- the camera
  const seat = ride === 2 ? 2.15 : ride === 1 ? 0.18 : ride === 3 ? -0.62 : 0;   // on the carpet he sits cross-legged
  const bob = ride === 2 ? Math.abs(Math.sin(me.walk * 1.1)) * 0.14 * moving : ride === 0 ? Math.abs(Math.sin(me.walk * 1.7)) * 0.05 * moving : 0;
  let cx, cy, cz, yaw = me.yaw, pitch = me.pitch;
  const zoomFp = FX.zoomWant() > 1 && cam !== 2;   // (zooming: you look through your own eyes, so you zoom on what's ahead, not your head)
  if (cam === 1 || zoomFp) { cx = me.x + fx * 0.15; cy = me.y + seat + 1.95 + bob; cz = me.z + fz * 0.15; }
  else {
    const back = cam === 0 ? (ride === 2 ? 7.5 : ride === 3 ? 6.2 : 5.2) : -4.2;   // behind him, or in front looking back at him
    cx = me.x - fx * back * Math.cos(pitch * 0.6); cz = me.z - fz * back * Math.cos(pitch * 0.6);
    cy = me.y + seat + 2.2 + back * Math.sin(-pitch * 0.6) * 0.8 + 0.6; cy = Math.max(cy, (inMuseum(me.x, me.z) && me.y < MUS_FL + MUS_WALL ? musFloorY(musLevel(me.y)) : me.swim ? floorAt(cx, cz) : groundH(cx, cz)) + 0.8);
    if (cam === 2) yaw = me.yaw + Math.PI;
    if (inMuseum(me.x, me.z) && me.y < MUS_FL + MUS_WALL) {   // in the gallery: the camera stays inside the walls
      cx = Math.min(MUS[0] + MUS_W / 2 - 0.7, Math.max(MUS[0] - MUS_W / 2 + 0.7, cx)); cz = Math.min(MUS[1] + MUS_L / 2 - 0.7, Math.max(MUS[1] - MUS_L / 2 + 0.7, cz)); cy = Math.min(cy, musFloorY(musLevel(me.y)) + MUS_WALL - 0.6);
      const S = MUS_STAIR, ln = S.LANE && S.LANE.find(([a, b]) => me.z > a - 0.3 && me.z < b + 0.3);
      if (ln && me.x > S.SX0 - 0.5 && me.x < S.SX1 + 0.5 && Math.abs(me.y - musFloorY(musLevel(me.y))) > 0.6) {   // on the stairs: the camera stays in the stairwell (not in the floor above)
        cx = Math.min(S.SX1 - 0.3, Math.max(S.SX0 + 0.3, cx)); cz = Math.min(ln[1] - 0.2, Math.max(ln[0] + 0.2, cz));
        const k = Math.max(0, Math.min(MUS_N - 2, Math.floor((MUS_FL - me.y) / MUS_LEV))), dir = k % 2 ? -1 : 1, x0 = dir > 0 ? S.SX0 : S.SX1;
        const stairY = musFloorY(k) - Math.min(1, Math.max(0, ((cx - x0) * dir) / (S.SX1 - S.SX0))) * MUS_LEV;   // the steps' height under the camera
        cy = Math.min(Math.max(cy, stairY + 1.4), musFloorY(k) + MUS_WALL - 0.6);
      }
    }
  }
  if (cine > 0) {   // CINEMATIC CAMERA: smooth film shots of PINKMANE while you keep steering
    const ct = t - cineT0, tg = [me.x, me.y + seat + 1.7 + bob * 0.6, me.z];
    let px, py, pz;
    if (cine === 1) { const a = me.yaw + ct * 0.22, r = ride === 2 ? 8.5 : 6.5; px = me.x + Math.sin(a) * r; pz = me.z + Math.cos(a) * r; py = tg[1] + 1.0 + Math.sin(ct * 0.3) * 0.7; }
    else if (cine === 2) { const k = 0.5 - 0.5 * Math.cos(ct * 0.3), r = 11 - 8.4 * k, a = me.yaw + 0.3; px = me.x + Math.sin(a) * r; pz = me.z + Math.cos(a) * r; py = tg[1] + 0.2 + (1 - k) * 1.6; tg[1] += 0.5 * k; }
    else if (cine === 3) { const a = me.yaw + Math.PI + Math.sin(ct * 0.07) * 0.9, r = 26; px = me.x + Math.sin(a) * r; pz = me.z + Math.cos(a) * r; py = tg[1] + 13 + Math.sin(ct * 0.1) * 4; }
    else { const a = me.yaw + Math.PI / 2, r = ride === 2 ? 5 : 3.6; px = me.x + Math.sin(a) * r + fx * 1.2; pz = me.z + Math.cos(a) * r + fz * 1.2; py = me.y + seat + (ride === 2 ? 1.6 : 0.55); tg[1] -= 0.3; }
    py = Math.max(py, groundH(px, pz) + 0.5);
    if (!cineInit) { cs[0] = px; cs[1] = py; cs[2] = pz; cineInit = true; }
    const k = Math.min(1, dt * (cine === 4 ? 7 : 2.5)); cs[0] += (px - cs[0]) * k; cs[1] += (py - cs[1]) * k; cs[2] += (pz - cs[2]) * k;
    cx = cs[0]; cy = cs[1]; cz = cs[2];
    const dx = tg[0] - cx, dy = tg[1] - cy, dz = tg[2] - cz;
    yaw = Math.atan2(dx, dz); pitch = Math.atan2(dy, Math.hypot(dx, dz));
  }
  if (crOpen) {   // THE CREATOR'S CAMERA: in front of your character, slowly circling round (drag to spin it)
    crAng += dt * 0.25;
    const a = me.yaw + Math.sin(crAng) * 0.9 + crDrag, r = 3.3, ty = me.y + seat + 1.55;
    cx = me.x + Math.sin(a) * r; cz = me.z + Math.cos(a) * r; cy = ty + 0.35;
    const dx = me.x - cx, dy = ty - cy, dz = me.z - cz; yaw = Math.atan2(dx, dz); pitch = Math.atan2(dy, Math.hypot(dx, dz));
  }
  const fp = (cam === 1 || zoomFp) && cine === 0 && !crOpen;
  vjStep(dt);
  trip += (Math.max(tripOn ? 1 : 0, VJS.trip, BURST.trip) - trip) * Math.min(1, dt * (VJ.on ? 3 : 0.8));
  fxStep(dt); FX.zoom += (FX.zoomWant() - FX.zoom) * Math.min(1, dt * 6);
  const fov = SHOT && SHOT.fov ? SHOT.fov : (portrait ? 1.2 : 1.0) * PSET.fov / FX.zoom;
  if (SHOT) { [cx, cy, cz] = SHOT.cam; const dx = SHOT.look[0] - cx, dy = SHOT.look[1] - cy, dz = SHOT.look[2] - cz; yaw = Math.atan2(dx, dz); pitch = Math.atan2(dy, Math.hypot(dx, dz)); }
  VIEW = chain(M4.rz(-me.lean * (fp ? 1 : cine ? 0 : 0.4)), M4.rx(-pitch), M4.ry(Math.PI - yaw), M4.tr(-cx, -cy, -cz)); camPos[0] = cx; camPos[1] = cy; camPos[2] = cz;
  PROJ = M4.persp(fov, RW / RH, 0.08, 600);
  let fog = [0.42 + 0.22 * pulse, 0.14, 0.4 + 0.12 * Math.sin(t * 0.2)];
  underK += ((camPos[1] < WATER - 0.15 && !(inMuseum(camPos[0], camPos[2], 1) && camPos[1] < MUS_FL + MUS_WALL + 1) ? 1 : 0) - underK) * Math.min(1, dt * 6);   // the camera is under the sea
  if (trip > 0.01) { const hc = hsv((t * 0.05) % 1); fog = fog.map((v, i) => v * (1 - trip * 0.6) + hc[i] * 0.5 * trip * 0.6); }
  if (underK > 0.01) { const uc = [0.03, 0.22 + 0.05 * Math.sin(t * 0.7), 0.34]; fog = fog.map((v, i) => v + (uc[i] - v) * underK); }
  const sunDir = (() => { const az = 0.6, el = 0.22, v = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]; return v; })();

  // ---- the scene
  gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb); gl.viewport(0, 0, RW, RH);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.colorMask(true, true, true, true); gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);   // (a fresh picture every frame: if anything ever fails to draw, it can't leave smeared copies of old frames behind)
  for (const u of [0, 1, 2]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, null); } gl.activeTexture(gl.TEXTURE0);   // (no old picture left plugged in while drawing a new one)
  gl.useProgram(SKY.p);
  gl.uniform1f(SKY.u.uTime, FX.t); fxUni(SKY); gl.uniform1f(SKY.u.uYaw, yaw); gl.uniform1f(SKY.u.uPitch, pitch); gl.uniform1f(SKY.u.uAsp, RW / RH); gl.uniform1f(SKY.u.uFov, fov);
  const skyT = skyTint(t);
  if (skyT[3] > 0) {   // (the haze on the horizon takes the sky colour's HUE, but keeps its own darkness: a pale sky colour no longer washes the whole world grey)
    const lum = (c) => c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2, lf = lum(fog), lt = Math.max(0.05, lum(skyT));
    fog = fog.map((v, i) => v * 0.5 + Math.min(1, skyT[i] * lf / lt) * 0.5);
  }
  gl.uniform1f(SKY.u.uTrip, trip); gl.uniform1f(SKY.u.uPulse, pulse); gl.uniform3fv(SKY.u.uFog, fog); gl.uniform4fv(SKY.u.uSkyT, skyT);
  {   // the video sky (PINKMANE's menu: VIDEO → SKY): a loop from the site for everyone, or a file only on his screen
    const want = SKYV.url ? "" : VJ.skyV >= 0 && VISUALS[VJ.skyV] ? String(VISUALS[VJ.skyV].file) : "";
    if (!SKYV.url && want !== SKYV.shared) { SKYV.shared = want; SKYV.vid = want ? loopVid(want) : null; }
    const v = SKYV.vid, ok = v && v.readyState >= 2;
    if (v && v.paused) v.play().catch(() => {});
    SKYV.k += ((ok ? 1 : 0) - SKYV.k) * Math.min(1, dt * 1.5);   // (it fades in and out)
    gl.uniform1f(SKY.u.uVidK, SKYV.k); gl.uniform1f(SKY.u.uVidP, B808.k); gl.uniform1i(SKY.u.uSkyV, 2);   // (always unit 2: left on unit 0 it pointed at the picture being drawn, a "feedback loop" the GPU refuses)
    if (ok) { const tx = picTex(v, performance.now(), true); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(SKY.u.uSkyV, 2); gl.activeTexture(gl.TEXTURE0); }
  }
  fullscreen(SKY);
  gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(P.p);
  gl.uniformMatrix4fv(P.u.uP, false, PROJ); gl.uniformMatrix4fv(P.u.uV, false, VIEW);
  fxUni(P); gl.uniform1f(P.u.uTime, FX.t);
  gl.uniform1f(P.u.uTrip, trip); gl.uniform1f(P.u.uLightK, 0.5 + VJS.lights * 1.6); gl.uniform1f(P.u.uLightT, lightT); gl.uniform1f(P.u.uTime, FX.t); gl.uniform1f(P.u.uPulse, pulse); gl.uniform1f(P.u.uFogN, SET.fogNear * (1 - underK) + 8 * underK); gl.uniform1f(P.u.uFogF, SET.fogFar * (1 - underK) + 85 * underK);
  gl.uniform3fv(P.u.uFog, fog); gl.uniform3fv(P.u.uSun, sunDir); gl.uniform3fv(P.u.uSunCol, [1.15, 0.62, 0.38]);
  gl.uniform3fv(P.u.uSkyCol, [0.55, 0.42, 0.75]); gl.uniform3fv(P.u.uGndCol, [0.3, 0.2, 0.22]); gl.uniform3fv(P.u.uCamPos, [cx, cy, cz]);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(P.u.uAtlas, 0);
  draw(ground, M4.id(), { terrain: true });
  draw(world, M4.id(), { melt: true }); draw(glass, M4.id(), { melt: true });
  draw(water, M4.id(), { water: true });
  for (const h of houses) draw(h.m, T(h.x, h.yNow, h.z, h.ryNow, h.tilt), { melt: true });
  { const k = 1 + pulse * 0.08; draw(portal, chain(T(10, PORTAL_Y, 131.7, 0, 0, t * 0.9), M4.sc(k, k, 1)), { flat: true, vis: true }); }
  for (const g of GAME_PORTALS) if (Math.hypot(g.P[0] - me.x, g.P[1] - me.z) < 190) { const k = 0.5 + pulse * 0.03; draw(portal, chain(T(g.P[0], g.cy, g.P[1], g.ry, 0, -t * 1.4), M4.sc(k, k, 1)), { flat: true, vis: true }); }
  // the grass (uses the wind; the ground height is in the 4th number, see where it's built)
  draw(grass, M4.id(), { wind: true, flat: false });

  // ---- THE CREW
  stepPet(bobo, myLook.pet, { x: me.x, y: me.y, z: me.z, yaw: me.yaw, ride, lean: me.lean }, t, dt);   // your pet
  if (myOrb && online && !(cam === 1 && cine === 0 && !crOpen)) drawOrb(myOrb, me.x, me.y, me.z, t, 0);   // your reward orb
  { // TOMBFELL floats in the stone circle and turns to watch you
    const [x, z] = TOMB_AT, d = Math.hypot(me.x - x, me.z - z);
    if (d < 40) tomb.yaw = angLerp(tomb.yaw, Math.atan2(me.x - x, me.z - z), Math.min(1, dt * 1.5));
    else tomb.yaw += dt * 0.2;
    draw(TB.m, chain(T(x, groundH(x, z) + 0.35 + Math.sin(t * 1.2) * 0.15, z, tomb.yaw), M4.rz(Math.sin(t * 0.9) * 0.03)));
  }
  { // BEARMANPIG hides behind the big pine and peeks out... and ducks back when you get close
    // he always keeps the tree between you and him, and peeks out sideways
    const [tx, tz] = BMP_TREE, d = Math.hypot(me.x - tx, me.z - tz);
    bmp.ang = angLerp(bmp.ang ?? 0, Math.atan2(tx - me.x, tz - me.z), Math.min(1, dt * 0.8));
    const ux = Math.sin(bmp.ang), uz = Math.cos(bmp.ang), vx = uz, vz = -ux;
    const want = d < 14 ? 0 : (Math.sin(t * 0.45) > -0.3 ? 1 : 0);
    bmp.peek += (want - bmp.peek) * Math.min(1, dt * (want ? 1.2 : 7));
    const bx = tx + ux * 1.75 + vx * bmp.peek * 1.7, bz = tz + uz * 1.75 + vz * bmp.peek * 1.7;
    bmp.x = bx; bmp.z = bz;
    bmp.yaw = angLerp(bmp.yaw, Math.atan2(me.x - bx, me.z - bz), Math.min(1, dt * 3));
    draw(BM.m, chain(T(bx, terrainH(bx, bz) - (1 - bmp.peek) * 0.35, bz, bmp.yaw), M4.rz(Math.sin(t * 2) * 0.03 * bmp.peek)));
  }

  drawStageBits(t, pulse); visPulse = pulse; visStep(t); wheelStep(); atkCardStep(); musicBoxStep();
  // ---- YOU (your character, what you ride) and the deck
  const base = T(me.x, me.y, me.z, me.yaw);
  const mine = mineRef; Object.assign(mine, { wave: waveT > 0, tilt: me.tilt || 0, drink: DRINK.t >= 0 && DRINK.t < 1.1 ? Math.min(1, DRINK.t / 0.35) : 0, flip: me.flip, av: AV, x: me.x, y: me.y, z: me.z, yaw: me.yaw, walk: me.walk, moving, speed: me.speed, ride, item, hitK, lean: me.lean, emote, armL, armR, exhale: exhaleNow, hidden: fp, zip: me.zip >= 0 });
  if (!(SHOT && SHOT.hideMe)) drawAvatar(mine, t, dt, B808.k * 0.9); myBody = fp ? null : mine;   // (the stage screens are cut out around you)
  drawPlayers(t, dt, B808.k * 0.9);   // everyone else online (they bounce on the 808s)
  drawArcade(t); zipStep(); if (me.zip >= 0) { const q = zipAt(Math.min(1, me.zip)); draw(ZIP_GRIP, T(q[0], q[1], q[2], me.yaw)); } drawMuseum(); museumStep(); spawnArtStep();
  { // the DJ deck: yours, and the deck of anyone else who's DJing (PINKMANE, his mods)
    const decks = [];
    DECK_M = null;
    if (deckOn && !fp) { decks.push(chain(base, M4.tr(0, seat + (ride === 2 ? 0.55 : 1.15) + bob * 0.6, ride === 2 ? 0.75 : 0.62), M4.rx(-0.3))); DECK_M = chain(decks[0], M4.ry(Math.PI)); }
    for (const pl of players.values()) if (pl.deck && pl.av) { const ps = pl.ride === 2 ? 2.15 : pl.ride === 1 ? 0.18 : pl.ride === 3 ? -0.62 : 0; decks.push(chain(T(pl.x, pl.y, pl.z, pl.yaw), M4.tr(0, ps + (pl.ride === 2 ? 0.55 : 1.15), pl.ride === 2 ? 0.75 : 0.62), M4.rx(-0.3))); }
    if (deckOn && fp) { decks.push(chain(base, M4.tr(0, seat + 1.15 + bob * 0.6, 0.62), M4.rx(-0.3))); DECK_M = chain(decks[decks.length - 1], M4.ry(Math.PI)); }
    if (decks.length) {
      drawDeck(t, analyser ? spec : null, analyser ? wave : null);
      for (const dm of decks) {
        gl.bindTexture(gl.TEXTURE_2D, atlasTex);
        draw(deckBox, dm);
        gl.useProgram(TEX.p);
        gl.uniformMatrix4fv(TEX.u.uP, false, PROJ); gl.uniformMatrix4fv(TEX.u.uV, false, VIEW); gl.uniformMatrix4fv(TEX.u.uM, false, chain(dm, M4.ry(Math.PI)));
        gl.bindTexture(gl.TEXTURE_2D, deckTex); gl.uniform1i(TEX.u.uTex, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, deckQuad);
        for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
        const tp = TEX.a("aPos"), tu = TEX.a("aUv");
        gl.enableVertexAttribArray(tp); gl.vertexAttribPointer(tp, 3, gl.FLOAT, false, 20, 0);
        gl.enableVertexAttribArray(tu); gl.vertexAttribPointer(tu, 2, gl.FLOAT, false, 20, 12);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.useProgram(P.p); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      }
    }
  }
  // ---- first person: your noodle hand with the joint / the potion
  if (fp && item < 2 && !deckOn && $("screen").dataset.on !== "1") {   // (at the deck, or with a video screen in view, the hand steps aside: never covering the sliders, never slipping behind the video)
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const hb = Math.sin(me.walk * 1.7) * 0.008 * moving;
    fpHand.k += (hitK * 0.35 - fpHand.k) * Math.min(1, dt * 3);   // (the hit: just a small, slow lift in first person, so the hand doesn't swing at your face)
    const hk = fpHand.k, hv = chain(M4.tr(0.24 - hk * 0.2, -0.22 + hb + hk * 0.06, -0.5 + hk * 0.22), M4.ry(-0.3 - hk * 0.4), M4.rx(0.15 + hk * 0.3));
    gl.uniformMatrix4fv(P.u.uP, false, M4.persp(1.0, RW / RH, 0.01, 10)); gl.uniformMatrix4fv(P.u.uV, false, M4.id()); gl.uniform3fv(P.u.uCamPos, [0, 0, 0]);
    if (!fpArm.n || fpArm.it !== item + AV.code) { wiggleArm(fpArm, FP_ARM, 0, 0.5, true, 0, item === 0); fpArm.it = item + AV.code; }   // (built once: a steady hand, no twitching)
    draw(fpArm, hv);
    if (item === 0) {
      const jm = chain(hv, jointAt(fpArm.jB, fpArm.jD, 0.8));
      draw(PM.joint, jm);
      if (hitK > 0.6) draw(PM.ember, chain(jm, M4.tr(0.26, 0, 0)));
    }
    else draw(PM.potion, chain(hv, M4.tr(0, 0.1, -0.15), M4.sc(0.7, 0.7, 0.7)));
    if (item === 0 && Math.random() < dt * 4) puffs.push({ p: [cx + fx * 1.3 - fz * 0.4, cy - 0.15, cz + fz * 0.9 + fx * 0.3], v: [(Math.random() - 0.5) * 0.25 - fx * me.speed * 0.5, 0.45, (Math.random() - 0.5) * 0.25 - fz * me.speed * 0.5], life: 2.4, s: 0.05, g: 0.2, a: 0.28 });
    if (exhaleNow) for (let i = 0; i < 34; i++) puffs.push({ p: [cx + fx * 0.5, cy - 0.12, cz + fz * 0.5], v: [fx * (0.7 + Math.random()) + (Math.random() - 0.5) * 0.5, 0.2 + Math.random() * 0.3, fz * (0.7 + Math.random()) + (Math.random() - 0.5) * 0.5], life: 3.2, s: 0.06 + Math.random() * 0.05, g: 0.35, a: 0.23, col: [0.7, 0.68, 0.76] });
    gl.uniformMatrix4fv(P.u.uP, false, PROJ); gl.uniformMatrix4fv(P.u.uV, false, VIEW);
  }
  // ---- soft shadows on the ground under everyone (two see-through dark discs each), so nobody looks like they float
  {
    gl.useProgram(P.p); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
    const blob = (x, y, z, r) => {
      const g = groundH(x, z), up = Math.max(0, y - g); if (up > 40) return;
      const k = r / (1 + up * 0.05), a = 1 / (1 + up * 0.12);
      gl.blendColor(0, 0, 0, 0.2 * a); draw(SHADOW, chain(T(x, g + 0.05, z), M4.sc(k, 1, k)), { flat: true });
      gl.blendColor(0, 0, 0, 0.24 * a); draw(SHADOW, chain(T(x, g + 0.06, z), M4.sc(k * 0.62, 1, k * 0.62)), { flat: true });
    };
    if (!fp) blob(me.x, me.y, me.z, ride === 3 ? 1.5 : ride === 2 ? 1.2 : 0.62);
    if (myLook.pet !== 3 && myLook.pet !== 1) blob(bobo.x, bobo.y, bobo.z, 0.4);
    for (const pl of players.values()) {
      if (!pl.av || pl.far || Math.hypot(pl.x - me.x, pl.z - me.z) > 90) continue;
      blob(pl.x, pl.y, pl.z, pl.ride === 3 ? 1.5 : pl.ride === 2 ? 1.2 : 0.62);
      if (pl.look.pet !== 3 && pl.look.pet !== 1) blob(pl.pet.x, pl.pet.y, pl.pet.z, 0.4);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  // ---- the smoke: soft round puffs that rise, grow and fade
  gl.useProgram(PUFF.p); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.uniformMatrix4fv(PUFF.u.uP, false, PROJ); gl.uniformMatrix4fv(PUFF.u.uV, false, VIEW); gl.uniform3fv(PUFF.u.uCol, [0.86, 0.84, 0.92]);
  for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); const pa = PUFF.a("aPos"); gl.enableVertexAttribArray(pa); gl.vertexAttribPointer(pa, 2, gl.FLOAT, false, 0, 0);
  for (let i = puffs.length - 1; i >= 0; i--) {
    const q = puffs[i]; q.L = q.L || q.life; q.life -= dt; q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt; q.v[0] *= 0.98; q.v[2] *= 0.98; q.s += dt * (q.g ?? 0.16);
    if (q.life <= 0) { puffs.splice(i, 1); continue; }
    gl.uniform3fv(PUFF.u.uCol, q.col || [0.86, 0.84, 0.92]);
    gl.uniform3fv(PUFF.u.uC, q.p); gl.uniform1f(PUFF.u.uS, q.s); gl.uniform1f(PUFF.u.uA, Math.min(1, q.life / q.L) * (q.a ?? 0.32));
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  if (puffs.length > 900) puffs.splice(0, puffs.length - 900);
  // the temple head's joint smokes (big slow puffs)
  if (Math.hypot(me.x - HEAD_EMBER[0], me.z - HEAD_EMBER[2]) < 160 && Math.random() < dt * 3) puffs.push({ p: [...HEAD_EMBER], v: [(Math.random() - 0.5) * 0.4, 0.9, (Math.random() - 0.5) * 0.4], life: 7, s: 0.6, g: 0.9, a: 0.22, col: [0.78, 0.76, 0.84] });
  // TRIP: a rainbow trail behind you
  if (trip > 0.3 && (Math.abs(me.speed) > 1 || ride === 3)) for (let k = 0; k < 2; k++) if (Math.random() < dt * 22) {
    const back = ride === 3 ? 1.4 : ride === 2 ? 1.6 : 0.6;
    puffs.push({ p: [me.x - fx * back + (Math.random() - 0.5) * 0.4, me.y + (ride === 3 ? 0.1 : ride === 2 ? 1.2 : 0.3) + Math.random() * 0.3, me.z - fz * back + (Math.random() - 0.5) * 0.4], v: [0, 0.2, 0], life: 1.8, s: 0.22, g: 0.25, col: hsv((t * 0.7 + k * 0.1) % 1).map((v) => 0.4 + v * 0.8), a: 0.75 });
  }
  // the mushroom forest breathes out glowing spores
  if (Math.hypot(me.x - SPOTS.shrooms[0], me.z - SPOTS.shrooms[1]) < 80 && Math.random() < dt * 16) {
    const a = Math.random() * 6.28, r = Math.random() * 30, x = SPOTS.shrooms[0] + Math.cos(a) * r, z = SPOTS.shrooms[1] + Math.sin(a) * r;
    puffs.push({ p: [x, groundH(x, z) + Math.random() * 7, z], v: [(Math.random() - 0.5) * 0.3, 0.3, (Math.random() - 0.5) * 0.3], life: 6, s: 0.06, g: 0, col: [[0.5, 1.4, 1.4], [1.4, 0.6, 1.4], [1, 1.4, 0.5]][Math.floor(Math.random() * 3)], a: 0.95 });
  }
  gl.depthMask(true); gl.disable(gl.BLEND); gl.disableVertexAttribArray(pa);
  drawCutters();

  // ---- GLOW: take the bright parts, blur them, add them back
  gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fb); gl.viewport(0, 0, bloomA.w, bloomA.h);
  gl.useProgram(BRIGHT.p); gl.bindTexture(gl.TEXTURE_2D, scene.tex); gl.uniform1i(BRIGHT.u.uTex, 0); fullscreen(BRIGHT);
  gl.useProgram(BLUR.p); gl.uniform1i(BLUR.u.uTex, 0);
  for (let k = 0; k < 2; k++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomB.fb); gl.bindTexture(gl.TEXTURE_2D, bloomA.tex); gl.uniform2f(BLUR.u.uDir, 1.6 / bloomA.w, 0); fullscreen(BLUR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fb); gl.bindTexture(gl.TEXTURE_2D, bloomB.tex); gl.uniform2f(BLUR.u.uDir, 0, 1.6 / bloomA.h); fullscreen(BLUR);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, C.width, C.height);
  gl.useProgram(COMP.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.tex); gl.uniform1i(COMP.u.uTex, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloomA.tex); gl.uniform1i(COMP.u.uBloom, 1);
  gl.uniform1f(COMP.u.uUnder, underK); gl.uniform1f(COMP.u.uTrip, trip); gl.uniform1f(COMP.u.uHue, (VJS.hue + BURST.hue) % 1); gl.uniform1f(COMP.u.uFlash, VJ.flash); gl.uniform1f(COMP.u.uWarp, Math.min(1, VJS.warp + BURST.warp + B808.k * 0.55)); gl.uniform1f(COMP.u.uBloomK, SET.bloom * (1 + pulse + trip * 0.2 + VJ.flash * 2) * (inMuseum(camPos[0], camPos[2], 1) && camPos[1] < MUS_FL + MUS_WALL + 1 ? 0.12 : 1));   // (in the gallery: almost no glow, so the paintings keep their real colours)
  gl.uniform1f(COMP.u.uTime, FX.t); gl.uniform1f(COMP.u.uShake, PSET.calm ? 0 : Math.sin(t * 70) * quakeK() * 3.2 * VJ.qk);   // (the QUAKE slider sets how hard: 0 = no shake at all)
  fullscreen(COMP);
  gl.activeTexture(gl.TEXTURE0);
  menuStep(dt);   // (these run even before you click in)
  bgStep(); chatStep();
  $("songBox").classList.toggle("hidden", !online || amHost || SHOW.ph === "off");   // (the song box: only while a show is on)
  { const want = guardLook(myLook, isBoss()); if (lookCode(want) !== AV.code) AV = buildAvatar(want, AV); }
  $("crMine").classList.toggle("hidden", isBoss() || !isPinkmaneLook(myLook));
  netStep(dt); hostStep(); rcHostStep(); showHud(); placeScreen(); if (online) updateLabels(); else portalLabels();
  if (!dead) requestAnimationFrame(frame);
}
window.__pw = { hang: () => MUS_HANG.map((g) => [g.p.f, g.lv, +g.x.toFixed(1), +g.z.toFixed(1)]), musN: () => MUS_N, info: () => JSON.parse(JSON.stringify({ houses: houses.map((h) => [h.x, h.yNow || h.y, h.z]), portals: GAME_PORTALS.map((g) => [g.name, g.A, g.B, g.hB, g.ry]), stg: STG, door: MUS_DOOR, arc: [ARC.x, ARC.z], lake: LAKE, mt: MT, spawn: SPAWN, spawnTop: spawnTop(), spots: SPOTS })), shot: (o) => { SHOT = o; }, clean: (v) => { CLEAN = v; }, mus: () => ({ n: musM.n, up: musM.up, hang: MUS_HANG.length, cam: [...camPos] }), floorAt, groundH, solidStand, ride: () => ride, setRide: (r) => { ride = r; }, terrainH, zipAt: (u) => zipAt(u), item: () => item, drink: DRINK, me, bmp, bobo, show: () => JSON.parse(JSON.stringify({ ...SHOW, ringIdx, raceDone, amHost })), rings: RINGS, net: () => ({ online: !!online, players: players.size, mine: AV.code, theirs: [...players.values()].map((p) => p.code + " " + p.name), decks: [...players.values()].filter((p) => p.deck).map((p) => p.name), ride, deckOn }), set: (o) => { if ("ride" in o) ride = o.ride; if ("item" in o) item = o.item; if ("deck" in o) deckOn = o.deck; if ("cam" in o) cam = o.cam; if ("cine" in o) { cine = o.cine; cineT0 = performance.now() / 1000 - (o.ct || 0); cineInit = false; } if ("trip" in o) { tripOn = o.trip; trip = o.trip ? 1 : 0; } if ("portrait" in o) { portrait = o.portrait; makeTargets(); } }, SPOTS, groundH };
requestAnimationFrame(frame);

  return {
    destroy() {
      dead = true;
      try { netLeave(); } catch {}
      offs.forEach((f) => f());
      try { bgStop(); } catch {}
      try { stopMedia(); } catch {}
      try { if (audioEl) audioEl.pause(); if (actx) actx.close(); } catch {}
      if (document.pointerLockElement) document.exitPointerLock();
      root.innerHTML = "";
    },
  };
}
