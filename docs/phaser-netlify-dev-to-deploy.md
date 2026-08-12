# Phaser + Vite + Netlify：从开发到部署的最简流程

这份指南适合用 **Codex + Phaser** 快速做网页小游戏，并通过 **Netlify** 分享给同学或朋友。

---

## 1. 推荐技术栈

- **Phaser 3**：网页 2D 游戏框架
- **Vite**：本地开发与打包工具
- **Codex**：辅助生成、修改和调试代码
- **Netlify**：托管打包后的静态网页，生成可分享链接

完整流程：

```text
想法
  ↓
Codex 生成/修改代码
  ↓
Phaser + Vite 本地运行
  ↓
浏览器试玩
  ↓
npm run build
  ↓
生成 dist/
  ↓
上传 Netlify
  ↓
得到公开链接
  ↓
分享给同学
```

---

## 2. 创建项目

建议让 Codex 创建一个最小项目。

可以直接给 Codex 这样的指令：

```text
请帮我创建一个 Phaser 3 + Vite 的网页小游戏项目。

要求：
1. 使用 JavaScript。
2. 使用 Phaser 3。
3. 使用 Vite。
4. 创建一个最简单的可运行游戏。
5. 玩家可以用方向键左右移动。
6. 页面可以直接通过 npm run dev 运行。
7. 项目必须可以通过 npm run build 打包成静态网页。
```

如果手动创建，可以使用：

```bash
npm create vite@latest my-game
cd my-game
npm install
npm install phaser
```

选择：

```text
Framework: Vanilla
Variant: JavaScript
```

---

## 3. 本地运行游戏

进入项目目录：

```bash
cd my-game
```

安装依赖：

```bash
npm install
```

启动开发服务器：

```bash
npm run dev
```

终端会显示类似：

```text
Local: http://localhost:5173/
```

在浏览器打开这个地址，就可以试玩游戏。

---

## 4. 推荐的开发方式

对于孩子体验 AI 编程，建议不要一开始写大量代码。

更有趣的方式是：

1. 先让 Codex 生成一个能玩的最小游戏。
2. 马上运行。
3. 每次只改一个东西。
4. 每改一次就重新试玩。

例如可以依次让 Codex 修改：

```text
把玩家移动速度提高一倍。
```

```text
把背景改成太空。
```

```text
增加从天空掉下来的陨石。
```

```text
玩家碰到陨石以后游戏结束。
```

```text
增加得分系统，每坚持 1 秒加 10 分。
```

```text
增加一个重新开始按钮。
```

这样孩子可以很快看到：

```text
我的一句话
→ AI 修改代码
→ 游戏马上发生变化
```

这通常比先学习大量语法更容易产生兴趣。

---

## 5. 一个适合第一个项目的游戏

推荐：

### 躲避陨石

游戏规则：

- 玩家控制一艘小飞机。
- 使用左右方向键移动。
- 陨石不断从上方掉下来。
- 碰到陨石游戏结束。
- 生存时间越长，分数越高。

后续可以继续增加：

- 血量
- 子弹
- Boss
- 音效
- 道具
- 不同关卡
- 排行榜
- 手机触摸控制

---

## 6. 打包游戏

开发完成后运行：

```bash
npm run build
```

Vite 会生成：

```text
dist/
```

这个 `dist` 文件夹就是可以部署到服务器上的最终网页版本。

目录大致类似：

```text
dist/
├── index.html
└── assets/
    ├── index-xxxx.js
    └── index-xxxx.css
```

---

## 7. 本地检查打包结果

部署前建议先运行：

```bash
npm run preview
```

然后浏览器打开终端显示的地址。

重点确认：

- 游戏能正常加载
- 图片正常显示
- 音效正常
- 按键正常
- 游戏可以重新开始
- 浏览器控制台没有明显错误

---

## 8. 部署到 Netlify

最简单的方法是使用 Netlify 的拖拽部署。

步骤：

1. 执行：

```bash
npm run build
```

2. 找到项目里的：

```text
dist/
```

3. 登录 Netlify。

4. 使用 Netlify 的手动部署 / Drag & Drop 功能。

5. 把整个 `dist` 文件夹上传。

6. Netlify 会生成一个公开网址，例如：

```text
https://your-game-name.netlify.app
```

7. 把这个网址发给同学。

同学无需安装任何软件，用浏览器打开即可游玩。

---

## 9. 每次更新游戏

以后修改游戏时：

```text
修改代码
↓
本地 npm run dev 测试
↓
npm run build
↓
得到新的 dist/
↓
重新部署 Netlify
```

如果之后把项目连接到 GitHub，还可以实现：

```text
修改代码
↓
git push
↓
Netlify 自动构建
↓
网站自动更新
```

但对于孩子的第一个项目，建议先使用最简单的 **dist 拖拽部署**，减少 Git、CI/CD 等概念的干扰。

---

## 10. 常用命令速查

安装依赖：

```bash
npm install
```

本地开发：

```bash
npm run dev
```

打包：

```bash
npm run build
```

预览打包结果：

```bash
npm run preview
```

---

## 11. 给 Codex 的推荐提示词

### 创建游戏

```text
请使用 Phaser 3 + Vite 帮我做一个简单的网页小游戏。

游戏叫“躲避陨石”。

要求：
- 玩家是一艘飞船。
- 玩家可以用左右方向键移动。
- 陨石从屏幕顶部随机掉落。
- 飞船碰到陨石后游戏结束。
- 游戏过程中不断增加分数。
- 游戏结束后显示最终分数。
- 提供“重新开始”按钮。
- 代码尽量简单，适合孩子阅读。
- 确保 npm run dev 可以运行。
- 确保 npm run build 可以正常打包。
```

### 修改游戏

```text
先阅读当前项目，不要重写整个项目。

请只做这个修改：
把陨石掉落速度提高 30%。

修改完成后告诉我：
1. 修改了哪个文件。
2. 修改了什么。
3. 我应该怎样运行游戏验证。
```

### 修复错误

```text
请检查当前 Phaser 项目为什么运行失败。

要求：
1. 先找到真正原因。
2. 尽量少改代码。
3. 修复后确保 npm run dev 可以运行。
4. 确保 npm run build 也可以成功。
5. 用简单语言解释问题。
```

---

## 12. 推荐的第一天体验目标

不要追求“做完整游戏”。

第一天只完成：

```text
第 1 步：游戏页面打开
第 2 步：角色出现在屏幕
第 3 步：角色可以移动
第 4 步：出现一个敌人或障碍物
第 5 步：发生碰撞
第 6 步：显示 Game Over
第 7 步：部署到 Netlify
第 8 步：把链接发给别人
```

如果孩子当天就能把自己做的游戏链接发给同学，通常会比学会多少 JavaScript 语法更有成就感。

---

## 最终流程

```text
Codex
  ↓
Phaser 3
  ↓
Vite
  ↓
npm run dev
  ↓
浏览器试玩
  ↓
npm run build
  ↓
dist/
  ↓
Netlify
  ↓
https://xxx.netlify.app
  ↓
分享
```

