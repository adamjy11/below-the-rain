# 雨线之下 · 云鲸越城

[进入港湾区](https://adamjy11.github.io/below-the-rain/)

从 0% 的「云端苏醒」出发，俯冲进入「垂直都市」，贴近幕墙看「玻璃里的城市」，穿过高架下的「霓虹峡谷」。到 76% 时镜头开始仰起，跟随「云鲸越城」，看它从双塔上方游向远处的雨幕。

![第五幕 · 云鲸越城](public/preview.jpg)

### 控制

上下滚动或单指滑动控制进度。点击右侧五个圆点定位章节。点击「播放第五幕」可直接观看终章，滚动或触摸滑动即可接管镜头。结尾可点「重看云鲸」回到第五幕，按 Home 或点击第一颗圆点回到开场。按 H 隐藏或显示界面，按 F 切换全屏。减少动态效果模式会停下雨丝、车流和微视差。浏览器需要在 HTTPS 或 localhost 下使用 WebGPU，无可用适配器时显示云鲸越城的静态封面。

### 运行和维护

使用 Node.js 22.12+ 与 npm。运行 `npm ci` 和 `npm run dev`。生产构建用 `npm run build`，生成目录为 `dist/`。提交后运行 `npm run publish:pages`，将源码推送到 main，静态构建发布到 gh-pages 分支。备用 Actions 模板在 `scripts/deploy.yml`，启用时需要 workflow 权限并切换 Pages 来源。

- `src/path.js` 用连续三次插值计算机位、姿态和水平视场。路径按 0–18%、18–38%、38–55%、55–76%、76–100% 分段。
- `src/layout.js` 和 `src/city.js` 用固定种子布置城市。重复窗框、栏杆、路灯和交通使用实例。近距离点光与射灯采用聚簇光照，远窗主要使用程序化发光。
- `src/optics.js` 用 TSL 和 WGSL 写立面、视差房间、云、解析高度雾和局部湿面。窗玻璃与天台分别用一面反射平面，雨纹扰动采样位置。后期采用 ACES 和 Bloom。
- `src/leviathan.js` 用截面生成鲸体、胸鳍和双叶尾鳍，顶点着色器沿脊柱传递起伏。尾迹和喷雾使用实例粒子。
- `modules.blend` 是可编辑的近景模块。网页直接加载 `public/modules.glb`。用 Blender 5.2 运行 `blender -b --python-exit-code 1 -P scripts/modules.py` 可从参数重新生成并覆盖这两个文件。手工编辑前请保存改动。窗框以楼板中心为装配原点。
- `node scripts/check.mjs` 检查路径与主要楼体的间距。启动开发服务器后运行 `node scripts/verify.mjs`，可在安装了 Chrome 的机器上复测 WebGPU、滚动、触摸和降级。支持把发布地址作为首个参数。直接访问默认入口，核对五幕滚动顺序和 100% 结尾。

帧间隔取自浏览器动画回调，包含主线程和显示器刷新调度的影响。移动视口模拟不能代替真机测试。
