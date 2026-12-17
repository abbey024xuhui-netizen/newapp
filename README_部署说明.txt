EasyTrans Vercel 版（原型）

一、直接上传部署
1. 解压 ZIP。
2. 将 EasyTrans_Vercel 文件夹里的全部内容上传到 GitHub 仓库（不要只上传 ZIP）。
3. Vercel → Add New → Project → Import Git Repository。
4. Framework Preset 选 Other；Build Command 留空；Output Directory 留空；Deploy。
   Vercel 会自动托管根目录静态网页，并将 /api/token.js 作为 Serverless Function。

二、设置环境变量（Vercel → Project → Settings → Environment Variables）
必填：
SONIOX_API_KEY = 你的 Soniox 长期 API Key（只放在 Vercel，不要放进网页）
建议：
EASYTRANS_ACCESS_PIN = 你自己设置的访问密码（例如一串不容易猜的密码）
SONIOX_MAX_SESSION_SECONDS = 600（默认最多 10 分钟；可设 300/900/1800）
添加后需要 Redeploy 才生效。

三、iPhone 使用
1. 打开 Vercel 部署后的 https:// 域名。
2. 选择 Soniox AI，点击开始翻译。
3. 如果设置了 EASYTRANS_ACCESS_PIN，第一次输入该访问密码。
4. 允许麦克风。将蓝牙耳机先连接到 iPhone；中文语音会跟随 iPhone 当前音频输出。
5. Safari 分享 → 添加到主屏幕。

安全说明
- 长期 Soniox API Key 只保存在 Vercel 环境变量中。
- 前端向 /api/token 请求短时、单次使用临时 key，再由浏览器直接连 Soniox WebSocket。
- EASYTRANS_ACCESS_PIN 是简单访问门槛，不是完整用户账户系统。若网站公开给他人，建议再加 Vercel Deployment Protection 或真正的用户认证。
- 临时 key 会按 Soniox 账户计费。单次连接最多时长由 SONIOX_MAX_SESSION_SECONDS 限制。
- 这个限制是每条连接的最长时长，不是 NZD 花费预算；真实费用看 Soniox Console。

已知限制
- 这是第一版可部署原型，需在真实 iPhone 13/Safari 上测试录音格式兼容性和延迟。
- 免费模式目前只尝试浏览器语音识别，并没有接入免费翻译服务；iOS Safari 可能不支持该识别接口。Soniox 模式是完整重点。
- 网页必须 HTTPS 并保持前台；iOS 锁屏/后台时网页录音不保证持续。
- 当前“实时分段/整句”是播放时机的初步实现；Soniox 返回 token 的切分会影响实际句界。

Soniox 官方文档
临时 API Key: https://docs.soniox.com/authentication/temporary-api-keys
WebSocket API: https://docs.soniox.com/api-reference/stt/websocket-api
