# 云鲸越城 · 试映版

此分支只做本地预览。打开 `dist/云鲸越城.html`，默认从 76% 开始，点击播放第五幕或用滚轮控制。播放时滚动可接管。点击右侧首个圆点回到第一幕，末尾可重看云鲸。URL 加 `#start` 可以从第一幕开始。

- 运行 `npm run preview:whale` 可重新打包离线单文件，运行 `node scripts/verify-whale.mjs` 可用本机 Chrome 离线验证。
- `src/leviathan.js` 以截面生成鲸体、胸鳍、背鳍和双叶尾鳍，顶点着色器沿脊柱传递起伏。表面光点用程序着色器生成，尾部和空中喷雾使用实例粒子。
- 切勿从预览分支发布。下方链接指向保留天台结尾的原版。

## 雨线之下 · Below the Rain

[进入港湾区](https://adamjy11.github.io/below-the-rain/)

一段由滚动控制的连续航拍。由高空绕进北岸楼群，贴着幕墙下行，穿过高架，最后在天台积水里重新找到双塔。

![港湾区首帧](public/preview.jpg)

### 控制

上下滚动或单指滑动控制进度。点击右侧五个圆点定位章节。按 H 隐藏或显示界面，按 F 切换全屏。减少动态效果模式会停下雨丝、车流和微视差。浏览器需要在 HTTPS 或 localhost 下使用 WebGPU，无可用适配器时显示静态首帧。

### 运行和维护

使用 Node.js 22.12+ 与 npm。运行 `npm ci` 和 `npm run dev`。生产构建用 `npm run build`，生成目录为 `dist/`。提交后运行 `npm run publish:pages`，将源码推送到 main，静态构建发布到 gh-pages 分支。备用 Actions 模板在 `scripts/deploy.yml`，启用时需要 workflow 权限并切换 Pages 来源。

- `src/path.js` 用连续三次插值计算机位、姿态和水平视场。路径按 0–18%、18–38%、38–55%、55–76%、76–100% 分段。
- `src/layout.js` 和 `src/city.js` 用固定种子布置城市。重复窗框、栏杆、路灯和交通使用实例。近距离点光与射灯采用聚簇光照，远窗主要使用程序化发光。
- `src/optics.js` 用 TSL 和 WGSL 写立面、视差房间、云、解析高度雾和局部湿面。窗玻璃与天台分别用一面反射平面，雨纹扰动采样位置。后期采用 ACES 和 Bloom。
- `modules.blend` 是可编辑的近景模块。网页直接加载 `public/modules.glb`。用 Blender 5.2 运行 `blender -b --python-exit-code 1 -P scripts/modules.py` 可从参数重新生成并覆盖这两个文件。手工编辑前请保存改动。窗框以楼板中心为装配原点。
- `node scripts/check.mjs` 检查路径与主要楼体的间距。启动开发服务器后运行 `node scripts/verify.mjs`，可在安装了 Chrome 的机器上复测 WebGPU、滚动、触摸和降级。支持把发布地址作为首个参数。加 `CAPTURE=1` 重新截取无界面的静态预览。

帧间隔取自浏览器动画回调，包含主线程和显示器刷新调度的影响。移动视口模拟不能代替真机测试。
