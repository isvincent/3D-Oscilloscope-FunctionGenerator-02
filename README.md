# 波形實驗室 Waveform Lab

給高一學生使用的互動 3D 電子量測課程。操作函數波產生器與示波器，從接上 BNC 訊號線開始，練習量測週期與峰對峰值，再用 X–Y 模式探索李賽氏圖形。課程使用台灣繁體中文，內附五段華語導覽與三題實驗挑戰。

## 課程內容

| 課程 | 實作內容 |
| --- | --- |
| 認識實驗桌 | 辨認 3D 儀器、輸出端與 CH1、CH2，觀察開關訊號輸出對波形的影響。 |
| 產生第一道波 | 切換正弦波、方波與三角波，調整頻率與峰對峰值。 |
| 讀懂示波器 | 使用時基與垂直刻度量測波形，操作觸發電位、RUN／STOP 和 AUTOSET。 |
| 探索李賽氏圖形 | 在 X–Y 模式比較斜線、圓形與八字，找出頻率比和相位差對圖形的影響。 |

桌面可拖曳旋轉、用滾輪縮放。手機可單指旋轉、雙指縮放。也可以用鍵盤方向鍵旋轉，按 `+`／`-` 縮放，或按 `Home` 回到全景。點選 3D 場景中的儀器或下方控制台皆可操作。進度儲存在目前瀏覽器。

## 部署到 GitHub Pages

1. 建立 GitHub 儲存庫。若使用 ZIP，先解壓縮，再把裡面的所有檔案及 `assets/` 資料夾上傳到 `main` 分支根目錄。
2. 確認 `index.html`、`README.md`、`.nojekyll` 和 `assets/` 在根目錄。保留 `assets/` 下的音檔與 `vendor/` 原有結構。
3. 開啟儲存庫的 **Settings → Pages**。在 **Build and deployment** 選擇 **Deploy from a branch**，分支選 `main`，資料夾選 `/(root)`，然後儲存。
4. 等待部署完成，再從 **Settings → Pages** 開啟網站。一般專案的網址格式為 `https://帳號.github.io/儲存庫名稱/`。

所有網站資源使用相對路徑，可在上述專案子路徑載入。靜態檔案可直接部署，無需安裝 npm 套件或執行建置。若使用 GitHub 網頁上傳後沒看到 `.nojekyll`，可在根目錄用 **Add file → Create new file** 建立同名檔案。 [GitHub Pages 官方部署指南](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 在本機開啟

在儲存庫根目錄執行以下指令。需要 Python 3，瀏覽器會自動開啟。

```sh
python start_lab.py
```

也可執行 `python -m http.server 8000 --bind 127.0.0.1`，再開啟 `http://127.0.0.1:8000/`。請透過 HTTP 預覽，因為瀏覽器可能限制直接從本機檔案載入 JavaScript 模組。語音和 3D 程式庫已包含在 `assets/`，本機預覽可離線使用。3D 場景需要 WebGL 2。若瀏覽器無法呈現 3D，仍可使用頁面下方的控制台。

## 檔案結構

```text
.
├── index.html                   網站首頁與控制台介面
├── style.css                    版面與響應式樣式
├── favicon.svg                  分頁圖示
├── app.js                       操作事件、聲音、導覽、進度與測驗
├── lessons.js                   課程、華語講稿、操作手冊與題庫
├── signal.js                    訊號模擬與波形繪製
├── scene.js                     3D 光源、鏡頭、操作與畫面更新
├── models.js                    實驗室、儀器、訊號線與人物的 3D 模型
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
├── .nojekyll                    直接提供 GitHub Pages 靜態檔案
├── package.json                 宣告 JavaScript 模組格式
├── start_lab.py                 本機預覽啟動器
└── README.md                    使用與部署說明
```

3D 畫面使用 Three.js r180 與 OrbitControls。波形使用 Canvas 2D，訊號監聽使用 Web Audio API。隨附的 Three.js 程式庫保留其 [MIT 授權條款](assets/vendor/LICENSE)。
