# 波形實驗室 Waveform Lab

給高一學生使用的互動 3D 電子量測課程。操作函數波產生器與示波器，從接上 BNC 訊號線開始，練習量測週期與峰對峰值，再用 X–Y 模式探索李賽氏圖形。課程使用台灣繁體中文，內附五段華語導覽與三題實驗挑戰。

- **響應式設計（RWD）**：桌機、平板、手機直式與橫式都能操作。
- **漸進式網頁應用（PWA）**：可安裝到桌面或手機主畫面，第一次開啟後可離線使用。
- **純靜態網站**：不需安裝套件或建置，直接上傳 GitHub Pages 即可使用。

## 課程內容

| 課程 | 實作內容 |
| --- | --- |
| 認識實驗桌 | 辨認 3D 儀器、輸出端與 CH1、CH2，觀察開關訊號輸出對波形的影響。 |
| 產生第一道波 | 切換正弦波、方波與三角波，調整頻率與峰對峰值。 |
| 讀懂示波器 | 使用時基與垂直刻度量測波形，操作觸發電位、RUN／STOP 和 AUTOSET。 |
| 探索李賽氏圖形 | 在 X–Y 模式比較斜線、圓形與八字，找出頻率比和相位差對圖形的影響。 |

桌面可拖曳旋轉、用滾輪縮放。手機可單指旋轉、雙指縮放。也可以用鍵盤方向鍵旋轉，按 `+`／`-` 縮放，或按 `Home` 回到全景。點選 3D 場景中的儀器或下方控制台皆可操作。學習進度儲存在目前瀏覽器。

## 響應式設計（RWD）

| 螢幕寬度 | 版面 |
| --- | --- |
| 1800px 以上 | 加寬內容區與 3D 畫面 |
| 1181–1799px | 左側課程導覽 + 主內容，控制台三欄 |
| 841–1180px | 導覽列縮窄，控制台兩欄 |
| 621–840px（平板） | 課程導覽移到上方橫列，四課並排 |
| 381–620px（手機） | 主選單移到第二列，所有面板改為單欄 |
| 380px 以下（小手機） | 隱藏次要文字，語音按鈕只顯示圖示，課程兩兩並排 |
| 手機橫向（高度 ≤ 520px） | 隱藏標題區，3D 畫面填滿螢幕高度 |

另外也處理了：

- `100dvh` 動態視窗高度，避免行動瀏覽器網址列伸縮造成跳動。
- `env(safe-area-inset-*)` 安全區域，避開 iPhone 瀏海與圓角。
- 觸控裝置（`pointer: coarse`）的按鈕、滑桿與下拉選單加大到約 44px，下拉選單字級 16px 避免 iOS 自動放大。
- 尊重「減少動態效果」（`prefers-reduced-motion`）系統設定。
- 列印時只保留課程文字。

## 漸進式網頁應用（PWA）

| 檔案 | 用途 |
| --- | --- |
| `manifest.webmanifest` | App 名稱、圖示、主題色、獨立視窗顯示、捷徑 |
| `sw.js` | Service Worker，快取網站檔案提供離線使用 |
| `pwa.js` | 註冊 Service Worker、顯示「安裝 App」按鈕、新版本更新提示、離線提示 |
| `icons/` | 各平台 App 圖示（含 Android 可裁切的 maskable 圖示、iOS 主畫面圖示） |

**快取策略**

- 頁面：網路優先，離線時改用快取的首頁。
- HTML、CSS、JavaScript、Three.js、圖示：先使用快取，同時在背景更新。
- 五段語音檔（約 5 MB）：安裝時於背景下載，之後直接從快取播放。

**安裝方式**

- **Chrome／Edge（電腦、Android）**：點右上角「安裝 App」，或網址列的安裝圖示。
- **iPhone／iPad（Safari）**：點「分享」→「加入主畫面」。

**發布新版本**

修改任何網站檔案後，請把 `sw.js` 第 2 行的 `VERSION` 改成新的版本號（例如 `v1.0.1`）。使用者下次開啟時會看到「實驗室有新版本」提示，點「立即更新」即可。若新增檔案，也要加入 `sw.js` 的 `CORE_ASSETS` 清單。

