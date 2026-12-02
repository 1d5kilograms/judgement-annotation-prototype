# 南京大学软件工程与计算2大作业
# 裁判文书论证结构标注原型
> Argument Annotation Prototype for Judgement Documents

一个纯静态网页标注工具，用于对裁判文书文本进行论证结构可视化标注，数据本地存储在浏览器中。

## ✨ 功能特性
- 浏览器直接打开使用，无需后端、无需部署服务
- 文本片段选取、论证关系标注
- 标注数据保存在浏览器 LocalStorage，不自动上传服务器
- 使用 Lucide 图标库，界面简洁

## 🚀 如何使用
1. 下载全部文件到本地
2. 直接打开 `prototype.html` 即可使用
> index.html 为备用入口，会自动跳转至 prototype.html

## 📁 项目结构
├── index.html         # 备用入口
├── prototype.html     # 主页面
├── prototype.css      # 样式文件
├── prototype.js       # 交互逻辑
└── vendor/            # 第三方依赖（lucide 图标库）

## ⚠️ 注意事项
1. 标注数据仅保存在当前浏览器，清除缓存后数据会丢失，重要标注请自行导出备份
2. 本项目为前端原型Demo，仅用于课题研究、原型验证
3. 请勿泄露涉密裁判文书内容

## 📄 License
仅供学习研究使用
