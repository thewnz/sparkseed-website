import React, { useState } from 'react';
import { Download, Grid3X3, Layers, Move, Plus, WifiOff } from 'lucide-react';

const TEMPLATES = {
  zh: [
    {
      id: 'research',
      name: '研究流程模板',
      nodes: [
        { id: 'n1', x: 46, y: 112, w: 148, h: 62, title: '提出研究假设', sub: 'Ctrl+Shift+Space 捕捉', tone: 'iris' },
        { id: 'n2', x: 244, y: 112, w: 148, h: 62, title: '18 源文献检索', sub: '去重与权威分层', tone: 'iris' },
        { id: 'n3', x: 442, y: 54, w: 154, h: 62, title: '32 页原文核验', sub: '逐字锁证防幻觉', tone: 'jade' },
        { id: 'n4', x: 442, y: 172, w: 154, h: 62, title: '实验对照设计', sub: '消融与基线复核', tone: 'amber' },
        { id: 'n5', x: 648, y: 112, w: 146, h: 62, title: 'LaTeX 定稿输出', sub: '一键 \\cite{} 编译', tone: 'accent' },
      ],
      edges: [
        ['n1', 'n2'],
        ['n2', 'n3'],
        ['n2', 'n4'],
        ['n3', 'n5'],
        ['n4', 'n5'],
      ],
    },
    {
      id: 'method',
      name: '方法框架图',
      nodes: [
        { id: 'm1', x: 52, y: 112, w: 146, h: 62, title: '多模态输入', sub: 'PDF / CSV / 笔记', tone: 'iris' },
        { id: 'm2', x: 256, y: 54, w: 162, h: 62, title: '局部特征编码', sub: '版面感知分块', tone: 'jade' },
        { id: 'm3', x: 256, y: 172, w: 162, h: 62, title: '跨篇对比矩阵', sub: '2–4 篇方法对齐', tone: 'amber' },
        { id: 'm4', x: 482, y: 112, w: 152, h: 62, title: '证据融合评估', sub: '可追溯页码锚点', tone: 'iris' },
        { id: 'm5', x: 676, y: 112, w: 122, h: 62, title: '结构化结论', sub: 'SVG / .drawio', tone: 'accent' },
      ],
      edges: [
        ['m1', 'm2'],
        ['m1', 'm3'],
        ['m2', 'm4'],
        ['m3', 'm4'],
        ['m4', 'm5'],
      ],
    },
  ],
  en: [
    {
      id: 'research',
      name: 'Research Flow',
      nodes: [
        { id: 'n1', x: 46, y: 112, w: 148, h: 62, title: 'Hypothesis', sub: 'Offline quick capture', tone: 'iris' },
        { id: 'n2', x: 244, y: 112, w: 148, h: 62, title: '18-Source Search', sub: 'Deduplicated library', tone: 'iris' },
        { id: 'n3', x: 442, y: 54, w: 154, h: 62, title: '32-Page Check', sub: 'Verbatim PDF guard', tone: 'jade' },
        { id: 'n4', x: 442, y: 172, w: 154, h: 62, title: 'Ablation Setup', sub: 'Baselines & controls', tone: 'amber' },
        { id: 'n5', x: 648, y: 112, w: 146, h: 62, title: 'LaTeX Manuscript', sub: 'Live \\cite{} compile', tone: 'accent' },
      ],
      edges: [
        ['n1', 'n2'],
        ['n2', 'n3'],
        ['n2', 'n4'],
        ['n3', 'n5'],
        ['n4', 'n5'],
      ],
    },
    {
      id: 'method',
      name: 'Method Pipeline',
      nodes: [
        { id: 'm1', x: 52, y: 112, w: 146, h: 62, title: 'Multi-Modal Input', sub: 'PDF / CSV / Notes', tone: 'iris' },
        { id: 'm2', x: 256, y: 54, w: 162, h: 62, title: 'Layout Parsing', sub: 'Figure-preserving', tone: 'jade' },
        { id: 'm3', x: 256, y: 172, w: 162, h: 62, title: 'Compare Matrix', sub: '2–4 paper alignment', tone: 'amber' },
        { id: 'm4', x: 482, y: 112, w: 152, h: 62, title: 'Evidence Fusion', sub: 'Exact page anchors', tone: 'iris' },
        { id: 'm5', x: 676, y: 112, w: 122, h: 62, title: 'Vector Output', sub: 'SVG / .drawio', tone: 'accent' },
      ],
      edges: [
        ['m1', 'm2'],
        ['m1', 'm3'],
        ['m2', 'm4'],
        ['m3', 'm4'],
        ['m4', 'm5'],
      ],
    },
  ],
};

