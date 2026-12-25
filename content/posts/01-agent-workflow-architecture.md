---
slug: agent-workflow-architecture
date: 2026-12-25
title: 从零设计一个可控的 AI Agent 工作流
titleEn: Designing a Controllable AI Agent Workflow
summary: 记录我在构建工具调用、状态编排与失败兜底时的几个核心工程取舍。
summaryEn: Engineering trade-offs around tool calling, state orchestration, and failure recovery.
tags: AI Agent, 工程实践
draft: false
---

## 为什么纯 Prompt 很难扛住真实场景

刚开始做 AI Agent 时，最容易陷入的误区是把所有流程控制都塞进一段超长 System Prompt 里，指望模型每次都严格按步骤调用工具。演示环境里看起来很聪明，但一旦进入真实用户输入，常见的问题会立刻暴露：

- 工具参数偶尔缺字段或类型漂移，导致下游接口直接报错
- 多步任务中途超时后没有状态快照，只能从头重跑
- 缺少步数上限与预算熔断，出现死循环调用

## 把“思考”和“控制流”分开

我在项目里更倾向于把架构拆成两层：

1. **确定性外层编排**：由后端代码明确管理状态流转、工具白名单、单步超时、重试次数与幂等键。
2. **模型决策内核**：只负责在清晰约束下决定“选哪个工具”或“组织最终答复”，输出必须经过结构化校验。

```json
{
  "step": "search_docs",
  "maxRetries": 2,
  "timeoutMs": 8000,
  "idempotencyKey": "run-01-step-2"
}
```

> 一个好的 Agent 系统不是让模型拥有无限自由，而是用工程护栏把不确定性收敛在可控边界内。

## 后续计划

随着项目持续迭代，我还会在这篇笔记里补充评测集搭建、工具调用延迟优化以及流式前端交互的完整踩坑记录。欢迎回到[项目画廊](/project/)查看实际落地效果。
