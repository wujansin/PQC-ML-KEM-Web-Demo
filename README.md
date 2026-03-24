# ML-KEM Web Test

簡單的 PQC ML-KEM 測試頁面：

- 模式下拉：`ML-KEM-512` / `ML-KEM-768` / `ML-KEM-1024`
- `Generate Key` 按鈕產生 keypair
- `public key`、`secret key` 皆以無空格 hex 顯示

## 安裝

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## 啟動

```bash
python app.py
```

開啟瀏覽器進入：`http://127.0.0.1:5000`

## 停止網頁

- 前景執行（目前終端正在跑 `python app.py`）：按 `Ctrl + C`
- 背景執行（已知 PID）：`taskkill /PID <PID> /F`
- 不確定 PID 時可先查詢：`Get-Process python`

## 注意

- 本專案使用 `oqs` 套件。若目前環境的 liboqs 未啟用 `ML-KEM-*` 名稱，程式會自動嘗試對應 `Kyber*` 名稱。
