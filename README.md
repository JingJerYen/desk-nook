# 桌角小窩

把羊毛氈小寵物養在書桌上的網頁遊戲。手機相機對準桌面，牠就站上去，能摸、能餵、能玩丟球，每一隻還有自己的招牌互動；每天的照顧會變成手帳裡的貼紙，賺到的毛球可以親手戳成圍巾、帽子給牠戴，或戳成鞦韆、甜甜圈床擺進牠的小窩。企劃見 [DESIGN.md](DESIGN.md)。

**直接玩：<https://jingjeryen.github.io/desk-nook/>**（AR 請用 Android 的 Chrome 打開）

想先看家具，不想等毛球：<https://jingjeryen.github.io/desk-nook/?try>。六件都做好了，毛球也給很多；在這裡玩的不會存檔，也不會動到原本的存檔和相簿。

七隻寵物都是原創造型，和任何商業角色無關。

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
| `src/household.ts` | 在家的規則：鏡頭看哪裡、誰去用哪件家具、點房間裡的東西代表什麼 | 小窩的行為集中一處，主程式不會越長越大 |
| `src/pets/sdf.ts`、`shapes.ts` | 用數學形狀捏出寵物 | 只在烘焙時執行，手機不用算 |
| `src/pets/bear-duck.ts` | 後來加入的兩隻：穿手縫衣服的小熊、趴著的小鴨子 | 分開放，造型檔才不會太長 |
| `src/pets/cloth.ts` | 縫在身上的布料：燈芯絨、格子、背心、袖子和鈕扣 | 布紋要逐點畫才清楚，跟毛的畫法不同 |
| `src/pets/format.ts` | 烘焙檔的寫入和讀取 | 寫和讀放一起才不會對不上 |
| `src/pets/brain.ts` | 寵物決定做什麼 | 沒有畫面，可以單獨測試 |
| `src/pets/animator.ts`、`rig.ts`、`face.ts` | 動作、骨架、表情 | 決定和表演分開 |
| `src/pets/fur.ts` | 羊毛氈質感 | 地毯和寵物共用 |
| `src/pets/poses.ts` | 招牌互動用的肢體動作：盯人、出手、跳接、泡澡、抱著睡 | 加新動作只要加一行 |
| `src/pets/coat.ts` | 把同一隻寵物染成別的毛色 | 芝麻和米粒不用多下載檔案 |
| `src/tricks/director.ts` | 招牌互動和家具從按下按鈕到收場的流程 | 每個互動不必各自處理按鈕和麥克風 |
| `src/tricks/push.ts`、`leap.ts`、`hug.ts`、`bath.ts`、`herd.ts`、`embrace.ts`、`slide.ts` | 貓、狗、無尾熊、水豚、天竺鼠、小熊、小鴨子的互動規則 | 一種玩法一個檔，互不影響 |
| `src/tricks/lounge.ts` | 寵物走過去、跳進家具、待一會兒、再跳出來 | 小窩和桌面用的是同一套 |
| `src/tricks/plays.ts` | 六件家具各自的玩法：布丁彈、紙箱躲、鞦韆盪、柚子掉 | 加一件家具只要加一段 |
| `src/pets/lounging.ts` | 每隻寵物在每件家具上坐哪裡、什麼姿勢（七種睡法、七種坐法） | 只有位置和姿勢，調整時不會碰到玩法 |
| `sounds/mix.mjs`、`sounds/raw/` | 每個音效由哪些錄音疊成、多快、多大聲 | 改音效只動這份清單；錄音都是 CC0，來源在 `sounds/CREDITS.md` |
| `sounds/dsp.mjs`、`scripts/mix-sounds.mjs` | 變速、濾波、量手機上的響度，打包成 `public/sounds.json`（遊戲用）和 `public/listen.json`（試聽頁用） | 在電腦上先混好，手機只要播放 |
| `src/audio/sound.ts`、`speaker.ts`、`names.ts` | 播放、隨機換版本、靜音、總音量 | 喇叭那一段獨立出來，檢查時量的就是手機會播的 |
| `public/listen.html` | 試聽頁，可以標喜歡或不行 | 選聲音不必進遊戲；聽過喜歡的記在 `sounds/mix.mjs` 的 `LIKED`，不會再問 |
| `src/audio/music.ts` | 主題曲什麼時候播、淡入淡出 | 音樂和音效可以分開關 |
| `music/songs.mjs` | 三首原創曲子的譜，和每首是哪隻寵物的主題曲（`pets`） | 改旋律、換歌都只動這裡 |
| `music/band.mjs`、`scripts/mix-music.mjs` | 讓樂器照譜演奏，混成 `public/music/` 的 mp3 | 演奏方式和譜分開；樂器錄音都是 CC0，來源在 `music/CREDITS.md` |
| `src/audio/ear.ts` | 用麥克風分辨塑膠袋聲 | 判斷規則沒有畫面，可以單獨測試 |
| `src/world/marker.ts` | 圈出真的杯子、畫出真的桌緣 | 只做測量，不管之後拿來玩什麼 |
| `src/world/meals.ts` | 每隻寵物各自的餐點、餐具和吃剩的東西 | 換菜單只動這裡 |
| `src/world/toys.ts` | 互動用的道具和隱形遮擋物 | 道具外觀和規則分開 |
| `src/world/stage.ts` | 桌面上的規則：餵食、丟球、叫牠 | AR 和虛擬桌面共用同一份 |
| `src/world/furniture.ts` | 六件家具的做法 | 外觀和玩法分開 |
| `src/world/room.ts`、`home.ts` | 小窩的牆、窗、地板和白天晚上；地毯旁邊擺了什麼、手指點到什麼 | 房間本身，和房間裡放的東西分開 |
| `src/world/turntable.ts` | 小窩裡用手指轉寵物，過一會兒自己轉回來 | 沒有畫面，可以單獨測試；手感在 `tuning.ts` 的 `SPIN_*` |
| `src/world/ar.ts` | 找桌面、放置、固定位置 | 換掉 AR 技術時只改這裡 |
| `src/world/input.ts` | 手勢判讀 | 同上，兩種模式共用 |
| `src/world/photo.ts` | 拍照合成 | AR 相機影像有自己的規則 |
| `src/core/names.ts` | 名字的整理和長度限制 | 規則單純，可以單獨測試 |
| `src/ui/naming.ts`、`cards.ts` | 取名字的鉛筆；問一件事的小卡片 | 取名字、改照片的字、丟照片共用同一種卡片 |
| `src/core/photos.ts` | 照片的存放：縮小、列出、改字、丟掉、轉成 JPEG 分享 | 照片太大，不能放進一般存檔，所以有自己的資料庫 |
| `src/core/caption.ts`、`words.ts` | 照片下面那句話；日期、時間、容量的說法 | 沒有畫面，可以單獨測試 |
| `src/core/stickers.ts` | 28 張貼紙的名字和拿到的條件 | 純規則，只看手帳記的次數，所以舊手帳也算得出來 |
| `src/ui/journal.ts`、`day.ts`、`album.ts`、`stickers.ts`、`photo.ts`、`print.ts` | 手帳的外殼和分頁：每日、相簿、貼紙、點開一張照片、一張相紙的樣子 | 一頁一個檔，外殼只管翻頁 |
| `src/ui/snap.ts` | 剛拍完的那張卡片 | 要等照片真的存好才說「貼進手帳了」 |
| `src/core/store.ts` | 狀態、手帳、存檔 | 沒有畫面，可以單獨測試 |
| `src/core/trial.ts` | 網址加 `?try` 的試玩：家具全有，什麼都不存 | 真的存檔和相簿不會被碰到 |
| `src/core/pieces.ts` | 十二件配件要什麼毛球、多難、何時打開，還有哪隻寵物給哪種顏色 | 純資料，調整難易度只動這裡 |
| `src/core/furniture.ts`、`room.ts` | 六件家具要什麼毛球、能擺哪裡；小窩現在怎麼擺、牆上掛哪張照片 | 沒有畫面，可以單獨測試 |
| `src/core/basket.ts` | 毛球收支、作品星星、誰戴了什麼 | 沒有畫面，可以單獨測試 |
| `src/craft/bench.ts` | 戳羊毛氈的規則：毛何時鬆開、寵物何時伸手、怎麼算星星 | 沒有畫面，可以用假玩家試難度 |
| `src/craft/spots.ts` | 在作品上找出看得到、又離得夠開的位置 | 每件形狀都不同，不必一件一件手動標 |
| `src/tricks/felting.ts` | 把規則畫出來：墊子、戳針、鬆毛、伸過來的手 | 規則和畫面分開 |
| `src/pets/felt.ts` | 做小件毛氈的工具：球、圈、繩、上色、長毛 | 配件和墊子上的毛共用 |
| `src/pets/wearables.ts` | 十二件配件的做法 | 加新配件只要加一段 |
| `src/pets/fit.ts` | 每隻寵物的頭頂、臉、脖子、背在哪裡 | 一件配件每隻都能戴，不必一隻做一份 |
| `src/pets/wardrobe.ts` | 穿上、脫下、跟著身體動 | 寵物本身不用知道有哪些配件 |
| `src/ui/craft.ts`、`wear.ts`、`arrange.ts`、`goods.ts` | 手作頁的外殼；配件那一半；家具那一半和地上的圈圈；兩邊共用的星星和毛球標價 | 兩半各自一個檔，外殼只管切換 |
| `src/ui/` | 小窩、戳羊毛氈、專心計時、夥伴、桌面操作列 | 一個畫面一個檔 |
| `scripts/stickers/` | 用遊戲裡的寵物畫出 28 張貼紙，再裁出白邊 | 圖已經提交，平常建置不用跑 |
| `concept/` | 設計稿用的原型 | 還沒確認的設計不進遊戲 |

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

