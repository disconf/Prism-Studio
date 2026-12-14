import React, { useEffect, useRef } from 'react'
import { AGENTS } from '../engine/agents.js'

/** Agent 流水线可视化：展示 5 个 Agent 的状态与产出 */
export default function AgentPipeline({ agentState, outputs, logs, running }) {
  const logRef = useRef(null)
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [logs])

  if (!running && Object.keys(agentState).length === 0) return null

  return (
    <div className="pipeline">
      <div className="pipeline-head">
        <span className="pipeline-title">⚙ AI 团队工作中</span>
        <span className="pipeline-sub">5 位智能体协同</span>
      </div>
      <div className="agents-row">
        {AGENTS.map((a, i) => {
          const state = agentState[a.id] || 'idle'
          const output = outputs[a.id]
          return (
            <React.Fragment key={a.id}>
              <div className={`agent-node ${state}`} title={a.desc}>
                <div className="agent-avatar" style={{ '--ac': a.color }}>
                  {state === 'running' ? <span className="spinner" /> : state === 'done' ? '✓' : a.icon}
                </div>
                <div className="agent-name">{a.name}</div>
                <div className="agent-role">{a.role}</div>
                {output && <div className="agent-output">{output.text?.slice(0, 38) || '已完成'}{output.text?.length > 38 ? '…' : ''}</div>}
              </div>
              {i < AGENTS.length - 1 && <div className={`agent-link ${state === 'done' ? 'lit' : ''}`}>›</div>}
            </React.Fragment>
          )
        })}
      </div>
      {logs.length > 0 && (
        <div className="pipeline-log" ref={logRef}>
          {logs.map((l, i) => <div key={i} className="log-line">{l}</div>)}
        </div>
      )}
    </div>
  )
}
