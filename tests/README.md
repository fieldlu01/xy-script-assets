# 回归测试

四个套件，覆盖录题核心、云同步适配、答案签名校验与端到端全链路：

| 文件 | 覆盖 | 期望 |
| --- | --- | --- |
| test-ingest.mjs | 从已批改答卷提取答案、写入载荷 | PASS=11 |
| test-sync.mjs | Supabase / WebDAV / 静态分片 / 令牌读写 | PASS=30 |
| test-signature.mjs | 模板答案与学生作答的签名交叉校验 | PASS=3 |
| e2e-sim.mjs | 拉题 -> 匹配 -> 写入 -> 录入 -> 去重 -> 云端核对 | PASS=11 |

## 运行前提

这些用例通过 vm 加载开发工作区里的构建产物，需要先合并源码：

1. node build.js  （生成 build/core.js 与 build/merged.user.js）
2. node tools/build-from-beta.mjs  （生成发布包）

然后把脚本顶部的绝对路径改成你自己的工作区路径，再执行：

    node test-ingest.mjs
    node test-sync.mjs
    node test-signature.mjs
    node e2e-sim.mjs

> 测试只在本地跑，不参与脚本分发；用户安装的是根目录的 .user.js。
