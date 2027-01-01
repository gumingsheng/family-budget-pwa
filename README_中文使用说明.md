# 家庭月度预算 iPhone 小应用（清爽版 PWA）

无需 Apple Developer 付费账号，无 7 天过期限制，**100% 本地离线存储隐私数据**。

## 目录结构
- `index.html` / `styles.css` / `app.js` / `manifest.json` / `sw.js` / `icons/`：**空壳应用**（不包含任何真实家庭财务数字，可放心放到 GitHub Pages / Cloudflare Pages 供 iPhone 访问）。
- `private_local_only/family_budget_seed_2027-01.json`：**私密初始数据文件**（含你截图里的全部账目，且 **DUKA Loan \$150,000 已计入总贷款余额**）。已配置 `.gitignore` 防止误上传。

---

## 安装到 iPhone 主屏幕（两种方式任选）

### 方式 A：最省心 — 免费静态托管（推荐）
> 只需上传「空壳应用」文件夹里的内容（**不要上传 `private_local_only/`**）。

1. 将 `index.html`、`styles.css`、`app.js`、`manifest.json`、`sw.js` 和 `icons/` 上传到一个免费静态托管服务：
   - **Cloudflare Pages**（拖拽上传文件夹最简单，可选设密码保护）
   - 或 **GitHub Pages**
2. 把 `private_local_only/family_budget_seed_2027-01.json` 传到你的 iPhone（微信文件传输助手/邮件/iCloud 云盘 → 存入「文件」App）。
3. 用 iPhone **Safari** 打开托管网址 → 点底部「**分享**」→「**添加到主屏幕**」。
4. 从桌面打开「**家庭预算**」图标 → 点击「**导入 JSON**」选中 `family_budget_seed_2027-01.json`。
5. 完成！以后所有修改只保存在你的 iPhone 本地，离线也能打开。

### 方式 B：纯家里局域网启动（不经过任何外网）
1. 在电脑终端进入 `family-budget-pwa` 目录，运行：
   ```bash
   python -m http.server 8080
   ```
2. iPhone 连同一个 Wi-Fi，用 Safari 打开 `http://<你电脑的局域网IP>:8080` 即可使用（注意：iOS 的离线缓存 Service Worker 通常需要 HTTPS 才生效，所以要实现真正永久离线打开，推荐方式 A）。

---

## 日常使用与备份
- **修改任意金额**：在「支出」「收入」「资产」页直接点任意一行即可修改数字、备注或删除。
- **增删项目/分类**：每个板块底部有 `+ 添加项目`，支出页还支持新增/删除分类。
- **备份防丢**：每月调完后去「备份」页点一次「导出 JSON 备份」存入 iPhone「文件」App，换手机或清理浏览器时可一键恢复；也可点「导出 CSV 表格」用 Excel 打开核对。