```bash
node scripts/check-craft.mjs http://localhost:5200/ felt
```

最後一個字換成 `music`，改測主題曲和音樂開關。

```bash
node scripts/check-album.mjs http://localhost:5200/ keep
```

最後一個字換成 `one`，改測點開一張照片之後的每個按鈕；換成 `wall`，改測把照片掛到牆上。

```bash
node scripts/check-room.mjs http://localhost:5200/ make
```

最後一個字換成 `home`、`night`、`desk`，改測寵物在小窩用六件家具、晚上打開的樣子、在 AR 桌面上擺家具。

```bash
node scripts/check-stickers.mjs
```

```bash
node scripts/check-turn.mjs
node scripts/check-name.mjs
node scripts/check-love.mjs
```

前三支用假的 AR 手機走完找桌面、放置、照顧、拍照和招牌互動（最後一個字換成 `dog`、`koala`、`capybara`、`guinea`、`bear`、`duck` 測其他六隻），不能代替真機測試。`check-sound.mjs` 不用開網站，它量每個音效在手機喇叭上的響度和延遲。

改了 `sounds/mix.mjs` 之後要重新混音（需要 ffmpeg），再把 `public/sounds.json` 和 `public/listen.json` 一起提交：

```bash
node scripts/mix-sounds.mjs
```

改了 `music/songs.mjs` 或 `music/band.mjs` 之後要重新混音（需要 ffmpeg，約 13 秒），再把 `public/music/` 一起提交：

```bash
node scripts/mix-music.mjs
```

只換歌給別隻寵物時，最後加 `index`，就只重寫清單，不重新混音。

改了配件或家具外觀之後要重拍手作頁的圖片（和瀏覽器檢查一樣，要先開著網站），再把 `public/pieces/` 一起提交：

```bash
node scripts/pictures.mjs
```