function edgePath(from, to) {
  const x1 = from.x + from.w;
  const y1 = from.y + from.h / 2;
  const x2 = to.x;
  const y2 = to.y + to.h / 2;
  const midX = (x1 + x2) / 2;
  return `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
}

export default function DrawioPreview({ lang = 'zh' }) {
  const list = TEMPLATES[lang] || TEMPLATES.zh;
  const [tplId, setTplId] = useState(list[0].id);
  const [selectedId, setSelectedId] = useState(list[0].nodes[2].id);
  const [showGrid, setShowGrid] = useState(true);

  const tpl = list.find((item) => item.id === tplId) || list[0];
  const nodeMap = Object.fromEntries(tpl.nodes.map((n) => [n.id, n]));
  const selectedNode = nodeMap[selectedId] || tpl.nodes[0];

  const isZh = lang === 'zh';

  return (
    <div className="drawio-mock" onClick={(e) => e.stopPropagation()}>
      <div className="drawio-toolbar">
        <div className="drawio-toolbar-left">
          <span className="drawio-title-chip">
            <Layers size={13} aria-hidden="true" />
            <span>{isZh ? 'Draw.io 独立矢量画板' : 'Draw.io Vector Board'}</span>
          </span>
          <div className="drawio-tpl-switch" role="tablist" aria-label="Diagram templates">
            {list.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tpl.id === item.id}
                className="drawio-tpl-btn"
                onClick={() => {
                  setTplId(item.id);
                  setSelectedId(item.nodes[2].id);
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <div className="drawio-toolbar-right">
          <button
            type="button"
            className={`drawio-mini-btn ${showGrid ? 'active' : ''}`}
            onClick={() => setShowGrid((v) => !v)}
          >
            <Grid3X3 size={13} aria-hidden="true" />
            <span>{isZh ? '网格对齐' : 'Snap Grid'}</span>
          </button>
          <span className="drawio-offline-pill">
            <WifiOff size={12} aria-hidden="true" />
            <span>{isZh ? '断网本机兜底' : 'Offline Fallback'}</span>
          </span>
        </div>
      </div>

      <div className="drawio-workspace">
        <aside className="drawio-sidebar" aria-hidden="true">
          <div className="drawio-side-label">{isZh ? '图稿列表' : 'Diagrams'}</div>
          <div className="drawio-doc active">{tpl.name}.drawio</div>
          <div className="drawio-doc">{isZh ? '消融实验架构.drawio' : 'ablation_arch.drawio'}</div>
          <div className="drawio-doc">{isZh ? '审稿回复逻辑.drawio' : 'rebuttal_flow.drawio'}</div>
          <div className="drawio-side-label" style={{ marginTop: 12 }}>
            {isZh ? '图形库' : 'Shapes'}
          </div>
          <div className="drawio-shape-row">
            <span className="drawio-shape-chip">
              <Plus size={11} /> {isZh ? '圆角节点' : 'Box'}
            </span>
            <span className="drawio-shape-chip">
              <Move size={11} /> {isZh ? '正交连线' : 'Ortho'}
            </span>
          </div>
        </aside>

        <div className={`drawio-canvas ${showGrid ? 'with-grid' : ''}`}>
          <svg
            viewBox="0 0 840 286"
            className="drawio-svg"
            role="img"
            aria-label={isZh ? 'Draw.io 交互式科研矢量画板示例' : 'Interactive Draw.io scientific vector board preview'}
          >
            <defs>
              <marker
                id="drawio-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" className="drawio-arrow-fill" />
              </marker>
            </defs>

            {tpl.edges.map(([fromId, toId]) => {
              const from = nodeMap[fromId];
              const to = nodeMap[toId];
              if (!from || !to) return null;
              return (
                <path
                  key={`${fromId}-${toId}`}
                  d={edgePath(from, to)}
                  fill="none"
                  className="drawio-edge"
                  markerEnd="url(#drawio-arrow)"
                />
              );
            })}

            {tpl.nodes.map((node) => {
              const isSelected = selectedNode.id === node.id;
              return (
                <g
                  key={node.id}
                  className={`drawio-node tone-${node.tone} ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelectedId(node.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx="8"
                    className="drawio-node-rect"
                  />
                  {isSelected && (
                    <>
                      <circle cx={node.x} cy={node.y} r="3.5" className="drawio-handle" />
                      <circle cx={node.x + node.w} cy={node.y} r="3.5" className="drawio-handle" />
                      <circle cx={node.x} cy={node.y + node.h} r="3.5" className="drawio-handle" />
                      <circle cx={node.x + node.w} cy={node.y + node.h} r="3.5" className="drawio-handle" />
                    </>
                  )}
                  <text
                    x={node.x + node.w / 2}
                    y={node.y + 27}
                    textAnchor="middle"
                    className="drawio-node-title"
                  >
                    {node.title}
                  </text>
                  <text
                    x={node.x + node.w / 2}
                    y={node.y + 46}
                    textAnchor="middle"
                    className="drawio-node-sub"
                  >
                    {node.sub}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="drawio-statusbar">
        <span>
          {isZh ? '已选中节点：' : 'Selected node: '}
          <strong>{selectedNode.title}</strong>
          {' · '}
          {isZh ? '点击画布节点可切换选中态' : 'Click any node to inspect'}
        </span>
        <span className="drawio-exports">
          <Download size={12} aria-hidden="true" />
          <code>.drawio</code>
          <code>SVG</code>
          <code>PNG</code>
          <code>PDF</code>
          <code>PPTX</code>
        </span>
      </div>
    </div>
  );
}
