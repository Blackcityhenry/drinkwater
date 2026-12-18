# 見字飲水

定時提你飲水嘅小網站：https://water.fighter.hk

開住個網做其他嘢，夠鐘就彈通知加播聲提你飲水；飲完㩒個大水掣，水位會 refill 返滿，杯數會記低。唔登入都用得（本地模式）；登入之後杯數跨裝置即時同步，仲可以上排行榜同人鬥飲。

## 功能

- **飲水提醒**：三個字／半個鐘／一個鐘／個半鐘／兩個鐘，瀏覽器通知 + 通知聲（倒水聲／Minecraft 飲水聲）
- **大水掣**：水位隨倒數慢慢跌，飲完㩒掣即刻 refill，連水花動畫
- **本地模式**：今日杯數、每日目標、連續達標日數、近七日記錄，全部存 localStorage，唔使登入、唔使網絡
- **「提到你飲為止」**：開咗之後夠鐘未飲，每秒再提一次，提到你飲為止
- **排行榜**：今日／今個禮拜邊個飲得最多，PRO 用戶有專屬水滴徽章；連唔到伺服器嗰陣會顯示示範數據並標明
- **跨裝置同步**：登入後每杯水經 API 上傳（離線會排隊，上線自動補傳），其他裝置經 WebSocket 即時見到
- **無摩擦登入**（Fighter Auth）：匿名戶口一㩒開，QR code 配對加裝置，可選綁定 Passkey
- **PWA**：可以安裝去主畫面，離線都開到

## 技術

- 前端：Vue 3 + Vite + Vuetify 3 + Pinia + vue-router，axios call API
- 後端：Cloudflare Worker + Durable Object（SQLite + WebSocket），喺 `worker/` 資料夾
- 身份：Fighter Auth（獨立 repo，發 JWT）；呢度只驗證 token，唔存密碼

Component 全部係獨立 SFC + Pinia store（`src/components/`、`src/stores/`），之後可以成件拎去個人 dashboard 度重用。

## 本地開發

```bash
npm install
npm run dev      # 前端 dev server
npm test         # unit tests（核心邏輯 + Worker 邏輯）
npm run build    # production build，去 dist/
```

唔設定任何嘢都行到本地模式。想連自己嘅 API，抄 `.env.example` 做 `.env.local` 改 base URL：

| 環境變數 | 預設 | 用途 |
|---|---|---|
| `VITE_WATER_API_BASE` | `https://api.fighter.hk/water` | 飲水 API（Worker） |
| `VITE_AUTH_API_BASE` | `https://api.fighter.hk/auth` | Fighter Auth |

### 本地行埋 Worker

```bash
cd worker
npx wrangler dev --var FIGHTER_AUTH_JWT_SECRET:dev-secret
# 之後前端 .env.local 設定 VITE_WATER_API_BASE=http://localhost:8787
```

## 部署

### 前端（Cloudflare Pages）

Build command `npm run build`，output directory `dist`。SPA 路由（`/leaderboard`、`/pair`）要 Pages 嘅 SPA fallback——用 Cloudflare Pages 預設嘅 single-page application 處理，或者加 `_redirects` 寫 `/* /index.html 200`。

### API Worker

```bash
cd worker
npx wrangler login
# 二選一設定 Fighter Auth 驗證：
#  (a) JWKS：喺 wrangler.jsonc 填 FIGHTER_AUTH_JWKS_URL
#  (b) HS256 共用 secret：
npx wrangler secret put FIGHTER_AUTH_JWT_SECRET
npx wrangler deploy
```

fighter.hk zone 喺另一個 Cloudflare account，唔佔用人哋 Worker quota，所以 Worker deploy 去自己 account，用 workers.dev 網址（`https://drinkwater-api.<你個subdomain>.workers.dev`）。前端 Pages 設定環境變數 `VITE_WATER_API_BASE=https://drinkwater-api.<你個subdomain>.workers.dev/water`（Production 同 Preview 都要，Text 唔係 Secret），重新 deploy 先生效。將來 zone 搬返自己 account，先開返 `worker/wrangler.jsonc` 入面 routes 嘅註解掛去 `api.fighter.hk/water*`。

未設定驗證方式之前，需要登入嘅 endpoint 會回 `503 auth_not_configured`，排行榜同本地模式照常運作。

## API 合約

前端、Worker 同 Fighter Auth 之間嘅合約寫喺 [docs/API_CONTRACT.md](docs/API_CONTRACT.md)，包括 JWT claims、配對流程同 WebSocket 訊息格式。

## 注意事項

- 通知要開住頁面或者安裝咗 PWA 先收到；閂晒瀏覽器就提唔到（冇 push server）。
- 登入之前喺本地飲嘅杯數唔會補上傳去伺服器，避免同其他裝置重複計；登入之後飲嘅先會同步。
- 「撳錯咗，扣返一杯」只扣本地同未同步嘅記錄；已同步上伺服器嘅杯數冇 undo，refresh 之後可能會加返。
