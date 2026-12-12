# 糖果乐园

浏览器平台跳跃小游戏：扮演果冻精灵，在明亮圆润的糖果世界里收集糖豆、躲避危险并到达终点。

## 在线游玩

打开：**https://leialei-cpu.github.io/candy-paradise/**

（这是可玩的游戏页。仓库首页 `github.com/leialei-cpu/candy-paradise` 只是代码，不能直接玩。）

点 **「开始冒险」**，或按 **空格 / Enter**。你操控头顶有小星星的**绿色果冻**。

## 本地运行

本项目为静态页面，使用 ES modules，**必须用本地静态服务器**打开（直接双击 `index.html` 会因 CORS / module 策略失败）。

本机若没有 `python` / `npx`，请用项目自带的 PowerShell `TcpListener` 脚本（不要用被 Hyper-V 占用的 `8765`）：

```powershell
# 在项目根目录执行；优先绑定 127.0.0.1:5500，失败则尝试 34567 等
powershell -ExecutionPolicy Bypass -File .\_serve.ps1

# 也可指定端口（例如 5500 被占用时）
powershell -ExecutionPolicy Bypass -File .\_serve.ps1 34567
```

浏览器打开终端打印的地址，例如：

- http://127.0.0.1:5500/
- 或 http://127.0.0.1:34567/

脚本会输出一行 `TCP_SERVER_READY http://127.0.0.1:<port>/ ...`，以该 URL 为准。

若本机已有 `python` / `npx`，也可：

```bash
python -m http.server 5500
# 或
npx serve -l 5500 .
```

## 操作说明

| 操作 | 按键 |
|------|------|
| 移动 | 方向键 ← → / `A` `D` |
| 跳跃 / 二段跳 | 空格 / `W` / ↑（空中再按一次） |
| 重开本关 | `R` |
| 暂停 | `Esc` / `P` |

## 玩法

- 共 **2** 关，初始 **3** 条命
- 收集糖豆，躲开巡逻敌人与尖刺
- 掉出画面或撞到危险会扣命并重试当前关
- 到达终点即可通关

## 如何分享

把整个项目上传到任意静态托管，即可得到公开 URL：

- [GitHub Pages](https://pages.github.com/)
- [Netlify](https://www.netlify.com/)
- [Cloudflare Pages](https://pages.cloudflare.com/)

发布后把站点链接发给好友即可游玩，无需服务器。

## 技术说明

纯前端静态项目：**HTML + Canvas + JavaScript**，无后端、无构建步骤。