> Service Worker 只在 HTTPS 或 `localhost`／`127.0.0.1` 運作。GitHub Pages 預設為 HTTPS，可直接使用。

## 上傳到 GitHub 並部署 GitHub Pages

### 方法一：使用 Git 指令

在專案資料夾執行（把 `帳號` 和 `儲存庫名稱` 換成你自己的）：

```sh
git init
git add .
git commit -m "波形實驗室：RWD 與 PWA 版本"
git branch -M main
git remote add origin https://github.com/帳號/儲存庫名稱.git
git push -u origin main
```

### 方法二：使用 GitHub 網頁上傳

1. 在 GitHub 建立新的儲存庫（Public）。
2. 點 **Add file → Upload files**，把專案內所有檔案與 `assets/`、`icons/` 資料夾一起拖曳上傳到 `main` 分支根目錄。
3. 網頁上傳可能不會帶上以 `.` 開頭的檔案。若沒看到 `.nojekyll`，用 **Add file → Create new file** 建立同名空白檔案。

### 開啟 GitHub Pages

1. 進入儲存庫的 **Settings → Pages**。
2. 在 **Build and deployment** 選擇 **Deploy from a branch**，分支選 `main`，資料夾選 `/(root)`，然後儲存。
3. 等待一到兩分鐘，網址格式為 `https://帳號.github.io/儲存庫名稱/`。

所有資源（含 manifest 與 Service Worker）都使用相對路徑，可在儲存庫子路徑下正常運作。[GitHub Pages 官方部署指南](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 在本機開啟

需要 Python 3。在專案資料夾執行，瀏覽器會自動開啟：

```sh
python start_lab.py
```

也可執行 `python -m http.server 8000 --bind 127.0.0.1`，再開啟 `http://127.0.0.1:8000/`。請透過 HTTP 預覽，因為瀏覽器可能限制直接從本機檔案載入 JavaScript 模組。3D 場景需要 WebGL 2；若瀏覽器無法呈現 3D，仍可使用頁面下方的控制台。

## 檔案結構

```text
.
├── index.html                   網站首頁與控制台介面
├── style.css                    版面、響應式（RWD）樣式
├── favicon.svg                  分頁圖示
├── manifest.webmanifest         PWA 應用程式資訊
├── sw.js                        PWA Service Worker（離線快取）
├── pwa.js                       PWA 註冊、安裝按鈕與更新提示
├── app.js                       操作事件、聲音、導覽、進度與測驗
├── lessons.js                   課程、華語講稿、操作手冊與題庫
├── signal.js                    訊號模擬與波形繪製
├── scene.js                     3D 光源、鏡頭、操作與畫面更新
├── models.js                    實驗室、儀器、訊號線與人物的 3D 模型
├── icons/
│   ├── icon-192.png             App 圖示 192×192
│   ├── icon-512.png             App 圖示 512×512
│   ├── icon-maskable-512.png    Android 可裁切圖示
│   ├── apple-touch-icon.png     iOS 主畫面圖示 180×180
│   └── favicon-32.png           PNG 分頁圖示
├── assets/
│   ├── guide-0.wav              認識實驗桌
│   ├── guide-1.wav              產生第一道波
│   ├── guide-2.wav              讀懂示波器
│   ├── guide-3.wav              探索李賽氏圖形
│   ├── guide-4.wav              林老師的操作提示
│   └── vendor/
│       ├── three.module.min.js  Three.js 模組
│       ├── three.core.min.js    Three.js 核心相依檔案
│       ├── OrbitControls.js     滑鼠與觸控鏡頭操作
│       └── LICENSE              Three.js 授權條款
├── .nojekyll                    讓 GitHub Pages 直接提供靜態檔案
├── .gitignore                   Git 忽略清單
├── .gitattributes               Git 換行與二進位檔設定
├── .editorconfig                編輯器格式設定
├── package.json                 宣告 JavaScript 模組格式
├── start_lab.py                 本機預覽啟動器
└── README.md                    使用與部署說明
```

## 技術與授權

3D 畫面使用 Three.js r180 與 OrbitControls，波形使用 Canvas 2D，訊號監聽使用 Web Audio API。隨附的 Three.js 程式庫保留其 [MIT 授權條款](assets/vendor/LICENSE)。
