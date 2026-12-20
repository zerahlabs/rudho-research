---
description: Run automated niche demand discovery research across 7 data sources and 26 categories
---

You are running the demand-discovery workflow.

Category to research (if specified): "$ARGUMENTS"

Instructions:
1. Read file: .opencode/skills/demand-discovery/SKILL.md — this contains the complete 9-stage workflow
2. Read file: .opencode/skills/demand-discovery/references/niche-rotation.md — 26 categories with keywords
3. Read file: .opencode/skills/demand-discovery/references/estimation-methodology.md — scoring formulas

If no category is specified, read .opencode/skills/demand-discovery/output/tracker.md to find the next unresearched category in the rotation. If the user's request is in English, reply and write the report in English.

Follow the workflow in SKILL.md exactly. Use MCP tools if available, otherwise use shell commands (uvx niche-*-mcp) or web search to gather data.

Output the report to .opencode/skills/demand-discovery/output/reports/YYYY-MM-DD-<category>.md
