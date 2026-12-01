# 独立领域仓库

2026-12-01，依据用户授权从 [Pakka 固定源码](https://github.com/mapleluvr/pakka/tree/cb6756395062f2ed095f75297757146f9f1f4814/packages/mas-devpack) 迁入领域实现、测试、示例和当前契约。来源 commit `cb6756395062f2ed095f75297757146f9f1f4814`，原路径 `packages/mas-devpack`。

包名与持久身份沿用，调用方通过公开 exports 使用能力。测试 fixture 属于本仓，通过固定安装包调用上游；跨包私有源码引用退出。源码来源保留在原仓 Git 历史。

独立构建、回归、仓外安装和配对宿主清理完成后才公开仓库。固定验证结果另见 docs/verification/。
