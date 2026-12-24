# 桌角小窩

把羊毛氈小寵物養在書桌上的網頁遊戲。手機相機對準桌面，牠就站上去，能摸、能餵、能玩丟球，每一隻還有自己的招牌互動；每天的照顧會變成手帳裡的貼紙。企劃見 [DESIGN.md](DESIGN.md)。

**直接玩：<https://jingjeryen.github.io/desk-nook/>**（AR 請用 Android 的 Chrome 打開）

五隻寵物都是原創造型，和任何商業角色無關。

## 執行

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` 和 `npm run build` 會先把寵物模型烘焙到 `public/pets/`（約 6 秒）。

AR 需要 Android 手機、Chrome 和 HTTPS 網址，手機也要支援 ARCore。電腦或不支援的手機會改用「不開相機」的虛擬桌面，玩法相同。

推上 `main` 後，GitHub Actions 會自動測試、建置並部署到 GitHub Pages。Pages 的 Source 要選 **GitHub Actions**。

## 調手感

- 玩家感受得到的數字都在 [`src/tuning.ts`](src/tuning.ts)。
- 除錯資訊：網址加 `?debug`，或在小窩長按寵物名字一秒。

## 檔案地圖

| 位置 | 負責什麼 | 為什麼獨立 |
|---|---|---|
| `src/tuning.ts` | 所有手感參數 | 調校時只動這裡 |
| `src/debug.ts` | 角落的除錯資訊 | 回報問題時講得出數字 |
| `src/main.ts` | 接起畫面、按鈕和主迴圈 | 只接線，不放玩法 |
| `src/pets/sdf.ts`、`shapes.ts` | 用數學形狀捏出五隻寵物 | 只在烘焙時執行，手機不用算 |
| `src/pets/format.ts` | 烘焙檔的寫入和讀取 | 寫和讀放一起才不會對不上 |
| `src/pets/brain.ts` | 寵物決定做什麼 | 沒有畫面，可以單獨測試 |
| `src/pets/animator.ts`、`rig.ts`、`face.ts` | 動作、骨架、表情 | 決定和表演分開 |
| `src/pets/fur.ts` | 羊毛氈質感 | 地毯和寵物共用 |
| `src/pets/poses.ts` | 招牌互動用的肢體動作：盯人、出手、跳接、泡澡、抱著睡 | 加新動作只要加一行 |
| `src/pets/coat.ts` | 把同一隻寵物染成別的毛色 | 芝麻和米粒不用多下載檔案 |
| `src/tricks/director.ts` | 招牌互動從按下按鈕到收場的流程 | 五個互動不必各自處理按鈕和麥克風 |
| `src/tricks/push.ts`、`leap.ts`、`hug.ts`、`bath.ts`、`herd.ts` | 貓、狗、無尾熊、水豚、天竺鼠的互動規則 | 一種玩法一個檔，互不影響 |
| `sounds/mix.mjs`、`sounds/raw/` | 每個音效由哪些錄音疊成、多快、多大聲 | 改音效只動這份清單；錄音都是 CC0，來源在 `sounds/CREDITS.md` |
| `sounds/dsp.mjs`、`scripts/mix-sounds.mjs` | 變速、濾波、量手機上的響度，打包成 `public/sounds.json`（遊戲用）和 `public/listen.json`（試聽頁用） | 在電腦上先混好，手機只要播放 |
| `src/audio/sound.ts`、`speaker.ts`、`names.ts` | 播放、隨機換版本、靜音、總音量 | 喇叭那一段獨立出來，檢查時量的就是手機會播的 |
| `public/listen.html` | 試聽頁，可以標喜歡或不行 | 選聲音不必進遊戲；聽過喜歡的記在 `sounds/mix.mjs` 的 `LIKED`，不會再問 |
| `src/audio/ear.ts` | 用麥克風分辨塑膠袋聲 | 判斷規則沒有畫面，可以單獨測試 |
| `src/world/marker.ts` | 圈出真的杯子、畫出真的桌緣 | 只做測量，不管之後拿來玩什麼 |
| `src/world/toys.ts` | 互動用的道具和隱形遮擋物 | 道具外觀和規則分開 |
| `src/world/stage.ts` | 桌面上的規則：餵食、丟球、叫牠 | AR 和虛擬桌面共用同一份 |
| `src/world/ar.ts` | 找桌面、放置、固定位置 | 換掉 AR 技術時只改這裡 |
| `src/world/input.ts` | 手勢判讀 | 同上，兩種模式共用 |
| `src/world/photo.ts` | 拍照合成 | AR 相機影像有自己的規則 |
| `src/core/store.ts` | 狀態、手帳、存檔 | 沒有畫面，可以單獨測試 |
| `src/ui/` | 小窩、專心計時、手帳、夥伴、桌面操作列 | 一個畫面一個檔 |

## 檢查

```bash
npm test
```

瀏覽器檢查需要先 `npm run build`，再用 `npx vite preview --port 5200` 開著網站，並且電腦裝有 Playwright：

```bash
node scripts/check-ar.mjs
```

```bash
node scripts/check-photo.mjs
```

```bash
node scripts/check-tricks.mjs http://localhost:5200/ cat
```

```bash
node scripts/check-sound.mjs
```

前三支用假的 AR 手機走完找桌面、放置、照顧、拍照和招牌互動（最後一個字換成 `dog`、`koala`、`capybara`、`guinea` 測其他四隻），不能代替真機測試。`check-sound.mjs` 不用開網站，它量每個音效在手機喇叭上的響度和延遲。

改了 `sounds/mix.mjs` 之後要重新混音（需要 ffmpeg），再把 `public/sounds.json` 和 `public/listen.json` 一起提交：

```bash
node scripts/mix-sounds.mjs
```
