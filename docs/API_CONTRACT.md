# API 合約

見字飲水前端、飲水 Worker（`worker/`）同 Fighter Auth（獨立 repo，Project 3）之間嘅合約。前端 client 喺 `src/api/client.js`，改合約嗰陣三邊一齊改。

## 通用約定

- 所有回應都係 JSON。錯誤格式：`{ "code": "machine_readable", "message": "俾人睇嘅訊息" }`，HTTP status 照常（400/401/404/503…）。
- 登入後嘅請求帶 `Authorization: Bearer <JWT>`。WebSocket 連唔到 header，改用 query string `?token=<JWT>`。
- 日期一律用用戶本地時區嘅 `dateKey`，格式 `YYYY-MM-DD`，由 client 傳俾 server（server 唔估時區）。

## JWT（Fighter Auth 發，飲水 Worker 驗）

Claims：

| Claim | 必填 | 說明 |
|---|---|---|
| `sub` | 是 | 用戶 id，飲水數據用佢做 key |
| `nickname` | 否 | 花名，排行榜顯示；冇就用 `name`，再冇就「無名水手」 |
| `pro` | 否 | `true` 顯示 PRO 徽章（純裝飾，平台共用） |
| `exp` | 是 | 過期時間（秒） |
| `iss` | 否 | 如果 Worker 設定咗 `FIGHTER_AUTH_ISSUER` 就會驗 |

簽名二選一，Worker 兩種都支援：

- **RS256 / ES256 + JWKS**（建議）：Worker 設定 `FIGHTER_AUTH_JWKS_URL`，按 `kid` 拎公鑰驗。
- **HS256 共用 secret**：Worker 設定 secret `FIGHTER_AUTH_JWT_SECRET`，Fighter Auth 用同一 secret 簽。

兩樣都未設定：需要登入嘅 endpoint 回 `503 { code: "auth_not_configured" }`。

## 飲水 API（base：`https://api.fighter.hk/water`）

### `GET /health`（公開）

```json
{ "ok": true, "service": "drinkwater-api", "authConfigured": true }
```

### `GET /today?date=YYYY-MM-DD`（要登入）

```json
{ "dateKey": "2026-12-17", "cups": 5 }
```

### `POST /drink`（要登入）

```json
// request
{ "clientEventId": "uuid", "dateKey": "2026-12-17", "at": "2026-12-17T10:00:00.000Z" }
// response
{ "dateKey": "2026-12-17", "cups": 6, "duplicate": false }
```

`clientEventId` 係 idempotency key：client 離線排隊、重試上傳都唔會重複計，server 見過就回 `duplicate: true` 同而家嘅總數。`dateKey` 唔可以離今日超過 30 日（過去）／1 日（未來，容許時區差）。

### `GET /leaderboard?period=today|week&date=YYYY-MM-DD`（公開）

`week` 係包括 `date` 在內嘅最近 7 日。

```json
{
  "period": "today",
  "dateKey": "2026-12-17",
  "entries": [
    { "userId": "u1", "nickname": "水怪", "pro": true, "cups": 12 }
  ]
}
```

最多 50 名，按杯數降序。

### `GET /ws?date=YYYY-MM-DD&token=<JWT>`（WebSocket，token 可選）

連上即收到 `hello` 同今日排行榜 snapshot。之後有人飲水就廣播：

```json
{ "type": "hello" }
{ "type": "cup", "userId": "u1", "nickname": "水怪", "pro": true, "dateKey": "2026-12-17", "cups": 6 }
{ "type": "leaderboard", "period": "today", "dateKey": "2026-12-17", "entries": [ /* 同上 */ ] }
{ "type": "leaderboard", "period": "week", "dateKey": "2026-12-17", "entries": [ /* 同上 */ ] }
```

Client 送字串 `ping`，server 回 `pong`。Token 無效嘅 WS 連線會當匿名處理（照收廣播，唔會斷線）。

## Fighter Auth API（base：`https://api.fighter.hk/auth`，Project 3 實現）

前端已經按呢個合約寫好（`src/stores/auth.js`、`src/components/WaterLogin.vue`），server 未上線嗰陣 UI 會誠實顯示錯誤。

用戶物件：`{ "id": "u1", "nickname": "水怪", "pro": false }`

| Endpoint | 登入 | 說明 |
|---|---|---|
| `POST /anonymous` | 否 | 開匿名戶口。Body `{ "nickname": "水怪" }`（可空）。回 `{ "token": "...", "user": {...} }` |
| `GET /me` | 是 | 回 `{ "user": {...} }`；token 無效回 401，前端會自動登出 |
| `POST /pairing` | 是 | 產生配對碼俾新裝置。回 `{ "pairingId": "...", "code": "ABC123", "expiresAt": "ISO 時間" }`。前端會將 `https://water.fighter.hk/pair?code=ABC123` 整成 QR |
| `GET /pairing/:id` | 是 | 回 `{ "status": "pending" \| "claimed" \| "expired" }`，前端每 3 秒 poll |
| `POST /pairing/claim` | 否 | 新裝置用碼登入。Body `{ "code": "ABC123" }`，回 `{ "token": "...", "user": {...} }`。碼用完即棄、要限時（建議 5 分鐘） |
| `POST /passkey/register/options` | 是 | 回 WebAuthn creation options，`challenge`/`user.id`/`excludeCredentials[].id` 用 base64url 字串 |
| `POST /passkey/register/verify` | 是 | Body `{ "credential": {...} }`（`id`/`rawId`/`response.*` 全部 base64url）。回 `{ "ok": true }` |
| `POST /passkey/login/options` | 否 | 回 WebAuthn request options（base64url 同上） |
| `POST /passkey/login/verify` | 否 | Body `{ "credential": {...} }`，回 `{ "token": "...", "user": {...} }` |
| `POST /logout` | 是 | 撤銷 session。回 `{ "ok": true }`；前端唔理成功與否都照本地登出 |

## 前端同步行為（俾 server 實現者參考）

- 每杯水即刻記本地，同時入 pending queue；登入狀態下逐個 `POST /drink`，成功先出 queue。離線／失敗就留低，下次開 app 或網絡恢復再試。
- `POST /drink` 同 `GET /today` 回嘅 `cups` 如果大過本地（另一部機飲咗），本地跟 server；細過本地就唔覆蓋（登入前嘅本地杯數唔補傳）。
- WS 收到自己 `userId` 嘅 `cup` 事件會 `GET /today` 刷新；收到 `leaderboard` 就直接更新排行榜。
- WS 斷線自動重連（1 秒起指數退避，上限 30 秒）；連唔到唔影響本地模式。
